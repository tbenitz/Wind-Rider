// Procedural, tileable texture baker. The expensive work only runs once,
// off the render thread. Every level reuses these two small atlases.
export function bake(send) {
  let seed=12248
  function rand() {seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
  const random=new Float32Array(512*512)
  for(let i=0;i<random.length;i++) random[i]=rand()
  let tiled=false
  function noise(x,y,n=512) {
    let ix=Math.floor(x),iy=Math.floor(y)
    let dx=x-ix,dy=y-iy
    dx*=dx*(3-2*dx);dy*=dy*(3-2*dy)
    let i=ix&(n-1),j=(ix+1)&(n-1),mask=tiled?n-1:511,a=(iy&mask)*512,b=((iy+1)&mask)*512
    const p=random[a+i]+dx*(random[a+j]-random[a+i]),q=random[b+i]+dx*(random[b+j]-random[b+i])
    return p+(q-p)*dy
  }
  function sat(v){return Math.max(0,Math.min(1,v))}
  // Each column is a sightline, viewed over a buckled, eroded heightfield.
  // The stored lighting, height and distance are relit for each biome and hour.
  const W=4096,H=256,D=150
  const rgba=new Uint8Array(W*H*4),heights=new Float32Array(W*D)
  for(let d=0;d<D;d++){
    const t=d/D
    const f=.01+Math.pow(t,.78)*.98
    for(let x=0;x<W;x++){
      const s=x/W
      const u=s+0.008*(noise(s*32, d*.014,32)-.5)+.0013*(noise(s*128,d*.052,128)-.5)
      let y=d*.0061
      const g=noise(u*8, y*3.5+19,8)
      const ridge=1-Math.abs(2*noise(u*16,y*5.8,16)-1)
      const peak=.034+.82*g+.302*ridge
      let amp=1,mult=1,value=0
      for(let i=32;i<=2048;i*=2) {
        let a=1-Math.abs(noise(u*i,1.18*y*i/7,i)*2-1)
        a*=a
        value+=amp*mult*(a-.37)
        mult=.47+.53*a
        amp*=.53
      }
      let m=peak+.24*value
      m*=.79+.18*Math.cos(s*12.56637-1.5)+.19*Math.cos(s*43.9823)
      const h=.256*m*f*(.81+.19*Math.cos(d*.104+s*12.5664+6*ridge))+ .0008*(rand()-.5)-.007
      heights[d*W+x]=h*H/.47
    }
  }
  for(let x=0;x<W;x++) {
    const a=(x/W-.5)*Math.PI*2
    const ax=Math.cos(a)*-.91+Math.sin(a)*-.414,az=Math.sin(a)*-.91-Math.cos(a)*-.414
    let last=0
    for(let d=1;d<D-1;d++) {
      let i=d*W+x
      const h=heights[i]
      if (h<last) continue
      const dx=heights[d*W+((x+1)&4095)]-heights[d*W+((x-1)&4095)]
      const dz=heights[i+W]-heights[i-W]
      const lit=(.61-ax*dx*1.41-az*dz*.61)/Math.sqrt(4+dx*dx*2+dz*dz*.37)
      const rough=rand()*.06-.03
      const light=sat(.37+.53*lit+.28*Math.max(0,lit)+rough+.04*Math.sin(h*.7))
      while(last<=h&&last<H) {
        let j=(last*W+x)*4
        rgba[j]=Math.floor(255*light)
        rgba[j+1]=Math.floor(255*sat((h-8)/120+rough))
        rgba[j+2]=Math.floor(255*d/D)
        rgba[j+3]=255
        last++
      }
    }
  }
  send('ridges',W,H,rgba)
  // Seamless warped Voronoi network. Channels hold the salt pan fracture
  // distance, fine grains, prefiltered oblique relief, and octave cloud noise.
  tiled=true
  const S=576,N=12,tex=new Uint8Array(S*S*4)
  const bumps=new Float32Array(S*S)
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){
    const i=x+y*S, u=x/S,v=y/S
    const rn=(a,b,k)=>noise(u*k+a,v*k+b,k)
    let cloud=0,weight=.5
    for(let k=4;k<=512;k*=2) {cloud+=weight*noise(u*k,v*k,k);weight*=.5}
    let high=.5*rn(0,0,64)+.25*rn(41,9,128)+.15*rn(13,9,256)+.1*rand()
    let grain= .55*(rand()-.5)+.52*(high-.5)+.14*(rn(3,1,16)-.5)
    const U=u*N+(.17*(rn(3,4,32)-.5)+.12*(rn(17,0,64)-.5)+.072*(high-.5)+.035*(rand()-.5))
    const V=v*N+(.17*(rn(9,3,32)-.5)+.12*(rn(3,9,64)-.5)+.072*(rn(20,3,128)-.5)+.035*(rand()-.5))
    let near=10,next=10
    let a=Math.floor(U),b=Math.floor(V)
    for(let j=b-1;j<b+2;j++)for(let k=a-1;k<a+2;k++){
      const l=((j+N)%N)*N+((k+N)%N)
      const dx=k+.5+(random[l]-.5)*.8-U,dy=j+.5+(random[l+512]-.5)*.8-V
      const d=dx*dx+dy*dy
      if (d<near){next=near;near=d}
      else next=Math.min(next,d)
    }
    const dist=Math.sqrt(next)-Math.sqrt(near)
    bumps[i]=grain*.29+(Math.exp(-dist*26)-.55*Math.exp(-dist*150))*(.74+grain)+.06*Math.sin(high*25)
    tex[4*i]=255*sat(dist*3)
    tex[4*i+1]=255*sat(.5+grain)
    tex[4*i+3]=255*sat(cloud)
  }
  for(let y=0;y<S;y++)for(let x=0;x<S;x++) {
    let i=y*S+x
    tex[4*i+2]=255*sat(.5+1.4*(bumps[i]-bumps[y*S+(x+1)%S])+.47*(bumps[i]-bumps[(y+1)%S*S+x]))
  }
  send('ground',S,S,tex)
}
if (typeof WorkerGlobalScope!=='undefined' && self instanceof WorkerGlobalScope) {
  bake((name,w,h,data)=>self.postMessage({name,w,h,data},[data.buffer]))
  self.close()
}

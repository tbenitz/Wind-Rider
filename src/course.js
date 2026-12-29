import * as T from '../vendor/three.module.min.js'
import model from '../assets/pylon.js'
import {windAt} from './sim.js'
import {bearing, distance} from './rules.js'

function hardware(){
 const palette={rubber:0x161e23,foot:0x868f95,bolts:0x515559,mast:0x1d2533,bands:0xfbfffc,blades:0xff4a0b,crown:0x556370,terminal:0xddff51}
 const positions=[],colors=[]
 for(const [part,indices] of Object.entries(model.faces)){
  const col=new T.Color(palette[part])
  for(const i of indices){
   positions.push(...model.vertices.slice(i*3,i*3+3).map(n=>n*.001))
   colors.push(col.r,col.g,col.b)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.computeVertexNormals()
 return geo
}
function flagTexture(){
 const cv=document.createElement('canvas');cv.width=512;cv.height=160
 const ctx=cv.getContext('2d')
 ctx.fillStyle='#e4ff37';ctx.fillRect(0,0,512,160)
 ctx.fillStyle='#101e29'
 for(let i=0;i<4;i++)for(let j=0;j<4;j++)if((j+i)%2)ctx.fillRect(i*40,j*40,40,40)
 ctx.transform(1,0,-.23,1,0,0);ctx.font='112px Anton,sans-serif';ctx.fillText('RIDER',206,130)
 const m=new T.CanvasTexture(cv);m.colorSpace=T.SRGBColorSpace
 return m
}
function rampGeometry(){
 const g=new T.BufferGeometry(),p=[],cols=[]
 function quad(a,b,c,d,col){const color=new T.Color(col);for(const pt of [a,b,c,a,c,d]){p.push(...pt);cols.push(color.r,color.g,color.b)}}
 quad([-10,2,0],[10,2,0],[10,0,10],[-10,0,10],0x273947)
 for(let x of [-10,9])quad([x,2.02,0],[x+1,2.02,0],[x+1,.02,10],[x,.02,10],0xff6410)
 for(let z of [1,4,7])for(let x of [-8,8])quad([0,2.04-z*.2,z],[x,1.69-z*.2,z+1.75],[x,1.51-z*.2,z+2.65],[0,1.86-z*.2,z+.9],0xe5ff52)
 quad([-10,2,0],[10,2,0],[10,-1,0],[-10,-1,0],0x15191d)
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(cols,3))
 return g
}
export function makeCourseArt(scene,r){
 const root=new T.Group()
 scene.add(root)
 const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:.24,roughness:.55})
 const post=hardware(),cloth=new T.MeshBasicMaterial({map:flagTexture(),side:T.DoubleSide,toneMapped:false})
 const glow=new T.MeshBasicMaterial({color:0xe9ff49,transparent:true,opacity:.7,toneMapped:false,side:T.DoubleSide})
 const ramp=rampGeometry(),rampMat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const flags=[],sets=[]
 for(let i=0;i<r.gates.length;i++){
  const g=r.gates[i],center=new T.Group()
  root.add(center);sets.push(center)
  center.position.set(g.x,r.world.height(g.x,g.z),g.z)
  if(r.mode===5){
   const circle=new T.Mesh(new T.CylinderGeometry(g.r,g.r,3,64,1,true),glow.clone())
   circle.material.opacity=.32;center.add(circle)
  }else if(r.mode===9){
   const deck=ramp.clone(),pos=deck.attributes.position
   for(let j=0;j<pos.count;j++){
    const dh=r.world.height(g.x+pos.getX(j),g.z+pos.getZ(j))-center.position.y
    pos.setY(j,pos.getY(j)+dh+.025)
   }
   const jump=new T.Mesh(deck,rampMat)
   center.add(jump)
  }else{
   const h=bearing(r.gates[i-1]||{x:0,z:0},g)
   center.rotation.y=-h
   const line=new T.Mesh(new T.PlaneGeometry(g.r*2,.48),glow)
   line.rotation.x=-Math.PI/2;line.position.y=.09;center.add(line)
   for(const j of [-1,1]){
    const X=g.x+Math.cos(h)*g.r*j,Z=g.z+Math.sin(h)*g.r*j
    const p=new T.Mesh(post,mat)
    p.castShadow=true;p.position.set(j*g.r,r.world.height(X,Z)-center.position.y,0)
    center.add(p)
    const flag=new T.Mesh(new T.PlaneGeometry(4.2,1.34,10,2),cloth)
    flag.geometry.translate(2.1,0,0);flag.position.set(0,7.9,0);p.add(flag)
    flags.push({flag,X,Z,h,center})
   }
  }
 }
 return {
  update(c,t){
   for(let i=0;i<sets.length;i++){
    const g=r.gates[i],center=sets[i]
    center.visible=i>=c.gate-1&&distance(c,g)<760
    if(r.mode===5)center.position.set(g.x,r.world.height(g.x,g.z),g.z)
   }
   for(const {flag,X,Z,h,center} of flags){
    if(!center.visible)continue
    const w=windAt(X,Z,t,r.s,r.world)
    flag.rotation.y=h-Math.atan2(w.z,w.x)
    flag.rotation.z=-.58/(1+.28*w.speed)
    const p=flag.geometry.attributes.position
    for(let i=0;i<p.count;i++){
     const u=p.getX(i)/4.2
     p.setZ(i,u*.28*Math.sin(u*10-t*w.speed*.87+p.getY(i)*.8))
    }
    p.needsUpdate=true
   }
  },
  dispose(){
   scene.remove(root)
   const geos=new Set([post,ramp]),mats=new Set([mat,cloth,glow,rampMat])
   root.traverse(m=>{if(m.isMesh){geos.add(m.geometry);mats.add(m.material)}})
   geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());cloth.map.dispose()
  }
 }
}

// Bounded ring buffers. Dust follows the air after wheel contact.
export function makeTrails(scene,q,world){
 const n=[130,270,460,720][q],N=1500
 const geo=new T.BufferGeometry(),track=new T.BufferGeometry()
 const position=new T.BufferAttribute(new Float32Array(n*3),3)
 const alpha=new T.BufferAttribute(new Float32Array(n),1),color=new T.BufferAttribute(new Float32Array(n*3),3)
 geo.setAttribute('position',position);geo.setAttribute('alpha',alpha);geo.setAttribute('tint',color)
 const trail=new T.BufferAttribute(new Float32Array(N*6),3)
 track.setAttribute('position',trail)
 const dots=new T.Points(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,
  vertexShader:'attribute float alpha; attribute vec3 tint; varying vec4 cloud; void main(){cloud=vec4(tint,alpha*.24);vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp((1.3-alpha)*530./max(1.,-p.z),1.,90.);gl_Position=projectionMatrix*p;}',
  fragmentShader:'varying vec4 cloud;void main(){float f=max(0.,1.-length(gl_PointCoord-.5)*2.);gl_FragColor=vec4(cloud.rgb,cloud.a*f*f);}'
 }))
 const lines=new T.LineSegments(track,new T.LineBasicMaterial({color:0x293039,transparent:true,opacity:.32,depthWrite:false}))
 dots.frustumCulled=lines.frustumCulled=false
 scene.add(lines,dots)
 let head=0,mark=0
 const state=Array.from({length:n},()=>({life:0})),last=new Map(),rand=()=>Math.random()-.5
 return {update(cars,dt){
  for(let i=0;i<n;i++){
   const f=state[i]
   if(f.life<=0)continue
   f.life=Math.max(0,f.life-dt*f.fade)
   f.x+=dt*f.vx;f.y+=dt*f.vy;f.z+=dt*f.vz
   position.setXYZ(i,f.x,f.y,f.z);alpha.setX(i,f.life)
  }
  for(const c of cars){
   if(c.speed<2||!c.grounded||c.tipped||c.finish){last.delete(c);continue}
   const dx=Math.cos(c.h),dz=Math.sin(c.h),t=c.spec.track*.5
   const pts=[]
   for(let j of [-1,1]){
    const x=c.x+dx*j*t-dz*c.spec.base*.4,z=c.z+dz*j*t+dx*c.spec.base*.4,y=world.height(x,z)+.045
    const prior=last.get(c)?.[j===1?1:0]
    pts.push([x,y,z])
    if(prior&&Math.hypot(x-prior[0],z-prior[2])<10){
     const k=(mark++%N)*2;trail.setXYZ(k,...prior);trail.setXYZ(k+1,x,y,z)
    }
    if(c.surface==='Asphalt'&&Math.abs(c.slip)<2)continue
    const count=Math.ceil(dt*Math.min(90,c.speed*2.2)*(c===cars[0]?1:.24)*(q+1)*.53)
    for(let l=0;l<count;l++){
     const i=head++%n,wet=c.surface==='Water',dust=/sand|Gravel|Mud|Rock/.test(c.surface)
     Object.assign(state[i],{life:.75+rand()*.4,x:x+rand()*.3,y,z:z+rand()*.3,vx:c.wind.x*.24+rand()*1.5,vy:Math.random()*(wet?4:1.7),vz:c.wind.z*.24+rand()*1.5,fade:wet?2.6:.9})
     color.setXYZ(i,...(dust?[.86,.68,.49]:[.96,.97,1]))
    }
   }
   last.set(c,pts)
  }
  for(const a of [position,alpha,color,trail])a.needsUpdate=true
 },dispose(){scene.remove(lines,dots);geo.dispose();track.dispose();dots.material.dispose();lines.material.dispose()}}
}

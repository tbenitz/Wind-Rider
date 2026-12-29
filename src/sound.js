// Filtered wind beds, suspension impulses, rig harmonics and granular road noise.
let ctx,out,layers=[],lastHit=0,peak=0,nextGust=0
export function sound(){
 if(ctx){if(ctx.state==='suspended')ctx.resume();return}
 try{
  ctx=new AudioContext()
  const buffer=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate),d=buffer.getChannelData(0)
  for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
  out=ctx.createGain()
  out.gain.value=0
  out.connect(ctx.destination)
  for(const [type,q] of [['lowpass',.7],['bandpass',2],['bandpass',.8],['highpass',.7],['bandpass',12],['bandpass',1],['lowpass',.7],['bandpass',20]]){
   const n=ctx.createBufferSource(),g=ctx.createGain(),f=ctx.createBiquadFilter()
   n.buffer=buffer;n.loop=true;f.type=type;f.Q.value=q;g.gain.value=0
   n.connect(f).connect(g).connect(out);n.start(0,Math.random()*3)
   layers.push([f.frequency,g.gain])
  }
 }catch{}
}
export function chime(hz,d=.12,v=.11){
 if(!ctx)return
 const osc=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime
 osc.frequency.value=hz
 g.gain.value=v;g.gain.exponentialRampToValueAtTime(.0001,t+d)
 osc.connect(g).connect(out);osc.start();osc.stop(t+d)
}
export function mix(c,s,volume){
 if(!ctx||!out)return
 const t=ctx.currentTime
 out.gain.setTargetAtTime(volume/100,t,.07)
 if(!volume||!c)return
 const a=c.apparent.speed,w=Math.min(1,a/40),v=c.grounded?Math.min(c.speed/39,1):0,ice=c.surface==='Ice',water=c.surface==='Water',sand=c.surface.includes('sand'),rain=/Rain|Thunder/.test(s.weather)
 const set=(i,f,g,r=.09)=>{const [freq,gain]=layers[i];freq.setTargetAtTime(Math.min(f,19000),t,r);gain.setTargetAtTime(Math.max(0,g),t,r)}
 set(0,170+240*w,.08+.47*w)
 set(1,360+400*w+25*Math.sin(t*3),w*.17)
 set(2,ice?1600:water?880:175,v*(water?.2:.095)*(1+.28*Math.sin(c.spin*2)))
 set(3,sand?4600:6400,(sand?.044:water?.035:.004)*v+Math.min(.045,Math.abs(c.slip)*.006)+(rain?.022:0))
 set(4,ice?2900:820,Math.min(1,Math.abs(c.slip)/4)*v*.22)
 set(5,270+950*c.tension,c.flutter*(.1+Math.abs(Math.sin(t*27))*.22),.015)
 set(7,680+760*c.tension+40*c.load,w*c.load*.08)
 peak*=.72
 if(c.impact>1&&t>lastHit+.32){peak=Math.min(1.3,c.impact*.13);lastHit=t;chime(92,.18,peak*.09)}
 if(t>nextGust&&s.weather==='Thunderstorm'){peak=1.6;nextGust=t+4+Math.random()*9}
 set(6,110+80*peak,peak,.045)
}

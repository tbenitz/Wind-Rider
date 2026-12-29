import {FinishPass} from "./post.js"
import * as T from '../vendor/three.module.min.js'
import {createCar,windAt,defaults} from './sim.js'
import {createVehicle} from './vehicle.js'
import {createLandscape} from './landscape.js'
import {clamp,wrap} from './rules.js'
import {makeCourseArt,makeTrails} from './course.js'

const {sin,cos,PI}=Math
export const cameras=['Chase','Cockpit','Wheel','Mast','Side','Drone','Orbit']
export class View {
 constructor(canvas,p){
  this.p=p;this.canvas=canvas
  this.post=new FinishPass(canvas)
  const renderer=this.renderer=new T.WebGLRenderer({canvas,antialias:p.quality!==0,powerPreference:'high-performance',alpha:false})
  const gl=renderer.getContext(),dbg=gl.getExtension('WEBGL_debug_renderer_info')
  this.software=!!(dbg&&/SwiftShader|llvmpipe/i.test(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)))
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1
  renderer.shadowMap.type=T.PCFShadowMap
  this.scene=new T.Scene()
  this.camera=new T.PerspectiveCamera(48,1,.065,2400)
  this.aim=new T.Vector3();this.pos=new T.Vector3()
  this.cam=0;this.clock=0;this.models=[]
  this.resize=()=>{
   this.w=innerWidth;this.h=innerHeight
   const q=this.p.quality
   this.maxRatio=Math.min(devicePixelRatio,[.8,1,1.4,2][q],Math.sqrt([660000,1350000,2140000,3400000][q]/(this.w*this.h)))
   if(this.software&&this.p.scale&&this.preview===false)this.maxRatio=Math.min(this.maxRatio,Math.sqrt(365000/(this.w*this.h)))
   this.ratio=this.maxRatio
   renderer.setPixelRatio(this.ratio);renderer.setSize(this.w,this.h,false)
   this.camera.aspect=this.w/this.h
  }
  addEventListener('resize',this.resize);this.resize()
  let pointer=null
  canvas.onpointerdown=e=>{if(this.garage||this.cam===6){canvas.setPointerCapture(e.pointerId);pointer=[e.clientX,e.clientY]}}
  canvas.onpointerup=canvas.onpointercancel=()=>pointer=null
  canvas.onpointermove=e=>{
   if(!pointer)return
   this.angle-=(e.clientX-pointer[0])*.009;this.tilt=clamp(this.tilt+(e.clientY-pointer[1])*.005,-.1,1.4)
   pointer=[e.clientX,e.clientY]
  }
  canvas.onwheel=e=>{if(this.garage||this.cam===6)this.zoom=clamp(this.zoom*Math.exp(e.deltaY*.001),.25,5)}
  this.arrows=[0xddff40,0x55caff].map(color=>{
   const a=new T.ArrowHelper(new T.Vector3(1,0,0),new T.Vector3(),6,color,1,.45)
   this.scene.add(a);a.visible=false;return a
  })
 }
 clear(){
  this.models.forEach(m=>m.dispose());this.models=[]
  this.art?.dispose();this.trails?.dispose();this.art=this.trails=null
  this.world?.dispose();this.world=null
  this.arrows.forEach(a=>a.visible=false)
  this.resetCam()
 }
 resetCam(){
  this.angle=0;this.tilt=.26;this.zoom=1;this.snap=true
 }
 environment(s){
  this.clear();this.s=s
  this.renderer.shadowMap.enabled=this.p.quality>0
  this.resize()
  this.frameTime=0;this.frames=0
  return this.world=createLandscape(this.scene,this.renderer,s,this.p.quality,windAt)
 }
 showroom(config,garage=false){
  if(!this.preview||this.q!==this.p.quality){
   this.preview=true
   this.environment({...defaults,time:16.2,vegetation:this.p.vegetation})
   this.q=this.p.quality
  }else{this.models.forEach(m=>m.dispose());this.models=[]}
  if(!garage||!this.garage)this.resetCam()
  this.cam=0;this.preview=true;this.garage=garage
  const c=createCar(config,this.s,0,0,-2.52)
  c.load=.79;c.trim=-.68;c.side=-550;c.flutter=.06
  this.cars=[c];this.mount()
 }
 mount(){
  this.models=this.cars.map((c,i)=>{
   const m=createVehicle(c.config,c.spec,i,i>0)
   this.scene.add(m.root);return m
  })
 }
 race(r){
  this.preview=false;this.garage=false;this.cam=0;this.resize();this.r=r
  this.cars=r.cars;this.mount()
  this.art=makeCourseArt(this.scene,r)
  if(!r.replay)this.trails=makeTrails(this.scene,this.p.quality,this.world)
 }
 render(dt,t,running,vectors){
  this.clock+=dt
  const {camera:cam,world,cars,aim,pos,w,h}=this
  const c=cars[0],aspect=w/h,portrait=aspect<1
  let off=0,vert=0,fov=44
  c.cockpit=false
  if(this.preview){
   t=this.clock
   const m=c.spec.mast,span=Math.max(5.45,m+(c.config.sail===17?1.85:0)),z=this.zoom*span*1.53
   c.load=.76+.09*sin(t*1.4);c.trim=-.68+.028*sin(t*.94);c.flutter=.05+.06*sin(t*.74)**2
   c.h=-2.52+.035*sin(t*.17)
   if(this.garage){
    pos.set(z*sin(this.angle)*cos(this.tilt),1+z*sin(this.tilt),z*cos(this.angle)*cos(this.tilt))
    off=portrait?0:.191;vert=portrait?-.28:-.021
    fov=portrait?82:49
   }else{
    pos.set(0,1.87+.12*sin(t*.2),z*(portrait?1.36:1));off=portrait?.195:aspect<1.5?.137:.17
    vert=portrait?-.09:-.008
    fov=portrait?54:46
   }
   aim.set(0,span*.465,0)
   cam.position.copy(pos);cam.lookAt(aim)
  }else{
   const a=this.cam
   if(this.snap){this.follow=c.h;this.side=c.trim<0?1:-1}
   this.follow+=wrap(c.h-this.follow)*(1-Math.exp(-dt*9))
   const d=a===0?this.follow:c.h,dx=sin(d),dz=-cos(d),height=c.spec.mast
   const place=(v,s,y,l)=>v.set(c.x+dx*l-dz*s,c.y+y,c.z+dz*l+dx*s)
   fov=55+Math.min(c.speed*.27,14)
   switch(a){
    case 0:{
     const dist=clamp(height*1.6,8.6,12.3)
     const targetSide=c.trim>.06?-1:c.trim<-.06?1:(this.side??-1)
     this.side=this.snap?targetSide:this.side+(targetSide-this.side)*(1-Math.exp(-dt*1.3))
     place(pos,3.12*this.side,3.32+Math.min(1,Math.abs(c.yawRate)*.85),-dist)
     place(aim,1.86*this.side,1.99+c.pitch*3,5.4);break
    }
    case 1:c.cockpit=true;place(pos,.24,1.04-c.compression,-.14);place(aim,.58,1.04+12*c.pitch,12);fov=79;break
    case 2:place(pos,-c.spec.track*.5-.36,c.spec.wheel+.1,-2.1);place(aim,-.74,.63,8);fov=75;break
    case 3:place(pos,0,height+.68,-1.65);place(aim,0,.08,3.73);fov=73;break
    case 4:place(pos,10,1.65,2.2);place(aim,0,2,1.2);fov=43;break
    case 5:place(pos,11*sin(t*.22),19,-22);place(aim,0,.65,6);break
    case 6:{
     const z=10*this.zoom
     place(pos,z*sin(this.angle)*cos(this.tilt),1.7+z*sin(this.tilt),-z*cos(this.angle)*cos(this.tilt))
     place(aim,0,2,0);break
    }
   }
   pos.y=Math.max(pos.y,world.height(pos.x,pos.z)+.24)
   cam.position.copy(pos);cam.lookAt(aim)
   if(a===1)cam.rotateZ(-c.roll*.55)
   this.snap=false
   this.art.update(c,t)
   if(running)this.trails?.update(cars,dt)
   this.arrows.forEach((a,i)=>{
    const v=i?c.apparent:c.wind
    a.visible=!!vectors&&v.speed>.1
    if(!a.visible)return
    a.position.set(c.x,c.y+1.5+i*.5,c.z)
    a.setDirection(new T.Vector3(v.x,0,v.z).normalize());a.setLength(clamp(v.speed*.23,1,10),.68,.34)
   })
   if(this.p.scale&&running){
    this.frameTime+=dt;this.frames++
    if(this.frameTime>2){
     const fps=this.frames/this.frameTime
     const next=clamp(this.ratio*(fps<27?.87:fps>48?1.06:1),this.maxRatio*.63,this.maxRatio)
     if(Math.abs(next-this.ratio)>.02){this.ratio=next;this.renderer.setPixelRatio(next)}
     this.frameTime=0;this.frames=0
    }
   }
  }
  cam.fov=fov;cam.setViewOffset(w,h,-w*off,-h*vert,w,h)
  for(let i=0;i<cars.length;i++){
   const m=this.models[i],v=cars[i]
   m.root.visible=!i||(!v.finish&&Math.hypot(c.x-v.x,c.z-v.z)<390)
   if(m.root.visible)m.update(v,t,dt)
  }
  world.update(cam,c,t,dt)
  if(!this.preview&&running){
   const gate=this.r.gates[c.gate],n=document.getElementById('needle')
   if(gate&&n&&this.cam<4){
    cam.updateMatrixWorld()
    const pt=new T.Vector3(gate.x,world.height(gate.x,gate.z)+10,gate.z).project(cam)
    if(pt.z<1&&pt.z>0)n.style.left=clamp(50+pt.x*50,8,92)+'%'
   }
  }
  this.renderer.render(this.scene,cam)
  this.post.paint(this.p.quality>=2,c.speed,c.yawRate,this.preview)
 }
 capture(){
  this.renderer.render(this.scene,this.camera)
  this.canvas.toBlob(b=>download(b,'Wind-Rider.png'))
 }
}
export function download(b,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}

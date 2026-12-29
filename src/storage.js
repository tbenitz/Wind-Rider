import { createCar } from './sim.js'
import { clamp,wrap } from './rules.js'
let db,dir,queue=Promise.resolve(),warn=console.warn
export async function connect(onError){
 warn=onError
 try{
  db=await new Promise((resolve,reject)=>{
   const q=indexedDB.open('WindRider.Salt',1)
   q.onupgradeneeded=()=>q.result.createObjectStore('saves')
   q.onsuccess=()=>resolve(q.result)
   q.onerror=()=>reject(q.error)
  })
 }catch{warn('Browser storage unavailable · session only')}
 try{dir=await (await navigator.storage.getDirectory()).getDirectoryHandle('WindRider',{create:true})}catch{}
}
async function data(key,value){
 if(!db)return
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('saves',value?'readwrite':'readonly'),s=tx.objectStore('saves')
  const req=value?s.put(value,key):s.get(key)
  tx.oncomplete=()=>resolve(req.result)
  tx.onabort=()=>reject(tx.error)
 })
}
export const loadProfile=()=>data('profile').catch(()=>null)
export const saveProfile=p=>data('profile',p).catch(()=>warn('Profile could not be saved'))
const fields='x y z h vx vz vy speed roll pitch steer trim load flutter exposure compression lean spin tension dirt health risk gate score grounded tipped lift drag side slip heel yawRate'.split(' ')
const stride=fields.length+4
export function recorder(r){
 return {s:{...r.s},configs:r.cars.map(c=>c.config),gates:r.gates.map(g=>({...g})),mode:r.mode,frames:[],last:-1}
}
export function sample(log,r){
 if(r.time-log.last<.049)return
 log.last=r.time
 const f=new Float32Array(r.cars.length*stride+3)
 let i=0
 f[i++]=r.time;f[i++]=r.gates[0]?.x||0;f[i++]=r.gates[0]?.z||0
 for(const c of r.cars){
  for(const k of fields)f[i++]=c[k]||0
  f[i++]=c.wind.x;f[i++]=c.wind.z;f[i++]=c.apparent.x;f[i++]=c.apparent.z
 }
 log.frames.push(f)
 if(log.frames.length>12000)log.frames.splice(0,400)
}
export function saveReplay(log){
 if(log.frames.length<2)return
 const {frames,...meta}=log
 const buffer=new Float32Array(frames.length*frames[0].length)
 frames.forEach((f,i)=>buffer.set(f,i*f.length))
 queue=queue.then(async()=>{
  if(dir&&db)try{
   const filename='track-'+Date.now()+'.bin'
   const out=await (await dir.getFileHandle(filename,{create:true})).createWritable()
   await out.write(buffer);await out.close()
   const prev=await data('replay')
   await data('replay',{...meta,filename})
   if(prev?.filename)await dir.removeEntry(prev.filename).catch(()=>{})
   return
  }catch{}
  await data('replay',{...meta,buffer})
 }).catch(()=>warn('Replay could not be saved'))
}
export async function loadReplay(){
 try{
  await queue
  const meta=await data('replay')
  if(!meta)return
  let {buffer,filename,...log}=meta
  if(filename)buffer=new Float32Array(await (await (await dir.getFileHandle(filename)).getFile()).arrayBuffer())
  const width=log.configs.length*stride+3
  log.frames=[]
  for(let i=0;i<buffer.length;i+=width)log.frames.push(buffer.subarray(i,i+width))
  return log
 }catch{return null}
}
export function playback(log,world){
 return {mode:log.mode,replay:true,s:log.s,world,gates:log.gates.map(g=>({...g})),cars:log.configs.map(c=>createCar(c,log.s)),time:0}
}
export function seek(log,r,index){
 index=clamp(index,0,log.frames.length-1)
 const a=log.frames[Math.floor(index)],b=log.frames[Math.ceil(index)],t=index%1
 const val=(i,angle=false)=>a[i]+(angle?wrap(b[i]-a[i]):b[i]-a[i])*t
 r.time=val(0)
 if(r.mode===5){r.gates[0].x=val(1);r.gates[0].z=val(2)}
 let i=3
 for(const c of r.cars){
  for(const k of fields)c[k]=val(i++,k==='h')
  for(const key of ['wind','apparent']){
   const x=val(i++),z=val(i++)
   c[key]={x,z,speed:Math.hypot(x,z)}
  }
  c.gate=Math.round(c.gate)
 }
}
export function drawReplay(log,canvas,index){
 const ctx=canvas.getContext('2d'),{width:w,height:h}=canvas,F=log.frames
 ctx.clearRect(0,0,w,h)
 const range=k=>{let lo=Infinity,hi=-Infinity;for(const f of F){lo=Math.min(lo,f[k]);hi=Math.max(hi,f[k])}return [lo,hi]}
 const [x,X]=range(3),[z,Z]=range(5),[,S]=range(10),scale=(h-20)/Math.max(X-x,Z-z,1)
 const p=F[Math.floor(index)]
 ctx.lineWidth=2.5
 for(let route of [true,false]){
  ctx.strokeStyle=route?'#6ad6ff':'#dcff40'
  const point=(f,i)=>route?[h*.55+(f[3]-(X+x)/2)*scale,h*.5+(f[5]-(Z+z)/2)*scale]:[h*1.25+i*(w-h*1.3)/F.length,h-8-f[10]*(h-16)/Math.max(S,1)]
  ctx.beginPath()
  for(let i=0;i<F.length;i+=Math.max(1,Math.floor(F.length/w)))ctx.lineTo(...point(F[i],i))
  ctx.stroke()
  ctx.fillStyle='white';ctx.beginPath();ctx.arc(...point(p,index),5,0,7);ctx.fill()
 }
}

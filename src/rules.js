import {baseConfig, defaults, createCar, step, ai, vehicles, windAt} from './sim.js'

export const regions=[
 ['Infinite Salt Flats',14,78,.18,'Clear',16,'Salt'],
 ['Coastal Velocity',15,102,.27,'Clear',17.5,'Packed sand'],
 ['Dune Kingdom',18,73,.25,'Clear',8,'Loose sand'],
 ['Frozen Express',13,87,.16,'Clear',10,'Ice'],
 ['Alpine Wind Corridor',17,66,.27,'Fog',8.5,'Grass'],
 ['Canyon Accelerator',17,100,.28,'Clear',16.5,'Gravel'],
 ['Forgotten Airfield',12,80,.23,'Overcast',15,'Asphalt'],
 ['Windmill Country',16,71,.28,'Clear',9,'Grass'],
 ['Urban Wind Tunnel',17,100,.24,'Clear',16,'Asphalt'],
 ['Volcanic Wasteland',20,110,.3,'Overcast',18,'Rock'],
 ['Tidal Frontier',17,75,.24,'Clear',17,'Water'],
 ['Storm Chaser',21,78,.46,'Thunderstorm',16,'Mud']
]
export const modes=[
 ['Grand Prix','Race the fleet through eight gates. Follow the yellow markers.',0,0],
 ['Maximum Velocity','Hold the fastest five-second average in a 90-second speed run.',0,0],
 ['Wind Maze','Find a path between shelters and pass every gate in order.',8,1],
 ['Expedition','Cover three 2 km legs in neighboring regions. Gear changes at each stop.',1,0],
 ['Ice Championship','Race a three-heat series on ice. Points carry over between heats.',3,1],
 ['Capture the Wind','Chase the drifting ring. Score one point per second inside. First to 25 wins.',7,1],
 ['Storm Challenge','Beat the 180-second clock. Ease the sail in heavy gusts.',11,2],
 ['Slalom','Weave between the narrow flags. Every gate counts.',6,0],
 ['Cargo Sailing','Deliver 115 kg of freight with at least 50% hull integrity.',10,1],
 ['Stunt Trials','Score 500 points in 120 seconds. Hit ramps, drift and balance on two wheels.',2,0],
 ['Sandbox','All parts and regions available. Tune the air, weather and ground or build a course.',0,0],
 ['Proving Ground','Compare two rigs on the same straight with identical wind for 30 seconds.',0,0],
 ['Free Sail','Explore a continuous seeded landscape in any direction. End your run from pause.',0,0]
]
export const names=['You','Skye','Roux','Nico','Aya','Reid','Sol','Kim']
export const paints=['#ff4d14','#07b6cd','#f1cb16','#e5ecf0','#222f42','#ce2154','#6c51f7','#80d151']
export const diff=['Casual','Arcade','Realistic','Expert'], qualities=['Low','Medium','High','Ultra']
export const keyLabels={go:'Sail assist',brake:'Brake',left:'Steer left',right:'Steer right',ease:'Trim left',sheet:'Trim right',boost:'Optimize trim',reef:'Reef sail',hand:'Emergency brake',recover:'Recover',reset:'Back to gate',cam:'Camera',auto:'Auto trim',map:'Wind map',stats:'Telemetry',leanL:'Lean left',leanR:'Lean right',up:'Tighten',down:'Loosen',pause:'Pause'}
export const binds={go:'KeyW',brake:'KeyS',left:'KeyA',right:'KeyD',ease:'KeyQ',sheet:'KeyE',boost:'ShiftLeft',reef:'ControlLeft',hand:'Space',recover:'KeyF',reset:'KeyR',cam:'KeyC',auto:'KeyV',map:'KeyM',stats:'KeyT',leanL:'KeyZ',leanR:'KeyX',up:'ArrowUp',down:'ArrowDown',pause:'Escape'}
export const fresh=()=>({xp:0,gear:{...baseConfig,paint:paints[0]},tunes:{},difficulty:0,quality:1,scale:true,volume:55,compass:true,detail:1,vegetation:true,aux:true,keys:{...binds},seed:41,lab:{...defaults,region:0,wind:14,dir:78,gust:.2,turb:.15,weather:'Clear',time:16,surface:'Auto'},presets:[],records:{best:{},speeds:{},vehicle:{},series:{},runs:0},course:[],heat:0,points:Array(5).fill(0)})
export function setup(p,mode,region){
 const [,wind,dir,gust,weather,time]=regions[region]
 const s={...defaults,wind,dir,gust,weather,time,turb:gust*.63,assist:[1,.75,.25,0][p.difficulty],cargo:mode===8?115:0}
 if(mode===10)Object.assign(s,p.lab)
 if(mode===11)Object.assign(s,{wind:p.lab.wind,dir:p.lab.dir,gust:p.lab.gust,assist:1})
 return {...s,region,seed:p.seed,difficulty:p.difficulty,detail:p.detail,vegetation:p.vegetation,aux:p.aux}
}
export const preset=(i)=>({...baseConfig,vehicle:i,sail:vehicles[i].sail,tires:vehicles[i].tires,paint:paints[i%8]})
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export const bearing=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z)
export function clock(s){
 if(!Number.isFinite(s))return '—'
 const n=Math.floor(s*100)
 return Math.floor(n/6000)+':'+String(Math.floor(n/100)%60).padStart(2,'0')+'.'+String(n%100).padStart(2,'0')
}
export function makeCourse(mode,s,world,p){
 if(mode===10)return p.course.map(c=>{
  let x=c.x
  for(let i=0;i<22&&world.clear&&!world.clear(x,c.z,13);i++)x*=.87
  return {...c,x,r:19}
 })
 if([1,3,11,12].includes(mode))return []
 if(mode===5)return [{x:0,z:-120,r:48}]
 let xs=[0,38,82,26,-55,-92,-28,12],gap=215,r=26
 if(mode===2){xs=[0,75,-32,-110,-18,94,145,22,-44,0];gap=160;r=20}
 if(mode===4){xs=[0,-28,-48,-2,38,2,0].map(x=>x*[1,-1,1.35][p.heat]);gap=230;r=34}
 if(mode===7){xs=[0,26,-22,28,-21,24,-26,22,-14,0];gap=131;r=12}
 if(mode===9){xs=[0,0,0,0,0,0,0,0,0,0];gap=150;r=10}
 if(mode===8){xs=[0,20,57,85,22,0,-20];r=32}
 if(s.region===8||s.region===5)xs=xs.map(x=>x*.48)
 return xs.map((x,i)=>{
  const z=-(i+1)*gap
  for(let j=0;j<24 && (world.clear?!world.clear(x,z,Math.min(r,18)):world.obstacles.some(o=>distance(o,{x,z})<o.r+Math.min(r,18)));j++) x*=.75
  return {x,z,r}
 })
}
export function makeRun(p,mode,s,world,gear,comparison,leg=0){
 const gates=makeCourse(mode,s,world,p),cars=[],results=[]
 const count=mode===11?2:mode===0||mode===4||mode===5?5:1
 for(let i=0;i<count;i++){
  let config={...gear}
  if(i&&mode!==11){
   const v=mode===4?3:[0,0,1,7,0][i]
   config={...preset(v),paint:paints[i]}
   if(s.region===3)config.tires='Runners'
  }else if(i)config.sail=comparison
  const x=[0,-8,8,-16,16][i],car=createCar(config,s,x,0,0)
  if(i||mode===11)car.auto=true
  Object.assign(car,{x,y:world.height(x,0),z:0,gate:0,score:0,dirt:0,spin:0,travel:0,bot:(i-1+2*p.heat+s.region)%7})
  cars.push(car)
 }
 // Use the same rising deck as the mesh. Continue the slope beyond its lip for
 // the front-axle grade sample, then release the vehicle into ballistic flight.
 const deck=mode===9?Object.create(world):null
 if(deck)deck.height=(x,z)=>{
  const g=gates[cars[0].gate],ground=world.height(x,z)
  if(!g||Math.abs(x-g.x)>g.r||z>g.z+10||z<g.z-4)return ground
  return ground+.2*(10-z+g.z)
 }
 return {mode,cars,s,world,deck,gates,results,leg,time:0,penalty:0,peak:0,drift:0,bestDrift:0,jump:0,dist:0,eff:0,air:0,two:0,held:0,history:[],recovery:0,oldGate:0,remaining:[,90,,,,,180,,,120,,30][mode],done:false}
}
export function order(run){
 const next=c=>run.gates[c.gate]
 return [...run.cars].sort((a,b)=>run.mode===5?b.score-a.score:
  (a.finish||1e6)-(b.finish||1e6)||b.gate-a.gate||(next(a)&&next(b)?distance(a,next(a))-distance(b,next(b)):b.travel-a.travel))
}
export function recover(run,reset){
 const c=run.cars[0],target=run.gates[c.gate]
 if(run.s.difficulty===3 && run.time<run.recovery)return false
 if(reset){
  const g=run.gates[c.gate-1]||{x:0,z:0}
  c.x=g.x;c.z=g.z
 }
 const h=target?bearing(c,target):c.h
 const neu=createCar(c.config,run.s,c.x,c.z,h)
 Object.assign(c,neu,{auto:c.auto,health:Math.max(30,c.health),y:run.world.height(c.x,c.z)})
 run.penalty+=run.s.difficulty>=2?5:2;run.recovery=run.time+12
 return true
}
function contacts(a,b){
 const d=distance(a,b),rad=(a.spec.track+b.spec.track)*.43+.4
 if(d>=rad||d<.001||Math.abs(a.y-b.y)>1)return
 const nx=(b.x-a.x)/d,nz=(b.z-a.z)/d,k=(rad-d)*.505
 a.x-=k*nx;a.z-=k*nz;b.x+=k*nx;b.z+=k*nz
 const v=(a.vx-b.vx)*nx+(a.vz-b.vz)*nz
 if(v<=0)return
 const f=1.22*v/(1/a.spec.mass+1/b.spec.mass)
 for(const [c,i] of [[a,-1],[b,1]]){
  c.vx+=i*nx*f/c.spec.mass;c.vz+=i*nz*f/c.spec.mass;c.impact=v
 }
}
function statistics(r,c,dt){
 const speed=c.speed
 r.peak=Math.max(r.peak,speed)
 r.dist+=speed*dt
 r.drift=c.grounded&&Math.abs(c.slip)>2&&speed>6?r.drift+dt:0
 r.bestDrift=Math.max(r.bestDrift,r.drift)
 const height=c.grounded?0:c.y-r.world.height(c.x,c.z)
 r.jump=Math.max(r.jump,height)
 if(!c.grounded){
  r.air+=dt
  r.maxHeight=Math.max(r.maxHeight||0,height)
 }else if(r.air>.1){
  if(!c.tipped&&r.mode===9)c.score+=Math.round(27*r.air+22*r.maxHeight+(Math.abs(c.roll)<.13?35:0))
  r.air=r.maxHeight=0
 }else r.air=0
 if(r.mode===9&&!c.tipped&&c.grounded){
  if(Math.abs(c.heel)>.16)c.score+=dt*40
  if(r.drift>.3)c.score+=dt*30
  if(speed>22)c.score+=dt*3
 }
 if(!r.history.length||r.time-r.history.at(-1).t>=.098){
  const his=r.history
  his.push({t:r.time,d:r.dist,ld:Math.abs(c.lift)/Math.max(1,c.drag)})
  if(his.length>51)his.shift()
  if(his.length===51){
   r.held=Math.max(r.held,(r.dist-his[0].d)/(r.time-his[0].t))
   r.eff=Math.max(r.eff,his.reduce((a,b)=>a+b.ld,0)/51)
  }
 }
}
export function tick(r,input,dt){
 const {s,world,gates,cars,mode}=r,c=cars[0]
 r.time+=dt
 if(mode===11)s.testWind=windAt(0,0,r.time,s,world)
 if(mode===5){
  const g=gates[0],w=windAt(g.x,g.z,r.time,s,world)
  g.x+=w.x*.25*dt;g.z+=(w.z*.35-3.4)*dt
  if(Math.floor(r.time/14)!==Math.floor((r.time-dt)/14)){g.z-=120;g.x*=.52}
 }
 for(let i=0;i<cars.length;i++){
  const a=cars[i],g=gates[a.gate]
  if(a.finish)continue
  let u=mode===11?{steer:0,go:false,brake:0,boost:true,trim:0,lean:0,tension:0}:i?ai(a,a.bot,g,cars,r.time,s,world):input
  step(a,u,dt,r.time,s,r.deck||world)
  a.dirt=clamp(a.dirt+a.speed*dt*(a.surface==='Mud'?.001:a.surface==='Water'?-.001:a.surface.includes('sand')?.00033:0),0,1)
  if(mode===11)continue
  for(let j=0;j<i;j++)if(!cars[j].finish)contacts(a,cars[j])
  if(!g)continue
  const d=distance(a,g)
  if(mode===5){
   if(d<=g.r)a.score+=dt
   if(a.score>=25)r.done=true
  }else if(mode===9){
   if(a.z<=g.z){
    if(Math.abs(a.x-g.x)<g.r&&a.speed>4&&a.grounded){a.vy=Math.max(a.vy,-a.vz*.2);a.grounded=false}
    a.gate++
   }
  }else if(d<=g.r){
   a.gate++
   if(a.gate>=gates.length){
    a.finish=r.time+(i?0:r.penalty)
    r.results.push(i)
    if(!i)r.done=true
   }
  }
 }
 statistics(r,c,dt)
 if(mode===3&&r.dist>=2000)r.done=true
 if(mode===9&&c.score>=500)r.done=true
 if(c.health<=0||mode===8&&c.health<50){r.failed='Vehicle damaged';r.done=true}
 if(r.remaining&&r.time+r.penalty>=r.remaining){
  if(mode===6||mode===9&&c.score<500)r.failed='Time expired'
  r.done=true
 }
}
export function bank(r,p,complete){
 if(r.banked)return
 r.banked=true
 const {s,mode,cars}=r,c=cars[0],rec=p.records,rank=order(r).indexOf(c)+1
 r.rank=rank
 if(mode===10||mode===11||r.time<1)return
 const stamp=mode+'-'+s.region+'-'+s.difficulty
 const success=complete&&!r.failed
 const timed=[0,2,4,6,7,8].includes(mode)
 rec.runs++
 if(success&&timed)rec.best[stamp]=Math.min(rec.best[stamp]||Infinity,r.time+r.penalty)
 if(success)rec.hardest=Math.max(rec.hardest??-1,s.difficulty)
 if(success&&mode===4){
  order(r).forEach((a,i)=>p.points[cars.indexOf(a)]+=[10,7,5,3,1][i])
  r.standings=p.points.slice()
  if(++p.heat===3){rec.series={points:r.standings};p.heat=0;p.points.fill(0)}
 }
 const speedKey=Math.round(s.wind)+' m/s · '+s.weather
 rec.speeds[speedKey]=Math.max(rec.speeds[speedKey]||0,r.peak)
 rec.vehicle[c.config.vehicle]=Math.max(rec.vehicle[c.config.vehicle]||0,r.peak)
 const perf={peak:r.peak,average:r.dist/r.time,distance:r.dist,eff:r.eff,jump:r.jump,drift:r.bestDrift,held:r.held}
 for(const [k,v] of Object.entries(perf))if(v>(rec[k]||0)){
  rec[k]=v
  if(k==='held')rec.speedRun={gear:c.config,region:s.region,wind:s.wind,weather:s.weather,average:r.dist/r.time,distance:r.dist,peak:r.peak}
 }
 r.xp=Math.floor(Math.min(85,r.dist/16)+(success?100+(cars.length>1&&rank===1?50:0):0))
 p.xp+=r.xp
}

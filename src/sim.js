// WIND RIDER   |   SI units throughout, heading clockwise from north (-z).
// All craft, including AI competitors, use this integrator and wind sampler.
const {sin,cos,atan2,abs,max,min,exp,hypot,sign,PI}=Math
const D=PI/180, clamp=(v,l,h)=>max(l,min(h,v)), sat=v=>clamp(v,0,1)
const wrap=a=>a-2*PI*Math.floor((a+PI)/(2*PI))
const damp=(x,y,r,dt)=>x+(y-x)*(1-exp(-dt*r))
const approach=(x,y,s)=>x+clamp(y-x,-s,s)

export const tires=['Road','Slick','Balloon','Studded','Runners','Paddle','Trail']
export const baseConfig={
  vehicle:0,sail:0,tires:'Road',paint:'#fb4b1a',lights:false,mast:1,mount:0,
  wheel:1,base:1,track:1,suspension:1,steering:1,brakes:1,panels:1,
  ballast:0,stabilizers:0,camber:1
}
export const defaults={
  region:0,seed:41,wind:14,dir:78,gust:.2,turb:.15,rho:1.225,gravity:9.81,lift:1,drag:1,
  grip:1,resistance:1,mass:1,damage:1,assist:1,surface:'Auto',weather:'Clear',time:16,
  difficulty:0,detail:1,cargo:0,aux:true
}
// Chassis mass includes the pilot, excludes the rig and optional equipment.
export const vehicles=[
  // name, description, rig, tires, kg, wheel count, track, wheelbase, wheel radius, CdA, agility
  ['Breeze','Light three-wheeler with forgiving steering.',0,0,133,3,2.80,2.70,.36,.31,1],
  ['Velocity','Long, narrow body for low drag at speed.',3,1,142,3,2.65,3.35,.34,.205,.89],
  ['Sandstorm','Balloon tires float over deep sand.',1,2,166,4,2.95,2.85,.45,.45,1.03],
  ['Glacier','Steel runners carve clean arcs on ice.',5,4,126,3,3.22,3.15,.29,.245,.89],
  ['Windblade','Wide carbon racer for fast reaches.',15,1,131,3,3.37,3.32,.38,.19,.91],
  ['Nomad','Heavy expedition chassis with long travel.',16,6,235,4,2.98,3.42,.465,.485,.86],
  ['Tempest','Low, planted storm rig for high winds.',2,6,197,4,3.46,2.94,.38,.345,.96],
  ['Kestrel','Short wheelbase for tight city gates.',13,0,121,3,2.32,2.29,.31,.278,1.23],
  ['Apex','Long-wheelbase speed record specialist.',10,1,163,3,3.49,4.25,.39,.149,.74],
  ['Switchback','Mountain suspension and high clearance.',7,6,153,4,2.7,2.57,.44,.37,1.13],
  ['Skipper','Amphibious hull with paddling tires.',11,5,177,4,3.09,3.1,.42,.398,.95],
  ['Parallax','Experimental racer with a hybrid wing.',19,1,158,4,3.18,3.43,.35,.218,.93],
  ['Stratus','Kite buggy with a low tow point.',17,2,119,3,2.52,2.43,.415,.344,1.13],
  ['Gemini','Long twin-mast chassis for light winds.',6,0,201,4,3.31,3.79,.405,.398,.86],
  ['Mistral','Stable long-distance touring chassis.',9,0,171,3,3.02,3.28,.39,.29,.94]
].map(([name,desc,sail,t,mass,wheels,track,base,wheel,cda,agility])=>({name,desc,sail,tires:tires[t],mass,wheels,track,base,wheel,cda,agility}))

export const sails=[
  // name, description, area, mast, kg, lift at stall, profile drag, induced drag, stall angle, center of effort fraction
  ['Triangular','Balanced cloth rig for learning to reach.',6.3,5.50,14,1.16,.018,.055,17,.385],
  ['High area','Extra thrust in light airs. Reef early.',8.6,6.15,19,1.23,.024,.071,18,.419],
  ['Storm','Reduced area and lower overturning force.',3.95,4.30,16,1.08,.019,.066,21,.375],
  ['Racing','Efficient close-hauled profile.',6.5,5.80,13,1.24,.012,.043,15,.425],
  ['Flexible','Soft fabric with a wide stall margin.',6.45,5.31,11,1.06,.023,.077,24,.387],
  ['Rigid wing','Precise foil with low induced drag.',5.28,5.06,20,1.37,.011,.036,14,.48],
  ['Twin sail','Two panels for stronger light-air drive.',8.1,5.12,24,1.31,.023,.068,19,.399],
  ['Short mast','Low center of effort for uneven ground.',5.6,4.29,12,1.12,.023,.079,18,.375],
  ['Tall mast','High aspect sail reaching faster air.',7.2,6.82,18,1.25,.014,.039,15,.447],
  ['Variable camber','Strong response to camber and tension.',6.63,5.64,15,1.28,.016,.05,18,.405],
  ['Multi-element','Slotted foil delays flow separation.',6.1,5.78,25,1.61,.014,.039,21,.465],
  ['Reefable','Deep reef shortens the loaded span.',7.25,5.71,17,1.21,.02,.061,19,.39],
  ['Spinnaker','Full belly for downwind sections.',9.7,5.9,15,1.01,.05,.105,24,.448],
  ['Urban','Compact rig for narrow corridors.',4.69,4.15,10,1.14,.018,.069,18,.421],
  ['Rotating wing','Rapid trim during fast tacks.',5.46,5.46,22,1.29,.013,.041,16,.447],
  ['Carbon wing','Low mass and an efficient thin section.',5.81,5.95,10,1.41,.009,.032,15,.47],
  ['Industrial','Reinforced sail stands up to impacts.',7.34,5.57,27,1.17,.029,.068,20,.396],
  ['Traction kite','High flying canopy with a low tow point.',7.8,6.48,9,1.14,.031,.089,22,.08],
  ['Folding wing','Reduced span when reefed under load.',5.72,5.21,18,1.35,.014,.046,16,.47],
  ['Hybrid','Variable-camber cloth and foil combination.',7.04,5.81,20,1.49,.015,.042,19,.438]
].map(([name,desc,area,mast,mass,cl,cd,k,stall,ce])=>({name,desc,area,mast,mass,cl,cd,k,stall:stall*D,ce}))

export function spec(config=baseConfig,settings=defaults) {
  const c={...baseConfig,...config}, v=vehicles[c.vehicle], s=sails[c.sail]
  const mast=s.mast*c.mast, track=v.track*c.track, base=v.base*c.base
  const wheel=v.wheel*c.wheel, wheels=v.wheels
  const area=s.area*c.mast
  const extra=(track-v.track)*6+(base-v.base)*6+(wheel-v.wheel)*wheels*29+3*(c.panels-1)+
    4*(c.brakes-1)+4*(c.suspension-1)+c.stabilizers*12+(c.lights?1.7:0)+
    ([0,-1,4,3,-3,5,3][tires.indexOf(c.tires)]||0)
  const cargo=settings.cargo||0, rig=s.mass*c.mast
  const sprung=v.mass+extra, dry=sprung+rig+c.ballast+cargo
  const mass=max(35,dry*(settings.mass??1))
  const ce=c.sail===17?.73:.57+mast*s.ce
  const cg=(sprung*(wheel+.112)+rig*(c.sail===17?.72:ce*.89)+c.ballast*.19+cargo*.83)/dry
  const cda=v.cda*max(.65,1-.32*(c.panels-1))+.031*(track-v.track)+.16*(wheel-v.wheel)+.023*c.stabilizers+cargo*.00036
  const yawI=mass*(base*base*.14+track*track*.06)+rig*c.mount*c.mount
  const rollI=mass*(cg*cg+.18*track*track)+rig*ce*ce
  return {mass,area,cg,ce,track,base,wheel,mast,wheels,cargo,cda,yawI,rollI,agility:v.agility}
}

// Ground-layer flow. The dominant gust fronts move with the prevailing wind.
// Near obstacles, flow slows in the lee and sheds small alternating eddies.
export function windAt(x,z,t,s=defaults,world) {
  const a=s.dir*D, fx=sin(a), fz=-cos(a), seed=s.seed*.317
  const along=x*fx+z*fz, across=z*fx-x*fz
  const front=along-t*s.wind*.76, detail=s.detail, r=s.region
  const storm=s.weather==='Thunderstorm'||s.weather==='Blizzard'||s.weather==='Dust storm'
  let wake=0, terrain=1, shade=0, bend=0
  if(r===4||r===5||r===8) {
    const lane=1/(1+Math.pow(x/(r===8?43:108),2))
    terrain+=(r===5?.42:r===8?.28:.34)*lane
    bend-=sin(2*a)*.12*lane
  }
  if(r===1||r===10) {
    terrain+=.16/(1+Math.pow((x+44+sin(z*.014)*13)/110,2))
    bend+=.052*sin(z*.005+t*.075)
  }
  if(world&&world.height&&r!==0&&r!==3&&r!==6&&r!==8) {
    const y=world.height(x,z), rise=world.height(x-38*fx,z-38*fz)-y
    shade=clamp(rise*.055,0,.52)
    terrain+=clamp(-rise*.028,0,.22)
    if(detail>0) {
      const far=world.height(x-110*fx,z-110*fz)-y
      shade=max(shade,clamp(far*.015,0,.47))
      const valley=(world.height(x+fz*52,z-fx*52)+world.height(x-fz*52,z+fx*52)-2*y)
      terrain+=clamp(valley*.012,0,.21)
      wake+=shade*.64
    }
  }
  if(world?.obstacles) {
    const list=world.obstacles
    for(let i=0;i<list.length;i++) {
      const b=list[i], dx=x-b.x, dz=z-b.z
      if(abs(dx)>164||abs(dz)>164) continue
      const down=dx*fx+dz*fz, len=min(160,b.r*4+(b.height||b.r)*3.5+2)
      if(down<=0||down>=len) continue
      const cross=dz*fx-dx*fz, span=b.r*1.18+down*.23, edge=abs(cross)/span
      if(edge>=1.5) continue
      const strength=(1-down/len)*min(1,(b.height||b.r)*.19)
      shade=max(shade,strength*sat(1-edge*edge)*.84)
      const shear=strength*(1-abs(edge-.75)/.75)
      wake+=shear
      bend+=.18*shear*sign(cross)
    }
  }
  const swell=.52*sin(front*.022+seed+sin(across*.016))+.34*sin(.037*front-.023*across+seed*.7)
                  +.23*cos(.005*front+.041*across-t*.23)
  const gust=s.gust*(s.difficulty===1?1.32:1)*(storm?1.28:1)
  const turb=s.turb*(1+min(2,wake*2.1))*(storm?1.55:1)
  let ripple=sin(front*.091+across*.053+seed)
  if(detail>0) ripple+=.64*cos(across*.113-front*.141+seed+t*.72)
  if(detail>1) ripple+=.35*sin(z*.321+x*.203-t*3.1)
  const speed=max(0,s.wind*terrain*(1-shade)*clamp(1+gust*swell+turb*.22*ripple,.16,2.8))
  const shift=(r===11?.95:.37)*sin(t*.097+seed+along*.009)+.26*sin(t*.167+across*.016)
  const h=a+bend+gust*shift+turb*.34*(ripple+.47*cos(front*.16+across*.08+t*1.53))
  return {x:speed*sin(h),z:-speed*cos(h),speed,turb,shelter:shade}
}

export function createCar(config=baseConfig,s=defaults,x=0,z=0,h=0) {
  const c={...baseConfig,...config}
  const wind=windAt(x,z,0,s), beta=wrap(h-atan2(wind.x,-wind.z)+PI)
  return {
    config:c,spec:spec(c,s),x,z,h,y:0,vx:0,vz:0,vy:0,speed:0,yawRate:0,
    roll:0,heel:0,rollRate:0,pitch:0,steer:0,trim:sign(beta)*clamp(abs(beta)-sails[c.sail].stall,0,PI/2),
    load:0,flutter:0,exposure:1,compression:0,auto:s.difficulty<2,grounded:true,tipped:false,health:100,
    wind,apparent:{...wind},lift:0,drag:0,side:0,traction:0,risk:0,accel:0,optimal:0,slip:0,lean:0,
    tension:.68,surface:s.surface==='Auto'?'Salt':s.surface,impact:0,alpha:0,stalled:false,forward:0,
    auxiliary:0,travel:0,spin:0,gripUsed:0,wet:0,mud:0,droop:0
  }
}

// Polar model. A symmetric section has attached flow below the peak angle,
// then blends into a separated flat plate. Reversing the tack reverses lift.
// Coefficients are intentionally estimates, not wind-tunnel measurements.
const polar={cl:0,cd:0}
function section(alpha,rig,peak,stall,cd0,bag) {
  const a=abs(alpha), ratio=min(1,a/stall)
  let cl=peak*ratio*(1.66-.66*ratio)
  let cd=cd0+rig.k*cl*cl
  if(a>stall) {
    const k=sat((a-stall)/.47), mix=k*k*(3-2*k)
    const sn=sin(a)
    cl+=(.79*sin(2*a)-cl)*mix
    cd+=(cd0+bag*sn*sn-cd)*mix
  }
  polar.cl=sign(alpha)*cl
  polar.cd=cd
}

// The trimmer searches the polar for usable longitudinal thrust. A shorter
// lever arm, extra beam or pilot counterweight raises the allowable side load.
function aerodynamics(c,input,dt,s,forward,right,normal) {
  const q=c.spec, cfg=c.config, rig=sails[cfg.sail], w=c.wind
  const elev=cfg.sail===17?1.225:Math.pow(q.mast/5.5,.14)
  const wx=w.x*elev-c.vx, wz=w.z*elev-c.vz
  const app=hypot(wx,wz), wf=wx*forward-wz*right, wr=wx*right+wz*forward
  const beta=app>.001?atan2(wr,-wf):0, tack=beta<0?-1:1
  c.apparent.x=wx;c.apparent.z=wz;c.apparent.speed=app
  const ao=abs(beta), flowF=wf/max(.001,app), flowR=wr/max(.001,app)
  const camber=clamp(1+(cfg.camber-1)*([9,19].includes(cfg.sail)?1.3:.63)+(.68-c.tension)*.22,.5,1.75)
  const peak=rig.cl*(.6+.4*camber), stall=rig.stall*(.84+.16*camber)
  const cd0=rig.cd*(.43+.57*camber*camber+.26*abs(.76-c.tension))
  const bag=cfg.sail===12?2.03:1.43
  const reef=input.hand?.035:input.reef?(cfg.sail===11||cfg.sail===18?.19:.34):1
  const health=.57+.43*c.health*.01
  const dyn=.5*s.rho*app*app*q.area*health*max(.05,cos(c.heel))
  const arm=q.track*(q.wheels===3?.38:.455)+cfg.stabilizers*.21
  const limit=normal*max(.23,arm-c.lean*tack*.245)/q.ce
  const assist=(s.difficulty===0?1:s.difficulty===1?.82:s.difficulty===2?.28:.08)*s.assist
  const effort=sat(abs(c.steer)*(.5+c.speed*.86))
  const targetLoad=(input.boost?1.07:1)*(input.reef?.46:1)*(input.caution??1)
  const gustLoad=.82+.18*clamp(w.speed/max(4,s.wind),.65,1.4)
  const aim=min(limit*(.86+min(1,assist)*.12),.73*c.traction)*(1-.34*effort)*targetLoad*gustLoad
  let best=-Infinity, optimal=0
  const lower=max(0,ao-PI/2), upper=min(ao,PI/2)
  // Include both broad-reaching, stalled solutions and finely spaced close-haul angles.
  for(let j=0;j<18;j++) {
    const a=clamp(j<=12?stall*j/12:stall+(PI/2-stall)*(j-12)/5,lower,upper)
    section(a,rig,peak,stall,cd0,bag)
    const l=polar.cl*s.lift,d=polar.cd*s.drag
    const side=abs(l*(-flowF)+d*abs(flowR))*dyn
    const effective=min(reef,aim/max(.001,side))
    const score=(l*abs(flowR)+d*flowF)*effective-.002*(1-effective)
    if(score>best){best=score; optimal=tack*(ao-a)}
    if(a===upper) break
  }
  c.optimal=optimal
  if(input.trim) c.auto=false
  const auto=input.boost||c.auto||(!input.trim&&input.go&&s.difficulty<=1)
  if(auto) {
    const rate=(cfg.sail===14?5.5:cfg.sail===17?1.85:2.92)*(input.boost?1.42:1)
    const target=optimal+(input.bias||0)*tack
    c.trim=approach(c.trim,clamp(target,-PI/2,PI/2),dt*rate)
  } else c.trim=clamp(c.trim+(input.trim||0)*dt*1.18,-PI/2,PI/2)
  let alpha=wrap(beta-c.trim)
  if(alpha>PI/2) alpha-=PI
  else if(alpha< -PI/2) alpha+=PI
  section(alpha,rig,peak,stall,cd0,bag)
  const lift=dyn*polar.cl*s.lift, drag=dyn*polar.cd*s.drag
  const predicted=abs(-lift*flowF+drag*flowR)
  // Automatic sheeting spills excess pressure. Manual trim can exceed the
  // righting moment, causing wheel lift and, if sustained, capsize.
  const safe=auto?min(reef,aim/max(1,predicted)):reef
  c.exposure=damp(c.exposure,safe,safe<c.exposure?15:6,dt)
  const spill=min(c.exposure,(auto?aim*1.18:limit*(2.8+assist*.6))/max(1,predicted))
  const area=c.tipped?.025:spill
  c.alpha=alpha;c.stalled=abs(alpha)>stall*1.12
  c.lift=lift*area
  c.drag=drag*area
  c.side=-c.lift*flowF+c.drag*flowR
  c.forward=c.lift*flowR+c.drag*flowF
  c.load=damp(c.load,sat(hypot(c.lift,c.drag)/max(200,normal*.6)),11,dt)
  const luff=sat(1-abs(alpha)/.106)*(1-c.load*.74)
  c.flutter=damp(c.flutter,sat((luff+.38*sat((abs(alpha)-stall)/.28)+.21*w.turb+.3*(1-c.tension))*app/11),8,dt)
  return arm
}

// Rolling resistance, friction coefficient, high-speed terrain drag, roughness.
const ground={
  Salt:[.008,1.05,.004,.014], Asphalt:[.013,1.18,.006,.021],
  'Packed sand':[.039,.84,.061,.11], 'Loose sand':[.092,.63,.19,.26],
  Gravel:[.034,.71,.035,.22], Grass:[.046,.78,.066,.17],
  Ice:[.004,.19,.002,.009], Snow:[.05,.39,.074,.19],
  Mud:[.093,.54,.195,.24], Rock:[.051,.73,.057,.48], Water:[.056,.56,.38,.07]
}
function tireForces(c,s,normal,dt) {
  const k=c.config.tires, surface=c.surface, data=ground[surface]||ground.Salt
  let [roll,grip,extra,rough]=data
  const soft=surface==='Loose sand'||surface==='Packed sand'||surface==='Mud'||surface==='Snow'
  const icy=surface==='Snow'||surface==='Ice'
  const hard=surface==='Salt'||surface==='Asphalt'
  const wet=s.weather==='Rain'||s.weather==='Thunderstorm'
  c.wet=damp(c.wet,wet||surface==='Water'?1:0,wet?.07:surface==='Water'?2:.03,dt)
  c.mud=sat(c.mud+dt*(surface==='Mud'?.12:surface==='Water'?-.4:wet?-.02:soft?.005:0)*sat(c.speed*.2))
  if(k==='Slick'){roll*=hard?.76:1.27;grip*=hard?1.08:.79}
  if(k==='Balloon'){roll*=soft?.5:1.29;grip*=soft?1.45:.92;extra*=soft?.49:1.21}
  if(k==='Studded'){roll*=icy?.8:1.32;grip*=surface==='Ice'?3.65:icy?2.04:.92}
  if(k==='Runners'){roll*=icy?.47:2.05;grip*=surface==='Ice'?4.36:icy?1.84:.57;extra*=icy?.41:1.7}
  if(k==='Paddle'){roll*=surface==='Water'?.54:soft?.74:1.42;grip*=soft||surface==='Water'?1.35:.83;extra*=surface==='Water'?.46:soft?.8:1.28}
  if(k==='Trail'){roll*=hard?1.21:.77;grip*=hard?.97:1.27;extra*=hard?1.15:.78}
  if(c.config.vehicle===10&&surface==='Water'){roll*=.51;grip*=1.34;extra*=.38}
  const wheel=c.spec.wheel/.36
  roll/=Math.pow(wheel,.68)
  roll*=1+rough*.34*c.config.suspension
  grip*=clamp(1-rough*.4*abs(c.config.suspension-(hard?1.26:.72)),.68,1)
  if(hard||surface==='Grass'||surface==='Rock') grip*=1-(k==='Slick'?.45:.22)*c.wet
  if(surface==='Snow') grip*=.89+.22*sin(.09*c.x+.14*c.z)**2
  if(s.difficulty===0) grip*=1.14
  c.traction=normal*grip*s.grip
  c.roughness=rough
  return (normal*roll+extra*c.speed*c.speed)*s.resistance
}

function impact(c,s,v) {
  c.impact=max(c.impact,v)
  const penalty=[.23,.38,.82,1.18][s.difficulty]*s.damage*(c.config.sail===16?.65:1)
  c.health=max(0,c.health-max(0,v-3.2)*penalty)
}

// Lateral tyre constraints at the steering axle and fixed rear axle. The
// impulse includes yaw inertia and is bounded by the remaining friction
// ellipse after braking. No friction impulse can create work at standstill.
function tireImpulse(c,xy,frontCap,rearCap,relax) {
  const q=c.spec, sa=sin(c.steer), ca=cos(c.steer)
  const rear=q.base*(q.wheels===3?.365:.46), front=q.base-rear
  const fSlip=(xy.r+front*c.yawRate)*ca-xy.f*sa, rSlip=xy.r-rear*c.yawRate
  // Solve both axle impulses together, then project onto grip bounds.
  const a=1/q.mass+(front*ca)**2/q.yawI, d=1/q.mass+rear**2/q.yawI
  const b=ca*(1/q.mass-front*rear/q.yawI)
  const unconstrained=(b*rSlip-d*fSlip)*relax/(a*d-b*b)
  let pf=clamp(unconstrained,-frontCap,frontCap)
  const pr=clamp((-relax*rSlip-b*pf)/d,-rearCap,rearCap)
  pf=clamp((-relax*fSlip-b*pr)/a,-frontCap,frontCap)
  xy.f-=sa*pf/q.mass
  xy.r+=(ca*pf+pr)/q.mass
  c.yawRate+=(pf*front*ca-pr*rear)/q.yawI
  return abs(pf)+abs(pr)
}

function obstacleContact(c,s,world) {
  const list=world.obstacles
  if(!list) return
  const radius=.31*c.spec.track
  for(let i=0;i<list.length;i++) {
    const b=list[i],dx=c.x-b.x,dz=c.z-b.z,r=radius+b.r
    if(abs(dx)>r||abs(dz)>r||dx*dx+dz*dz>=r*r) continue
    if(c.y>world.height(b.x,b.z)+(b.height||b.r)) continue
    const len=hypot(dx,dz), nx=len?dx/len:1,nz=len?dz/len:0
    c.x=b.x+nx*(r+.012);c.z=b.z+nz*(r+.012)
    if(c.grounded)c.y=world.height(c.x,c.z)
    const v=nx*c.vx+nz*c.vz
    if(v<0) {
      c.vx=(c.vx-1.21*v*nx)*.82;c.vz=(c.vz-1.21*v*nz)*.82
      c.yawRate+=clamp((nx*cos(c.h)+nz*sin(c.h))*v*.048,-1,1)
      impact(c,s,-v)
    }
  }
}

export function step(c,input,dt,t,s,world) {
  const q=c.spec,cfg=c.config, mass=q.mass,g=max(.01,s.gravity)
  const fh=sin(c.h),rh=cos(c.h), speed=hypot(c.vx,c.vz)
  const vf=c.vx*fh-c.vz*rh, vr=c.vx*rh+c.vz*fh
  const grounded=c.grounded
  c.speed=speed;c.impact*=exp(-dt*8)
  c.wind=s.testWind||windAt(c.x,c.z,t,s,world)
  c.surface=s.surface==='Auto'?world.surface(c.x,c.z):s.surface
  const half=q.base*.5, side=q.track*.5
  const grade=(world.height(c.x+fh*half,c.z-rh*half)-world.height(c.x-fh*half,c.z+rh*half))/q.base
  const bank=(world.height(c.x+rh*side,c.z+fh*side)-world.height(c.x-rh*side,c.z-fh*side))/q.track
  const normal=mass*g/Math.sqrt(1+grade*grade+bank*bank)
  c.lean=damp(c.lean,clamp(input.lean||0,-1,1),7,dt)
  c.tension=clamp(c.tension+(input.tension||0)*dt*.45,0,1)
  const turning=clamp(input.steer||0,-1,1)
  const limitSpeed=1/(1+.014*speed*speed+.025*speed)
  const steerMax=clamp(.68*limitSpeed*q.agility*cfg.steering/(.6+.4*cfg.track),.01,.88)
  c.steer=damp(c.steer,turning*steerMax,s.difficulty===1?11:8.7,dt)
  const resist=tireForces(c,s,normal,dt)
  const arm=aerodynamics(c,input,dt,s,fh,rh,normal)
  const brake=clamp(input.brake||0,0,1), hand=!!input.hand
  const aux=!!(input.go&&s.aux&&s.difficulty<2&&grounded&&!c.tipped&&!hand&&!brake&&c.forward<1.6*mass)
  c.auxiliary=aux?mass*2.6*sat(1-speed/6.2):0
  const dragQ=.5*s.rho*q.cda*s.drag*c.apparent.speed*(c.tipped?2.2:1)
  const bodyF=dragQ*(c.apparent.x*fh-c.apparent.z*rh)
  const bodyR=dragQ*(c.apparent.x*rh+c.apparent.z*fh)
  const xy={f:vf+(c.forward+c.auxiliary+bodyF)*dt/mass,r:vr+(c.side+bodyR)*dt/mass}
  c.yawRate+=cfg.mount*c.side*dt/q.yawI
  if(grounded) {
    xy.f-=grade*normal*dt/mass;xy.r-=bank*normal*dt/mass
    const brakeForce=min(c.traction,(hand||c.tipped?1.2:brake*.82*cfg.brakes)*normal)
    const decel=(resist+brakeForce)*dt/mass
    xy.f=approach(xy.f,0,decel)
    if(hand||c.tipped) xy.r=approach(xy.r,0,decel*.87)
    const frontShare=clamp((q.wheels===3?.365:.46)+(brakeForce/mass-c.accel*.29)*q.cg/(g*q.base),.22,.71)
    const cap=c.traction*dt*Math.sqrt(max(.038,1-(brakeForce/max(.01,c.traction))**2))
    const relax=1-exp(-dt*(1180/(9+speed)))
    const used=tireImpulse(c,xy,cap*frontShare,cap*(1-frontShare)*(hand?.21:1),relax)
    c.gripUsed=sat(used/max(.01,cap))
    c.yawRate*=exp(-dt*(hand?.86:1.55))
    // At walking pace the pilot can pivot by hand to get out of irons.
    if(speed<4&&!c.tipped) c.yawRate=damp(c.yawRate,turning*1.45*cfg.steering*q.agility,(4-speed)*2.2,dt)
    if(c.tipped)c.yawRate*=exp(-dt*4)
  } else {
    c.yawRate*=exp(-dt*.88)
    c.gripUsed=0
  }
  c.vx=fh*xy.f+rh*xy.r;c.vz=-rh*xy.f+fh*xy.r
  c.h=wrap(c.h+clamp(c.yawRate,-3.5,3.5)*dt)
  c.x+=c.vx*dt;c.z+=c.vz*dt
  const y=world.height(c.x,c.z)
  const vy=(y-c.y)/dt
  c.vy-=g*dt
  // The wheels can extend into shallow hollows as the sprung mass
  // follows a ballistic arc. Only lose traction after exhausting travel.
  const clearance=.154*(q.wheel/.36)/Math.sqrt(cfg.suspension)
  c.droop=grounded?max(0,c.droop+(c.vy-vy)*dt):0
  if(grounded&&c.droop>clearance) {
    c.y=y+c.droop
    c.compression+=min(clearance,max(0,-c.compression))
    c.droop=0
    c.grounded=false
  } else if(!grounded&&c.vy>vy) {
    c.y+=c.vy*dt
    c.grounded=false
  } else {
    if(!grounded) {
      const fall=clamp(vy-c.vy,0,max(0,-c.vy+grade*xy.f+bank*xy.r))
      impact(c,s,fall*.82)
      c.compression+=min(.153,fall*.012/max(.4,cfg.suspension))
    }
    if(!c.droop)c.vy=grounded?vy:grade*xy.f+bank*xy.r
    c.y=y;c.grounded=true
  }
  obstacleContact(c,s,world)
  c.speed=hypot(c.vx,c.vz)
  c.slip=c.vx*cos(c.h)+c.vz*sin(c.h)
  c.spin+=xy.f*dt/q.wheel
  c.travel+=c.speed*dt
  c.accel=damp(c.accel,(c.speed-speed)/dt,12,dt)
  const bumps=c.roughness*sat(speed/12)*(sin(c.travel*3.92)+.46*sin(c.travel*8.63))
  const compression=(.013*mass/155+.07*bumps+.012*c.gripUsed)/cfg.suspension-c.droop
  c.compression=damp(c.compression,c.grounded?compression:-.055,11,dt)
  c.pitch=damp(c.pitch,c.grounded?Math.atan(grade)+.003*c.accel/cfg.suspension+.035*bumps:Math.atan2(c.vy,max(4,speed))*.57,c.grounded?12:3,dt)

  // Signed overturning moment, including lateral weight transfer, slope and
  // pilot displacement. Roll springs act until the windward wheel unloads.
  const lat=clamp((xy.r-vr)/dt,-2*g,2*g)
  const reach=cfg.sail===11||cfg.sail===18?.57+(q.ce-.57)*Math.sqrt(c.exposure):q.ce
  const moment=c.side*reach-mass*lat*q.cg+normal*(.335*c.lean-q.cg*bank)
  const ratio=moment/max(1,normal*arm)
  c.risk=abs(ratio)
  const help=s.assist*[1.06,.72,.16,0][s.difficulty]+cfg.stabilizers*.3
  const rollSign=sign(ratio)
  const elastic=clamp(ratio,-1,1)*.088/cfg.suspension
  const wheelLift=.38*sat((abs(ratio)-.8)/(.38+help*.48))**2*rollSign
  const goal=elastic+wheelLift
  const spring=clamp(Math.sqrt(16*normal*arm*cfg.suspension/q.rollI),4,12)
  let drive=(goal-c.heel)*spring*spring
  if(c.risk>1.09+help*.63) drive+=rollSign*(c.risk-1.09-help*.63)*normal*arm*7/q.rollI
  if(!c.grounded) {
    // Automatic sheeting in a jump and the pilot moving outboard limit
    // angular acceleration. At zero assist the pilot must balance the rig.
    const rollTorque=c.side*(q.ce-q.cg)
    drive=clamp(rollTorque/q.rollI,-2.6,2.6)-help*(c.heel*14+c.rollRate*3.6)
  }
  if(!c.tipped) {
    c.rollRate=(c.rollRate+drive*dt)*exp(-dt*(c.grounded?1.5*spring:1.2))
    c.heel+=c.rollRate*dt
    if(abs(c.heel)>1.04) {
      c.tipped=true
      impact(c,s,6+speed*.35)
    }
  } else {
    c.heel=damp(c.heel,sign(c.heel)*1.51,7,dt)
    c.rollRate=0
  }
  c.roll=c.heel-Math.atan(bank)
  return c
}

// reach angle from upwind, weather routing gain, risk tolerance, gate lane,
// and residual sheeting error (degrees). No competitor receives extra force.
export const pilots=[
  ['Speed specialist',48,.52,1.05,-.44,-.75],
  ['Navigator',53,.73,.78,.48,-1.1],
  ['Aggressive',46,.27,1.17,-.66,-1.55],
  ['Technician',43,.61,.93,.69,-.25],
  ['Explorer',56,.92,.98,-.23,-.9],
  ['Storm specialist',50,.72,.85,.29,-.46],
  ['Precision',45,.38,.94,0,-.17]
]

function scout(c,bearing,dist,t,s,world,pilot) {
  // Sample diverging lines for usable crosswind, terrain drag and wake loss.
  // The result is a heading correction, never a direct velocity command.
  const range=min(95,dist*.42,max(32,c.speed*3))
  let best=-Infinity, chosen=0
  for(const d of [0,-.33,.33]) {
    const a=bearing+d, fx=sin(a), fz=-cos(a)
    const x=c.x+fx*range,z=c.z+fz*range
    const w=windAt(x,z,t+range/max(10,c.speed),s,world)
    const surface=ground[world.surface(x,z)]||ground.Salt
    const climb=clamp((world.height(x,z)-c.y)/range,-.13,.24)
    const power=abs(w.z*fx-w.x*fz)+.24*(w.z*fz+w.x*fx)
    const score=power/max(4,s.wind)-surface[0]*(pilot===4?1.3:3.8)-climb*1.44-w.turb*.13-abs(d)*.44
    if(score>best){chosen=d;best=score}
  }
  return chosen
}
export function ai(c,index,target,cars,t,s,world) {
  if(!target)return {brake:1}
  const k=(index+7)%7, p=pilots[k], level=s.difficulty
  const speed=c.speed, radius=target.r||12
  const dx=target.x-c.x,dz=target.z-c.z, dist=hypot(dx,dz)
  if(c.tipped) {
    c.downSince??=t
    if(t-c.downSince<2.8)return {hand:true,reef:true}
    c.tipped=false;c.heel=c.roll=c.rollRate=c.yawRate=0
    c.health=max(38,c.health);c.downSince=null
  }
  c.auto=true
  const wind=c.wind, upwind=atan2(-wind.x,wind.z)
  const goal=atan2(dx+radius*p[4]*sat(dist/(radius*2)), -dz)
  if(c.planTime===undefined||t>c.planTime) {
    c.planTime=t+.65-.105*level+.035*k
    c.route=scout(c,goal,dist,t,s,world,k)
    if(c.lastDistance>dist+1.2||c.lastGate!==c.gate) c.lastProgress=t
    c.lastDistance=dist;c.lastGate=c.gate
  }
  c.lastProgress??=t
  let heading=goal+c.route*p[2]*(.5+.15*level)*sat((dist-radius*2)/110)
  const toWind=wrap(heading-upwind)
  const tackAngle=(p[1]+(c.surface==='Loose sand'?8:0))*D
  const canCoast=dist-radius<speed*speed*.27&&speed>5
  if(abs(toWind)<tackAngle&&!canCoast) {
    // Change sides only after crossing the layline or after a stalled tack.
    if(!c.tack||c.tack*toWind<-.57*tackAngle||t-(c.tackStart||0)>7.2) {
      c.tack=abs(toWind)<.1?(c.tack?-c.tack:(k%2?1:-1)):sign(toWind)
      c.tackStart=t
    }
    heading=upwind+c.tack*tackAngle
  } else c.tack=0

  let threat=0,avoid=0
  const fx=sin(c.h),fz=-cos(c.h),look=min(85,max(7,speed*2.15))
  function avoidPoint(o,r,moving) {
    const a=o.x-c.x,b=o.z-c.z
    if(abs(a)>look+r||abs(b)>look+r) return
    const ahead=a*fx+b*fz
    if(ahead<-.45||ahead>look+r||ahead>dist+r+3) return
    const lateral=-a*fz+b*fx
    if(abs(lateral)>r+3) return
    let urgency=sat(1-(ahead-r)/look)*sat((r+3-abs(lateral))/3)
    if(moving) {
      const closing=speed-(o.vx*fx+o.vz*fz)
      urgency*=sat((closing*1.9+6-ahead)/5)*.6
    }
    if(urgency>threat) {
      threat=urgency
      avoid=(lateral>0?-1:1)*min(1.65,atan2(r+2-abs(lateral),max(.1,ahead-r))+.22)*urgency
    }
  }
  if(world.obstacles)for(const o of world.obstacles) avoidPoint(o,o.r+2,false)
  for(const o of cars)if(o!==c&&!o.finish) avoidPoint(o,3.9,true)
  heading+=avoid
  if(t-c.lastProgress>6&&speed<3) {
    // Walk the nose clear after a bad landing or contact with an obstruction.
    const away=wrap(c.h-goal)
    c.escape??=c.h+(away>0?1:-1)*1.85
    heading=c.escape
    if(t-c.lastProgress>8){c.escape=null;c.lastProgress=t}
  } else c.escape=null
  const angle=wrap(heading-c.h)
  const rate=clamp(speed*.68*c.spec.agility/(c.spec.base*(1+.014*speed*speed+.025*speed)),.32,1.45)
  const steering=clamp((angle-.22*c.yawRate)*min(2.6,1.42/rate),-1,1)
  const tight=abs(angle)
  const proximity=dist<max(radius*2,speed*2)
  let brake=sat((tight-(proximity?.42:.69)*p[3])*1.26)*sat((speed-4)/6)
  if(threat>.63) brake=max(brake,threat*sat((speed-4)/11))
  if(radius>40&&dist<radius*.95)brake=max(brake,sat((speed-3.8)/6))
  const risk=c.risk
  const reef=risk>1.2*p[3]||brake>.65||abs(c.roll)>.31
  const lean=-sign(c.side)*sat((risk-.5)*1.18)*(.41+.13*level)
  const jitter=sin(k*2+t*.77)*(.96-level*.25)
  const caution=1-[.31,.145,.07,0][level]*(1.5-p[3]*.56+.15*cos(t*.4+k))
  return {steer:steering,brake,reef,go:speed<4,lean,caution,bias:D*(p[5]*(1.22-.21*level)+jitter),
    boost:tight>.68||level===3}
}

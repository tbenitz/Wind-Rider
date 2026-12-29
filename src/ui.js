import {vehicles,sails,tires,spec,windAt} from './sim.js'
import {regions,modes,paints,qualities,diff,keyLabels,binds,names,clock,order,wrap,bearing,distance,clamp} from './rules.js'
export const $=id=>document.getElementById(id)
const icons={
 flag:'M5 21V4m0 1c4-5 9 4 15-1v11c-6 5-11-4-15 1M10 4v10m5-8v10M5 10q3-2 7 0t8 0',
 garage:'M3 21V8l9-5 9 5v13M7 20V10h10v10M7 14h10M7 18h10',
 arrow:'M5 5l7 7-7 7M13 5l7 7-7 7',
 turn:'M5 12h14m-6-6 6 6-6 6',
 audio:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14',
 mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',
 settings:'M9 5l1-3h4l1 3 2 1 3-.3 2 3-2 3v1l2 3-2 3-3-.4-2 1-1 3h-4l-1-3-2-1-3 .4-2-3 2-3v-1l-2-3 2-3 3 .3z M15.4 12a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 1 1 6.8 0',
 pin:'M19.5 10c0 5.7-7.5 12-7.5 12S4.5 15.7 4.5 10a7.5 7.5 0 1 1 15 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 wind:'M2 9h11a3 3 0 1 0-3-3M2 12h17a2.5 2.5 0 1 0-2.5-2.5M4 15h9a3 3 0 1 1-3 3',
 cup:'M6 3h12v5c0 10-12 10-12 0zM6 5H2q0 7 6 7m10-7h4q0 7-6 7m-4 3v5m-5 1h10',
 replay:'M4 10a8.5 8.5 0 1 1 1 7M4 4v6h6m0 0v6l5-3z',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3.2 3.2 0 1 1 5 2.7q-2 1-2 2.3m0 3h.01',
 close:'M5 5l14 14M5 19 19 5',
 sail:'M3 16h9V3zm12-10v10h6zM2 19h20l-3 2H5z',
 nav:'M4 9l8 8 8-8',
 pause:'M8 5v14m8-14v14',
 photo:'M3 7h5l2-3h4l2 3h5v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 map:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15'
}
export const ico=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'
export const btn=(action,text,cls='ghost',title='')=>'<button data-do="'+action+'" class="'+cls+'" '+(title?'title="'+title+'" aria-label="'+title+'"':'')+'>'+text+'</button>'
export const icon=(k,title,action=k)=>btn(action,ico(k),'icon',title)
export const pair=(key,val)=>'<div class="spread"><span class="muted">'+key+'</span><b>'+val+'</b></div>'
export const cell=(k,v)=>'<div class="cell"><small>'+k+'</small><b>'+v+'</b></div>'
export const keyName=code=>code.replace(/^Key|^Digit/,'').replace(/^(Control|Shift|Alt)Left$/,'$1').replace('Control','Ctrl').replace('Arrow','Arrow ').replace('Escape','Esc')
export function panel(title,body,foot='',sub='',narrow=false,back='back'){
 return '<div class="backdrop"><div class="panel '+(narrow?'narrow':'')+'"><header class="spread"><div class="col">'+(sub?'<div class="tag">'+sub+'</div>':'')+'<h2>'+title+'</h2></div>'+icon('close','Back',back)+'</header><div class="inside col">'+body+'</div>'+(foot?'<footer class="spread">'+foot+'</footer>':'')+'</div></div>'
}
export const level=p=>Math.floor(p.xp/100)
export function home(p,hasReplay){
 return '<main class="home"><header class="spread"><div class="row brand"><img src="./assets/sail.svg" alt=""><i></i>Land Sailing</div><div class="row"><div class="row profile"><span class="level">LV '+String(level(p)+1).padStart(2,'0')+'</span><div><b>'+p.xp+' XP</b><div class="progress"><div style="width:'+p.xp%100+'%"></div></div></div></div>'+icon(p.volume?'audio':'mute',p.volume?'Mute audio':'Enable audio','audio')+icon('settings','Settings')+'</div></header>'+
 '<section class="hero"><h1>WIND<span>RIDER</span></h1><div class="buttons">'+btn('quick','Quick race '+ico('arrow'),'cta')+'<div class="actions">'+btn('events',ico('flag')+'Events','secondary')+btn('garage',ico('garage')+'Garage','secondary')+'</div></div></section>'+
 '<footer class="spread foot"><div class="row"><div class="feature">'+ico('pin')+'<strong>Infinite Salt Flats</strong></div><i class="divider"></i><div class="feature">'+ico('wind')+'<strong>14 m/s</strong></div><i class="divider"></i><div class="feature">'+ico('sail')+'<strong>'+vehicles[p.gear.vehicle].name+'</strong></div></div><div class="row">'+(hasReplay?btn('replay',ico('replay')+'Replay',''):'')+btn('records',ico('cup')+'Records','')+btn('help',ico('help')+'How to play','')+'</div></footer></main>'
}

export function select(label,key,choices,value,asNumber=false,limit=99){
 return '<label class="field">'+label+'<select data-sync="'+key+'" '+(asNumber?'data-num':'')+'>'+choices.map((n,i)=>{
 const v=asNumber?i:n,locked=typeof limit==='function'?limit(i):i>limit
 return '<option value="'+v+'" '+(v===value?'selected ':'')+(locked?'disabled':'')+'>'+n+(locked?' · Locked':'')+'</option>'
 }).join('')+'</select></label>'
}
function slider(label,key,val,min,max,step,unit=''){
 return '<label class="field column"><span class="spread">'+label+'<output>'+val+unit+'</output></span><input type="range" data-sync="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" data-unit="'+unit+'" value="'+val+'"></label>'
}
function check(label,key,val){return '<label class="field">'+label+'<input data-sync="'+key+'" type="checkbox" '+(val?'checked':'')+'></label>'}
function tabs(list,index){return '<div class="tabs">'+list.map((s,i)=>btn('tab-'+i,s,'tab '+(index===i?'active':''))).join('')+'</div>'}
const grid=body=>'<div class="fields">'+body+'</div>'
export const events=p=>panel('Events','<div class="options">'+modes.map(([name,desc,,at],i)=>{
 const locked=level(p)<at
 return '<button class="option" data-do="mode-'+i+'" '+(locked?'disabled':'')+'><div class="row"><b>'+name+'</b><span>'+(locked?'LV '+(at+1):ico('turn'))+'</span></div><small>'+desc+'</small></button>'
}).join('')+'</div>','<span class="muted">Earn XP by sailing and finishing events. Sandbox has unrestricted access.</span>'+btn('home','Back'),'Competition & exploration')

const weather=['Clear','Overcast','Rain','Thunderstorm','Dust storm','Snow','Blizzard','Fog']
const surface=['Auto','Salt','Asphalt','Packed sand','Loose sand','Gravel','Grass','Ice','Snow','Mud','Rock','Water']
export const labFields=[
 [['Wind speed','wind',0,40,.5,' m/s'],['Direction of travel','dir',0,359,1,'°'],['Gust intensity','gust',0,1,.01],['Turbulence','turb',0,1,.01],['Time of day','time',0,23.75,.25,' h']],
 [['Air density','rho',.3,2,.025,' kg/m³'],['Gravity','gravity',1,20,.01,' m/s²'],['Lift','lift',0,2,.05,'×'],['Drag','drag',0,2,.05,'×'],['Tire grip','grip',.1,2,.05,'×'],['Rolling resistance','resistance',0,3,.05,'×'],['Mass','mass',.5,3,.05,'×'],['Damage','damage',0,3,.1,'×'],['Stability assist','assist',0,1,.05]]]
export function entry(p,mode,region,gear,tab,comparison,leg){
 const m=modes[mode],reg=regions[region],sandbox=mode===10,lab=p.lab,test=mode===11
 const open=sandbox||mode===12||level(p)>1||mode===3
 let body='<p>'+m[1]+'</p>'
 if(sandbox)body+=tabs(['Conditions','Physics','Course & saves'],tab)
 if(!tab){
  body+=grid((![4,6,11].includes(mode)&&!leg?select('Region','region',regions.map(a=>a[0]),region,true,i=>mode===1?![0,3].includes(i):!open&&i>7&&i!==m[2]):'<div class="field">'+reg[0]+'</div>')+
   (test?select('Rig B','comparison',sails.map(x=>x.name),comparison,true):select('Handling','difficulty',diff,p.difficulty,true)))
  if(mode===4)body+='<b>Heat '+(1+p.heat)+' of 3 · '+p.points[0]+' series points</b>'
  if(mode===3)body+='<b>Leg '+(leg+1)+' of 3</b>'
  if(!sandbox&&!test){
   body+='<div class="options">'+cell('Base wind',reg[1]+' m/s')+cell('Weather',reg[4])+cell('Ground',reg[6])+'</div>'
  }
  if(sandbox)body+=grid(select('Weather','lab.weather',weather,lab.weather)+select('Terrain','lab.surface',surface,lab.surface))
  if(sandbox||test)body+=grid(labFields[0].slice(0,test?3:5).map(([n,k,...args])=>slider(n,'lab.'+k,lab[k],...args)).join(''))
  body+='<div class="spread field"><div><h4>'+vehicles[gear.vehicle].name+' · '+sails[gear.sail].name+'</h4><p>'+gear.tires+' · '+(test?'Both rigs sail straight on automatic trim':vehicles[gear.vehicle].desc)+'</p></div>'+btn('garage',ico('garage')+'Garage')+'</div>'
 }else if(tab===1)body+=grid(labFields[1].map(([n,k,...args])=>slider(n,'lab.'+k,lab[k],...args)).join(''))
 else{
  body+='<div class="row wrap"><label class="field">World seed<input type="number" min="1" max="999999" data-sync="seed" value="'+p.seed+'"></label>'+btn('seed','New seed')+btn('savePreset','Save preset')+btn('labreset','Defaults')+'</div><div class="row wrap">'+p.presets.map((t,i)=>btn('loadPreset-'+i,'Load '+(i+1)+' · '+t.lab.wind+' m/s')).join('')+'</div><div class="spread"><b>Custom route · '+p.course.length+' / 20</b><div>'+btn('undo','Undo')+' '+btn('erase','Clear')+'</div></div><p>Click the chart to place gates in order. Each grid square is 100 m. The triangle is your start. Gates over obstacles move toward the center. Clear the route for free sailing.</p><canvas class="editor" id="editor" width="900" height="450"></canvas>'
 }
 return panel(m[0],body,btn('events','Events')+btn('start',test?'Run comparison':'Start '+ico('arrow'),'cta'),'Event setup')
}
const mods=[
 ['Mast height','mast',.7,1.28,.02],['Mount position','mount',-.45,.45,.05,' m'],['Camber','camber',.65,1.35,.05],
 ['Track width','track',.7,1.4,.02],['Wheelbase','base',.75,1.35,.025],['Wheel size','wheel',.75,1.35,.025],
 ['Suspension','suspension',.6,1.5,.05],['Steering','steering',.6,1.5,.05],['Brakes','brakes',.65,1.5,.05],
 ['Aero panels','panels',.5,1.5,.05],['Ballast','ballast',0,90,5,' kg'],['Stabilizers','stabilizers',0,1,.05]]
export const vehicleLimit=p=>Math.min(14,2+level(p)*2)
export const sailLimit=p=>Math.min(19,3+level(p)*3)
export function gauge(gear,s){
 const v=spec(gear,s)
 return [['Mass',Math.round(v.mass)+' kg'],['Area',v.area.toFixed(1)+' m²'],['CG height',v.cg.toFixed(2)+' m'],['Effort height',v.ce.toFixed(2)+' m']].map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('')
}
export function garage(p,gear,mode,tab,s){
 const all=[10,11].includes(mode),v=gear.vehicle,i=gear.sail
 let body=''
 if(!tab){
  body=select('Chassis','gear.vehicle',vehicles.map(x=>x.name),v,true,n=>!all&&n>vehicleLimit(p)&&!(mode===8&&n===10)&&!(mode===4&&n===3))+'<p>'+vehicles[v].desc+'</p>'+
   select('Sail','gear.sail',sails.map(x=>x.name),i,true,n=>!all&&n>sailLimit(p)&&n!==vehicles[v].sail)+'<p>'+sails[i].desc+'</p>'+
   select('Tires','gear.tires',tires,gear.tires,false,n=>!all&&level(p)===0&&n>2&&tires[n]!==vehicles[v].tires)+
   '<div class="tag">Paint</div><div class="row wrap swatches">'+paints.map((col,j)=>'<button title="'+['Tangerine','Lagoon','Saffron','Pearl','Midnight','Berry','Iris','Leaf'][j]+'" class="swatch '+(col===gear.paint?'selected':'')+'" style="background:'+col+'" data-do="paint-'+j+'" '+(!all&&level(p)<1&&j>4?'disabled':'')+'></button>').join('')+'</div>'+check('Running lights','gear.lights',gear.lights)+
   '<small>'+(all?'All parts available for this event.':'Gain a level every 100 XP to unlock chassis, rigs and colors. Try all gear in Sandbox.')+'</small>'
 }else body=mods.slice(tab===1?0:6,tab===1?6:12).map(([label,k,min,max,step,unit])=>slider(label,'gear.'+k,gear[k],min,max,step,unit||'×')).join('')
 return '<div class="garage"><div class="side"><header class="spread"><h2>'+vehicles[v].name+'</h2>'+icon('close','Cancel')+'</header>'+tabs(['Garage','Geometry','Handling'],tab)+'<div class="inside col">'+body+'</div><footer class="spread">'+btn('factory','Factory reset')+btn('equip',all?'Use in event':'Equip','cta')+'</footer></div><div class="gHint">Drag to orbit · Scroll to zoom</div><div id="gauge" class="gInfo">'+gauge(gear,s)+'</div></div>'
}


export function settings(p,tab,binding){
 let body=tabs(['Driving','Graphics & sound','Controls'],tab)
 if(!tab)body+=select('Handling','difficulty',diff,p.difficulty,true)+'<p>'+['Automatic trim, strong stability assistance and optional walking-speed recovery.','Sharper steering, stronger gusts and moderate stability assistance.','Manual trim and light stability assistance. Wind is your only drive.','Manual trim, no stabilization and a recovery cooldown of 12 seconds.'][p.difficulty]+'</p>'+check('Low-speed assist on W · Casual / Arcade','aux',p.aux)+check('Wind compass','compass',p.compass)
 if(tab===1)body+=select('Graphics','quality',qualities,p.quality,true)+check('Adaptive resolution','scale',p.scale)+select('Wind detail','detail',['Low','Medium','High'],p.detail,true)+check('Vegetation motion','vegetation',p.vegetation)+slider('Sound','volume',p.volume,0,100,1,'%')+'<small>High and Ultra add WebGPU bloom and motion blur when supported. New settings apply in full on the next launch.</small>'
 if(tab===2)body+='<p>Choose an action to rebind it. Matching keys swap assignments.</p>'+grid(Object.keys(binds).map(k=>'<div class="field">'+keyLabels[k]+btn('bind-'+k,binding===k?'Press a key':keyName(p.keys[k]),'key soft')+'</div>').join(''))+btn('keysDefault','Restore defaults')
 return panel('Settings',body,'<small>Saved on this device</small>'+btn('back','Done','cta'),'Preferences')
}
export function help(p){
 return panel('How to play','<h3>Catch a crosswind</h3><p>In Quick Race the sail fills as the countdown ends. Tap your steering keys to pass between the yellow flags. Hold the trim assist through a gust and ease the sail if a wheel lifts.</p><p>The yellow compass arrow points where the air travels. Blue shows the airflow relative to your buggy. If the wind is straight in your face, zigzag about 50° either side of it. Hold sail assist at low speed in Casual to escape a dead spot.</p><h3>Manual sailing</h3><p>Adjusting the sail switches off automatic trim. Match the suggested angle, then vary tension. A stalled sail loses lift. Lean into the wind to keep the windward wheel down. In Realistic and Expert, wind and gravity provide all propulsion.</p>'+grid(Object.keys(binds).map(k=>'<div class="field">'+keyLabels[k]+'<kbd>'+keyName(p.keys[k])+'</kbd></div>').join(''))+'<p>Gamepad · Steer with the left stick. Use the right stick for trim, RT for assist, LT to brake, A to optimize, B to reef, X to recover, Y for camera and Start to pause.</p>',btn('settings','Settings')+btn('back','Got it','cta'),'Field guide')
}
export function records(p){
 const r=p.records,u=r.speedRun
 const rows=(o,fn)=>Object.entries(o).map(([k,v])=>pair(fn(k),(v*3.6).toFixed(1)+' km/h')).join('')
 let body='<div class="options">'+[['Top speed','peak',3.6,'km/h'],['Best 5 seconds','held',3.6,'km/h'],['Best average','average',3.6,'km/h'],['Longest sail','distance',.001,'km'],['Highest jump','jump',1,'m'],['Longest drift','drift',1,'s'],['Best 5 s mean L/D','eff',1,'']].map(([n,k,f,s])=>cell(n,r[k]?(r[k]*f).toFixed(2)+' '+s:'—')).join('')+cell('Hardest finish',diff[r.hardest]||'—')+cell('Runs',r.runs)+'</div>'
 if(u)body+='<h4>Best sustained run</h4><p>'+vehicles[u.gear.vehicle].name+' · '+sails[u.gear.sail].name+' · '+regions[u.region][0]+' · '+u.wind+' m/s · '+u.weather+'<br>'+u.distance.toFixed(0)+' m · '+(u.average*3.6).toFixed(1)+' km/h average · '+(u.peak*3.6).toFixed(1)+' km/h peak</p>'
 if(r.runs)body+='<h4>Peak by chassis</h4>'+rows(r.vehicle,k=>vehicles[k].name)+'<h4>Peak by base wind</h4>'+rows(r.speeds,k=>k)
 if(Object.keys(r.best).length)body+='<h4>Best course times</h4>'+Object.entries(r.best).map(([k,v])=>{const [m,i,d]=k.split('-');return pair(modes[m][0]+' · '+regions[i][0]+' · '+diff[d],clock(v))}).join('')
 if(p.heat||r.series.points)body+='<h4>Ice Championship · '+(p.heat?'In progress':'Last series')+'</h4>'+(p.heat?p.points:r.series.points).map((v,i)=>pair(names[i],v+' pts')).join('')
 return panel('Records',body,'<small>Sandbox and proving runs are unranked.</small>'+btn('back','Back','cta'),'Rider profile')
}
export function hud(p){
 return '<div class="hud"><div class="block left top"><div class="tag" id="task"></div><h3 id="goal"></h3></div><div class="block right top row"><div class="clock raceNum" id="time"></div>'+icon('map','Wind map','map')+icon('pause','Pause')+'</div><div id="needle"><b></b>'+ico('nav')+'</div><div class="block left bottom"><div class="row"><span class="big" id="speed">0</span><span class="micro">KM/H</span></div><div id="surface"></div></div><div class="block bottom center" id="hint"></div><div class="block bottom right row">'+(p.compass?'<div class="dial"><i id="app" class="sky"></i><i id="wind" class="accent"></i></div>':'')+'<div class="col" style="gap:.23em"><b id="windVal" class="accent"></b><span id="appVal" class="sky"></span><b id="trim"></b><span id="status"></span></div></div><div id="tele" class="block left" hidden></div><div id="count"></div></div>'
}
const deg=a=>Math.round(a*180/Math.PI)+'°'
const speed=v=>(v*3.6).toFixed(0)
export function updateHUD(r,p,tele,countdown){
 const {mode:m,cars,gates}=r,c=cars[0],g=gates[c.gate],key=k=>keyName(p.keys[k])
 const a=g?wrap(bearing(c,g)-c.h):0,d=g?distance(c,g):0
 const put=(id,val)=>{$(id).textContent=val}
 put('count',countdown>0?Math.ceil(countdown):r.time<.6?'GO':'')
 put('time',clock(r.remaining?Math.max(0,r.remaining-r.time-r.penalty):r.time+r.penalty))
 put('speed',speed(c.speed));put('surface',c.surface+' · '+(r.dist*.001).toFixed(2)+' km')
 put('task',modes[m][0]+(cars.length>1&&m!==11?'   •   P'+(order(r).indexOf(c)+1)+' / '+cars.length:''))
 let info=g?'Gate '+(c.gate+1)+' / '+gates.length:regions[r.s.region][0]
 if(m===5)info=Math.floor(c.score)+' / 25 seconds'
 if(m===9)info=Math.floor(c.score)+' / 500 pts'
 if(m===3)info='Leg '+(r.leg+1)+' · '+Math.min(2000,Math.round(r.dist))+' / 2000 m'
 if(m===1)info='Best 5s · '+speed(r.held)+' km/h'
 if(m===11)info='A '+speed(c.speed)+'   B '+speed(cars[1].speed)+' km/h'
 put('goal',info)
 const n=$('needle');n.style.display=g?'flex':'none'
 if(g){
  const diff=clamp(a/1.27,-1,1)
  n.style.left=50+32*diff+'%'
  n.firstChild.textContent=(m===9?'Ramp · ':m===5?'Zone · ':'')+Math.round(d)+' m'
  n.lastChild.style.transform='rotate('+(Math.abs(a)<.38?0:-Math.sign(a)*Math.min(1.57,Math.abs(a)*2))+'rad)'
 }
 if(p.compass)for(const [id,v] of [['wind',c.wind],['app',c.apparent]])$(id).style.transform='rotate('+(Math.atan2(v.x,-v.z)-c.h)+'rad)'
 put('windVal','Wind  '+c.wind.speed.toFixed(1)+' m/s')
 put('appVal','Airflow  '+c.apparent.speed.toFixed(1)+' m/s')
 put('trim',(c.auto?'Auto':'Manual')+'  '+deg(c.trim)+' · '+Math.round(c.exposure*100)+'%')
 put('status','Hull '+Math.round(c.health)+'% · '+(c.auxiliary>0?'Assist':c.stalled?'Stall':'Trim '+deg(c.optimal)))
 let hint=r.time<9?key('left')+' / '+key('right')+'  Steer     ·     '+key('boost')+'  Optimize     ·     '+key('brake')+'  Brake':key('cam')+'  Camera     ·     '+key('stats')+'  Data     ·     '+key('map')+'  Map'
 if(!c.auto)hint='Target '+deg(c.optimal)+' · '+key('ease')+' / '+key('sheet')+' trim · '+key('auto')+' auto'
 if(m===9)hint='Land jumps, drift or lift a wheel'
 if(m===11)hint='Automatic comparison · identical time and wind settings'
 else if(c.tipped)hint=key('recover')+'  Recover · '+key('reset')+'  Back to gate'
 else if(c.risk>.89)hint='Wheel lift risk · Hold '+key('reef')+' to reef'
 else if(c.speed<2&&r.time>4)hint='Turn across the wind · '+key('boost')+' to optimize'
 else if(g&&Math.abs(a)>2)hint='Turn around · '+key('reset')+' to reset'
 put('hint',hint)
 $('tele').hidden=!tele
 if(tele)$('tele').innerHTML=[['Mass',c.spec.mass.toFixed(0)+' kg'],['Sail',c.spec.area.toFixed(2)+' m²'],['Wind toward',deg((Math.atan2(c.wind.x,-c.wind.z)+Math.PI*2)%(Math.PI*2))],['Lift',Math.round(c.lift)+' N'],['Drag',Math.round(c.drag)+' N'],['Side force',Math.round(c.side)+' N'],['Traction',Math.round(c.traction)+' N'],['CG / effort',c.spec.cg.toFixed(2)+' / '+c.spec.ce.toFixed(2)+' m'],['Roll load',Math.round(c.risk*100)+'%'],['Acceleration',c.accel.toFixed(1)+' m/s²'],['Angle of attack',deg(c.alpha)],['Tension',Math.round(c.tension*100)+'%'],['Best speed',speed(r.peak)+' km/h']].map(v=>pair(...v)).join('')
}


export function drawMap(canvas,r,scale=1){
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,c=r.cars[0],K=scale*.64
 const X=x=>(x-c.x)*K+w*.5,Z=z=>(z-c.z)*K+h*.58
 const draw=(x,z,a,len,col)=>{
  ctx.save();ctx.translate(x,z);ctx.rotate(a)
  ctx.strokeStyle=col;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,len/2);ctx.lineTo(0,-len/2);ctx.lineTo(-4,6-len/2);ctx.moveTo(0,-len/2);ctx.lineTo(4,6-len/2);ctx.stroke();ctx.restore()
 }
 for(let i=0;i<w;i+=20)for(let j=0;j<h;j+=20){
  const x=(i-w*.5)/K+c.x,z=(j-h*.58)/K+c.z
  const v=windAt(x,z,r.time,r.s,r.world),y=clamp(r.world.height(x,z),-10,80)
  ctx.fillStyle='hsl('+(196-v.shelter*60-y*.7)+' 34% '+clamp(9+y*.38+v.speed*.78-v.shelter*12,9,52)+'%)'
  ctx.fillRect(i,j,20,20)
  if(!(i%40||j%40)&&v.speed>.1)draw(i,j,Math.atan2(v.x,-v.z),Math.min(35,5+v.speed),v.turb>.31?'#ff9861':v.shelter>.16?'#a7b4bd':'#b6e8ee')
 }
 ctx.fillStyle='#081621'
 for(const o of r.world.obstacles){ctx.beginPath();ctx.arc(X(o.x),Z(o.z),Math.max(2,o.r*K),0,7);ctx.fill()}
 ctx.font='bold 16px Barlow';ctx.lineWidth=3;ctx.textAlign='center'
 for(let i=c.gate;i<r.gates.length;i++){
  const g=r.gates[i],x=X(g.x),z=Z(g.z);ctx.fillStyle=ctx.strokeStyle=i===c.gate?'#e1ff36':'#fff'
  ctx.beginPath();ctx.arc(x,z,Math.max(13,g.r*K),0,7);ctx.stroke();ctx.fillText(i+1,x,z+5)
 }
 for(const a of r.cars)draw(X(a.x),Z(a.z),a.h,28,a===c?'#e1ff36':'#f85339')
 ctx.fillStyle='white';ctx.fillText('N ↑',w-34,30)
}
export function editor(canvas,p){
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#152b38';ctx.fillRect(0,0,900,450)
 ctx.strokeStyle='#315060';ctx.lineWidth=1
 ctx.beginPath()
 for(let i=0;i<=900;i+=45){ctx.moveTo(i,0);ctx.lineTo(i,450);ctx.moveTo(0,i);ctx.lineTo(900,i)}
 ctx.stroke();ctx.beginPath();ctx.moveTo(450,405);ctx.strokeStyle='#e1ff36';ctx.lineWidth=3;ctx.font='bold 17px Barlow';ctx.textAlign='center'
 p.course.forEach(({x,z},i)=>{const X=450+x*.45,Z=405+z*.45;ctx.lineTo(X,Z);ctx.fillStyle='white';ctx.fillText(i+1,X,Z-9)})
 ctx.stroke();ctx.fillStyle='#e1ff36';ctx.fillText('▲',450,410)
}
export function results(r,p,ended){
 const c=r.cars[0],m=r.mode,win=!r.failed&&!ended,next=win&&(m===3&&r.leg<2||m===4&&p.heat>0)
 let title=ended?'Run summary':r.failed||(['Maximum Velocity','Proving Ground'].includes(modes[m][0])?'Run complete':m===3?'Leg complete':m===9?'Target reached':r.cars.length>1?'Place '+r.rank:'Finish')
 let body='<div class="options">'+cell('Time',clock(r.time+r.penalty))+cell('Top speed',speed(r.peak)+' km/h')+cell('Average',speed(r.dist/Math.max(.01,r.time))+' km/h')+cell('Distance',r.dist.toFixed(0)+' m')+cell('Best 5 seconds',speed(r.held)+' km/h')+cell('Earned XP','+'+(r.xp||0))+'</div>'
 if(m===11)body+='<h3>Comparison</h3>'+r.cars.map((a,i)=>pair((i?'B':'A')+' · '+sails[a.config.sail].name,Math.round(a.travel)+' m · '+speed(a.speed)+' km/h final')).join('')
 else if(m===9)body+=pair('Stunt points',Math.floor(c.score))
 else if(r.cars.length>1)body+='<h4>Order at finish</h4>'+order(r).map((a,i)=>{const idx=r.cars.indexOf(a);return pair((i+1)+' · '+names[idx]+(r.standings?'   ·   '+r.standings[idx]+' series pts':''),m===5?Math.floor(a.score)+' s':a.finish?clock(a.finish):a.gate+' gates')}).join('')
 if(m===4&&r.standings&&!p.heat)body+='<h4>Series winner · '+names[r.standings.indexOf(Math.max(...r.standings))]+'</h4>'
 return panel(title,body,'<div class="row wrap">'+btn('home','Home')+btn('replay',ico('replay')+'Replay')+btn('entry','Setup')+'</div>'+btn(next?'next':'start',next?'Continue':'Run again','cta'),modes[m][0]+' · '+regions[r.s.region][0])
}


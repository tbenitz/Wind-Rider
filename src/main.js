import {landscapeReady} from "./landscape.js"
import {View,cameras,download} from './view.js'
import {connect,loadProfile,saveProfile,recorder,sample,saveReplay,loadReplay,playback,seek,drawReplay} from './storage.js'
import {fresh,setup,regions,modes,paints,binds,makeRun,tick,bank,clock,clamp,recover,preset} from './rules.js'
import {sails} from './sim.js'
import * as ui from './ui.js'
import {sound,mix,chime} from './sound.js'
const {$,btn,icon,ico,panel}=ui
const root=$('ui')
let timer,drawOnce=true,contextLost=false
function toast(text){const el=$('toast');el.textContent=text;el.className='show';clearTimeout(timer);timer=setTimeout(()=>el.className='',2400)}
await connect(toast)
const p={...fresh(),...await loadProfile()}
let log=await loadReplay()
await Promise.all([document.fonts.load("40px Anton"),Promise.race([landscapeReady,new Promise(resolve=>setTimeout(resolve,5000))])])
const view=new View($('view'),p)
let page,run,countdown,elapsed=0,down={},last=performance.now(),vectors=false,tele=false,mode=0,region=0,leg=0,gear={...p.gear},comparison=3
const display=(name,html)=>{page=name;down={};drawOnce=true;root.innerHTML=html}
function home(){
 run=null;gear={...p.gear};mode=region=leg=0
 view.showroom(p.gear)
 display('home',ui.home(p,!!log))
}
home()
addEventListener('resize',()=>drawOnce=true)
$('view').addEventListener('webglcontextlost',event=>{
 event.preventDefault()
 contextLost=true
 if(page==='play')pause()
 view.post.stop()
 toast('Restoring graphics…')
})
$('view').addEventListener('webglcontextrestored',()=>{
 contextLost=false;drawOnce=true;view.resize()
 toast('Graphics restored')
})
function frame(now){
 if(document.hidden||contextLost){requestAnimationFrame(frame);return}
 const moving=['play','replay','garage','home'].includes(page)
 if(!drawOnce&&(!moving||page==='home'&&now-last<41)){
  if(!moving){gamepadState();last=now}
  requestAnimationFrame(frame);return
 }
 drawOnce=false
 const dt=clamp((now-last)/1000,.001,.18);last=now
 advance(dt,now)
 view.render(dt,run?.time||0,page==='play'&&countdown<=0,vectors)
 mix(view.cars[0],view.s,['home','garage','play','replay'].includes(page)?p.volume:0)
 requestAnimationFrame(frame)
}

let tab=0,garageFrom,backup,binding=null,helpFrom,settingsFrom,previewTimer,storedVolume=55,statsTimer=0,gamepad=[],mapScale=1
const current=()=>setup(p,mode,region)
function entry(){
 run=null
 if(!view.preview||view.garage)view.showroom(gear)
 display('entry',ui.entry(p,mode,region,gear,tab,comparison,leg))
 if($('editor')){
  const canvas=$('editor')
  ui.editor(canvas,p)
  canvas.onclick=e=>{
   if(p.course.length>=20)return toast('20 gates maximum')
   const rect=canvas.getBoundingClientRect()
   p.course.push({x:Math.round(((e.clientX-rect.left)/rect.width-.5)*2000),z:Math.round(((e.clientY-rect.top)/rect.height-.9)*1000)})
   saveProfile(p);entry();$('editor').scrollIntoView({block:'nearest'})
  }
 }
}
function garage(){
 clearTimeout(previewTimer)
 view.showroom(gear,true)
 display('garage',ui.garage(p,gear,mode,tab,current()))
}
function events(){
 if(!view.preview||view.garage)view.showroom(p.gear)
 run=null;tab=leg=0
 display('events',ui.events(p))
}
function settings(){
 display('settings',ui.settings(p,tab,binding))
}
function launch(){
 if(page==='busy')return
 if(mode===11&&gear.sail===comparison){comparison=(gear.sail+1)%sails.length;toast('Rig B changed to '+sails[comparison].name)}
 display('busy','<div class="backdrop"><h2>Rigging sails</h2></div>')
 sound()
 setTimeout(()=>{
  const s=current(),world=view.environment(s)
  run=makeRun(p,mode,s,world,gear,comparison,leg)
  view.race(run)
  vectors=false;tele=mode===11||s.difficulty===3
  countdown=mode===10||mode===12?1:3
  elapsed=0;log=recorder(run);sample(log,run)
  saveProfile(p);drive()
  last=performance.now()
 },32)
}
function drive(){
 display('play',ui.hud(p));ui.updateHUD(run,p,tele,countdown)
}
function pause(){
 display('pause',panel('Paused','<div class="col">'+btn('resume','Resume','cta')+btn('map',ico('map')+'Wind map')+btn('help','How to play')+btn('settings','Settings')+btn('start','Restart')+btn('end','End run & save')+'</div>','',modes[mode][0]+' · '+regions[region][0],true))
}
function finish(ended=false){
 bank(run,p,!ended)
 saveProfile(p);saveReplay(log)
 chime(run.failed?145:730,.5)
 display('finish',ui.results(run,p,ended))
}
function map(){
 display('map',panel('Wind map','<canvas id="map" class="map" width="880" height="420"></canvas><p>North up · Arrow length shows wind speed. Orange marks turbulent air, gray marks sheltered air. Lighter ground shows elevation and faster wind. Numbered rings are gates.</p>',btn('zoom',mapScale===1?'Show full course':'Zoom in')+btn('resume','Resume','cta'),regions[region][0]+' · paused'))
 ui.drawMap($('map'),run,mapScale)
}
function back(){
 clearTimeout(previewTimer)
 if(binding){binding=null;return settings()}
 if(page==='play')return pause()
 if(page==='map'||page==='pause')return drive()
 if(page==='garage'){gear=backup;tab=0;return garageFrom==='entry'?entry():home()}
 if(page==='entry')return events()
 if(page==='settings'&&settingsFrom==='pause'||page==='help'&&helpFrom==='pause')return pause()
 if(page==='replay')stopFilm()
 if(page!=='home')home()
}
function camera(next=(view.cam+1)%cameras.length){
 view.cam=next;view.resetCam();toast(cameras[next])
}
function action(act){
 if(act==='pause'||act==='back')return back()
 if(act==='map'&&page==='map')return drive()
 if(page==='replay'&&act==='cam')return camera()
 if(page!=='play')return
 const c=run.cars[0]
 if(act==='cam')camera()
 if(act==='stats')tele=!tele
 if(act==='map'){mapScale=1;map()}
 if(mode===11)return
 if(act==='auto'){c.auto=!c.auto;toast(c.auto?'Automatic trim':'Manual trim')}
 if(act==='recover'||act==='reset'){
  if(!recover(run,act==='reset'))return toast('Recovery in '+Math.ceil(run.recovery-run.time)+' s')
  view.snap=true;toast('Recovered · +'+(p.difficulty>=2?5:2)+' s')
 }
}
function gamepadState(){
 const pad=navigator.getGamepads?.()[0]
 if(!pad)return {}
 const held=i=>pad.buttons[i]?.pressed,edge=i=>held(i)&&!gamepad[i]
 if(edge(9))action('pause')
 if(edge(3))action('cam')
 if(edge(2))action('recover')
 if(edge(8))action('map')
 gamepad=pad.buttons.map(b=>b.pressed)
 const axis=i=>Math.abs(pad.axes[i])>.15?pad.axes[i]:0
 return {go:held(7),brake:pad.buttons[6]?.value||0,steer:axis(0),trim:axis(2),boost:held(0),reef:held(1),lean:+held(5)-held(4),hand:held(13)}
}
function controls(g){
 const k=a=>down[p.keys[a]]?1:0
 return {steer:g.steer||k('right')-k('left'),trim:g.trim||k('sheet')-k('ease'),go:g.go||k('go'),brake:g.brake||k('brake'),boost:g.boost||k('boost'),reef:g.reef||k('reef'),hand:g.hand||k('hand'),lean:g.lean||k('leanR')-k('leanL'),tension:k('up')-k('down')}
}
function advance(dt,now){
 const g=gamepadState()
 if(page==='replay')return replayTick(dt)
 if(page!=='play')return
 if(countdown>0){
  const prev=Math.ceil(countdown)
  countdown=Math.max(0,countdown-dt)
  if(prev!==Math.ceil(countdown))chime(countdown?420:870,.19)
 }else{
  elapsed+=dt
  const input=controls(g)
  while(elapsed>=1/90&&!run.done){
   tick(run,input,1/90);sample(log,run);elapsed-=1/90
  }
  if(run.cars[0].gate!==run.oldGate){chime(710);run.oldGate=run.cars[0].gate}
  if(run.done)return finish()
 }
 if(now-statsTimer>45){ui.updateHUD(run,p,tele,countdown);statsTimer=now}
}
addEventListener('keydown',e=>{
 if(page==='busy'||e.metaKey||e.altKey)return
 if(binding){
  if(e.code==='Escape'&&binding!=='pause'){binding=null;settings();return}
  e.preventDefault()
  if(e.repeat)return
  const old=Object.keys(p.keys).find(k=>p.keys[k]===e.code)
  if(old)p.keys[old]=p.keys[binding]
  p.keys[binding]=e.code;binding=null;saveProfile(p);settings();return
 }
 if(['INPUT','SELECT'].includes(e.target.tagName)&&e.code!=='Escape')return
 if(page==='home'&&e.code==='Enter'&&document.activeElement===document.body){e.preventDefault();return launch()}
 if(page==='replay'&&e.code==='Space'){e.preventDefault();if(!e.repeat)toggleReplay();return}
 if(page==='play'&&e.code==='ControlLeft')e.preventDefault()
 const key=Object.keys(p.keys).find(k=>p.keys[k]===e.code)
 if(page!=='play'&&e.code==='Escape'){if(!e.repeat)back();return}
 if(!key||!['play','replay','map','pause'].includes(page))return
 e.preventDefault()
 down[e.code]=true
 if(!e.repeat)action(key)
})
addEventListener('keyup',e=>delete down[e.code])
addEventListener('blur',()=>{down={};if(page==='play')pause()})
addEventListener('visibilitychange',()=>{if(document.hidden&&page==='play')pause()})
root.addEventListener('input',e=>{
 const el=e.target,k=el.dataset.sync
 if(!k)return
 let v=el.type==='checkbox'?el.checked:el.type==='range'||el.type==='number'||el.hasAttribute('data-num')?Number(el.value):el.value
 if(el.type==='range')el.previousElementSibling.querySelector('output').textContent=v+el.dataset.unit
 if(k==='region'){region=v;entry()}
 else if(k==='comparison')comparison=v
 else if(k.startsWith('gear.')){
  if(k==='gear.vehicle')gear={...(p.tunes[v]||preset(v))}
  else gear[k.slice(5)]=v
  if(el.type==='range'){
   $('gauge').innerHTML=ui.gauge(gear,current())
   clearTimeout(previewTimer);previewTimer=setTimeout(()=>view.showroom(gear,true),100)
  }else garage()
 }else if(k.startsWith('lab.'))p.lab[k.slice(4)]=v
 else{
  p[k]=k==='seed'?clamp(Math.round(v),1,999999):v
  if(k==='difficulty'&&page==='settings')settings()
 }
 saveProfile(p)
})
root.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]')
 if(!b)return
 sound()
 const [a,id]=b.dataset.do.split('-'),i=Number(id)
 if(a==='back')return back()
 if(a==='home'){stopFilm();return home()}
 if(a==='quick'){gear={...p.gear};mode=region=leg=0;return launch()}
 if(a==='audio'){
  if(p.volume){storedVolume=p.volume;p.volume=0}else p.volume=storedVolume
  saveProfile(p);display('home',ui.home(p,!!log));return
 }
 if(a==='events')return events()
 if(a==='mode'){
  mode=i;region=modes[i][2];leg=tab=0;gear={...p.gear}
  if(mode===4)gear={...preset(3)}
  if(mode===8)gear={...preset(10)}
  if(mode===11)comparison=gear.sail===3?0:3
  return entry()
 }
 if(a==='garage'){garageFrom=page;backup={...gear};tab=0;return garage()}
 if(a==='factory'){gear=preset(gear.vehicle);return garage()}
 if(a==='paint'){gear.paint=paints[i];return garage()}
 if(a==='equip'){
  clearTimeout(previewTimer)
  if(![10,11].includes(mode)&&gear.vehicle<=ui.vehicleLimit(p)){
   p.gear={...gear};p.tunes[gear.vehicle]={...gear};saveProfile(p)
  }
  tab=0
  return garageFrom==='entry'?entry():home()
 }
 if(a==='settings'){settingsFrom=page==='help'?helpFrom:page;tab=0;binding=null;return settings()}
 if(a==='help'){helpFrom=page;return display('help',ui.help(p))}
 if(a==='records')return display('records',ui.records(p))
 if(a==='tab'){tab=i;binding=null;return page==='entry'?entry():page==='garage'?garage():settings()}
 if(a==='bind'){binding=id;settings();return}
 if(a==='keysDefault'){p.keys={...binds};binding=null;saveProfile(p);return settings()}
 if(a==='start')return launch()
 if(a==='entry'||a==='next'){
  if(a==='entry'&&mode===3)leg=0
  if(a==='next'&&mode===3){leg++;region=(region+1)%regions.length}
  tab=0;return entry()
 }
 if(a==='end')return run.time<.1?home():finish(true)
 if(a==='resume')return drive()
 if(a==='map')return map()
 if(a==='zoom'){mapScale=mapScale===1?.18:1;return map()}
 if(a==='replay')return startReplay()
 if(page==='replay')return replayAction(a,i)
 if(page==='entry'){
  if(a==='undo')p.course.pop()
  if(a==='erase')p.course=[]
  if(a==='seed')p.seed=1+Math.floor(Math.random()*999998)
  if(a==='savePreset'){
   p.presets.unshift({lab:{...p.lab},gear:{...gear},region,seed:p.seed});p.presets.length=Math.min(5,p.presets.length);toast('Saved to slot 1 · five most recent presets kept')
  }
  if(a==='labreset'){p.lab=fresh().lab;tab=0}
  if(a==='loadPreset'){const data=p.presets[i];p.lab={...data.lab};gear={...data.gear};region=data.region;p.seed=data.seed;tab=0}
  saveProfile(p);return entry()
 }
 action(a)
})


let cursor=0,rate=1,playing=false,film=null,recordStream=null,replayTime=0
function toggleReplay(){
 if(cursor>=log.frames.length-1)cursor=0
 playing=!playing;$('toggle').textContent=playing?'Pause':'Play'
}
function startReplay(){
 if(!log?.frames?.length)return toast('No replay available')
 run=playback(log,view.environment({...log.s}))
 view.race(run)
 view.cam=5;view.resetCam()
 cursor=0;playing=true;rate=1;vectors=false;replayTime=0
 const ctl=(a,t)=>btn(a,t,'soft')
 display('replay','<div class="hud"><div class="block left top"><div class="tag">Replay · '+modes[run.mode][0]+'</div><h3 id="filmTitle"></h3></div><div class="block right top row">'+ctl('camera','Camera')+ctl('vectors','Wind')+icon('photo','Screenshot')+(window.MediaRecorder&&view.canvas.captureStream?ctl('film','Record WebM'):'')+icon('close','Home','home')+'</div></div><div class="strip">'+ctl('prev','−1')+'<button id="toggle" data-do="toggle" class="soft">Pause</button>'+ctl('step','+1')+'<button data-do="rate" class="soft" id="rate">1×</button><div class="grow"><canvas id="graph" width="900" height="80" aria-label="Route and speed graph"></canvas><input type="range" min="0" step="1" max="'+(log.frames.length-1)+'" id="seek" value="0"></div><small id="ftime"></small></div>')
 $('seek').oninput=e=>{playing=false;cursor=+e.target.value;replayTick(0)}
 replayTick(0)
}
function replayTick(dt){
 const end=log.frames.length-1
 if(playing)cursor=Math.min(cursor+dt*rate*18,end)
 if(cursor>=end){playing=false;stopFilm()}
 seek(log,run,cursor)
 replayTime+=dt
 if(replayTime>.055||!dt||!playing){
  replayTime=0
  $('seek').value=Math.floor(cursor)
  $('toggle').textContent=playing?'Pause':'Play'
  $('filmTitle').textContent=cameras[view.cam]+' · '+Math.round(run.cars[0].speed*3.6)+' km/h'
  $('ftime').textContent=clock(run.time)+' / '+clock(log.frames.at(-1)[0])
  drawReplay(log,$('graph'),cursor)
 }
}
function stopFilm(){
 if(film?.state==='recording')film.stop()
 recordStream?.getTracks().forEach(t=>t.stop())
 film=recordStream=null
 const b=root.querySelector('[data-do="film"]')
 if(b)b.textContent='Record WebM'
}
function replayAction(a){
 if(a==='toggle')toggleReplay()
 if(a==='rate'){rate=rate===1?.5:rate===.5?.25:1;$('rate').textContent=rate+'×'}
 if(a==='prev'||a==='step'){playing=false;cursor=clamp(Math.floor(cursor)+(a==='prev'?-1:1),0,log.frames.length-1);replayTick(0)}
 if(a==='camera')camera()
 if(a==='vectors'){vectors=!vectors;toast(vectors?'Lime · wind    Blue · apparent':'Vectors off')}
 if(a==='photo')view.capture()
 if(a==='film'){
  if(film)return stopFilm()
  try{
   if(!MediaRecorder.isTypeSupported('video/webm'))throw Error()
   recordStream=view.canvas.captureStream(30)
   film=new MediaRecorder(recordStream,{mimeType:'video/webm'});const chunks=[]
   film.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
   film.onstop=()=>{if(chunks.length)download(new Blob(chunks,{type:'video/webm'}),'Wind-Rider.webm')}
   film.start(1000)
   if(!playing)toggleReplay()
   root.querySelector('[data-do="film"]').textContent='Stop & save'
  }catch{stopFilm();toast('WebM recording unavailable in this browser')}
 }
}
frame(performance.now())
$('boot').className='hide'
setTimeout(()=>$('boot')?.remove(),500)

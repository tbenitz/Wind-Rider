import * as T from '../vendor/three.module.min.js'
import {skyVertex, skyFragment, terrainVertex, terrainFragment} from './atmosphere.js'
import {dress} from './scenery.js'

const {sin,cos,PI,abs,max,min,floor,round}=Math
const clamp=v=>max(0,min(1,v))
function smooth(a,b,x){const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}

function texture(pixel) {
  const tex=new T.DataTexture(new Uint8Array(pixel),1,1,T.RGBAFormat)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipMapLinearFilter
  tex.generateMipmaps=true
  tex.needsUpdate=true
  return tex
}
const ground=texture([250,127,127,127]),ridges=texture([0,0,0,0])
ground.anisotropy=2
let resolveAtlas
export const landscapeReady=new Promise(resolve=>{resolveAtlas=resolve})
ridges.wrapT=T.ClampToEdgeWrapping
function applyTexture(name,w,h,data) {
  const tex=name==='ground'?ground:ridges
  tex.dispose()
  tex.image={width:w,height:h,data}
  tex.needsUpdate=true
  if(name==='ground')resolveAtlas()
}
if(typeof window!=='undefined') {
  const fallback=()=>import('./atlas.js').then(({bake})=>bake(applyTexture))
  try {
    const job=new Worker(new URL('./atlas.js', import.meta.url),{type:'module'})
    job.onmessage=({data:{name,w,h,data}})=>applyTexture(name,w,h,data)
    job.onerror=fallback
  } catch {fallback()}
} else resolveAtlas()

// A compact high dynamic range probe for metal, carbon and visor highlights.
let environment
function probe(){
  if(environment)return environment
  const w=256,h=128, data=new Uint16Array(w*h*4)
  for(let y=0;y<h;y++){
    const el=(y/(h-1)-.5)*PI, f=sin(el)
    for(let x=0;x<w;x++){
      const az=(x/w-.5)*PI*2, i=(x+y*w)*4
      const sunDot=max(0,-cos(az)*cos(el)*.605+f*.414-sin(az)*cos(el)*.681)
      const highlight=14*Math.pow(sunDot,178)+63*Math.pow(sunDot,1650)
      let c=f<0?[.8,.795,.745]:f<.13+.054*sin(az*14)?[.15,.174,.21]:[.23+.59*(1-f),.48+.52*(1-f),1.13]
      for(let j=0;j<3;j++)data[i+j]=T.DataUtils.toHalfFloat(c[j]+highlight*(1-j*.1))
      data[i+3]=T.DataUtils.toHalfFloat(1)
    }
  }
  environment=new T.DataTexture(data,w,h,T.RGBAFormat,T.HalfFloatType)
  environment.mapping=T.EquirectangularReflectionMapping
  environment.needsUpdate=true
  return environment
}
const colors={
  'Salt':[.933,.928,.898], 'Packed sand':[.791,.666,.479], 'Loose sand':[.923,.724,.469],
  'Ice':[.461,.682,.78], 'Snow':[.933,.959,.992], 'Grass':[.469,.548,.225],
  'Rock':[.345,.332,.31], 'Mud':[.337,.256,.188], 'Water':[.11,.429,.52],
  'Gravel':[.569,.534,.486], 'Asphalt':[.335,.352,.363]
}
export function groundModel(settings) {
  const region=settings.region, seed=settings.seed*.317
  function waves(x,z) {return sin(x*.022+seed+sin(z*.008))*cos(z*.018-seed*.31)+.35*cos(x*.046+z*.051)}
  const coast=z=>-50+12*sin(z*.014+seed)+5*sin(z*.037)
  const shore=(x,z)=>.45+sin(z*.035+sin(x*.02)+seed*.2)+.4*sin(x*.042-z*.017)
  function height(x,z) {
    switch(region) {
      case 0:return 0
      case 1:{
        const d=x-coast(z)
        return d<=0?-.3: -.3+.35*smooth(0,20,d)+smooth(80,230,d)*(4.45+4*waves(x,z))
      }
      case 2:{
        const offset=x*.023+z*.034+sin(x*.023+seed)
        return (.24+.76*smooth(0,80,abs(x)+abs(z)))*(5*sin(offset)+.91*sin(2*offset+1.1)+1.9*waves(x,z)+.38*sin(x*.054-z*.127))
      }
      case 3:return .095*smooth(25,240,abs(x))*waves(x,z)
      case 4:case 5:{
        const side=abs(x)-75+20*sin(z*.01+seed)
        let ridge=smooth(0,region===4?260:130,side)
        return waves(x,z)*(1.05+ridge*17)+ridge*(region===4?52:26)+.32*sin(z*.025)
      }
      case 6:case 8:return 0
      case 7:return 4.4*waves(x,z)+2.3*sin(x*.006+z*.014+seed)+.27*sin(x*.082+z*.043)
      case 9:return 2.48*waves(x,z)+.29*sin(x*.17)*cos(z*.08)+.035*sin(z*1.6)
      case 10:return max(0,shore(x,z))*.32
      default:return 1.22*waves(x,z)+.22*cos(x*.11-z*.055)
    }
  }
  function surface(x,z) {
    if(settings.surface && settings.surface!=='Auto' && colors[settings.surface])return settings.surface
    switch(region) {
      case 0:return 'Salt'
      case 1:return x<coast(z)?'Water':x>55?'Loose sand':'Packed sand'
      case 2:return waves(x,z)<-.59?'Packed sand':'Loose sand'
      case 3:return abs(x)>38 && waves(x,z)>.86?'Snow':'Ice'
      case 4:return abs(x)<12+8*sin(z*.02)?'Gravel':height(x,z)>36?'Snow':'Grass'
      case 5:return abs(x)>78?'Rock':waves(x,z)<.15?'Gravel':'Packed sand'
      case 6:return abs(x)<21||abs(z%240)<9?'Asphalt':waves(x,z)>.56?'Grass':'Gravel'
      case 7:return abs(x-15*sin(z*.028))<3.8?'Gravel':settings.weather==='Rain'&&waves(x,z)<-.56?'Mud':'Grass'
      case 8:return abs(x)<14||abs(z%110)<12?'Asphalt':'Gravel'
      case 9:return waves(x,z)<.1?'Gravel':'Rock'
      case 10:return shore(x,z)<0?'Water':shore(x,z)<.21?'Mud':'Packed sand'
      default:return waves(x,z)<-.4?'Mud':'Gravel'
    }
  }
  return {height,surface,obstacles:[]}
}

// A snapped, graded grid keeps world-space samples fixed as each level
// streams in. Near the vehicle cells are one meter, in the distance 128 m.
function terrain(world,settings,uniforms,q) {
  const geo=new T.BufferGeometry()
  const fields={position:3,normal:3,soil:3,kinds:4,salt:1}
  const n=[7,10,13,16][q], size=settings.region===0?49:(n*10+16)**2
  for(const [key,len] of Object.entries(fields)){
    const attr=new T.BufferAttribute(new Float32Array(size*len),len)
    attr.setUsage(T.DynamicDrawUsage)
    geo.setAttribute(key,attr)
  }
  const indices=new T.BufferAttribute(new Uint32Array(size*6),1)
  geo.setIndex(indices)
  function axis(c) {
    if(settings.region===0)return [c-2000,c-128,c-10,c,c+10,c+128,c+2000]
    const a=[c-2500,c+2500]
    for(let s=1;s<=128;s*=2){
      const start=Math.ceil((c-n*s)/s)*s
      for(let i=start;i<=c+n*s;i+=s)if(s===1 || abs(c-i)>n*s*.5)a.push(i)
    }
    return a.sort((a,b)=>a-b)
  }
  const material=new T.ShaderMaterial({vertexShader:terrainVertex,fragmentShader:terrainFragment,
    lights:true,defines:{DETAIL:q},uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),...uniforms}})
  const mesh=new T.Mesh(geo,material)
  mesh.receiveShadow=true
  mesh.frustumCulled=false
  const flat=[0,6,8].includes(settings.region)
  const interval=settings.region===0?128:flat?24:8
  let lastX,lastZ,lastSurface,oldX=[],oldZ=[],oldHeights=new Float32Array(size),heights=new Float32Array(size),surfaces=new Array(size),oldSurfaces=new Array(size)
  function refresh(x,z) {
    const cx=round(x/interval)*interval, cz=round(z/interval)*interval
    const key=settings.surface+settings.weather
    if(lastX===cx && lastZ===cz && lastSurface===key)return
    if(lastSurface!==key)oldX=oldZ=[]
    lastX=cx;lastZ=cz;lastSurface=key
    const X=axis(cx),Z=axis(cz),w=X.length,d=Z.length
    const {position,soil,kinds,salt,normal}=geo.attributes
    // Reuse the overlapping portion of the previous grid without repeating
    // surface classification and heightfield sampling on each stream step.
    const fromX=X.map(v=>oldX.indexOf(v)),fromZ=Z.map(v=>oldZ.indexOf(v))
    let i=0,j=0
    for(let iz=0;iz<d;iz++)for(let ix=0;ix<w;ix++,i++){
      const xx=X[ix],zz=Z[iz]
      const hit=fromX[ix]>=0 && fromZ[iz]>=0
      const id=fromX[ix]+fromZ[iz]*oldX.length
      const h=hit?oldHeights[id]:world.height(xx,zz)
      const s=hit?oldSurfaces[id]:world.surface(xx,zz)
      heights[i]=h;surfaces[i]=s
      const c=colors[s]
      position.setXYZ(i,xx,h,zz)
      if(settings.region===9)soil.setXYZ(i,c[0]*.54,c[1]*.53,c[2]*.54)
      else if(settings.region===5 && s==='Rock')soil.setXYZ(i,.66,.34,.187)
      else soil.setXYZ(i,c[0],c[1],c[2])
      kinds.setXYZW(i,s==='Loose sand'||s==='Packed sand'?1:0,s==='Water'?1:0,s==='Ice'?1:0,s==='Asphalt'?1:0)
      salt.setX(i,s==='Salt'?1:0)
      if (iz<d-1&&ix<w-1){
        indices.setXYZ(j,i,i+w,i+1)
        indices.setXYZ(j+3,i+1,i+w,i+w+1)
        j+=6
      }
    }
    for(let z=0,k=0;z<d;z++)for(let x=0;x<w;x++,k++){
      if(flat || !x || !z || x===w-1 || z===d-1)normal.setXYZ(k,0,1,0)
      else normal.setXYZ(k,(heights[k-1]-heights[k+1])/(X[x+1]-X[x-1]),1,(heights[k-w]-heights[k+w])/(Z[z+1]-Z[z-1]))
    }
    geo.setDrawRange(0,j)
    indices.needsUpdate=true
    for(const a of Object.values(geo.attributes))a.needsUpdate=true
    oldX=X;oldZ=Z
    const cachedHeights=oldHeights,cachedSurfaces=oldSurfaces
    oldHeights=heights;heights=cachedHeights
    oldSurfaces=surfaces;surfaces=cachedSurfaces
  }
  refresh(0,0)
  return {mesh,refresh}
}
const value=v=>({value:v})
const weather={
  // Cloud density, haze, precipitation, dust, snow
  'Clear':[0,0,0,0,0], 'Overcast':[.78,.11,0,0,0], 'Rain':[.87,.24,1,0,0],
  'Thunderstorm':[.985,.42,1,0,0], 'Fog':[.38,.94,.27,0,0],
  'Snow':[.659,.45,.075,0,1], 'Blizzard':[.86,1,.093,0,1], 'Dust storm':[.62,.92,0,1,0]
}
export function createLandscape(scene,renderer,settings,quality,windAt) {
  const q=Number.isInteger(quality)?Math.min(3,Math.max(0,quality)):1, region=settings.region
  const group=new T.Group(),world=groundModel(settings)
  const sun=new T.DirectionalLight(0xffe7ca,2.25)
  const hemi=new T.HemisphereLight(0xe4f0ff,0xffedd8,1.05)
  if(q>0){
    sun.castShadow=true
    sun.shadow.mapSize.setScalar([0,1024,1536,2048][q])
    const a=[0,16,22,26][q]
    Object.assign(sun.shadow.camera,{left:-a,right:a,top:a,bottom:-a,near:.5,far:185})
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.bias=-.00031
    sun.shadow.normalBias=.012
    sun.shadow.radius=1.6
  }
  group.add(sun,sun.target,hemi)
  const previousEnv=scene.environment, previousFog=scene.fog
  scene.environment=probe()
  scene.fog=new T.FogExp2(0xd4d9e0,.0012)
  const occSize=q===0?256:512
  const occlusion=new T.DataTexture(new Uint8Array(occSize*occSize),occSize,occSize,T.RedFormat)
  occlusion.magFilter=occlusion.minFilter=T.LinearFilter
  const uniforms={
    uOcc:value(occlusion),uOccMap:value(new T.Vector3()),
    uRidges:value(ridges),uRelief:value(ground),uSun:value(new T.Vector3()),
    uDay:value(1),uStorm:value(0),uSunset:value(0),uClock:value(0),uRegion:value(region),
    uDust:value(0),uFlash:value(0),uOffset:value((settings.seed-41)*.117+region*.213),uFlow:value(new T.Vector2()),uRain:value(0),uSnow:value(0),uFog:value(0)
  }
  const sky=new T.Mesh(new T.BoxGeometry(1,1,1),new T.ShaderMaterial({
    vertexShader:skyVertex,fragmentShader:skyFragment,uniforms,defines:{DETAIL:q},depthWrite:false,
    side:T.BackSide,toneMapped:false
  }))
  sky.frustumCulled=false
  sky.renderOrder=10
  const floorMesh=terrain(world,settings,uniforms,q)
  group.add(sky,floorMesh.mesh)
  scene.add(group)
  const details=dress(group,world,settings,q,uniforms,windAt)
  const lightWarm=new T.Color(0xffe9cf),dusk=new T.Color(0xff9e58),moon=new T.Color(0x96bfff)
  const brightFog=new T.Color(0xd8e1ea),dimFog=new T.Color(0x394051),dustFog=new T.Color(0xd5a680)
  function update(camera,car,t,dt=.016){
    const x=car.x,z=car.z
    const [cover,mist,rain,dust,snow]=weather[settings.weather]||weather.Clear
    const front=.56*sin(t*.11+x*.003+settings.seed)+.44*sin(t*.26+z*.0018)
    const cloud=clamp(cover*(.944+.098*front)),haze=clamp(mist*(.871+.169*front))
    const a=(settings.time-12)*PI/12,day=smooth(-.2,.16,cos(a)),sunset=(1-smooth(.03,.47,cos(a)))*day
    const sunDir=uniforms.uSun.value.set(-sin(a)*.74,max(.075,abs(cos(a))*.84),-.81).normalize()
    const flash=settings.weather==='Thunderstorm'?Math.pow(max(0,cos(t*.84)),180)*.82*abs(cos(t*15)):0
    const wind=windAt(x,z,t,settings,world)
    uniforms.uClock.value=t
    uniforms.uDay.value=day
    uniforms.uSunset.value=sunset
    uniforms.uStorm.value=cloud
    uniforms.uFog.value=haze
    uniforms.uRain.value=rain
    uniforms.uSnow.value=snow
    uniforms.uDust.value=dust
    uniforms.uFlash.value=flash
    const flow=uniforms.uFlow.value
    if(Math.abs((world.lastTime??t)-t)>.25)flow.set(t*wind.x,t*wind.z)
    else {flow.x+=wind.x*(t-(world.lastTime??t));flow.y+=wind.z*(t-(world.lastTime??t))}
    world.lastTime=t
    sky.position.copy(camera.position)
    floorMesh.refresh(x,z)
    sun.target.position.set(x,world.height(x,z),z)
    sun.position.copy(sun.target.position).addScaledVector(sunDir,91)
    sun.color.copy(lightWarm).lerp(dusk,sunset).lerp(moon,1-day)
    sun.intensity=(.41+1.99*day)*(1-cloud*.83)+flash*4
    hemi.intensity=.24+.81*day+flash
    scene.environmentIntensity=.074+.58*day*(1-cloud*.5)
    scene.fog.color.copy(brightFog).lerp(dimFog,1-day+.41*cloud*day).lerp(dustFog,dust*.85)
    scene.fog.density=.00132+.007*haze
    details.update(car,camera,t,dt,wind)
  }
  function dispose(){
    details.dispose?.()
    scene.remove(group)
    const disposable=new Set()
    group.traverse(o=>{
      if(o.geometry)disposable.add(o.geometry)
      if(o.material)for(const m of [o.material].flat()){
        if(m.map)disposable.add(m.map)
        disposable.add(m)
      }
      if(o.isInstancedMesh)disposable.add(o)
    })
    for(const asset of disposable)asset.dispose()
    sun.shadow.dispose()
    occlusion.dispose()
    if(scene.environment===environment)scene.environment=previousEnv
    scene.fog=previousFog
  }
  return Object.assign(world,{update,dispose,sun})
}

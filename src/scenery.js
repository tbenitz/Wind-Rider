import * as T from '../vendor/three.module.min.js'
const {sin,cos,PI,abs,max,min,round,floor}=Math
function random(x,z,seed) {
  let v=Math.imul(x,73856093)^Math.imul(z,19349663)^Math.imul(seed,83492791)
  return ()=>{v=(Math.imul(1664525,v)+1013904223)>>>0;return v/4294967296}
}

// Bake a small group of colored components into one instanced draw.
function model(type) {
  const pts=[],rgb=[],rand=random(104,4,1)
  const add=(geo,color,x,y,z)=> {
    if(geo.index)geo=geo.toNonIndexed()
    const p=geo.attributes.position
    const c=new T.Color(color)
    for(let i=0;i<p.count;i++){
      pts.push(x+p.getX(i),y+p.getY(i),z+p.getZ(i))
      rgb.push(c.r,c.g,c.b)
    }
    geo.dispose()
  }
  const box=(x,y,z,w,h,d,c)=>add(new T.BoxGeometry(w,h,d),c,x,y,z)
  const tube=(y,a,b,h,c,n=10)=>add(new T.CylinderGeometry(a,b,h,n),c,0,y,0)
  const ivory=0xeeeae0,red=0xea491b, metal=0x687581,coal=0x202930,blue=0x386381
  if(type==='turbine'){
    tube(.48,.011,.026,1.055,ivory)
    tube(.035,.0258,.026,.013,red)
    box(0,1,-.021,.058,.053,.113,ivory)
    box(0,1.023,-.019,.061,.006,.084,coal)
    box(0,1.034,-.042,.009,.016,.009,red)
  }else if(type==='rotor'){
    for(let i=0;i<3;i++){
      const shape=new T.Shape()
      shape.moveTo(-.008,0);shape.lineTo(-.018,.097);shape.lineTo(.005,.42)
      shape.lineTo(.018,.415);shape.lineTo(.026,.096);shape.lineTo(.008,0);shape.closePath()
      const a=i*PI*2/3
      add(new T.ShapeGeometry(shape).rotateZ(a),ivory,0,0,0)
      add(new T.BoxGeometry(.014,.025,.004).translate(.010,.387,0).rotateZ(a),red,0,0,0)
    }
    add(new T.SphereGeometry(.033,8,6),ivory,0,0,0)
  }else if(type==='beacon'){
    tube(.44,.073,.138,.94,ivory)
    tube(.46,.098,.11,.163,red)
    tube(.23,.114,.127,.146,red)
    tube(.69,.082,.094,.16,red)
    tube(.877,.113,.11,.024,coal)
    tube(.93,.068,.07,.101,blue)
    tube(1.,.008,.102,.058,red)
    tube(1.053,.004,.005,.067,coal)
    box(0,.061,.129,.057,.118,.019,coal)
  }else if(type==='tree'){
    tube(.25,.01,.026,.75,0x4b3625,5)
    for(let i=0;i<8;i++) {
      const y=.16+i*.101,R=.178-.0158*i
      const c=new T.Color(i>4?0x45643f:0x2a442c)
      for(let j=0;j<12;j++){
        const a=j*.5236+i*1.03,r=R*(.66+.53*rand()),h=y-rand()*.063
        const P=[0,y+.168,0],L=[r*.64*cos(a-.49),h+.046,r*.64*sin(a-.49)],M=[r*cos(a),h,r*sin(a)],B=[r*.8*cos(a+.55),h+.02,r*.8*sin(a+.55)]
        pts.push(...P,...M,...L,...P,...B,...M)
        for(const m of [1.43,.76,.63,1.28,.69,.82])rgb.push(c.r*m,c.g*m,c.b*m)
      }
    }
  }else if(type==='office'){
    box(0,.498,0,1,1,1,0x547182)
    box(0,.967,0,1.02,.025,1.02,0xe3dfd6)
    box(0,.076,0,1.06,.152,1.06,0x4f555a)
    box(0,.155,0,1.09,.014,1.09,ivory)
    box(-.09,1.024,.078,.51,.058,.45,metal)
    box(-.23,1.093,.184,.012,.099,.013,metal)
    for(const a of [-.489,.489])for(const b of [-.489,.489])box(a,.565,b,.065,.82,.065,0xcac6b9)
  }else if(type==='tower'){
    tube(.39,.133,.174,.866,ivory,8)
    tube(.817,.329,.152,.123,metal,8)
    tube(.907,.303,.267,.099,blue,8)
    tube(.976,.365,.36,.042,coal,8)
    box(.06,1.031,.055,.111,.056,.133,ivory)
    tube(1.112,.009,.012,.244,red,6)
    for(let i=0;i<3;i++)tube(.83+i*.109,.338,.338,.012,ivory,8)
  }else if(type==='hangar'){
    box(0,.316,0,2.45,.69,2.16,metal)
    box(0,.696,0,2.15,.19,2.165,metal)
    for(const s of [-1,1]){
      add(new T.BoxGeometry(1.387,.068,2.32).rotateZ(-s*.257),0xc9c5bc,.646*s,.81,0)
      box(0,.298,s*1.087,1.87,.597,.026,coal)
      box(0,.531,s*1.102,1.86,.057,.009,0x98b5c1)
      box(0,.648,s*1.097,2.42,.049,.039,red)
      for(let x=-.938;x<=.96;x+=.1875)box(x,.309,s*1.105,.016,.618,.02,metal)
    }
  }else if(type==='grass'){
    for(let i=0;i<14;i++){
      const x=(rand()-.5)*.9,z=(rand()-.5)*.87,h=.38+.68*rand(),a=rand()*PI
      const dx=.046*cos(a),dz=.046*sin(a)
      pts.push(x-dx,-.12,z-dz,x+dx,-.12,z+dz,x*1.57,h,z*1.57)
      const c=new T.Color(i%3?0x999643:0xc2ad5d)
      rgb.push(c.r*.31,c.g*.32,c.b*.31,c.r*.34,c.g*.37,c.b*.34,c.r*1.52,c.g*1.52,c.b*1.52)
    }
  }else if(type==='mesa'){
    // Undercut strata, fractured edges and fluted weathering gullies.
    const n=17
    let prev
    for(let i=0;i<=13;i++){
      const ring=[]
      const y=[-.51,-.08,.032,.096,.21,.227,.38,.57,.599,.73,.748,.86,.956,.99][i]
      const radius=[1.23,1.16,1.09,.921,.84,.713,.687,.68,.76,.693,.55,.534,.562,.461][i]
      for(let j=0;j<n;j++){
        const a=j*PI*2/n+.025*sin(23*y)
        const r=radius*(1+sin(4*a+.71*y)*.074+cos(8*a)*.087+.038*sin(3*a+y*6)+sin(6*a)*.087)
        ring.push([cos(a)*r+.14*sin(3*y),y+.036*sin(a*3+.2*y)+.021*rand(),sin(a)*r*.892])
      }
      if(prev)for(let j=0;j<n;j++){
        const k=(j+1)%n
        const c=new T.Color([0x844733,0x975237,0xa66346,0x985130,0xb56540,0x975137,0xc96f46,0xb46a45,0xa45436,0xcd7851,0xbd6f46,0xca7955,0xdc8760][i-1])
        pts.push(...prev[j],...ring[k],...prev[k], ...prev[j],...ring[j],...ring[k])
        for(let l=0;l<6;l++)rgb.push(c.r,c.g,c.b)
        if(i===13){
          pts.push(...ring[j],.124,.992,0,...ring[k])
          for(let l=0;l<3;l++)rgb.push(c.r,c.g,c.b)
        }
      }
      prev=ring
    }
  }else{
    const geo=new T.DodecahedronGeometry(1,1),p=geo.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      const f=.91+.13*sin(x*20+y*8+z*19)
      p.setXYZ(i,x*f+y*.19,y*f,z*f)
    }
    add(geo,0xffffff,0,0,0)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.computeVertexNormals()
  return geo
}

function material(type,uniforms){
  const double=type==='tree'||type==='grass'||type==='rotor'
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:double?T.DoubleSide:T.FrontSide})
  if(type==='grass'||type==='tree'){
    mat.onBeforeCompile=shader=>{
      shader.uniforms.uClock=uniforms.uClock
      shader.uniforms.uBreeze=uniforms.uBreeze
      shader.vertexShader='uniform float uClock; uniform vec2 uBreeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float bend=clamp(position.y,0.,1.);
        vec2 root=instanceMatrix[3].xz;
        float flutter=sin(dot(root,vec2(.37,.19))-uClock*3.7);
        vec2 change=uBreeze*bend*bend*(.71+.23*flutter)*${type==='grass'?'.025':'.00163'};
        transformed.xz+=vec2(dot(normalize(instanceMatrix[0].xz),change),dot(normalize(instanceMatrix[2].xz),change));
      `)
    }
  }
  if(type==='office'||type==='mesa'||type==='rock'){
    mat.onBeforeCompile=shader=>{
      shader.uniforms.uRelief=uniforms.uRelief
      shader.vertexShader='varying vec3 pos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npos=position;')
      shader.fragmentShader='varying vec3 pos; uniform sampler2D uRelief;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        float bright=.5+.5*sin((pos.x*.96+pos.z*.28)*94.+pos.y*52.);
        ${type==='office'?`
        if (pos.y>.165 && pos.y<.955 && min(abs(pos.x),abs(pos.z))<.449) {
          vec2 grid=vec2((pos.x+pos.z)*17.,pos.y*23.);
          float windows=step(.11,fract(grid.x))*step(.22,fract(grid.y));
          vec2 id=floor(grid);
          float tint=fract(sin(dot(id,vec2(34.24,54.19)))*1234.);
          diffuseColor.rgb=mix(vec3(.39,.425,.42),diffuseColor.rgb*(.32+.93*tint+pos.y*.3),windows);
        }`:`
        vec2 p=vec2(pos.x+.67*pos.z,pos.y);
        vec4 fine=texture2D(uRelief,p*vec2(.36,1.69));
        float gullies=texture2D(uRelief,p*vec2(.73,.164)).a;
        float layer=sin(pos.y*182.+sin(pos.x*7.)+pos.z*9.+fine.a*17.);
        diffuseColor.rgb*=(.38+.77*fine.a+.46*gullies+.117*layer+.16*(fine.g-.5))*( .76+.31*smoothstep(-.1,.62,pos.y) );
        `}
      `)
    }
  }
  mat.customProgramCacheKey=()=>type
  return mat
}

export function dress(group,world,settings,quality,uniforms,windAt) {
  const region=settings.region
  const item=new T.Object3D(),meshMap={},breeze=new T.Vector2(),rotors=[]
  uniforms.uBreeze={value:breeze}
  const blades=[410,920,1740,2900][quality]
  function mesh(type){
    if(!meshMap[type]){
      const obj=new T.InstancedMesh(model(type),material(type,uniforms),type==='grass'?blades:170)
      obj.count=0
      obj.frustumCulled=false
      obj.castShadow=quality>0&&type!=='grass'
      obj.receiveShadow=quality>0
      group.add(obj)
      meshMap[type]=obj
    }
    return meshMap[type]
  }
  function add(type,x,y,z,sx,sy,sz,yaw=0,tint=0xffffff,spin=0) {
    const obj=mesh(type)
    if(obj.count>=obj.instanceMatrix.count)return
    item.position.set(x,y,z)
    item.scale.set(sx,sy,sz)
    item.rotation.set(0,yaw,spin,'YXZ')
    item.updateMatrix()
    obj.setMatrixAt(obj.count,item.matrix)
    obj.setColorAt(obj.count,new T.Color(tint))
    obj.count++
  }
  function flush(obj){
    obj.instanceMatrix.needsUpdate=true
    if(obj.instanceColor)obj.instanceColor.needsUpdate=true
  }

  // The same cells generate visible obstacles, aerodynamics and collision radii.
  const stride=region===8?81:region===7?172:region===4?97:141
  let lastX,lastZ,fieldX,fieldZ,phase=0,previousTime
  function obstacle(ix,iz) {
      const rand=random(ix,iz,settings.seed),u=rand(),v=rand(),k=rand()
      const align=region===8||region===7||region===6
      let X=(ix+.5+(align?0:(rand()-.5)*.76))*stride
      let Z=(iz+.5+(align?0:(rand()-.5)*.74))*stride
      let type='rock',w=2+k*4,h=w*(.55+v*.8),angle=u*6.28,r=.96*w,color=0x857765
      if(region===0){
        if(u<.84||abs(X)<180)return null
        w=3.2+6.8*k;r=w;h=w*.5;color=0x967c61
      }else if(region===1||region===10) {
        if(X<0)return null
        if(ix===0&&iz%5===-1){
          type='beacon';w=h=28;r=3.8;X=68
        }else if(u<.4)return null
      }else if(region===2||region===5) {
        if(region===2&&v<.6)return null
        type='mesa';w=6+18*k;h=(region===5?27:11)+v*31;r=w;color=0xffffff
      }else if(region===3||region===4) {
        if(region===3&&abs(X)<152&&u>.18)return null
        if(v<.84){type='tree';w=h=8+13*k;r=.9;color=region===3?0xb2ced6:0xffffff}
        else color=region===3?0xc6ddea:0x86807a
      }else if(region===6){
        if(u<.55&&abs(ix)>1)return null
        type=(iz%5===0&&ix===0)?'tower':'hangar'
        w=h=type==='tower'?28:10+5*k
        r=w*(type==='tower'?.17:1.27);angle=PI*.5;color=0xffffff
      }else if(region===7){
        if(k<.44)return null
        type='turbine';w=h=46+12*v;r=1.68;color=0xffffff
      }else if(region===8){
        if(ix===0||ix===-1)X=ix===0?76:-76
        if(ix===1||ix===-2)return null
        if(k<.11)return null
        type='office';w=34+17*v;h=27+94*u;r=w*.554;angle=0;color=u<.4?0xd7e6e4:0xffffff
      }else if(region===9){
        w=r=5+9*k;h=w*(.67+v);color=0x4e4640
      }else if(region===11){
        if(k<.81)return null
        type='hangar';w=h=7+7*v;r=w*1.27;color=0xd2bda2
      }
      if(abs(X)-r<48||Math.hypot(X,Z)-r<60)return null
      return {X,Z,type,w,h,angle,r,color,k}
  }
  world.clear=(x,z,r)=>{
    const cx=floor(x/stride),cz=floor(z/stride)
    for(let ix=cx-1;ix<=cx+1;ix++)for(let iz=cz-1;iz<=cz+1;iz++){
      const node=obstacle(ix,iz)
      if(node && Math.hypot(node.X-x,node.Z-z)<node.r+r)return false
    }
    return true
  }
  function stream(x,z,t){
    const cx=floor(x/stride),cz=floor(z/stride)
    if(cx===lastX&&cz===lastZ)return
    lastX=cx;lastZ=cz
    const previous=new Map(rotors.map(r=>[r.id,r]))
    world.obstacles.length=rotors.length=0
    for(const [type,obj] of Object.entries(meshMap))if(type!=='grass')obj.count=0
    for(let ix=cx-6;ix<=cx+6;ix++)for(let iz=cz-6;iz<=cz+6;iz++){
      const node=obstacle(ix,iz)
      if(!node) continue
      let {X,Z,type,w,h,angle,r,color,k}=node
      const Y=world.height(X,Z)
      world.obstacles.push({x:X,z:Z,r,height:h,type})
      if(type==='turbine'){
        const wind=windAt(X,Z,t,settings,world)
        angle=Math.atan2(-wind.x,-wind.z)
        const id=ix+','+iz
        rotors.push(previous.get(id)||{id,x:X,y:Y+h,z:Z,h,angle,target:angle,spin:k*6.28,speed:wind.speed})
      }
      add(type,X,Y,Z,w,h,w,angle,color)
    }
    for(const m of Object.values(meshMap))flush(m)
    occlusion(world.obstacles,uniforms,settings.time,(cx+.5)*stride,(cz+.5)*stride,13*stride)
  }
  function meadow(x,z) {
    if(![1,4,6,7,10].includes(region))return
    const cx=round(x/22),cz=round(z/22)
    if(cx===fieldX&&cz===fieldZ)return
    fieldX=cx;fieldZ=cz
    const grass=mesh('grass');grass.count=0
    for(let ix=cx-2;ix<=cx+2;ix++)for(let iz=cz-2;iz<=cz+2;iz++){
      const rand=random(ix,iz,settings.seed+48)
      for(let i=0;i<floor(blades/25);i++){
        const X=(ix+rand()-.5)*22,Z=(iz+rand()-.5)*22
        const scale=.19+.41*rand(),angle=rand()*PI
        if(world.surface(X,Z)!=='Grass'&&!((region===1||region===10)&&X>20 &&world.surface(X,Z)!=='Water'))continue
        add('grass',X,world.height(X,Z),Z,scale,scale,scale,angle)
      }
    }
    flush(grass)
  }
  stream(0,0,0)
  const weather=motes(group,world,settings,quality)
  return {
    update(car,camera,t,dt,wind) {
      stream(car.x,car.z,t)
      meadow(car.x,car.z)
      if(settings.vegetation===false)breeze.setScalar(0)
      else breeze.set(wind.x,wind.z)
      const seconds=min(.2,max(0,t-(previousTime??t)))
      previousTime=t
      if(rotors.length) {
        const obj=mesh('rotor'),towers=mesh('turbine')
        obj.count=towers.count=0
        // Stagger local samples. Each nacelle follows the wind at its own mast.
        phase=(phase+1)%12
        for(let i=0;i<rotors.length;i++){
          const a=rotors[i]
          if(i%12===phase){
            const flow=windAt(a.x,a.z,t,settings,world)
            a.speed=flow.speed
            a.target=Math.atan2(-flow.x,-flow.z)
          }
          const delta=a.target-a.angle
          a.angle+=Math.atan2(sin(delta),cos(delta))*seconds*.43
          a.spin+=seconds*min(1.67,a.speed*.073)
          const {x,y,z,h,angle}=a
          add('turbine',x,y-h,z,h,h,h,angle)
          add('rotor',x+h*.043*sin(angle),y,z+h*.043*cos(angle),h,h,h,angle,0xffffff,a.spin)
        }
        flush(obj);flush(towers)
      }
      weather(camera,t,seconds,wind)
    }
  }
}

// Camera-relative wrapped particles, advected by the measured local airflow.
function motes(group,world,settings,q){
  const count=[270,610,1320,1960][q]
  const coords=new Float32Array(count*3),start=new Float32Array(count*3),drops=new Float32Array(count*6)
  const drift=new T.Vector3(),rand=random(81,39,settings.seed)
  for(let i=0;i<start.length;i++)start[i]=rand()*68-34
  const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(coords,3)
  geo.setAttribute('position',pos.setUsage(T.DynamicDrawUsage))
  const mat=new T.PointsMaterial({size:.11,opacity:.49,transparent:true,depthWrite:false})
  const cloud=new T.Points(geo,mat);cloud.frustumCulled=false
  const rainGeo=new T.BufferGeometry(),lines=new T.BufferAttribute(drops,3)
  rainGeo.setAttribute('position',lines.setUsage(T.DynamicDrawUsage))
  const rainMat=new T.LineBasicMaterial({color:0xd6e6fc,transparent:true,opacity:.31,depthWrite:false})
  const streaks=new T.LineSegments(rainGeo,rainMat)
  streaks.frustumCulled=false
  group.add(cloud,streaks)
  const wrap=(a,range=68)=>a-range*round(a/range)
  return (camera,t,dt,wind)=>{
    const {x,y,z}=camera.position
    const w=settings.weather, rain=w==='Rain'||w==='Thunderstorm',snow=w==='Snow'||w==='Blizzard'
    const dust=w==='Dust storm'
    const height=world.height(x,z)
    const active=rain||snow||dust||wind.speed>13
    cloud.visible=active&&!rain;streaks.visible=rain
    if(!active)return
    const n=rain||snow||dust?floor(count*(.796+.202*sin(.34*t+settings.seed))):floor(count*.09)
    mat.color.set(snow?0xeaf5ff:rain?0xc7d8eb:dust?0xe6b47f:settings.region===0?0xfff1dc:0xc8b896)
    mat.size=snow?.097:rain?.063:dust?.17:.079
    mat.opacity=snow?.72:rain?.48:dust?.35:.36
    const v=rain?.42:snow?.78:1,range=rain?36:68
    drift.x+=wind.x*v*dt;drift.z+=wind.z*v*dt
    drift.y-=(rain?15.5:1.32)*dt
    for(let i=0;i<n*3;i+=3){
      coords[i]=x+wrap(start[i]+drift.x-x,range)
      coords[i+2]=z+wrap(start[i+2]+drift.z-z,range)
      coords[i+1]=rain||snow?y+wrap(start[i+1]+drift.y-y,range):
        height+.17+(dust?.17:.024)*(34+start[i+1])+.25*sin(start[i+1]+t*1.6)
      if(rain) {
        const j=i*2,len=.008+.007*(start[i+1]+34)/68
        drops[j]=coords[i];drops[j+1]=coords[i+1];drops[j+2]=coords[i+2]
        drops[j+3]=coords[i]-wind.x*v*len
        drops[j+4]=coords[i+1]+15.5*len
        drops[j+5]=coords[i+2]-wind.z*v*len
      }
    }
    if(rain){rainGeo.setDrawRange(0,n*2);lines.needsUpdate=true}
    else {geo.setDrawRange(0,n);pos.needsUpdate=true}
  }
}

// A low resolution contact and cast shadow field beyond the live shadow camera.
// Recomputed only when the center streams across a new cell.
function occlusion(items,uniforms,hour,X,Z,width) {
  const image=uniforms.uOcc.value.image
  const n=image.width, scale=n/width,data=image.data
  const a=(hour-12)*PI/12,ux=sin(a)*.74,uz=.81,norm=Math.hypot(ux,uz),dx=ux/norm,dz=uz/norm
  const incline=norm/max(.22,abs(cos(a))*.84)
  uniforms.uOccMap.value.set(X,Z,width)
  data.fill(0)
  for(const item of items){
    const tree=item.type==='tree',tower=item.type==='office',pole=item.type==='turbine'
    const radius=max(1,item.r*scale*(tree?3.6:pole?1.82:1.09))
    const length=min(156,item.height*incline)*scale
    const x=(item.x-X)*scale+n*.5,z=(item.z-Z)*scale+n*.5
    const loX=max(0,floor(x+min(0,dx*length)-radius*1.43)),hiX=min(n,x+max(0,dx*length)+radius*1.43)
    const loZ=max(0,floor(z-radius*1.43)),hiZ=min(n,z+dz*length+radius*1.43)
    for(let i=loZ;i<hiZ;i++)for(let j=loX;j<hiX;j++){
      const xx=j-x,zz=i-z
      const t=max(0,min(length,dx*xx+dz*zz))
      const d=Math.hypot(xx-dx*t,zz-dz*t)/radius
      const edge=tower?.95:1.-.52*t/(.001+length)
      const blur=tower?.26:.36
      const w=clamp01((edge+blur-d)/(blur*2))
      const strength=tree||pole?.53:.96
      data[i*n+j]=max(data[i*n+j],255*strength*w*w*(3-2*w))
    }
  }
  uniforms.uOcc.value.needsUpdate=true
}
function clamp01(v){return max(0,min(1,v))}

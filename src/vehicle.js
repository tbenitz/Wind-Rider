// Wind Rider | Parametric land yachts. All dimensions in metres.
// One indexed batch per moving subassembly and material family.
import * as T from '../vendor/three.module.min.js';

const PI=Math.PI, TAU=2*PI, {sin,cos,pow,min,max,abs,sqrt}=Math,
  sat=v=>max(0,min(1,v)), lerp=(x,y,t)=>x+(y-x)*t,
  mix=(a,b,t)=>a.map((v,k)=>lerp(v,b[k],t)), add=(a,b)=>a.map((v,k)=>v+b[k]),
  vec=a=>new T.Vector3(...a), tint=(c,s)=>new T.Color(c).multiplyScalar(s),
  black=0x10151b, carbon=0x202931, gun=0x384551, alloy=0x8b969e, chrome=0xc4d0d4,
  gold=0xce8435, white=0xfff8e8, rubber=0x191a1d, red=0xeb220b;
function tex(canvas) {
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}
function surface(w,h) {
  const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d');
}
function mat(roughness,metalness,options) {
  return new T.MeshStandardMaterial({roughness,metalness,side:T.DoubleSide,vertexColors:true,...options})
}
class Batch {
  constructor(low=false) {
    this.low=low; this.p=[];this.c=[];this.i=[];this.uv=[];
  }
  grid(cols,rows,color,fn,uv=null) {
    const offset=this.p.length/3, stride=cols+1, c=new T.Color();
    if(typeof color!=='function')c.set(color);
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const u=i/cols,v=j/rows;
      this.p.push(...fn(u,v,i,j));
      if(typeof color==='function') c.set(color(u,v,i,j));
      this.c.push(c.r,c.g,c.b);
      if(uv)this.uv.push(...uv(u,v,i,j));
      if(i&&j){const h=offset+j*stride+i;this.i.push(h-stride-1,h-stride,h,h-stride-1,h,h-1)}
    }
    return this;
  }
  quad(a,b,c,d,color,uv=null) {
    return this.grid(1,1,color,(_,__,i,j)=>j?(i?c:d):(i?b:a),uv)
  }
  rod(a,b,r,c=gun,R=r,n=this.low?4:8) {
    const axis=vec(b).sub(vec(a)).normalize(), side=axis.clone().cross(abs(axis.x)>.9?new T.Vector3(0,1,0):new T.Vector3(1,0,0)).normalize(),
      up=axis.clone().cross(side), e=side.toArray(), f=up.toArray();
    this.grid(n,1,c,(u,v)=>{const p=v?b:a,t=u*TAU,r0=v?R:r,co=cos(t)*r0,si=sin(t)*r0;return [p[0]+co*e[0]+si*f[0],p[1]+co*e[1]+si*f[1],p[2]+co*e[2]+si*f[2]]});
    return this;
  }
  path(points,r,c=carbon,n) {
    for(let i=1;i<points.length;i++)this.rod(points[i-1],points[i],r,c,r,n);
    return this;
  }
  oval([x,y,z],[rx,ry,rz],c,n=this.low?7:16,m=this.low?5:10) {
    return this.grid(n,m,c,(u,v)=>[x+rx*cos(u*TAU)*sin(v*PI),y-ry*cos(v*PI),z+rz*sin(u*TAU)*sin(v*PI)])
  }
  block([x,y,z],[w,h,d],c) {
    const p=[];
    for(let i=0;i<8;i++)p.push([x+(i&1?.5:-.5)*w,y+(i&2?.5:-.5)*h,z+(i&4?.5:-.5)*d]);
    for(const [a,b,e,f] of [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])this.quad(p[a],p[b],p[e],p[f],c);
    return this
  }
  // Cross-sections are [longitudinal position, elevation, half width, half depth, offset].
  loft(sections,c,n=this.low?7:18,exp=.83) {
    const s=x=>Math.sign(x)*pow(abs(x),exp);
    return this.grid(n,sections.length-1,c,(u,_,i,j)=>{
      const [z,y,w,h,x=0]=sections[j];return [x+w*s(sin(TAU*u)),y+h*s(cos(TAU*u)),z]
    })
  }
  mesh(material,parent,shadow=true) {
    if(!this.p.length)return;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
    if(this.uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
    g.setIndex(this.i);g.computeVertexNormals();
    const obj=new T.Mesh(g,material);obj.castShadow=shadow;obj.receiveShadow=true;
    parent.add(obj);return obj
  }
}
function group(parent,x=0,y=0,z=0) {
  const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
}
function wire(batch,p,q,c=black,r=.006) {
  batch.rod(p,q,r,c,r,4);
  if(batch.low)return;
  for(const [a,b] of [[p,q],[q,p]]) {
    batch.rod(a,mix(a,b,.045),r*2.5,alloy,r*1.8,6);
    batch.rod(mix(a,b,.03),mix(a,b,.055),r*1.9,gold,r,6);
  }
}
function damper(b,a,d,paint) {
  b.rod(a,d,.024,chrome);
  b.rod(a,mix(a,d,.57),.049,carbon,.043);
  b.rod(mix(a,d,.03),mix(a,d,.11),.057,chrome);
  b.rod(mix(a,d,.67),mix(a,d,.72),.058,gold);
  if(b.low)return;
  const axis=vec(d).sub(vec(a)).normalize(),e=axis.clone().cross(new T.Vector3(0,0,1)).normalize(),f=axis.clone().cross(e);
  const pts=Array.from({length:49},(_,i)=>vec(mix(a,d,.11+i*.56/48)).addScaledVector(e,.05*cos(i*TAU/8)).addScaledVector(f,.05*sin(i*TAU/8)).toArray());
  b.path(pts,.009,paint,4);
}

function wheelShape(R,tire,side,paint,low,race) {
  const b=new Batch(low),n=low?14:40;
  const w=R*({Balloon:.43,Slick:.255,Trail:.33,Studded:.28,Paddle:.39}[tire]||.225);
  const r=R*(tire==='Balloon'?.5:race?.72:.64);
  const pt=(x,r,a)=>[x*side,r*sin(a),r*cos(a)];
  function ring(profile,c,N=n) {
    b.grid(N,profile.length-1,c,(u,v,i,j)=>pt(profile[j][0],profile[j][1],u*TAU));
  }
  if(tire==='Runners'){
    const z=R*2;
    b.loft([[-z,-R*.6,.01,0],[-z*.68,-R*.86,.034,.098],[z*.73,-R*.87,.036,.078],[z,-R*.78,.023,.01]],carbon,8,.36);
    b.block([0,-R+.015,0],[.026,.03,z*1.4],chrome);
    for(let d of [-1,1]) {
      b.rod([0,0,0],[0,-R*.78,z*.5*d],.041,paint,.022);
      b.rod([0,-R*.8,z*.46*d],[0,-R*.8,z*.65*d],.038,alloy);
      b.rod([0,0,0],[0,-R*.86,d*.12],.015,black);
    }
    ring([[-.092,0],[-.092,.078],[.092,.078],[.092,0]],alloy,12);
    return b;
  }
  ring([[-w*.86,r*.98],[-w,R*.78],[-w*.9,R*.93],[-w*.55,R*.987],[0,R],[w*.55,R*.987],[w*.9,R*.93],[w,R*.78],[w*.86,r*.98]],(u,v,i,j)=>[2,3,4,5,6].includes(j)?0x2b2b2a:rubber);
  ring([[-w*.9,r],[w*.9,r],[w*.92,r*.94],[w*.71,r*.91],[-w*.89,r*.94]],gun);
  ring([[w*.916,r],[w*.932,r*.96],[w*.89,r*.95]],chrome);
  ring([[w*.925,r*.94],[w*.911,r*.89]],paint);
  if(!low){
    ring([[w*1.006,R*.78],[w*1.002,R*.792]],0x313333);
    ring([[w*.967,R*.82],[w*.959,R*.834]],0x121416);
    if(tire!=='Slick'){
      for(let s of [-1,1])ring([[s*w*.27,R*.999],[s*w*.365,R*.996]],0x0d0e10);
      if(['Studded','Balloon','Trail','Paddle'].includes(tire)){
        const size=tire==='Paddle'?.019:.009;
        for(let i=0;i<24;i++)for(let d of [-1,1]) {
          const a=TAU*i/24;
          b.rod(pt(d*w*.1,R,a),pt(d*w*.96,R*.9,a+.125),size,0x292a28,size*1.15,4);
          if(tire==='Studded')b.rod(pt(d*w*.74,R*.93,a),pt(d*w*.74,R*.99,a),.009,alloy,.006,4)
        }
      }
    }
    // Sidewall hot stamp and valve position
    for(let o of [0,PI])for(let j=0;j<6;j++){
      const a=o+.068*j, r1=R*.79,r2=R*.85;
      b.quad(pt(w*1.006,r1,a),pt(w*1.006,r1,a+.045),pt(w*.967,r2,a+.085),pt(w*.967,r2,a+.04),j<2?paint:chrome)
    }
    ring([[-w*.39,r*.36],[-w*.39,r*.69],[-w*.32,r*.7],[-w*.32,r*.36]],alloy,24);
    ring([[-w*.31,r*.58],[-w*.31,r*.6]],gun,24);
    b.rod(pt(w*.84,r*.97,1.4),pt(w*.92,r*.82,1.4),.008,black,.007,5);
  }
  if(race||low) {
    ring([[-w*.8,r*.12],[-w*.22,r*.94],[w*.62,r*.94],[w,r*.12]],carbon);
    for(let i=0;i<3;i++){
      const a=i*TAU/3;
      b.quad(pt(w,r*.2,a),pt(w,r*.2,a+.36),pt(w*.65,r*.91,a+.8),pt(w*.65,r*.91,a+.69),i?gun:paint);
    }
  } else {
    for(let i=0;i<6;i++){
      const a=i*TAU/6;
      for(let d of [-1,1]){
        b.rod(pt(w*.89,r*.18,a),pt(w*.62,r*.955,a+.18*d),r*.07,d<0?alloy:gun,r*.035,5);
      }
      b.rod(pt(w*1.08,r*.19,a),pt(w*1.14,r*.19,a),.008,chrome,.006,6)
    }
  }
  ring([[-w*1.21,0],[-w*1.21,r*.23],[w*.91,r*.29],[w*1.09,r*.24],[w*1.1,0]],gun,low?8:16);
  ring([[w*1.1,r*.138],[w*1.22,r*.112],[w*1.22,0]],gold,6);
  ring([[w*1.225,.011],[w*1.225,0]],black,6);
  return b;
}
function pilotShape(b,glass,paint) {
  const cloth=0x232c34;
  // Pelvis, reclined torso, padded shoulder yoke and neck support
  b.loft([[-.17,-.08,.17,.04],[-.05,0,.178,.092],[.09,.11,.2,.106],[.189,.188,.235,.098],[.236,.25,.18,.085],[.28,.25,.119,.03]],cloth);
  b.oval([0,.195,.178],[.234,.116,.119],carbon);
  for(const d of [-1,1]){
    const shoulder=[d*.195,.215,.18],elbow=[d*.235,.043,-.049],hand=[d*.145,.156,-.272];
    b.rod(shoulder,elbow,.067,cloth,.055);
    b.oval(shoulder,[.077,.071,.079],paint,9,6);
    b.rod(mix(shoulder,elbow,.29),mix(shoulder,elbow,.36),.067,white,.065);
    b.oval(elbow,[.053,.054,.052],cloth,8,5);
    b.rod(elbow,hand,.053,cloth,.041);
    b.rod(mix(elbow,hand,.64),mix(elbow,hand,.74),.048,paint,.046);
    b.oval(hand,[.049,.063,.049],black,9,7);
    b.path([[d*.132,.263,.18],[d*.142,.235,.082],[d*.13,.082,-.112],[d*.066,0,-.146]],.025,red,6);
    b.rod([d*.05,.11,-.09],[d*.072,.29,.17],.016,chrome);
  }
  b.rod([0,.22,.19],[0,.374,.15],.096,carbon);
  b.oval([0,.39,.167],[.153,.163,.172],white,b.low?9:24,b.low?6:16);
  b.oval([0,.325,.104],[.147,.078,.154],paint);
  if(b.low){b.oval([0,.386,.09],[.158,.09,.124],0x17202c);return}
  // Raised visor seal and convex mirrored shield with polarised edge highlights
  function mask(batch,h,w,sh,rad) {
    batch.grid(24,5,(u,v)=>typeof sh==='function'?sh(u,v):sh,(u,v)=>{
      const a=lerp(-w,w,u),y=lerp(-h,h,v)*(.72+.28*cos(a)),r=rad*sqrt(1-(y/.161)**2);
      return [sin(a)*r,.403+y+.01*cos(a),.158-r*1.215*cos(a)]
    });
  }
  mask(b,.067,1.63,black,.158);
  mask(glass,.053,1.54,(u,v)=>[0x11435c,0x1b252c,0x06101b,0x103045,0x3f8795,0xd3ddd8][Math.round(v*5)],.16);
  b.oval([0,.308,-.03],[.067,.027,.024],black,10,5);
  for(const d of [-1,1]){
    b.rod([d*.147,.403,.17],[d*.164,.403,.17],.031,gun);
    b.rod([d*.165,.403,.17],[d*.166,.403,.17],.018,chrome,.017,8);
    b.rod([d*.165,.403,.17],[d*.167,.403,.17],.01,black,.009,6);
    b.oval([d*.064,.522,.094],[.018,.016,.07],black,8,5);
  }
  b.grid(3,16,paint,(u,v)=>{const a=lerp(-1.03,2.63,v);return [lerp(-.032,.032,u),.39+.165*cos(a),.167+.175*sin(a)]});
  b.oval([0,.432,.324],[.117,.03,.04],black,12,4)
}

function bodywork(cfg,s,index,low,frame,shiny) {
  const b=new Batch(low),foil=new Batch(low),decals=new Batch(low),
    {vehicle:id,paint}=cfg,{wheel:R,track,base}=s, front=-base*.5,rear=-front,
    four=s.wheels===4,stream=[1,4,8,11].includes(id),heavy=[2,5,6,9,10,14].includes(id),
    W=([.361,.322,.438,.342,.328,.474,.419,.334,.31,.392,.42,.352,.34,.365,.395][id]||.36)*(.91+cfg.panels*.09),
    H=R+.108+(heavy?.036:0),N=four?front-.23:front+R+.045,Tail=rear+(stream?.63:heavy?.21:.076),
    seatZ=.2,seatY=H+.1,mount=min(-.31,front*.50-cfg.mount),rig=1.31+R-.36+(heavy?.035:0);
  // Each section describes the chine, rocker and cockpit coaming.
  const stations=[[N,.16,-.035,.083],[N*.83,.48,.024,.145],[N*.55,.77,.036,.205],[N*.17,.926,.018,.207],[.22,1,0,.206],[.51,.94,.024,.221],[rear*.79,stream?.64:.76,.029,.166],[Tail-.12,stream?.26:.55,.059,.111],[Tail,.071,.069,.026]];
  const shape=[[0,-1.17],[.58,-1.08],[.94,-.66],[1,-.18],[1,.34],[.91,.74],[.71,.98],[.63,.9],[.49,.16],[0,.16]];
  const travel=[];
  function suspensionParts(batch,start,d){
    if(low)return;
    for(let j=start;j<batch.p.length;j+=3){
      const x=batch.p[j],weight=d?sat((abs(x)-.233)/(track*.466-.233)):sat((N*.546-batch.p[j+2])/(N*.546-front-.1));
      if(weight>.001)travel.push({metal:batch===foil,j:j+1,y:batch.p[j+1],weight,d});
    }
  }
  function panelPoint(k,i,side) {
    const [z,w,dy,h]=stations[k], [a,d]=shape[i];
    return [a*W*w*side,H+dy+h*d,z]
  }
  for(const d of [-1,1]){
    for(let i=0;i<shape.length-1;i++){
      const cc=[carbon,black,paint,paint,paint,white,carbon,black,black][i];
      b.grid(1,stations.length-1,(u,v,l,k)=>{
        if(i===3&&k>5)return carbon;
        if(i===4&&k>5)return white;
        if(k===0||k===8)return black;
        return cc
      },(u,v,l,k)=>panelPoint(k,i+l,d));
    }
    const rim=stations.map((_,k)=>panelPoint(k,6,d));
    b.path(rim.slice(2,7),.014,carbon);
    if(!low){
      const line=stations.map((_,k)=>panelPoint(k,2,d));
      b.path(line.slice(1,-1),.009,black);
      for(let k=0;k<5;k++)b.rod([d*(W*.88+.002),H+.015,.66+k*.052],[d*(W*.89+.002),H+.105,.6+k*.052],.012,black,.018,4);
      for(let j=0;j<2;j++){
        const p=mix(panelPoint(2,4,d),panelPoint(3,4,d),.46+j*.23);
        foil.oval(p,[.008,.012,.012],alloy,6,4);
      }
      for(let k=2;k<=4;k++){
        const pt=(i,v)=>add(mix(panelPoint(i,3,d),panelPoint(i,4,d),v),[d*.004,0,0]);
        decals.quad(pt(k,.03),pt(k+1,.03),pt(k+1,.97),pt(k,.97),0xffffff,(u,v)=>[d<0?(k-2+u)/3:1-(k-2+u)/3,v]);
      }
    }
    // Forward flyscreen and wraparound crash cell
    b.path([[d*.24,H+.164,.43],[d*.22,H+.475,.619],[d*.15,H+.59,.674],[0,H+.609,.677]],.026,carbon);
    b.rod([d*.22,H+.43,.605],[d*W*.53,H+.168,rear*.84],.024,gun);
    b.rod([d*.118,H+.48,.61],[d*.118,H+.24,.53],.038,black);
    b.rod([d*.145,seatY+.14,-.072],[0,H+.166,-.177],.015,gun);
    b.rod([d*.145,seatY+.09,-.073],[d*.145,seatY+.22,-.073],.019,black);
    b.rod([d*.145,seatY+.19,-.074],[d*.145,seatY+.218,-.074],.021,paint);
    b.rod([d*.122,H+.137,N*.636],[d*.22,H+.013,front+.09],.031,carbon,.019);
    const start=b.p.length,bright=foil.p.length;
    if(four){
      const x=d*track*.435;
      for(let j of [-1,1]){
        b.rod([d*.116,H-.028,front+j*.29],[x,R,front],.039,carbon,.027);
        b.rod([d*.138,H+.123,front+j*.176],[x,R+.068,front],.023,gun);
      }
      b.rod([x,R,front],[x-d*.1,R+.035,front],.044,alloy);
      damper(b,[d*.169,H+.25,front+.065],[x*.77,R,front+.065],paint);
    }
    // Outboard suspension trusses with dampers and aft axle fairings
    const outer=[d*track*.473,R,rear],inner=[0,H-.04,rear-.193];
    b.rod([d*W*.4,H-.128,-.14],outer,.047,black,.033);
    b.rod([d*.23,H+.06,.6],outer,.028,gun,.022);
    b.rod(inner,outer,.083,carbon,.042);
    b.rod([0,H-.08,rear+.02],outer,.046,gun,.037);
    b.rod([d*.096,H+.127,rear-.056],outer,.031,black,.019);
    foil.rod(mix(inner,outer,.752),mix(inner,outer,.91),.056,chrome,.042);
    b.rod(mix(inner,outer,.4),mix(inner,outer,.57),.072,paint,.062);
    if(!low){
      foil.rod(mix(inner,outer,.46),mix(inner,outer,.48),.072,white,.07);
      b.rod([d*W*.6,H-.038,.13],mix(inner,outer,.58),.012,alloy);
      b.oval(outer,[.095,.065,.055],gun,8,5);
    }
    damper(b,[d*.21,H+.145,rear-.135],[outer[0]*.66,R+.025,rear-.045],paint);
    suspensionParts(b,start,d);
    suspensionParts(foil,bright,d);
    wire(b,[0,rig*.94,mount],[d*track*.42,R+.035,rear],black,.005);
    b.rod([d*.151,H+.171,N*.54],[0,rig*.77,mount],.023,gun,.014);
    // Trim fins, accessory pods and amphibious outriggers
    if(cfg.stabilizers>.01||id===10||[1,6,8,11].includes(id)){
      const x=d*track*.353,w=id===10?.187:.079,deep=id===10?.188:.114;
      const p=id===10?-.78:rear-.58-cfg.stabilizers*.28;
      b.loft([[p,.37,.003,.018,x],[p+.33,R-.025,w,deep,x],[rear,R,w*.95,deep,x],[rear+.34,R+.1,.012,.056,x]],(u,v)=>u<.4||u>.6?paint:carbon,low?7:14);
      if(id===10)b.rod([d*W*.5,H-.09,-.5],[x,R,-.37],.042,gun);
      else b.quad([x,R,rear-.43],[x,R+.25+cfg.stabilizers*.28,rear+.17],[x,R+.29+cfg.stabilizers*.28,rear+.34],[x,R,rear+.24],carbon);
    }
    if(heavy){
      b.path([[d*W*.87,H+.045,N*.82],[d*(W+.051),H-.022,-.21],[d*(W+.047),H-.042,.68],[d*W*.61,H+.018,rear-.1]],.029,gun);
      for(const k of [0,1,2]) b.rod([d*W,H-.02,k*.23],[d*.176,H-.19,k*.23],.018,chrome);
      if([2,5,9,14].includes(id)&&cfg.tires!=='Runners'){
        const w=id===2?.57:.48;
        const edge=(u,v)=>[d*(track*.5+R*w*(2*u-1)),R*(1+1.29*sin(lerp(.53,2.62,v))),rear+1.29*R*cos(lerp(.53,2.62,v))];
        b.grid(4,low?6:13,(u,v)=>u===.5?paint:v<.12||v>.88?gun:carbon,edge);
        for(const k of [.14,.86])b.rod([d*(track*.5-.173),R,rear],edge(0,k),.016,gun);
        b.rod(edge(0,0),edge(1,0),.017,alloy);
      }
    }
    if(id===3||id===4||id===8) {
      // Lightweight skins on the ice and record chassis.
      const x=d*track*.46;
      b.loft([[rear-.401,R,.003,.004,x],[rear-.12,R+.092,.108,.096,x],[rear+.095,R+.108,.123,.135,x],[rear+.481,R+.194,.008,.012,x]],(u,v)=>v>.49?paint:white,low?6:14);
    }
    if(id===6||id===9) {
      b.rod([d*.213,H+.471,.613],[d*.329,H+.276,-.337],.022,gun);
      b.rod([d*.329,H+.276,-.337],[d*.232,H+.023,N*.65],.028,carbon);
      b.rod([d*.276,H+.361,.052],[d*.304,H+.033,.187],.016,alloy);
    }
    if(id===12){
      b.rod([d*.17,H+.169,-.39],[d*.35,H+.417,-.36],.023,gun);
      b.rod([d*.35,H+.417,-.36],[0,H+.28,mount],.018,paint);
    }
    if(cfg.lights||id===5){
      const p=[d*.225,H+.169,N*.51];
      b.oval(p,[.067,.055,.08],black,10,6);
      b.oval(add(p,[0,0,-.039]),[.063,.044,.052],cfg.lights?tint(0xe3f7ff,4):alloy,10,6)
    }
  }
  b.loft([[N,H,.082,.061],[N*.79,H+.107,.154,.112],[N*.52,H+.175,.203,.103],[N*.28,H+.165,.224,.072],[N*.19,H+.132,.19,.051]],paint);
  b.loft([[N*.73,H+.21,.012,.011],[N*.42,H+.225,.161,.095],[N*.18,H+.238,.224,.062],[N*.13,H+.23,.202,.021]],0x193345);
  b.loft([[.48,H+.1,.155,.079],[.605,H+.27,.19,.199],[.71,H+.281,.18,.226],[rear*.88,H+.154,.146,.141],[Tail,H+.082,.012,.014]],paint);
  b.oval([0,H+.229,.515],[.219,.158,.107],black);
  b.oval([0,H+.404,.54],[.14,.1,.078],carbon);
  const lamps=new Batch(low);
  const dz=Tail-.061;
  b.loft([[dz-.36,H+.083,W*.58,.095],[dz-.092,H+.09,.205,.089],[dz+.049,H+.105,.178,.078],[dz+.054,H+.1,.128,.068]],carbon,low?6:14,.38);
  b.block([0,H+.101,dz+.055],[.262,.124,.026],black);
  for(const d of [-1,1]){
    const x0=d*.066,x1=d*.183;
    b.rod([x0,H+.134,dz+.081],[x1,H+.15,dz+.066],.024,gun);
    lamps.rod([x0,H+.134,dz+.097],[x1,H+.15,dz+.081],.013,0xff2b0b,.012,6);
    if(!low){
      // Rear diffuser, roll hoop braces and heat-rejection slots
      for(let k=0;k<3;k++)b.block([d*(.03+k*.038),H+.026,dz+.045],[.008,.06,.082],gun);
      for(let k=0;k<3;k++)b.block([d*.078,H+.066+k*.018,dz+.072],[.094,.007,.012],gun);
      b.rod([d*.184,H+.465,.682],[d*.135,H+.179,dz-.132],.013,alloy);
      b.rod([d*.211,H+.371,.621],[d*.185,H+.447,.65],.033,paint);
      const x=track*.381*d;
      b.rod([x,R+.02,rear-.152],[x,R+.041,rear+.103],.054,paint,.031);
      b.rod([x,R+.033,rear+.039],[x,R+.036,rear+.077],.043,white);
      lamps.oval([x,R+.042,rear+.096],[.031,.031,.019],0xff6018,8,4);
    }
  }
  if(!low){
    decals.quad([-.132,H+.053,dz+.084],[.132,H+.053,dz+.084],[.132,H+.107,dz+.084],[-.132,H+.107,dz+.084],0xffffff,(u,v)=>[u,v]);
    const p=[.52,.657,.71,rear*.88,Tail],Y=[.208,.472,.514,.3,.108];
    for(const d of [-1,1]){
      b.path(p.map((z,j)=>[d*.048,H+Y[j],z]),.009,white);
    }
  }
  const lampMaterial=mat(.185,.13,{emissive:0xff280b,emissiveIntensity:cfg.lights?.63:.15});
  lamps.mesh(lampMaterial,frame,false);
  b.rod([0,H+.14,-.36],[0,H+.17,-.063],.035,gun);
  if(s.cargo>0) {
    // A removable load bed spans the rear axle. Show additional cases for heavier loads.
    const size=.322,count=min(4,Math.ceil(s.cargo/27)), rack=H+.33;
    b.block([0,rack,rear],[1.08,.045,.53],gun);
    for(const d of [-1,1])b.rod([d*.41,rack,rear],[d*.44,R,rear-.153],.023,alloy);
    for(let k=0;k<count;k++) {
      const x=(k%2-.5)*.477,y=rack+.024+size*(.5+Math.floor(k/2));
      b.block([x,y,rear],[.466,.312,.414],0xca6510);
      b.block([x,y+.093,rear],[.473,.03,.432],carbon);
      b.block([x,y+.064,rear+.214],[.094,.053,.017],chrome);
      b.block([x,y-.024,rear+.214],[.178,.065,.016],0xfff9e3);
      for(const d of [-1,1]) {
        b.block([x+d*.151,y,rear],[.031,.315,.436],black);
        b.block([x+d*.151,y-.074,rear+.225],[.043,.035,.015],alloy);
      }
    }
  }else if(id===5||id===9||id===14||cfg.ballast){
    b.block([0,H+.263,rear-.032],[.58,.214,.42],carbon);
    for(const d of [-1,1]){
      b.block([d*.169,H+.264,rear-.032],[.038,.22,.425],gold);
      b.block([d*.167,H+.295,rear+.188],[.048,.05,.019],alloy);
    }
  }
  if(!s.cargo&&(stream||id===7||id===13)){
    b.loft([[rear-.025,H+.346,.7,.013],[rear+.085,H+.351,.78,.034],[rear+.218,H+.407,.773,.008]],carbon,10,.32);
    for(const d of [-1,1]){
      b.rod([d*.207,H+.095,rear-.19],[d*.287,H+.35,rear+.076],.021,alloy);
      b.quad([d*.769,H+.304,rear],[d*.769,H+.303,rear+.23],[d*.769,H+.51,rear+.21],[d*.769,H+.42,rear+.063],paint);
    }
  }
  if(!four) {
    const start=b.p.length;
    b.rod([0,H+.125,N*.61],[0,R+.213,front+.066],.063,carbon,.045);
    b.rod([0,R+.213,front+.066],[0,R+.364,front+.15],.04,chrome);
    b.rod([0,H+.212,N*.55],[0,R+.334,front+.15],.018,gun);
    suspensionParts(b,start,0);
  }
  const shell=b.mesh(frame.userData.finish,frame);
  const metal=foil.mesh(shiny,frame,false);
  let last=0,previous=0;
  function flex(compress,transverse,drop) {
    if(!travel.length||abs(compress-last)+abs(transverse-previous)<.0005)return;
    const a=shell.geometry.attributes.position,b=metal.geometry.attributes.position;
    for(const part of travel){
      const delta=compress+(part.d?transverse*part.d:-drop);
      (part.metal?b:a).array[part.j]=part.y+part.weight*delta;
    }
    a.needsUpdate=b.needsUpdate=true;last=compress;previous=transverse;
  }
  if(!low){
    const c=surface(512,64);
    c.fillStyle='#111820';c.fillRect(0,0,512,64);
    c.fillStyle='#fff7ed';c.font='italic 900 51px sans-serif';c.fillText('WIND RIDER',18,51,330);
    c.fillStyle=paint;c.fillRect(354,0,26,64);c.fillStyle='#fff7ed';c.fillRect(387,0,125,64);
    c.fillStyle='#0c1119';c.fillText(String(index+7).padStart(2,'0'),411,52);
    decals.mesh(mat(.31,.12,{map:tex(c.canvas)}),frame,false)
  }
  return {shell,seatZ,seatY,mount,rig,lampMaterial,flex};
}
// [square-top fraction, taper exponent, roach, mast rake / height, foot rise / height].
// A rigid foil has a finite cross-section. Flexible sails use a pressure-driven membrane.
const cuts=[
  [.065,1.05,.105,.147,.098],[.135,.88,.144,.082,.082],[.11,.9,-.038,.177,.107],
  [.19,1.3,.19,.168,.115],[.025,.77,.10,.093,.132],[.52,1.28,.077,.118,.031],
  [.071,1.08,.048,.091,.08],[.093,1.11,.014,.136,.089],[.032,.92,.132,.107,.133],
  [.164,1.3,.23,.15,.103],[.375,1.06,.144,.094,.038],[.104,1.05,.157,.151,.068],
  [.047,.64,.56,.166,.035],[.4,1.35,.169,.126,.11],[.24,.74,.126,.244,.059],
  [.39,.85,.069,.15,.019],[.205,1.02,.057,.068,.047],[.98,1,.018,0,.03],
  [.62,1.26,.018,.079,.036],[.226,1.14,.203,.175,.067]
]
function printSail(cfg,index,q,low,rigid) {
  const W=768,H=1280,scale=low?.25:1,c=surface(W*2*scale,H*scale),paint=cfg.paint,
    ink='#111923',paper='#fff9eb',night=[5,10,15,16,18].includes(cfg.sail),
    num=String(index+7).padStart(2,'0');
  c.scale(scale,scale);
  function polygon(col,...pts) {
    c.beginPath();c.moveTo(...pts[0]);for(let j=1;j<pts.length;j++)c.lineTo(...pts[j]);
    c.closePath();c.fillStyle=col;c.fill()
  }
  function stroke(col,w,...pts){
    c.beginPath();c.moveTo(...pts[0]);for(let j=1;j<pts.length;j++)c.lineTo(...pts[j]);
    c.strokeStyle=col;c.lineWidth=w;c.stroke();
  }
  for(let f=0;f<2;f++){
    c.save();c.translate(W*f,0);c.beginPath();c.rect(0,0,W,H);c.clip();
    const label=(text,col,x,y,w,h,italic=true,bold=900)=>{
      c.save();c.fillStyle=col;c.font=(italic?'italic ':'')+bold+' 100px sans-serif';
      c.translate(x,y);c.scale((f?-1:1)*w/c.measureText(text).width,h/72);
      c.textAlign='center';c.fillText(text,0,0);c.restore()
    }
    const grad=c.createLinearGradient(0,0,0,H);
    grad.addColorStop(0,'#263240');grad.addColorStop(.7,ink);grad.addColorStop(1,'#27323b');
    c.fillStyle=grad;c.fillRect(0,0,W,H);
    const id=cfg.sail;
    const band=(col,y,h,slope=0)=>polygon(col,[0,y],[W,y+slope],[W,y+slope+h],[0,y+h]);
    if(!id){
      band(paint,-210,531,-213);band(paint,336,22,-213);
      polygon(paper,[0,382],[W,164],[W,544],[0,818]);
      polygon(paint,[0,820],[W,546],[W,764],[0,894]);
      polygon(paper,[0,915],[W,784],[W,844],[0,922]);
      polygon(paint,[0,1150],[W,892],[W,1136],[0,1244]);
      polygon(paper,[0,1257],[W,1165],[W,1192],[0,1267]);
    }else if(night){
      // Graphite wing series. Each foil has its own paint break and slot graphics.
      const stripes={5:1,10:3,15:2,16:6,18:4}[id];
      band(paint,-120,id===15?220:406,id===16?45:-160);
      if(id===5||id===15){
        polygon(paint,[0,783],[W,119],[W,H],[228,H],[590,748],[0,913]);
        polygon(paper,[0,756],[W,100],[W,114],[0,770]);
      }
      if(id===16){
        for(let k=0;k<2;k++)band('#ffbd16',322+k*439,77,-81);
        for(let k=0;k<2;k++)for(let j=0;j<12;j++)stroke(ink,28,[j*70+41,317+k*439-j*7],[j*70,402+k*439-j*7]);
      }
      for(let k=0;k<stripes;k++){
        band(k%2===1?paper:paint,1054+203*k/stripes,178/stripes,id===16?0:-226);
      }
      if(id===18)for(const y of [273,729,1053]){band(paint,y,72);band(paper,y+76,9)}
    }else if([1,4,9,12,17].includes(id)){
      // Radial cuts: contrasting cloth panels radiating from the tack.
      band(paper,0,H);
      for(let k=0;k<9;k++){
        const stop=H*(.213+.054*k);
        polygon(k%3===0?ink:k%3===1?paint:paper,[0,1140],[W,stop],[W,stop+71]);
      }
      polygon(paper,[0,315],[W,295],[W,734],[0,776]);
      band(paint,-190,501,-182);band(ink,307,53,-116);
      if(id===1)for(const y of [370,419,785])band('#294361',21,-112+y*.13);
      if(id===4||id===9){
        c.beginPath();c.moveTo(0,818);c.bezierCurveTo(320,id===4?1150:421,570,684,768,712);
        c.lineTo(768,H);c.lineTo(0,H);c.closePath();c.fillStyle=paint;c.fill();
        band(ink,1088,109,29)
      }
      if(id===12)for(let k=0;k<9;k++)polygon(k%2?'#ffbe31':paint,[0,0],[W*k/9,331],[W*(k+1)/9,331]);
      if(id===17){band(paint,680,297);band(ink,698,49);band(paper,761,16)}
    }else{
      const L=[0,0,0,-182,0,0,72,185,-87,0,0,-27,0,-63,111,0,0,0,0,-152][id];
      band(paint,-124,364,L);band(paper,331,403,L);band(paint,752,167,L);
      band(paint,1037,240,L);band(paper,1073,28,L);
      if(id===2||id===7){
        for(let k=0;k<4;k++)polygon(k%2?ink:'#ffcd14',[238*k-131,862],[238*k,771],[238*k+131,862],[238*k-3,823]);
      }
      if(id===3||id===13){
        for(let j=0;j<5;j++)for(let k=0;k<14;k++){
          c.fillStyle=(k+j)%2?paper:ink;c.fillRect(k*55,1110+j*55-k*18,55,55);
        }
      }
      if(id===6||id===8||id===19) {
        for(let k=0;k<3;k++)polygon('#ffffffe0',[W-k*48,0],[W-k*48-17,0],[W*.39-k*48,H],[W*.39-k*48+15,H]);
      }
      if(id===11||id===14)for(let j=0;j<4;j++)band(j%2?ink:paper,735+j*43,15,L);
      if(id===19)band('#d8f677',913,40,L);
    }
    if(!low){
      for(let k=-1280;k<W;k+=8)stroke('#ffffff0a',2,[k,H],[k+H,0]);
      for(let k=0;k<H+W;k+=6)stroke('#0615270a',1,[k,H],[k-H,0]);
      for(let k=0;k<H;k+=3)stroke('#00000008',1,[0,k],[W,k]);
    }
    // Two-sided registration and sailmaker's flash
    const w=q(.615)*W;
    label(num,night?paper:ink,w*.514,624,w*.69,177);
    label('W I N D   R I D E R',night?paper:ink,w*.544,665,w*.678,20,false);
    const upper=q(.857)*W;
    label('WR',paper,upper*.51,205,upper*.54,47);
    const eye=q(.237)*W;
    if(id)band(ink,927,72);
    label('W I N D    R I D E R',paper,eye*.34,978,eye*.499,28,false);
    const stripe=cfg.sail===11?11:rigid?5:7;
    for(let j=1;j<stripe;j++) {
      const y=H*j/stripe, color=j%2?'#06102159':'#06102145';
      let y2=y-(H-y)*.11-22;
      if(j/stripe>.38&&j/stripe<.5)y2=y+18;
      stroke(color,8,[0,y],[W,y2]);
      stroke('#ffffff82',2,[0,y-3],[W,y2-3]);
      if(!low){
        c.setLineDash([4,3]);stroke('#ffffff91',1,[0,y+4],[W,y2+4]);c.setLineDash([]);
        c.fillStyle=j%2?paint:ink;c.fillRect(12,y-8,38,14);
      }
    }
    if(!low){
      // Broadening and radial corner reinforcement seams
      for(const a of [158,306,455,623]){
        stroke('#020a143b',2,[0,H],[W,H-a]);
        stroke('#ffffff45',1,[0,H-1],[W,H-a-2]);
      }
      for(const a of [63,122,185]){
        stroke('#020a1433',2,[a,H],[40,0]);stroke('#ffffff61',1,[a+2,H],[42,0]);
      }
    }
    polygon(ink,[0,H],[0,H-162],[138,H]);
    for(let k=0;k<4;k++)stroke('#c1c6be79',1.7,[0,H-140+k*15],[121-k*15,H]);
    c.fillStyle=ink;c.fillRect(0,0,20,H);
    c.fillStyle='#e4e0d6';c.fillRect(22,0,2,H);
    const leech=Array.from({length:65},(_,k)=>[q(1-k/64)*W,H*k/64]);
    stroke('#101b27',26,...leech);stroke('#e4dfca',4,...leech.map(([x,y])=>[x-15,y]));
    if(!low){c.setLineDash([4,3]);stroke('#101923',1.6,...leech.map(([x,y])=>[x-21,y]));c.setLineDash([])}
    c.restore()
  }
  return tex(c.canvas)
}
function rigging(cfg,s,index,frame,body,low,shiny) {
  const id=cfg.sail, twin=id===6, kite=id===17, rigid=[5,10,14,15,18,19].includes(id);
  const [tip,shape,roach,rake,rise]=cuts[id];
  const chord=v=>tip+(1-tip)*pow(1-v,shape)+roach*sin(v*PI);
  let integral=0,qMax=1;
  for(let k=0;k<40;k++){const x=chord((k+.5)/40);integral+=x/40;qMax=max(qMax,x)}
  const matSail=mat(rigid?.325:.685,rigid?.3:.027,{
    map:printSail(cfg,index,v=>chord(v)/qMax,low,rigid),side:T.FrontSide,
    emissive:0xffffff,emissiveIntensity:rigid?.012:.074
  });
  matSail.emissiveMap=matSail.map;
  const rigs=[], angle=cfg.camber||1;
  for(let i=0;i<(twin?2:1);i++){
    const mount=i?s.base*.355:body.mount,H=(s.mast-body.rig)*(i?.92:1),
      B=body.rig,L=min(3.97,s.area/H/integral*(twin?.51:1)),
      mast=group(frame,0,kite?.77:B,mount),panels=group(mast),
      b=new Batch(low),boom=new Batch(low),grid=new Batch(low),
      rows=low?12:24,cols=low?6:14,ref=[],links=[];
    if(!kite){
      // Mast ferrules, heel bearing and downhaul tackles
      const fixed=new Batch(low);
      fixed.rod([0,.42,mount],[0,B+.049,mount],.047,carbon,.034);
      fixed.rod([0,B-.318,mount],[0,B-.08,mount],.056,gun);
      fixed.rod([0,B-.188,mount],[0,B-.101,mount],.058,chrome);
      fixed.rod([0,B-.091,mount],[0,B-.034,mount],.072,black);
      fixed.rod([0,B-.034,mount],[0,B,mount],.077,gold);
      for(let d of [-1,1])wire(fixed,[0,B-.176,mount],[d*.18,.58,mount+.08],gun,.008);
      fixed.mesh(shiny,frame,!low);
      const A=[0,0,0],C=[0,H,rake*H];
      b.rod(A,C,.048,carbon,.021,low?5:10);
      b.rod(mix(A,C,.943),C,.026,cfg.paint,.027);
      for(let f of [.02,.27,.57,.83,.978])b.rod(mix(A,C,f-.004),mix(A,C,f+.004),.051-.023*f,alloy);
      b.oval(C,[.032,.026,.029],black,6,4);
      // Boom and kicking strap are independent of the membrane when reefing
      const end=[0,rise*H,L];
      boom.rod(A,end,.039,carbon,.025);
      boom.rod(mix(A,end,.86),mix(A,end,.91),.034,alloy);
      boom.oval(end,[.036,.04,.04],gold,7,5);
      wire(boom,[0,-.347,.012],mix(A,end,.366),black,.009);
      wire(boom,[0,-.207,.036],mix(A,end,.208),cfg.paint,.008);
      for(const t of [.034,.21,.355,.69,.99]){
        const [x,y,z]=mix(A,end,t);
        boom.rod([x-.028,y,z],[x+.028,y,z],.054,black);
        boom.rod([x-.035,y,z],[x+.035,y,z],.028,alloy);
      }
      if(rigid){
        for(let v of [0,1]) {
          const z=H*v*rake, y=v*H;
          boom.rod([0,y,z],[0,y+rise*H*(1-v),z+L*chord(v)],.038,cfg.paint,.022);
        }
      }
      b.mesh(frame.userData.finish,mast,!low);
      boom.mesh(shiny,panels,!low);
    }
    const slices=id===10?[[0,.625],[.657,1]]:id===19?[[0,.36],[.397,.783],[.815,1]]:[[0,1]];
    for(let f=0;f<2;f++)for(const [left,right] of slices){
      grid.grid(cols,rows,(u,v)=>tint(0xffffff,.87+.13*sin(PI*u)),(a,v)=>{
        const u=lerp(left,right,f?1-a:a),ch=chord(v);
        // Slots are open between the elements. The kite's span lies across the bit.
        const x=kite?(u-.5)*4.16:(f?1:-1)*L*ch*(rigid?.076*pow(max(0,sin(PI*a)),.65):0);
        const y=kite?s.mast-.7-1.33*(2*u-1)**2-v*.61:v*H+u*rise*H*(1-v);
        const z=kite?.43+v*1.82:(u*L*ch+v*rake*H);
        ref.push({u,v,x,y,z,p:pow(sin(PI*a),.89)*ch*L,echo:(.36+u*.64)*v*(1-v)*3.75,phase:3*v+.4*u});
        return [x,y,z]
      },(a,v)=>[(f+lerp(left,right,f?1-a:a)*chord(v)/qMax)*.5,v]);
    }
    const cloth=grid.mesh(matSail,panels,true),pos=cloth.geometry.attributes.position;
    pos.setUsage(T.DynamicDrawUsage);
    if(kite){
      const strings=new Batch(low);
      for(let v of [0,.5,1])for(let u of [0,.25,.5,.75,1]){
        const j=Math.round(v*rows)*(cols+1)+Math.round(u*cols),r=ref[j];
        strings.rod([0,0,0],[r.x,r.y,r.z],.006,(u===0||u===1)?cfg.paint:black,.004,3);
      }
      strings.mesh(shiny,panels,false)
    }
    const attach=(base,tip,parent)=>{
      const p=vec(base),q=vec(tip);
      const g=new T.CylinderGeometry(.0065,.0065,1,4),m=new T.Mesh(g,new T.MeshStandardMaterial({color:black,roughness:.69}));
      frame.add(m);links.push({p,q,parent,m});
    }
    if(!kite){
      if(!low)for(const d of [-1,1])attach([d*s.track*.412,s.wheel+.045,s.base*.5],[0,H*.685,H*rake*.685],mast);
      attach([0,s.wheel+.27,s.base*.48],[0,H*rise*.82,L*.82],panels);
    }
    rigs.push({mast,panels,ref,pos,cloth,links})
  }
  let belly=0,k=0;
  const t0=new T.Vector3(),t1=new T.Vector3(),up=new T.Vector3(0,1,0);
  return (car,t,dt)=>{
    const pressure=sat(car.load??0),slack=sat(car.flutter??0),e=sat(car.exposure??1),
      pulling=car.side||car.trim||0,sign=Math.sign(pulling),
      taut=sat(car.tension??.7),target=pressure*sign*(1.45-.65*taut)*angle*(id===12?.29:id===4?.225:rigid?.035:.147);
    belly+= (target-belly)*(dt>0?1-Math.exp(-dt*12):1);
    for(const {mast,panels,ref,pos,cloth,links} of rigs) {
      mast.rotation.set(kite?.14*sin(t*1.4)*slack:0,(car.trim||0),-sign*pressure*(rigid?.016:kite?.41:.039),'YXZ');
      if(kite)panels.scale.set(.85+.15*e,.43+.57*pressure,e*.57+.43);
      else {
        panels.scale.z=lerp(id===18?.78:.52,1,e);
        panels.scale.y=id===11||id===18?.42+.58*e:1;
      }
      for(const {m,p,q,parent} of links) {
        t1.copy(q);
        if(parent===panels)t1.multiply(panels.scale);
        t1.applyQuaternion(mast.quaternion).add(mast.position);
        m.position.lerpVectors(p,t1,.5);
        t0.subVectors(t1,p);m.scale.y=t0.length();m.quaternion.setFromUnitVectors(up,t0.normalize());
      }
      if(low&&(k%2))continue;
      const loose=(1-pressure)*(.25+.75*(1-taut)),flap=(rigid?.035:1)*slack*(.5+.5*(1-taut)),
        sweep=t*(15+.14*(car.apparent?.speed||0));
      for(let j=0;j<ref.length;j++) {
        const r=ref[j],strain=r.p*belly,
          wave=flap*r.echo*(.077*sin(r.phase*12-sweep)+.054*sin(32*r.u-1.43*sweep+5*r.v));
        if(kite)pos.setXYZ(j,r.x,r.y+(.12+pressure*.29)*sin(PI*r.v)+wave,r.z+strain*.19);
        else pos.setXYZ(j,r.x+strain+wave+loose*r.echo*.034*sin(24*r.v+7*r.u),
          r.y-(rigid?0:loose*r.echo*.151)+wave*.19,r.z-abs(strain)*.058+wave*.28);
      }
      pos.needsUpdate=true;cloth.geometry.computeVertexNormals()
    }
    k++
  }
}
function contactShadow(parent) {
  const c=surface(96,96),g=c.createRadialGradient(48,48,0,48,48,48);
  g.addColorStop(0,'#0d1116eb');g.addColorStop(.23,'#18181ace');g.addColorStop(.56,'#1b1c204a');g.addColorStop(1,'#15171a00');
  c.fillStyle=g;c.fillRect(0,0,96,96);
  const m=new T.MeshBasicMaterial({map:tex(c.canvas),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-2,polygonOffsetFactor:-1});
  const geo=new T.PlaneGeometry(1,1);
  return (x,z,w,h)=>{
    const p=new T.Mesh(geo,m);parent.add(p);p.position.set(x,.018,z);p.rotation.x=-PI/2;p.scale.set(w,h,1);
    return p
  }
}
export function createVehicle(config,s,index=0,lod=false) {
  const cfg={...config},low=!!lod,root=new T.Group(),chassis=group(root),frame=group(chassis),
    finish=mat(.32,.26),shiny=mat(.229,.54),silk=mat(.245,.27),rub=mat(.603,.117);
  root.name='Land yacht '+String(index+7).padStart(2,'0');
  frame.userData.finish=finish;
  const body=bodywork(cfg,s,index,low,frame,shiny),
    driver=group(frame,0,body.seatY,body.seatZ),pilot=new Batch(low),glass=new Batch(low);
  pilotShape(pilot,glass,cfg.paint);
  pilot.mesh(silk,driver,!low);glass.mesh(shiny,driver,false);
  const helm=group(frame,0,body.seatY+.153,-.082);
  if(!low) {
    const rim=new Batch(),hoop=a=>[sin(a)*.145,cos(a)*.101,0];
    rim.path(Array.from({length:25},(_,i)=>hoop(i*TAU/24)),.017,rubber);
    for(let d of [-1,1])rim.rod([0,0,0],hoop(PI*.5*d),.018,gun);
    rim.rod(hoop(-.093),hoop(.093),.02,cfg.paint);
    rim.oval([0,0,0],[.053,.042,.023],carbon);
    rim.mesh(shiny,helm,false)
  }
  const animateSail=rigging(cfg,s,index,frame,body,low,shiny);
  const shadowRoot=group(root),shadow=contactShadow(shadowRoot),wheels=[],R=s.wheel,
    track=s.track,base=s.base,skis=cfg.tires==='Runners';
  shadow(0,.105,1.65,base*1.31);if(!low)shadow(0,base*.393,track*.91,.846);
  for(let axle of [-1,1])for(let d of (s.wheels===3&&axle<0?[0]:[-1,1])) {
    const x=d*track*(axle===1?.5:.447),z=axle*base*.5,
      hub=group(chassis,x,R,z),front=axle===-1,
      ring=wheelShape(R,cfg.tires,d||-1,cfg.paint,low,[1,4,8,11].includes(cfg.vehicle)).mesh(rub,hub,!low),
      shade=low?null:shadow(x,z,R*1.59,skis?1.64:R*2.2);
    if(!d){
      const fork=new Batch(low),W=R*(['Balloon','Paddle'].includes(cfg.tires)?.517:.37);
      for(let side of [-1,1]){
        const a=[W*side,0,0],b=[W*side,R*1.16,.113],m=mix(a,b,.54);
        fork.rod(a,m,.034,gun,.028);fork.rod(m,b,.023,chrome);
        fork.rod(mix(a,b,.08),mix(a,b,.29),.035,cfg.paint);
        fork.rod(b,[0,R*1.16,.113],.03,carbon);fork.rod([0,0,0],a,.022,alloy);
      }
      fork.rod([0,R*1.16,.113],[0,.19,.118],.03,black);
      fork.mesh(shiny,hub,!low)
    }
    if(!low&&d){
      const spindle=new Batch(low);
      spindle.rod([0,0,0],[-d*.206,0,0],.04,chrome);
      spindle.rod([-d*.114,0,0],[-d*.152,0,0],.062,gun);
      spindle.block([-d*.075,.041,R*.316],[.066,.115,.061],red);
      spindle.mesh(shiny,hub,true);
    }
    wheels.push({x,z,hub,ring,shade,front})
  }
  const clean=new T.Color(0xffffff),dirty=new T.Color(0x786043);
  let spin=0;
  function update(car,t=0,dt=1/60) {
    const pitch=car.pitch||0,roll=car.roll||0,heel=car.heel??roll,
      shift=max(-.11,min(.11,sin(heel)*track*.5)),lift=max(0,abs(sin(heel))*track*.5-abs(shift)),
      compression=car.compression||0;
    root.position.set(car.x||0,car.y||0,car.z||0);root.rotation.y=-(car.h||0);
    chassis.rotation.set(pitch,0,-roll,'XZY');chassis.position.y=lift;
    frame.position.y=-compression;
    body.flex(compression,shift,min(lift,.16));
    shadowRoot.visible=car.grounded!==false&&abs(heel)<.82;
    shadowRoot.rotation.set(pitch,0,heel-roll,'XZY');
    driver.visible=!car.cockpit;
    helm.rotation.z=-(car.steer||0)*1.27;
    driver.rotation.z=-(car.lean||0)*.47;driver.rotation.y=-(car.steer||0)*.37;
    driver.position.y=body.seatY+min(.012,compression*.21);
    body.lampMaterial.emissiveIntensity=(cfg.lights?.63:.15)+sat((-car.accel-1.8)*.22||0)*2.41;
    spin=car.spin??spin+dt*(car.speed||0)/R;
    for(const {x,z,hub,ring,shade,front} of wheels){
      const steered=front?(car.steer||0):0;
      hub.position.y=R+shift*x*2/track-min(lift,.16)*(front&&s.wheels===3?1:0);
      hub.rotation.y=-Math.atan2(Math.tan(steered),1-x*Math.tan(steered)/base);
      if(!skis)ring.rotation.x=-spin;
      if(shade){shade.visible=x*heel>=0||lift<.06;shade.rotation.z=hub.rotation.y}
    }
    finish.color.copy(clean).lerp(dirty,sat(car.dirt??car.mud??0)*.72);
    rub.color.copy(clean).lerp(dirty,sat(car.dirt??car.mud??0));
    animateSail(car,t,dt)
  }
  function dispose() {
    const resources=new Set([shiny,silk,finish,rub]);
    root.traverse(o=>{if(o.geometry)resources.add(o.geometry);if(o.material) {resources.add(o.material);if(o.material.map)resources.add(o.material.map)}});
    resources.forEach(r=>r.dispose());root.removeFromParent();
  }
  return {root,update,dispose}
}

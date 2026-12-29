// Atmospheric scattering approximation, moving two-layer cloud deck and
// distance-aware ridge lighting. Wet ground looks up the same panorama.
const atmosphere = /* glsl */`
uniform sampler2D uRidges, uRelief;
uniform vec3 uSun;
uniform float uDay, uOffset, uStorm, uSunset, uClock, uDust, uFlash, uFog, uSnow, uRain;
uniform vec2 uFlow;
uniform int uRegion;
varying vec3 vWorld;
float satur(float v){return clamp(v,0.,1.);}
float fb(vec2 p){return texture2D(uRelief,p).a;}
float skyhash(vec2 p) {return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 haze() {
  vec3 h=mix(vec3(.19,.24,.31),mix(vec3(.87,.893,.90),vec3(1.,.672,.44),uSunset),uDay);
  h=mix(h,vec3(.625,.68,.72)*(.39+.61*uDay),uStorm);
  return mix(h,vec3(.91,.69,.47)*(.3+.7*uDay),uDust)+uFlash;
}
vec3 firmament(vec3 rd,bool detailed) {
  float alt=max(0.,rd.y);
  float elev=alt/max(.001,length(rd.xz));
  float ct=max(0.,dot(rd,uSun));
  float edge=pow(ct,12.);
  vec3 base=mix(vec3(.022,.25,.48),vec3(.094,.475,.76),pow(1.-alt,2.));
  base=mix(base,vec3(.242,.249,.418),uSunset);
  base=mix(vec3(.02,.032,.093),base,uDay);
  base=mix(base,vec3(.239,.288,.346)*(.4+.6*uDay),uStorm);
  vec3 air=haze();
  vec3 c=mix(air,base,1.-exp(-4.4*alt));
  c+=vec3(.21,.194,.128)*edge*(1.-uStorm)*uDay;
  if(detailed && uDay<.15){
    vec2 stars=rd.xz/(alt+.2)*430.;
    c+=smoothstep(.997,1.,skyhash(floor(stars)))*(1.-smoothstep(.075,.45,length(fract(stars)-.5)))*smoothstep(.1,.72,alt);
  }
  // High cirrus and lower, shadowed clouds, advected with wind.
  vec2 uv=rd.xz/(alt+.045);
  vec2 p=uv*.112-uFlow*.00011+vec2(.41,-.11);
  if (detailed) {
    float lace=fb(uv*vec2(.062,.24)-uFlow*.00004);
    c=mix(c,mix(vec3(.95,.98,1.),vec3(1.,.72,.54),uSunset)*(.32+.68*uDay),smoothstep(.47,.80,lace)*.32*(1.-uStorm)*smoothstep(.08,.4,alt));
    p+=.067*vec2(fb(p*.87),fb(p*.95+.1));
  }
  float n=fb(p);
  if(detailed)n+=.162*(fb(p*3.7+uClock*.00009)-.5);
  float cover=smoothstep(.548-.34*uStorm,.704-.32*uStorm,n);
  float l=fb(p+uSun.xz*.018);
  float depth=satur(.14+(l-.49)*1.58+(n-.57)*.87);
  vec3 light=mix(vec3(1.035,1.015,.993),vec3(1.14,.654,.36),uSunset);
  vec3 dark=mix(vec3(.60,.69,.79),vec3(.302,.32,.379),uStorm);
  vec3 cloud=mix(light,dark,satur(depth+uStorm*.27))*(.285+.715*uDay);
  cloud+=pow(ct,32.)*.48*(1.-uStorm)+uFlash;
  float cloudFade=smoothstep(.015,.219,alt);
  c=mix(c,cloud,cover*cloudFade);
  float dist=length(rd-uSun);
  vec3 sunlight=mix(vec3(.62,.764,1.),mix(vec3(1.,.893,.678),vec3(1.,.626,.345),uSunset),uDay);
  c+=sunlight*(1.-uStorm*.956)*(.29+.71*uDay)*(1.-cover*.72)*(.039/(.041+dist)*(1.-smoothstep(0.,.75,dist))+.31*exp(-dist*15.));
  c=mix(c,sunlight*1.4,(1.-smoothstep(.018,.023,dist))*(1.-uStorm)*(1.-cover*.86));
  c=mix(c,air,.62*uFog*exp(-alt*2.3));
  if(elev <.47) {
    vec2 map=vec2(atan(rd.x,-rd.z)*.159154943+.5+uOffset,elev/.47);
    if (uRegion==4 || uRegion==9) map.y*=.66;
    if (uRegion==1 || uRegion==10) map.y*=1.+6.*smoothstep(.1,.82,-rd.x);
    vec4 m=textureLod(uRidges,map,detailed?0.:1.);
    if(m.a>.001 && map.y<1.){
      m.rgb/=m.a;
      float bright=m.r;
      vec3 rocks=vec3(.696,.532,.409);
      if(uRegion==3 || uRegion==4 || uRegion==7)rocks=vec3(.535,.553,.614);
      if(uRegion==2||uRegion==5)rocks=vec3(.89,.48,.27);
      if(uRegion==9)rocks=vec3(.325,.328,.342);
      float snow=uRegion==3||uRegion==4?1.:uSnow*.85;
      float cap=smoothstep(.44,.64,m.g-.14*m.r);
      rocks=mix(rocks,vec3(1.,1.,1.09),snow*cap);
      vec3 shadow=vec3(.204,.233,.306);
      vec3 lit=mix(shadow,rocks,bright*(.91-.45*uStorm));
      lit*=vec3(1.04,1.02,.994)*(.32+.68*uDay)+uFlash;
      float fog=satur(.09+.515*m.b+(.42*exp(-elev*34.))+.26*edge+.63*uFog);
      c=mix(c,mix(lit,air,fog),m.a);
    }
  }
  return c;
}
`
export const skyVertex=/* glsl */`
varying vec3 vWorld;
void main(){
  vWorld=position;
  gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;
}
`
export const skyFragment=/* glsl */`
${atmosphere}
void main() {
  vec3 ray=normalize(vWorld);
  vec3 color=firmament(ray,DETAIL>0);
  if(ray.y<0.)color=mix(color,haze(),smoothstep(0.,.03,-ray.y));
  gl_FragColor=sRGBTransferEOTF(vec4(max(color,vec3(0.)),1.));
  #include <colorspace_fragment>
}
`
export const terrainVertex=/* glsl */`
#include <common>
#include <shadowmap_pars_vertex>
attribute vec3 soil;
attribute vec4 kinds;
attribute float salt;
varying vec3 vWorld,vSoil,vN;
varying vec4 vKinds;
varying float vSalt;
void main(){
  vec4 worldPosition=modelMatrix*vec4(position,1.);
  vWorld=worldPosition.xyz;
  vSoil=soil;
  vKinds=kinds;
  vSalt=salt;
  vN=normal;
  vec3 transformedNormal=normalMatrix*normal;
  gl_Position=projectionMatrix*viewMatrix*worldPosition;
  #include <shadowmap_vertex>
}
`
export const terrainFragment=/* glsl */`
#include <common>
#include <packing>
#include <shadowmap_pars_fragment>
uniform bool receiveShadow;
uniform sampler2D uOcc;
uniform vec3 uOccMap;
#include <shadowmask_pars_fragment>
${atmosphere}
varying vec3 vSoil,vN;
varying vec4 vKinds;
varying float vSalt;
void main(){
  vec3 view=vWorld-cameraPosition;
  float d=length(view);
  vec3 ray=view/d;
  vec2 p=vWorld.xz;
  vec4 grain=texture2D(uRelief,p*.073);
  vec4 coarse=texture2D(uRelief,p*.017+.65);
  vec4 grit=DETAIL>0?texture2D(uRelief,p*.432+.24):grain;
  float noise=coarse.a-.5;
  float fine=grain.g-.5;
  float body=fb(p*.0035);
  float sand=vKinds.x, water=vKinds.y, ice=vKinds.z, road=vKinds.w;
  float salt=vSalt;
  float rough=noise*.21+(grain.a-.5)*.15+fine*.139+(grit.g-.5)*.2;
  float edge=1.-smoothstep(.005,.36,grain.r);
  float crack=1.-smoothstep(.018,.108,grain.r);
  float powder=1.-smoothstep(.1,.52,coarse.r);
  float pools=smoothstep(.616,.719,fb(p*.0035+vec2(.37,.17))+noise*.15+(grain.a-.5)*.08);
  float wet=satur(uRain*(.32+.68*pools)+ice*.72+water+salt*pools*.79);
  vec3 color=vSoil*(1.+rough+(body-.5)*.24);
  vec3 N=normalize(vN);
  float nl=dot(N,uSun);
  float illumination=satur(.72+nl*.74);
  // Small raised ridges around the salt cells, interleaved with worn flats.
  float ridges=(.31*(grain.b-.5)-.198*crack+.089*edge-.066*powder)*(1.06+noise);
  color+=salt*(1.-wet)*ridges;
  color+=ice*(.19*powder+.15*crack+.14*edge);
  color+=sand*(.026+.062*noise)*sin(p.y*28.+p.x*11.+grain.a*14.+noise*17.)*(1.-smoothstep(7.,20.,d));
  if (road>.3 && (uRegion==6 || uRegion==8)){
    float dist=abs(p.x);
    float dashed=(1.-smoothstep(.096,.135,dist))*step(.47,fract((p.y+6.)/20.));
    float width=uRegion==6?16.:7.;
    float side=1.-smoothstep(.07,.14,abs(dist-width));
    float paint=max(side,dashed);
    if(uRegion==6){
      paint=max(paint,(1.-smoothstep(.46,.56,abs(mod(dist,2.)-1.)))*step(3.,dist)*step(dist,14.)*step(.958,fract((p.y+6.)/265.)));
    }
    color=mix(color,vec3(.93,.907,.82),paint*.78*(1.+rough)*road);
  }
  float shadow=1.;
  if(d<46.)shadow=mix(getShadowMask(),1.,smoothstep(25.,46.,d));
  vec2 occuv=(p-uOccMap.xy)/uOccMap.z;
  float farShade=texture2D(uOcc,occuv+.5).r*(1.-smoothstep(.4,.5,max(abs(occuv.x),abs(occuv.y))));
  shadow=min(shadow,1.-farShade*.76);
  float sunlit=(1.-.58*uStorm)*shadow;
  float cloudShadow=DETAIL>0?smoothstep(.51,.74,fb(p*.00065-uFlow*.000105)):0.;
  vec3 shade=vec3(.544,.64,.795);
  vec3 sunColor=mix(vec3(1.,.995,.966),vec3(1.06,.68,.416),uSunset);
  color*=mix(shade,sunColor*illumination,sunlit)*(1.-cloudShadow*.172);
  color*=mix(vec3(.175,.238,.353),vec3(1.),uDay);
  color+=uFlash;
  if(wet>.04) {
    vec2 ripples=vec2(fb(p*.14-uFlow*.002),fb(p*.27-uFlow*.004))-.5;
    vec3 normal=normalize(N+vec3(ripples.x,0.,ripples.y)*(.065+.29*water)+vec3(fine,.0,grit.g-.5)*.031);
    vec3 refl=reflect(ray,normal);
    vec3 spec=DETAIL>0?firmament(refl,false):haze()*(1.-.19*max(0.,refl.y));
    float fresnel=pow(1.-abs(dot(ray,normal)),3.);
    color=mix(color,spec,wet*(.16+.745*fresnel));
    color+=wet*pow(max(0.,dot(refl,uSun)),257.)*sunColor*(1.-uStorm)*shadow;
  }
  if(water>.02){
    float waves=fb(p*vec2(.036,.012)-uFlow*.00094);
    float breaker=pow(satur(1.-abs(water-.45-.31*sin(uClock*1.37+waves*7.))*.96),4.);
    float foam=smoothstep(.51,.816,grain.a+waves*.3+fine*.11);
    color+=water*(1.-water)*breaker*foam*vec3(1.21,1.32,1.34)*uDay;
    color+=vec3(.033,.049,.059)*smoothstep(.63,.82,waves)*uDay;
  }
  if(uRegion==9&&salt+sand+water+road+ice<.1){
    float crust=smoothstep(.55,.71,body+noise*.161);
    float fissure=1.-smoothstep(.005,.19,coarse.r);
    color+=vec3(.87,.187,.016)*fissure*fissure*crust*(.62+.49*grain.g)*(.9+sin(uClock*.53+grain.a)*.07);
    color+=vec3(.042,.043,.05)*(1.+rough);
  }
  float fog=1.-exp(-d*(.00052+.0058*uFog));
  color=mix(color,haze(),fog);
  gl_FragColor=sRGBTransferEOTF(vec4(max(color,vec3(0.)),1.));
  #include <colorspace_fragment>
}
`

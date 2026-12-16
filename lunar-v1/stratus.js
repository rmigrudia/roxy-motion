import {live,response} from '../response.js';
import * as T from '../vendor/three.js';

// Bake seamless multi-scale turbulence once. Sample in world space during flight.
function field(){
 const n=96,data=new Float32Array(n**3);let seed=716;
 for(const [k,weight] of [[4,.49],[8,.26],[16,.14],[32,.075],[64,.035]]){
  const a=Float32Array.from({length:k**3},()=>((seed=seed*16807%2147483647)/2147483647));
  const idx=Array.from({length:n},(_,i)=>{
   const v=i*k/n,l=Math.floor(v),f=v-l;return [l,(l+1)%k,f*f*(3-2*f)]});
  const mix=(x,y,t)=>x+(y-x)*t;
  let i=0;
  for(const [z,Z,w] of idx)for(const [y,Y,v] of idx){
   const b=k*(y+k*z),c=k*(Y+k*z),d=k*(y+k*Z),e=k*(Y+k*Z);
   for(const [x,X,u] of idx)data[i++]+=weight*mix(
    mix(mix(a[b+x],a[b+X],u),mix(a[c+x],a[c+X],u),v),
    mix(mix(a[d+x],a[d+X],u),mix(a[e+x],a[e+X],u),v),w);
  }
 }
 const tex=new T.Data3DTexture(Uint8Array.from(data,x=>255*x),n,n,n);
 tex.format=T.RedFormat;tex.minFilter=tex.magFilter=T.LinearFilter;
 tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping;tex.needsUpdate=true;return tex;
}
const vert='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export async function stratus(sky,cam,renderer,sunset,sea){
 const film=new URLSearchParams(location.search).has('render');
 const volume=new T.WebGLRenderTarget(1,1,{depthBuffer:false}),layer=new T.Scene();
 const u={stride:{value:1},wakeOrigin:{value:new T.Vector3()},wakeAxis:{value:new T.Vector3()},wakeForce:{value:0},tip:{value:new T.Vector3()},density:{value:field()},sunset:{value:sunset},sea:{value:sea},image:{value:volume.texture},clock:{value:0},lens:{value:new T.Vector2()},basis:{value:cam.matrixWorld}};
 function quad(scene,fragmentShader,order,transparent=false){
 const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:u,vertexShader:vert,fragmentShader,transparent,depthWrite:false,depthTest:false}));
 mesh.frustumCulled=false;mesh.renderOrder=order;scene.add(mesh);return mesh}
 quad(layer,`precision highp sampler3D;
 uniform sampler3D density;uniform sampler2D sunset,sea;
 uniform vec3 wakeOrigin,wakeAxis;
 uniform float wakeForce,stride;
 uniform mat4 basis;uniform vec2 lens;uniform float clock;varying vec2 v;
 float fb(vec3 p){return texture(density,p).r;}
 float cloud(vec3 p){
  vec3 f=(p+vec3(clock*.32,0.,0.))*vec3(.028,.037,.026);
  float bank=fb(f*.51);
  float h=abs(p.y+19.+(bank-.5)*9.);
  float wall=smoothstep(4.,14.,abs(p.x+3.*sin(p.z*.19)));
  // Carve a turbulent, widening corridor downstream of the aircraft.
  vec3 rel=p-wakeOrigin;
  float aft=dot(rel,wakeAxis);
  // Outside this interval gate is exactly zero, including both shadow probes.
  float hole=0.;
  if(aft> -1.4 && aft<14.){
  vec3 radial=rel-aft*wakeAxis;
  float radius=1.08+.105*clamp(aft,0.,12.)+.52*(bank-.5);
  ${response`
  float pierce=smoothstep(.34,.81,abs(wakeAxis.y))*(1.-smoothstep(5.,17.,abs(wakeOrigin.y+20.)));
  if(pierce>0.){
   float curl=fb(f*5.3+radial*.18);
   radius+=pierce*(.47+.068*clamp(aft,0.,10.)+1.65*(curl-.5));
  }
  `}
  float r2=dot(radial,radial)/(radius*radius);
  float gate=wakeForce*smoothstep(-1.4,.65,aft)*(1.-smoothstep(4.,14.,aft));
  hole=gate*(1.-smoothstep(.14,1.4,r2)-.22*(1.-smoothstep(.1,1.1,abs(r2-1.6))));
  ${response`
  if(pierce>0.)hole+=pierce*gate*(.42*exp(-r2)-.24*exp(-abs(r2-1.25)*2.));
  `}
  }
  float n=fb(f)*.78+.22*fb(f*4.8);
  n+=.285*exp(-abs(p.y+20.)*.28-abs(p.z+68.)*.095);
  n+=.06*sin(p.z*.23+p.x*.12);
  return smoothstep(.43,.68,n+.24*(bank-.5)+.13*wall-.31*hole-.034*h-.12*smoothstep(5.,10.,h));
 }
 // Directional swell and short wind waves share the same world-space surface.
 vec3 waves(vec2 x,float dist){
  vec3 w=vec3(0.);
  vec2 dir=vec2(.6,.8);
  float freq=.57,mag=.24;
  for(int i=0;i<12;i++){
   float a=freq*dot(dir,x)-clock*sqrt(9.81*freq)+float(i)*1.723;
   float weight=mag/(1.+.000032*freq*freq*dist*dist);
   float s=sin(a);
   w+=weight*vec3(s+.15*s*s,freq*dir*cos(a)*(1.+.30*s));
   x+=.11*dir*cos(a);
   dir=mat2(-.745,.667,-.667,-.745)*dir;
   freq*=1.61;mag*=.553;
  }
  return w;
 }
 uniform vec3 tip;
 vec3 blueSea(vec3 ro,vec3 rd){
  float down=max(.008,-rd.y),height=max(.94,ro.y+47.);
  // Max wave height is .24*1.15/(1-.553) < .62. Fog replaces everything past 215.
  if(height-.63>215.*down)return vec3(.62,.46,.55);
  float d=height/down;
  vec2 x=ro.xz+rd.xz*d;
  float aerial=smoothstep(4.,17.,height);
  vec2 drift=vec2(fb(vec3(x*.013,clock*.012)),fb(vec3(x*.019+3.,clock*.016)))-.5;
  vec2 warped=x+drift*(.8+7.*aerial)+.15*vec2(sin(x.y*.41),cos(x.x*.29))*(1.-aerial);
  vec3 w=waves(warped,d);
  d=(height-w.x)/down;
  w=waves(ro.xz+rd.xz*d+(warped-x),d);
  float current=fb(vec3(warped*.041,clock*.043))-.5;
  float swell=fb(vec3(warped*.085,clock*.071))-.5;
  w=mix(w,vec3(current*1.28,swell*.88,current*.62)+w*.19,aerial*.95);
  vec3 normal=normalize(vec3(-w.y,1.,-w.z));
  vec3 skyRay=reflect(rd,normal);
  float grazing=pow(1.-max(0.,dot(normal,-rd)),3.);
  float blue=clamp(.42+.68*w.x+.74*w.z+.55*drift.x+.44*swell,.0,1.);
  vec3 water=mix(vec3(.006,.043,.135),vec3(.008,.29,.48),blue);
  vec3 skyColor=mix(vec3(.31,.62,.87),vec3(.035,.19,.5),smoothstep(.05,.86,skyRay.y));
  water=mix(water,skyColor,.13+.72*grazing);
  vec3 L=normalize(vec3(-.12,.056,-1.));
  float spec=max(0.,dot(skyRay,L));
  water+=vec3(1.,.62,.26)*(.22*pow(spec,25.)+.63*pow(spec,260.)+1.6*pow(spec,1700.));
  water+=vec3(.32,.61,.72)*(1.-aerial)*smoothstep(.28,.51,w.x)*smoothstep(.11,.3,w.z)*smoothstep(.39,.71,fb(vec3(x*.89,clock*.14)));
  vec2 wake=x-tip.xz;
  float live=(1.-smoothstep(.08,.28,abs(tip.y+47.)))*smoothstep(0.,.32,wake.y)*(1.-smoothstep(1.,8.,wake.y));
  float crest=abs(abs(wake.x+.16*wake.y+.095*current)-.22*wake.y);
  float broken=clamp(.55+current+.38*w.z,0.,1.);
  ${response`
  float radial=length(vec2(wake.x+.16*wake.y,wake.y*.42));
  float ripples=pow(.5+.5*cos(16.*radial-4.*clock+current*1.6),6.);
  water+=vec3(1.,.45,.63)*ripples*live*exp(-radial*.86)*(.29+.63*broken);
  `}
  float gleam=exp(-abs(wake.x+.16*wake.y)*2.3);
  water+=vec3(1.,.16,.38)*live*gleam*(.12+.6*broken);
  water+=vec3(.86,.64,.44)*exp(-abs(w.z-.45)*14.)*.085*(1.-aerial)*broken;
  water+=vec3(.28,.79,1.)*live*(.52*exp(-crest*15.)+.18*exp(-crest*2.))*(.73+current);
  return mix(water,vec3(.62,.46,.55),smoothstep(45.,215.,d));
 }
 void main(){
 vec3 rd=normalize(mat3(basis)*vec3((v*2.-1.)*lens,-1.));
 vec3 ro=cameraPosition;
 float below=1.-smoothstep(-29.,-17.,ro.y);
 vec2 uv=vec2(.5+rd.x*.38,.43+rd.y*.61);
 vec3 high=pow(texture2D(sunset,clamp(uv,.005,.995)).rgb,vec3(1.48));
 vec3 low=texture2D(sea,clamp(vec2(.5+rd.x*.47,.384+rd.y*.76),.005,.995)).rgb;
 vec3 bg=mix(high,low,below);

 vec3 sun=normalize(vec3(-.21,.56,-.8));
 // Intersect the slab before marching. Snap to the original geometric sample
 // sequence so camera movement doesn't drag the cloud surface along with it.
 float dy=abs(rd.y)<.00001?.00001:rd.y;
 vec2 slab=(vec2(-34.,-4.)-ro.y)/dy;
 float enter=max(.32,min(slab.x,slab.y)),leave=max(slab.x,slab.y);
 float k=.046*stride, offset=.39/.046;
 float first=ceil(log((enter+offset)/(.32+offset))/log(1.+k));
 float d=(.32+offset)*pow(1.+k,first)-offset;
 float sunPower=pow(max(dot(rd,sun),0.),5.)*.5;
 float tr=1.,front=0.;vec3 light=vec3(0.);
 for(int i=0;i<64;i++){
  if(d>leave||d>150.||tr<.012)break;
  vec3 p=ro+d*rd;
  float stepLen=(.39+d*.046)*stride;
  {
   float m=cloud(p);
   if(m>.003){
    float a=1.-exp(-m*stepLen*.85);
    // The live presets all use stride > 1; compile only the probes each mode needs.
    float shadow=${film?'cloud(p+sun*1.65)*.68+cloud(p+sun*4.)*.32':'cloud(p+sun*2.16)'};
    float glow=clamp(.42+(m-shadow)*1.18+.023*(p.y+17.),0.,1.);
    vec3 col=mix(vec3(.102,.106,.235),vec3(.79,.45,.40),glow);
    col+=vec3(.32,.38,.28)*pow(glow,3.);
    col+=vec3(1.,.66,.43)*sunPower*(1.-shadow);
    col=mix(col,vec3(.67,.48,.57),smoothstep(15.,65.,d)*.57);
    light+=tr*a*col;tr*=1.-a;
    if(d<8.)front=1.-tr;
   }
  }
  d+=stepLen;
 }
 if(rd.y<0.&&tr>.012)bg=mix(bg,blueSea(ro,rd),smoothstep(0.,.018,-rd.y));
 // Approximate silver lining from integrated transmittance, once per ray.
 float silver=tr*(1.-tr);
 float scatter=clamp(dot(rd,sun),0.,1.);
 light+=silver*vec3(1.,.64,.36)*(.16+.84*scatter*scatter);
 light+=vec3(.025,.035,.081)*(1.-tr)*(1.-front);
 gl_FragColor=vec4(light+tr*bg,front);
 }`,-1);
 quad(sky,'uniform sampler2D image;varying vec2 v;void main(){gl_FragColor=vec4(texture2D(image,v).rgb,1.);}',-5);
 const foreground=quad(sky,'uniform sampler2D image;varying vec2 v;void main(){vec4 a=texture2D(image,v);gl_FragColor=vec4(a.rgb,smoothstep(.06,1.,a.a)*.84);}',1005,true);

 let budget=0,frames=0,cost=0,last=-1;
 const update=(time,w,h,plane,motion,still,dt,visible)=>{
  // Keep the cloud budget across repeated visits. Do not count the entry hitch.
  if(!film&&dt>0&&time-last<.12){
   cost+=Math.min(dt,.06);
   if(++frames>=12){
    if(cost/frames>.025&&budget<2)budget++;
    frames=cost=0;
   }
  }
  last=time;
  if(!visible)return;
  // Front opacity comes exclusively from samples closer than 8 in [-34,-4].
  foreground.visible=cam.position.y>=-42.1&&cam.position.y<=4.1;
  const above=plane.position.y>-35;
  u.stride.value=film?1:[1.17,1.33,1.5][budget];
  u.wakeOrigin.value.copy(plane.position);
  u.wakeAxis.value.set(0,0,1).applyQuaternion(plane.quaternion);
  u.wakeForce.value=still?.32:.76+.38*motion.rush;
  u.tip.value.set(-1.22,0,1.05).multiplyScalar(plane.scale.x).applyQuaternion(plane.quaternion).add(plane.position);
  // Ray march at a separate resolution. Keep plane and spark geometry at scene resolution.
  const maxWidth=above?[800,672,544][budget]:960;
  const ratio=film?Math.min(1,1280/w,800/h):Math.min(.8,maxWidth/w,maxWidth*.625/h);
  volume.setSize(Math.round(w*ratio),Math.round(h*ratio));
  const f=Math.tan(cam.fov*Math.PI/360);u.lens.value.set(f*cam.aspect,f);u.clock.value=time;
  const target=renderer.getRenderTarget();renderer.setRenderTarget(volume);renderer.render(layer,cam);renderer.setRenderTarget(target);
 };
 // Some drivers finish translating the volume shader on its first actual draw.
 // Use the existing 1x1 target before the first visible frame, never during scrolling.
 if(!film){
  const target=renderer.getRenderTarget();
  try{renderer.setRenderTarget(volume);renderer.render(layer,cam)}
  finally{renderer.setRenderTarget(target)}
 }
 update.density=u.density.value;
 return update;
}

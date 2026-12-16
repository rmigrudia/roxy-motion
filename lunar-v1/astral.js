import * as T from '../vendor/three.js';

// start, name, three spectral stops, refraction, pigment, stardust, lifetime, lift, curl, radius
const worlds=[
 [0,'月冕','ffbd61 d091ff ff799e',1,.95,.8,1.08,.018,15,.035],
 [.18,'星蝶','ffc349 ffe0a9 ff82cb',.85,.85,1.25,.85,.032,12,.027],
 [.8,'隧道','526fff 64faff ef3dff',1.42,1.2,.55,.6,0,26,.042],
 [1.37,'深海','087eba 22ffdb 61bdff',.94,.75,1.42,1.38,.05,19,.046],
 [2.29,'破浪','82dcff fff5cb ffad8d',1.15,.7,1.1,.64,.075,23,.036],
 [2.48,'云海','ff83bd fff4fa ffbf67',.54,.7,.8,.8,.024,9,.055],
 [3.25,'掠海','ff6aad 6ee6ff ffcd86',1.04,.91,.8,.95,.006,17,.031],
 [4.04,'双翼','ff569f cc90ff 54caff',.82,1.14,1,.98,.01,14,.028],
 [4.89,'心晶','ff97c9 fff2da 98dfff',1.16,.76,1.32,1.12,.022,16,.032],
 [5.2,'回廊','b69cff 90dfff ffeaca',.46,.52,.65,.65,.012,11,.024],
 [7.16,'重逢','ffa0c4 ffe1a2 a297ff',.82,.75,1.42,1.24,.034,13,.034]
].map(([p,name,colors,...values])=>({p,name,colors:colors.split(' ').map(c=>new T.Color('#'+c).convertLinearToSRGB()),values}));

const header=`
varying vec2 v;
uniform sampler2D field,pressure,divMap,screen;
uniform vec2 px,metric,fromPt[2],toPt[2];
uniform vec3 tint[3],weights;
uniform float power[2],dt,clock,radius,lifetime,lift,spin,glass,ink,dust,duet;
vec4 readAt(vec2 p){return texture2D(field,p);}
`;
// RG = velocity in grid cells/sec, B = thickness, A = pigment coordinate.
const move=`
void main(){
 vec2 u=readAt(v).xy;
 vec4 f=readAt(v-u*px*dt);
 f.xy*=exp(-dt*2.35);
 f.z*=exp(-dt*2.65/lifetime);
 f.y+=dt*lift*f.z/px.y*3.;
 for(int i=0;i<2;i++){
  vec2 d=(toPt[i]-fromPt[i])*metric;
  vec2 q=(v-fromPt[i])*metric;
  float s=clamp(dot(q,d)/max(dot(d,d),.000001),0.,1.);
  vec2 r=q-d*s;
  float width=radius*(.66+.56*power[i]);
  float a=exp(-dot(r,r)/(width*width))*power[i];
  vec2 dir=d/(length(d)+.007);
  f.xy+=a*(dir*.43+vec2(-r.y,r.x)*spin*.22)/px.y;
  float hue=mix(.5+.48*sin(clock*2.6+v.x*8.+v.y*6.+dot(r,vec2(-dir.y,dir.x))*42.),float(i),duet);
  f.w=mix(f.w,hue,clamp(a*1.4,0.,1.));
  f.z=min(1.2,f.z+a*.75);
 }
 f.xy=clamp(f.xy,vec2(-.95/px.y),vec2(.95/px.y));
 gl_FragColor=f;
}`;
const divergence=`
void main(){
 vec2 x=vec2(px.x,0.),y=vec2(0.,px.y);
 vec2 a=readAt(v+x).xy-readAt(v-x).xy,b=readAt(v+y).xy-readAt(v-y).xy;
 gl_FragColor=vec4(.5*vec2(a.x+b.y,a.y-b.x),0.,1.);
}`;
const solve=`
void main(){
 vec2 x=vec2(px.x,0.),y=vec2(0.,px.y);
 float p=texture2D(pressure,v+x).r+texture2D(pressure,v-x).r+texture2D(pressure,v+y).r+texture2D(pressure,v-y).r;
 gl_FragColor=vec4(.247*(p-texture2D(divMap,v).r),0.,0.,1.);
}`;
const correct=`
vec2 pc(vec2 p){return vec2(texture2D(pressure,p).r,abs(texture2D(divMap,p).g));}
void main(){
 vec2 x=vec2(px.x,0.),y=vec2(0.,px.y);
 vec2 a=pc(v+x)-pc(v-x),b=pc(v+y)-pc(v-y);
 vec2 force=vec2(b.y,-a.y);
 vec4 f=readAt(v);
 f.xy+=spin*dt*.46*texture2D(divMap,v).g*force/(length(force)+.001)-.5*vec2(a.x,b.x);
 f.xy*=smoothstep(vec2(0.),px*3.,min(v,1.-v));
 gl_FragColor=f;
}`;
const composite=`
float hash(vec2 p){return fract(sin(dot(p,vec2(41.51,73.17)))*4375.21);}
void main(){
 vec4 f=readAt(v);
 vec3 base=texture2D(screen,v).rgb;
 if(f.z<.001){gl_FragColor=vec4(base,1.);return;}
 vec2 x=vec2(px.x,0.),y=vec2(0.,px.y);
 vec2 n=vec2(readAt(v+x).z-readAt(v-x).z,readAt(v+y).z-readAt(v-y).z);
 float edge=smoothstep(.008,.32,length(n)),mask=smoothstep(.001,.1,f.z);
 vec2 shift=(n*.052+f.xy*px.y*.008)*glass*weights.x*mask/metric;
 vec3 refr=vec3(texture2D(screen,v+shift*1.24).r,texture2D(screen,v+shift).g,texture2D(screen,v+shift*.76).b);
 float h=clamp(f.w+.16*sin(8.*f.z+dot(n,vec2(3.,6.))),0.,1.);
 vec3 hue=mix(mix(tint[0],tint[1],smoothstep(.0,.5,h)),tint[2],smoothstep(.5,1.,h));
 float rim=pow(max(0.,dot(normalize(vec3(n,.15)),normalize(vec3(-.65,.7,.28)))),7.);
 vec3 col=mix(refr,hue,min(.65,weights.y*ink*(.4*f.z+.85*edge)*mask));
 col+=(hue*.17*edge+vec3(.45)*rim)*mask*glass*weights.x;
 // Twinkles emerge on the moving crest, in small drifting cells.
 vec2 cell=(v*metric-vec2(.006,lift*.42)*clock)*24.;
 vec2 id=floor(cell);
 float seed=hash(id);
 vec2 r=abs(fract(cell)-.25-.5*vec2(seed,hash(id+3.)));
 float star=exp(-length(r)*22.)+exp(-min(r.x,r.y)*94.-max(r.x,r.y)*11.);
 float pulse=pow(.5+.5*sin(5.*clock+seed*57.),3.);
 col+=star*pulse*step(.56,seed)*smoothstep(.04,.34,f.z)*dust*weights.z*mix(hue,vec3(1.),.65);
 gl_FragColor=vec4(col,1.);
}`;
export function astral(renderer,recording){
 const canvas=renderer.domElement, V=T.Vector2;
 const opts=new URLSearchParams(location.search);
 if(opts.has('nofluid')||!renderer.extensions.has('EXT_color_buffer_float'))return ()=>{};
 const settings={glass:100,ink:100,dust:15};
 if(opts.has('fluidPanel')&&!recording){
  const ui=document.createElement('details');
  ui.id='fluidPanel';ui.innerHTML='<summary>星海流彩 · Astral Fluid</summary>';
  for(const [key,name] of Object.entries({glass:'水晶',ink:'极光',dust:'星尘'})){
   const label=document.createElement('label');
   label.innerHTML=name+' <input type="range" min="0" max="100" value="'+settings[key]+'"> <output>'+settings[key]+'</output>';
   label.oninput=e=>label.lastElementChild.value=settings[key]=+e.target.value;
   ui.append(label);
  }
  document.body.append(ui);
 }
 const vars={field:null,pressure:null,screen:null,divMap:null,px:new V(),metric:new V(),weights:new T.Vector3(),
  tint:worlds[0].colors.map(c=>c.clone()),fromPt:[new V(),new V()],toPt:[new V(),new V()],power:[0,0],
  clock:0,dt:0,radius:0,lifetime:0,lift:0,spin:0,glass:0,ink:0,dust:0,duet:0};
 const un=Object.fromEntries(Object.entries(vars).map(([k,value])=>[k,{value}]));
 const materials=[move,divergence,solve,correct,composite].map(shader=>new T.ShaderMaterial({
  uniforms:un,depthTest:false,depthWrite:false,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:header+shader
 }));
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),materials[0]),cam=new T.Camera();
 quad.frustumCulled=false;
 const pass=(i,target)=>{quad.material=materials[i];renderer.setRenderTarget(target);renderer.render(quad,cam)};
 let a,b,p,q,div,screen,life=0,slow=0,compact=matchMedia('(pointer:coarse)').matches;
 function allocate(){
  screen?.dispose();
  const aspect=canvas.width/canvas.height;
  const scale=Math.min(recording?340:compact?165:240,(recording?640:compact?320:440)/aspect,canvas.height);
  const w=Math.max(2,Math.round(scale*aspect)),h=Math.max(2,Math.round(scale));
  screen=new T.FramebufferTexture(canvas.width,canvas.height);
  screen.magFilter=screen.minFilter=T.LinearFilter;
  un.screen.value=screen;
  if(a?.width===w&&a.height===h)return;
  for(const rt of [a,b,p,q,div])rt?.dispose();
  vars.px.set(1/w,1/h);vars.metric.set(aspect,1);
  // Pressure uses R only, divergence/curl use RG. Keep half-float precision.
  const buffer=format=>new T.WebGLRenderTarget(w,h,{format,type:T.HalfFloatType,depthBuffer:false});
  const narrow=renderer.extensions.has('EXT_color_buffer_float');
  const pressure=narrow?T.RedFormat:T.RGBAFormat;
  [a,b,p,q,div]=[buffer(T.RGBAFormat),buffer(T.RGBAFormat),buffer(pressure),buffer(pressure),buffer(narrow?T.RGFormat:T.RGBAFormat)];
  un.divMap.value=div.texture;
  life=0;
 }
 let mouse=null,last=null,changed=false,recent=0,prior=[],wasAuto=false;
 if(!recording){
  canvas.addEventListener('pointermove',e=>{
   if(!e.isPrimary)return;
   const r=canvas.getBoundingClientRect();mouse=new V((e.clientX-r.left)/r.width,1-(e.clientY-r.top)/r.height);
   if(!last)last=mouse.clone();
   changed=true;
  });
  for(const key of ['pointerleave','pointercancel','pointerdown'])canvas.addEventListener(key,()=>{last=mouse=null;changed=false});
 }
 // When the fluid pass is certain to run, let the ocean write its graded
 // pixels straight into a sampleable RGBA8 target. Keep the copy fallback
 // for idle frames, export MSAA, and shots layered over another scene.
 const direct=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
 let captured=false;
 function destination(){
  captured=!recording&&life>0;
  if(!captured)return null;
  direct.setSize(canvas.width,canvas.height);
  return direct;
 }
 const flow=(pos,time,delta,auto,actors=[],still=false,drift=0)=>{
  if(still){life=0;last=mouse=null;changed=false;prior=[];return}
  const idx=worlds.findLastIndex(w=>w.p<=pos+.065);
  const end=worlds[idx],start=worlds[Math.max(0,idx-1)],mix=T.MathUtils.smoothstep(pos,end.p-.065,end.p+.065);
  const dt=Math.min(.045,Math.max(.001,delta));
  vars.power.fill(0);
  if(changed&&last&&mouse){
   const dist=mouse.distanceTo(last);
   if(dist>.00005){
    vars.fromPt[0].copy(last);vars.toPt[0].copy(mouse);
    vars.power[0]=Math.min(1.1,dist*29+dt*3);
    recent=.85;
   }
   last.copy(mouse);changed=false;
  }
  recent-=dt;
  if(auto&&!wasAuto)prior=[];
  wasAuto=auto;
  const wings=!!actors[0]?.downstream;
  if((auto||actors.length)&&recent<=0){
   const points=actors.map(o=>new V(o.x*.5+.5,o.y*.5+.5));
   if(!points.length){
    const angle=time*1.45;
    if(pos<.8)points.push(new V(.5+.29*Math.cos(angle),.5+.18*Math.sin(angle)));
    else if(pos<1.37)points.push(new V(.5+.27*Math.cos(angle*1.8),.5+.29*Math.sin(angle*1.8)));
    else if(pos<2.29)points.push(new V(.47+.25*Math.sin(angle*.68),.83-.62*(pos-1.37)/.92));
    else if(pos<2.48)points.push(new V(.5+.28*Math.sin(angle),.4+.09*Math.cos(angle*2)));
    else if(pos>5.15&&pos<7.16)points.push(new V(.5+.32*Math.sin(angle*.52),.5+.32*Math.cos(angle*.52)));
    else points.push(new V(.5+.12*Math.cos(angle),.5+.19*Math.sin(angle)));
   }
   points.forEach((v,i)=>{
    if(!prior[i]||v.distanceTo(prior[i])>.14||v.x<0||v.x>1||v.y<0||v.y>1)return;
    vars.fromPt[i].copy(prior[i]);vars.toPt[i].copy(v);
    const distance=v.distanceTo(prior[i]);
    const drive=Math.abs(drift);
    if(wings){
     const tail=actors[i].downstream;
     const gain=dt*3.6*drift;
     vars.toPt[i].x+=(tail.x-actors[i].x)*gain;
     vars.toPt[i].y+=(tail.y-actors[i].y)*gain;
    }
    vars.power[i]=Math.min(wings?.135:.23,(auto?dt*.4:0)+drive*(dt*4.8+distance*3));
   });
   prior=points;
  }else prior=[];
  const moving=vars.power.some(n=>n>0);
  if(!moving&&life<=0)return;
  if(!recording&&!compact){
   slow=Math.max(0,slow+(delta>.039?1:-1));
   if(slow>32){compact=true;allocate()}
  }
  if(!screen||screen.image.width!==canvas.width||screen.image.height!==canvas.height)allocate();
  if(life<=0){

   // Clear alpha as well as RGB without changing the scene's own clear colour.
   const gl=renderer.getContext();
   for(const rt of [a,p]){renderer.setRenderTarget(rt);gl.clearBufferfv(gl.COLOR,0,new Float32Array(4))}
   renderer.setRenderTarget(null);
  }
  if(moving)life=recording?3.6:2.05*T.MathUtils.lerp(start.values[3],end.values[3],mix)+.32;else life-=dt;
  if(canvas.dataset.fluid!==end.name)canvas.dataset.fluid=end.name;
  vars.weights.set(settings.glass/60,settings.ink/30,settings.dust/10);
  vars.tint.forEach((c,i)=>c.copy(start.colors[i]).lerp(end.colors[i],mix));
  ['glass','ink','dust','lifetime','lift','spin','radius'].forEach((key,i)=>un[key].value=T.MathUtils.lerp(start.values[i],end.values[i],mix));
  un.duet.value=!wings&&vars.power[1]>0?1:0;
  un.dt.value=dt;un.clock.value=time;
  if(!captured)renderer.copyFramebufferToTexture(screen);
  un.screen.value=captured?direct.texture:screen;
  captured=false;
  un.field.value=a.texture;pass(0,b);
  un.field.value=b.texture;pass(1,div);
  for(let i=0;i<(recording?8:compact?3:5);i++){
   un.pressure.value=p.texture;pass(2,q);[p,q]=[q,p];
  }
  un.pressure.value=p.texture;pass(3,a);
  un.field.value=a.texture;pass(4,null);
 };
 flow.destination=destination;
 // Compile the five passes independently before the first moving streak.
 flow.warmup=materials.map(material=>()=>renderer.compileAsync(new T.Mesh(quad.geometry,material),cam));
 flow.warmup.push(()=>{
  if(screen)return;
  allocate();
  for(const rt of [a,b,p,q,div])renderer.initRenderTarget(rt);
 });
 return flow;
}


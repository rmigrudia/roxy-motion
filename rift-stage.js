import {light,bridge} from './response.js';
import {grade} from './lumen.js';
import * as T from './vendor/three.js';
import {createMemories} from './rift-memory.js';
import {buildHall} from './rift-glass.js';
const {smoothstep:S,clamp,damp}=T.MathUtils;
const vertexShader='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
function quad(scene,u,fragmentShader){
 const q=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:u,vertexShader,fragmentShader,transparent:true,depthTest:false,depthWrite:false,toneMapped:false
 }));
 q.frustumCulled=false;scene.add(q);return q;
}
export function createPassage(scene,main,renderer,blend=null,art=null){
 const version=blend?3:Number(new URLSearchParams(location.search).get('v'))||3;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const rear=new T.Scene(),front=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.06,225);
 const base=new T.WebGLRenderTarget(1,1),frame=new T.WebGLRenderTarget(1,1);
 const u={contact:{value:new T.Vector2()},blend:blend??{value:1},back:{value:base.texture},image:{value:frame.texture},time:{value:0},vp:{value:new T.Matrix4()},
  resolution:{value:new T.Vector2()},aspect:{value:1},p:{value:0},rush:{value:0},travel:{value:0}};
 const count=buildHall(rear,front,u);
 const memories=version>=3?createMemories(front,u,art):null;
 const bg=quad(rear,u,`varying vec2 v;uniform float aspect,travel;
 void main(){
  vec2 xy=(v-.5)*vec2(aspect,1.);
  float d=length(xy),a=atan(xy.y,xy.x);
  vec3 col=vec3(.035,.021,.108)+vec3(.34,.15,.29)*exp(-d*4.);
  col+=vec3(1.,.55,.22)*exp(-d*17.)*(1.6+.18*sin(a*13.));
  float open=smoothstep(90.,150.,travel);
  float ribbon=pow(max(0.,.5+.5*cos(a*3.+d*10.+travel*.021)),3.);
  col+=open*(vec3(.16,.12,.36)*ribbon+vec3(.42,.16,.13)*exp(-abs(xy.y+.15)*5.));
  gl_FragColor=vec4(col,1.);
 }`);bg.material.transparent=false;bg.renderOrder=-10;
 const copy=quad(front,u,'varying vec2 v;uniform sampler2D back;void main(){gl_FragColor=texture2D(back,v);}');
 copy.material.transparent=false;copy.renderOrder=-10;
 const display=quad(scene,u,`${grade}varying vec2 v; uniform sampler2D image;uniform float aspect,p,rush,blend; uniform vec2 contact;
 void main(){
  vec2 xy=(v-.5)*vec2(aspect,1.);float d=length(xy);
  vec3 col=texture2D(image,v).rgb;
  #ifdef MEMORIES
   float portal=smoothstep(.09,.18,p);
   col=texture2D(image,.5+(v-.5)*mix(.68,1.,portal)).rgb;
  #endif
  if(rush>.005){
   float extent=min(1.,d*1.6);
   vec2 dir=(v-.5)*rush*extent*extent;
   vec3 sum=vec3(0.);
   for(int i=0;i<5;i++){
    float f=float(i)/4.;
    vec2 q=v-dir*.20*f;
    sum+=vec3(texture2D(image,q-.012*dir).r,texture2D(image,q).g,texture2D(image,q+.012*dir).b);
   }
   col=mix(col,sum/5.,.93);
   col+=vec3(.48,.24,.14)*rush*exp(-d*4.);
  }
  float blueExit=smoothstep(.29,.365,p);
  vec3 source=mix(vec3(1.,.54,.24),vec3(.18,.78,1.),blueExit);
  col+=source*(.52*exp(-d*10.)+.14*exp(-abs(xy.y)*95.-abs(xy.x)*5.));
  col=mix(col,col*vec3(.83,.96,1.08)+vec3(.024,.075,.12),blueExit*.62);
  #ifdef MEMORIES
  float push=smoothstep(.025,.23,p);
  float zoom=1.025+push*push*6.;
  vec2 pivot=mix(vec2(.5),vec2(.467,.625),smoothstep(.025,.16,p));
  float factor=zoom*max(aspect,1.77);
  vec2 center=(vec2(.467,.625)-pivot)*factor;
  float radius=.094*factor+smoothstep(.14,.21,p)*aspect;
  float edge=length(xy-center)-radius;
  float on=smoothstep(.092,.148,p);
  float mask=(1.-smoothstep(-.045,.014,edge))*on;
  col+=vec3(1.,.52,.22)*exp(-abs(edge)*45.)*on;
  float dawn=smoothstep(.362,.399,p);
  col+=vec3(1.,.78,.53)*smoothstep(.362,.397,p)*1.04*exp(-d*(6.-5.8*dawn));
  ${light`
  float nearWall=smoothstep(.12,.84,d);
  col*=1.-nearWall*.115;
  col+=vec3(.07,.19,.23)*blueExit*exp(-d*4.)*.43;
  `}
  #ifdef LUNAR
  float reveal=blend;
  ${bridge`
  // Open around the projected butterfly, then let the corridor take the centre.
  if(blend>0. && blend<1.){
   vec2 origin=.5*contact*vec2(aspect,1.)*(1.-smoothstep(.08,.65,blend));
   float radius=length(xy-origin);
   float front=mix(-.13,.56*length(vec2(aspect,1.))+.14,blend);
   float wake=front-radius;
   float iris=smoothstep(-.13,.13,wake);
   float envelope=4.*blend*(1.-blend);
   reveal=mix(blend,iris,.86*envelope);
   col+=vec3(1.,.53,.16)*envelope*(.58*exp(-abs(wake)*49.)+.21*exp(-abs(wake-.055)*26.));
  }
  // Match the direction of the descending rays before the first sea frame.
  float sink=smoothstep(.282,.316,p);
  if(sink>0.){
   float rayFan=xy.x/(1.26-v.y);
   float shafts=pow(.5+.5*cos(rayFan*24.+.44*sin(rayFan*13.)),5.);
   col=mix(col,col*vec3(.53,.86,1.08)+vec3(.0,.071,.11),sink*.76);
   col+=vec3(.09,.56,.7)*sink*shafts*v.y*v.y*.29;
  }
  `}
  gl_FragColor=vec4(finishLight(col,.36-blueExit),reveal);
  #else
  gl_FragColor=vec4(col,mask*(1.-smoothstep(.388,.416,p)));
  #endif
  #else
  float enter=smoothstep(.18,.228,p);
  gl_FragColor=vec4(col,enter*(1.-smoothstep(.33,.4,p)));
  #endif
 }`);display.material.defines=memories?{MEMORIES:1}:{};
 if(blend)display.material.defines.LUNAR=1;
 display.renderOrder=memories?995.5:990;
 const ptr=new T.Vector2(),offset=new T.Vector2();
 addEventListener('pointermove',e=>ptr.set(e.clientX/innerWidth*2-1,1-2*e.clientY/innerHeight));
 addEventListener('pointerleave',()=>ptr.set(0,0));
 let scale=1,frames=0,elapsed=0;
 function resize(aspect){
  const w=Math.max(1,Math.round(Math.min(innerWidth*devicePixelRatio,1280,900*aspect)*scale)),h=Math.max(1,Math.round(w/aspect));
  if(base.width!==w||base.height!==h){
   base.setSize(w,h);frame.setSize(w,h);u.resolution.value.set(w,h);
  }
 }
 return {contact:u.contact.value,warmup:[
  ()=>renderer.compileAsync(rear,cam),
  ()=>renderer.compileAsync(front,cam),
  ()=>renderer.compileAsync(scene,main),
  ()=>{resize(main.aspect);renderer.initRenderTarget(base)},
  ()=>{resize(main.aspect);renderer.initRenderTarget(frame)}
 ],update(p,dt,now,velocity,raw,motion){
  display.visible=!raw&&(memories?p>.092&&p<.416:p>.18&&p<.401);
  if(!display.visible){u.rush.value=0;return;}
  elapsed+=dt;
  if(++frames>=30){
   const avg=elapsed/frames;
   if(avg>.030&&scale>.68)scale-=.125;
   else if(avg<.018&&scale<1)scale+=.125;
   frames=0;elapsed=0;
  }
  const aspect=main.aspect,still=reduced.matches;
  resize(aspect);
  const {width:w,height:h}=base;
  u.p.value=p;u.aspect.value=aspect;u.time.value=still?0:now*.001;
  const sprint=S(p,.264,.318);
  const distance=3+S(p,.16,.32)*17+sprint*84+S(p,.31,.401)*65;
  const z=version===1?4+S(p,.18,.39)*96:distance;
  const thrust=Math.sin(Math.PI*sprint);
  const force=motion?motion.rush:Math.min(1,Math.abs(velocity)*2.8);
  u.rush.value=damp(u.rush.value,version===1||still?0:force*thrust,12,dt);
  u.travel.value=z;
  if(memories)memories(z,aspect,u.time.value);
  if(motion)offset.set(0,0);else offset.lerp(ptr,1-Math.exp(-dt*5));
  cam.aspect=aspect;cam.fov=aspect<1?Math.min(90,62/aspect):62;
  if(memories&&!still)cam.fov-=14*S(p,.304,.338)*(1-S(p,.373,.406));
  if(motion&&!still)cam.fov+=motion.rush*(4+10*thrust)*S(p,.22,.255)*(1-S(p,.323,.35));
  const drift=still?0:1-sprint;
  cam.position.set(drift*(offset.x*.52+.22*Math.sin(z*.12)),drift*offset.y*.36,-z);
  if(motion?.direction&&p>.222&&p<.323)motion.direction.passage(cam,p,z);
  else cam.lookAt(0,0,-z-32);
  if(motion)cam.rotateZ(motion.roll*(1+.6*thrust));cam.updateProjectionMatrix();cam.updateMatrixWorld();
  u.vp.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  const old=renderer.getRenderTarget();
  renderer.setRenderTarget(base);renderer.render(rear,cam);
  renderer.setRenderTarget(frame);renderer.render(front,cam);renderer.setRenderTarget(old);
  renderer.domElement.dataset.rift=JSON.stringify({version,p,z,count,w,h,rush:u.rush.value});
 }};
}

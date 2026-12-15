import {createSound} from './audio-controls.js';
import {grade} from '../lumen.js';
import * as T from '../vendor/three.js';
import {GLTFLoader} from '../vendor/GLTFLoader.js';
import {finish} from './crystal.js';
const $=s=>document.querySelector(s),msg=$('#msg');
const params=new URLSearchParams(location.search);
const exporting=params.has('render');
const renderer=new T.WebGLRenderer({antialias:exporting,preserveDrawingBuffer:exporting});
const canvas=renderer.domElement;document.body.prepend(canvas);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(24,1,.08,100);
const loader=new T.TextureLoader();
const [gl,sky,cloud]=await Promise.all([new GLTFLoader().loadAsync('Luna.glb'),loader.loadAsync('dusk.png'),loader.loadAsync('../assets/orbit-cloud-sea.png')]).catch(e=>{msg.textContent='载入失败，请通过本地预览启动';throw e});
import {solarSystem} from './orbits.js';
const root=gl.scene;scene.add(root);
const u={amber:{value:new T.Vector3()},soft:{value:0},travel:{value:0},sky:{value:sky},cloud:{value:cloud},awake:{value:1},t:{value:0},aspect:{value:1}};
const bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 uniforms:u,depthTest:false,depthWrite:false,
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
 fragmentShader:`${grade}
uniform float aspect,awake,soft;uniform sampler2D sky;varying vec2 v;
 void main(){
 vec2 uv=(v-.5)*vec2(min(1.,aspect/1.778),min(1.,1.778/aspect))+.5;
 vec3 c=texture2D(sky,uv,soft).rgb;
 float gray=dot(c,vec3(.299,.587,.114));
 c=mix(vec3(.13,.2,.37)*gray+vec3(.023,.022,.074),c,awake);
 c*=1.-.43*dot(v-.5,v-.5);
 gl_FragColor=vec4(finishLight(c,awake*.52),1.);
 }`}));
bg.frustumCulled=false;bg.renderOrder=-100;scene.add(bg);
const clay=new T.MeshStandardMaterial({roughness:.72,color:0xb3adbb});
import {flight} from './flight.js';
import {createPassage} from '../rift-stage.js';
const tunnel=new T.Scene(),blend={value:0};
// One GPU texture per artwork across the tunnel, dive and clouds.
const full=params.has('sea');
const art=full?await Promise.all([loader.loadAsync('../assets/reliquary-calm-water.png'),cloud,loader.loadAsync('../assets/cloud-sea-reference.png')]):null;
const passage=createPassage(tunnel,cam,renderer,blend,art);
const guide=new T.Scene();
const fly=flight(guide);
import {dive} from './dive.js';
const ocean=full?await dive(renderer,art,sky):null;
if(ocean){
 document.body.classList.add('story');
 document.querySelector('header small').textContent='ROXY  /  海的另一面';
 document.querySelector('#tip').textContent='滚动跟随　·　H 隐藏界面';
}
let progress=ocean?({'#memory':1.47,'#whale':1.81,'#up':2.13,'#air':2.48,'#drop':2.903,'#skim':3.635,'#mirror':4.066,'#duet':4.783,'#burst':4.927,'#kiss':4.829,'#blue':3.286,'#heart':4.99,'#gallery':galleryStart,'#spiral':7.45,'#end':storyEnd}[location.hash]||0):location.hash==='#memory'?3400/2400:0,goal=progress;
// Distort the outer ridge only, preserving the portal lip and suspension point.
const pivot=root.getObjectByName('Pivot');
const ridge=root.getObjectByName('Luna').geometry;
const pos=ridge.attributes.position;
for(let i=0;i<pos.count;i++){
 const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
 const amp=T.MathUtils.smoothstep(Math.hypot(x,y),2.4,3.35)*(1-T.MathUtils.smoothstep(x,2.3,3.25));
 const f=amp*(.012*Math.sin(3*x+2*y)+.005*Math.cos(8*y-3*x+2*z));
 pos.setXYZ(i,x*(1+f),y*(1+f),z*(1+f*4));
}
pos.needsUpdate=true;ridge.computeVertexNormals();
const orbit=solarSystem(scene,u);
const items=[];
root.traverse(o=>{if(o.isMesh){const mat=finish(o,u);o.material=mat;items.push([o,mat])}});
scene.add(new T.HemisphereLight(0xfff4e8,0x6c6079,1.5));
const key=new T.DirectionalLight(0xffeedd,2);key.position.set(-3,5,4);scene.add(key);
const views=[[0,0,0,-.18,0,1],[45,4,0,-.18,0,1],[-16,-14,0,-.17,0,1],[10,5,-2.46,.46,.4,3.95]];
let pose=views[0].slice(),target=views[0].slice(),awake=1,tracks=true,plain=false,view=0;
const buttons=[...document.querySelectorAll('#views button')];
function sync(){
 const sel=(el,v)=>el.setAttribute('aria-pressed',String(!!v));
 buttons.forEach((b,i)=>sel(b,view===i));sel($('#track'),tracks);sel($('#clay'),plain);
 sel($('#day'),awake);sel($('#sleep'),!awake);
 for(const [o,m] of items){
  o.visible=plain&&tracks||!o.name.startsWith('Orbit');
  o.material=plain?clay:m;
 }
}
function preset(i){
 clearTimeout(snapTimer);
 goal=0;view=i;target=views[i].slice();sync();
}
buttons.forEach((b,i)=>b.onclick=()=>preset(i));
$('#day').onclick=()=>{awake=1;sync()};$('#sleep').onclick=()=>{awake=0;sync()};
$('#track').onclick=()=>{tracks=!tracks;sync()};$('#clay').onclick=()=>{plain=!plain;sync()};
$('#reset').onclick=()=>{
 motion.reset();
 seconds=progress=0;
 awake=1;tracks=true;plain=false;
 preset(0);
 pose=target.slice();
 music?.resume(true);
 play.textContent='▶ 自动播放';
};
const touch=new Map();const gap=()=>{const [a,b]=[...touch.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
function zoom(k){target[5]=T.MathUtils.clamp(target[5]*k,.64,5.8);view=-1;sync()}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);touch.set(e.pointerId,e)};
canvas.onpointermove=e=>{
 const last=touch.get(e.pointerId);if(!last)return;
 const g=touch.size===2?gap():0;touch.set(e.pointerId,e);
 if(ocean){
  if(touch.size===1&&(e.pointerType==='touch'||(progress>5.04&&progress<7.7)))scrub((last.y-e.y)*3);
  return;
 }
 if(g){goal=0;zoom(gap()/g);return}
 if(e.pointerType==='touch'){scrub((last.y-e.y)*3);return}
 goal=0;
 target[0]-=(e.x-last.x)*.32;target[1]=T.MathUtils.clamp(target[1]+(e.y-last.y)*.25,-72,72);view=-1;sync()
};
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>touch.delete(e.pointerId);
let snapTimer;
function scrub(delta){
 clearTimeout(snapTimer);
 if(document.querySelector('.reel-detail[open]'))return;
 if(view!==0)preset(0);
 goal=T.MathUtils.clamp(goal+delta/2400,0,ocean?storyEnd:1.68);
 if(ocean&&goal>=galleryStart&&goal<=galleryEnd){
  const slot=(goal-galleryStart)/galleryStep;
  const nearest=Math.round(slot);
  snapTimer=setTimeout(()=>{
   if(goal<galleryStart||goal>galleryEnd)return;
   const index=Math.abs(slot-nearest)>.11?(delta>0?Math.ceil(slot):Math.floor(slot)):nearest;
   goal=galleryStart+galleryStep*index;
  },220);
 }
}
canvas.onwheel=e=>{e.preventDefault();if(e.ctrlKey){if(ocean)return;goal=0;zoom(Math.exp(-e.deltaY*.001))}else scrub(e.deltaY*(e.deltaMode===1?30:1))};

canvas.ondblclick=()=>document.body.classList.toggle('clean');
// Adapt the live pixel budget only after sustained slow frames. Keep film frames fixed.
let tier=0,elapsed=0,frames=0,fast=0,cooldown=0;
function size(){
 cam.aspect=u.aspect.value=innerWidth/innerHeight;
 cam.updateProjectionMatrix();
 const budget=[1650000,1170000,835000,620000][tier];
 const pixelRatio=exporting?Math.min(devicePixelRatio,2,2400/innerWidth):
  Math.min(devicePixelRatio,1.75,1920/innerWidth,Math.sqrt(budget/(innerWidth*innerHeight)));
 if(canvas.width!==Math.floor(innerWidth*pixelRatio)||canvas.height!==Math.floor(innerHeight*pixelRatio))renderer.setDrawingBufferSize(innerWidth,innerHeight,pixelRatio);
 canvas.style.width=innerWidth+'px';canvas.style.height=innerHeight+'px';
}
function adapt(dt){
 if(exporting||document.hidden||dt<=0)return;
 if(cooldown>0){cooldown-=dt;return}
 elapsed+=dt;frames++;
 if(elapsed<.85)return;
 const avg=elapsed/frames;
 elapsed=frames=0;
 fast=avg<.018?fast+1:0;
 const next=avg>.024?Math.min(3,tier+1):fast>=7?Math.max(0,tier-1):tier;
 if(next!==tier){tier=next;fast=0;cooldown=1.4;size()}
}
addEventListener('resize',size);size();sync();
import {duration,sample,seek,galleryStart,galleryStep,galleryEnd,storyEnd} from './movie.js';
const recording=new URLSearchParams(location.search).has('render')&&!!ocean;
import {gravity} from './gravity.js?rev=finish2';
const motion=gravity();
let playing=false,seconds=0,old=0;
const play=$('#play');
play.hidden=!ocean;
const music=ocean&&!recording?createSound():null;
function pauseMovie(event){
 if(event)music?.resume();
 if(!playing)return;
 if(!event)music?.pause();
 playing=false;
 play.textContent=seconds>=duration?'↻ 重播':'▶ 继续播放';
 play.setAttribute('aria-pressed','false');
}
function toggleMovie(restart=false){
 if(!ocean||document.querySelector('.reel-detail[open]'))return;
 if(playing&&!restart)return pauseMovie();
 clearTimeout(snapTimer);
 if(restart||progress>=storyEnd-.0001)seconds=0;
 else if(Math.abs(sample(seconds)-progress)>.00001)seconds=seek(progress);
 if(view!==0)preset(0);
 motion.reset();goal=progress=sample(seconds);
 music?.resume(seconds===0);
 playing=true;
 play.textContent='Ⅱ 暂停';
 play.setAttribute('aria-pressed','true');
}
play.onclick=()=>toggleMovie();
canvas.addEventListener('pointerdown',pauseMovie,true);
canvas.addEventListener('wheel',pauseMovie,true);
document.addEventListener('click',e=>{
 if(e.target.closest('button')&&e.target!==play&&!e.target.closest('#sound'))pauseMovie(e);
},true);
addEventListener('keydown',e=>{
 if(e.target.closest?.('input,textarea,select,[contenteditable]')||document.querySelector('dialog[open]')||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key.toLowerCase()==='h'&&!e.repeat)document.body.classList.toggle('clean');
 if(/^[1-4]$/.test(e.key)){pauseMovie(e);preset(+e.key-1)}
 if(ocean&&!e.target.closest?.('#sound')&&e.code==='Space'&&(!e.target.closest?.('button')||e.target===play)){
  e.preventDefault();if(!e.repeat)toggleMovie(e.shiftKey);
 }
});
document.addEventListener('visibilitychange',()=>{old=performance.now()});
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
import {astral} from './astral.js?rev=finish2';
const flow=astral(renderer,recording);
function draw(now){
 let actors;
 const dt=!recording&&document.hidden?0:Math.max(0,Math.min(.08,(now-old)/1000));old=now;
 adapt(dt);
 const k=reduced.matches?1:1-Math.exp(-dt*(recording?10:12));
 pose=pose.map((p,i)=>T.MathUtils.lerp(p,target[i],k));
 u.awake.value+=(awake-u.awake.value)*k;
 if(recording)u.t.value=seconds;
 else if(!reduced.matches)u.t.value+=dt;
 orbit(u.t.value,tracks&&!plain);
 root.position.y=.052*Math.sin(u.t.value*1.05);
 pivot.rotation.z=.054*Math.sin(u.t.value*1.45);
 const [az,el,x,y,z,mag]=pose,a=az*Math.PI/180,e=el*Math.PI/180;
 const d=Math.max(9.35,11.9/cam.aspect)/(.425*mag);
 cam.position.set(x+d*Math.sin(a)*Math.cos(e),y+d*Math.sin(e),z+d*Math.cos(a)*Math.cos(e));
 cam.lookAt(x,y,z);
 const previous=progress;
 if(playing||recording){
  if(!recording)seconds=Math.min(duration,seconds+dt);
  progress=goal=sample(seconds);
  if(seconds>=duration)pauseMovie();
 }
 const change=(goal-progress)*k;
 if(!playing&&!recording){
  if(ocean&&!reduced.matches&&view===0)progress=motion.advance(progress,goal,dt);
  else progress+=change;
 }
 if(Math.abs(progress-goal)<.0001)progress=goal;
 if(ocean&&!playing&&!recording){
  const text=progress>=storyEnd-.0001?'↻ 重播':progress===0&&seconds===0?'▶ 自动播放':'▶ 继续播放';
  if(play.textContent!==text)play.textContent=text;
 }
 motion.update(progress,previous,dt,reduced.matches||plain||view!==0,!playing&&!recording);
 if(params.has("motionTest"))canvas.dataset.motion=JSON.stringify([progress,0,motion.roll,motion.rush]);
 u.soft.value=motion.focus*1.7;
 cam.fov=24+motion.rush*4.2*motion.focus;
 cam.updateProjectionMatrix();
 // Hold the ripple in view as the glass corridor takes over.
 const flightP=Math.min(progress,.82);
 blend.value=T.MathUtils.smoothstep(progress,.704,.843);
 const phase=.22+.144*T.MathUtils.clamp((progress-.704)/.976,0,1);
 const depth=progress-1.4;
 document.body.classList.toggle('in-gallery',progress>5.04&&progress<7.7);
 if(ocean&&progress<=3.93)$('#epilogue').style.opacity=0;
 if(ocean)document.body.classList.toggle('diving',progress>.84);
 if(!ocean||depth<0){
 passage.update(progress>.63?phase:0,dt,now,(progress-previous)*.148/Math.max(dt,.001),false,motion);
 if(blend.value<1){
 const guideActor=fly(cam,flightP,u.t.value,reduced.matches,plain,motion);
 motion.frame(cam,1-T.MathUtils.smoothstep(progress,.08,.46)+T.MathUtils.smoothstep(progress,.52,.71));
 if(guideActor)guideActor.getWorldPosition(u.amber.value);
 u.travel.value=flightP;
 renderer.render(scene,cam);
 if(progress>0&&!plain){
  renderer.autoClear=false;
  if(progress>.57)renderer.clearDepth();
  renderer.render(guide,cam);
  if(guideActor)actors=[guideActor.position.clone().project(cam)];
  renderer.autoClear=true;
 }
 }
 if(blend.value>0){
  renderer.autoClear=blend.value===1;
  renderer.render(tunnel,cam);
  renderer.autoClear=true;
 }
 }
 if(ocean&&depth>-.18)actors=ocean(depth,u.t.value,dt,cam.aspect,reduced.matches,motion);
 flow(progress,u.t.value,dt,playing||recording,actors,reduced.matches||plain,motion.drift);
 const stagePan=actors?.length?(actors[0].x+(actors[1]?.downstream?actors[1].x:actors[0].x))*.5:0;
 if(recording)window.stagePan=stagePan;
 else music?.update(progress,seconds,playing,stagePan,(progress-previous)/Math.max(.001,dt));
 if(!recording)requestAnimationFrame(draw);
}
if(recording){
 document.body.classList.add('clean');
 const output=document.createElement('canvas'),ctx=output.getContext('2d');
 output.width=canvas.width;output.height=canvas.height;
 window.movieDuration=duration;
 window.renderFrame=t=>{
  seconds=t;draw(t*1000);
  const label=$('#epilogue'),alpha=Number(label.style.opacity);
  if(!alpha)return canvas.toDataURL('image/jpeg',.96);
  ctx.drawImage(canvas,0,0);
  ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle='#fff0dd';ctx.textAlign='center';
  const style=getComputedStyle(label);
  ctx.font=style.fontSize+' serif';ctx.letterSpacing=style.letterSpacing;
  ctx.shadowBlur=15;ctx.shadowColor='#ffb8cf';
  ctx.fillText(label.textContent,canvas.width/2,canvas.height*.75+parseFloat(style.fontSize));
  ctx.restore();return output.toDataURL('image/jpeg',.96);
 };
}
if(ocean&&!recording&&new URLSearchParams(location.search).has('autoplay'))toggleMovie(true);
draw(0);
if(full&&!recording){
 const queue=[...art,...ocean.textures];
 function prepare(){
  const map=queue.shift();
  if(map?.image)renderer.initTexture(map);
  else if(map&&!map.userData.deferred){map.userData.deferred=true;queue.push(map)}
  if(queue.length)requestAnimationFrame(()=>idle(prepare));
  else if(progress<2.25)idle(()=>ocean.prepare().catch(console.warn));
 }
 function idle(task){
  if(window.requestIdleCallback)requestIdleCallback(task,{timeout:320});
  else setTimeout(task,60);
 }
 idle(prepare);
}
msg.hidden=true;canvas.dataset.ready='yes';

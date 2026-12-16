import {createPlayback} from './core/playback.js';
import {placeCamera,applyLens} from './core/camera.js';
import {createQuality} from './core/quality.js?rev=viewport2';
import {createSceneRenderer} from './core/render.js';
import {installCapture} from './core/capture.js';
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
const full=params.has('sea');
const [gl,sky,cloud,waterArt,skyArt]=await Promise.all([
 new GLTFLoader().loadAsync('Luna.glb'),
 loader.loadAsync('dusk.png'),
 loader.loadAsync('../assets/orbit-cloud-sea.png'),
 full?loader.loadAsync('../assets/reliquary-calm-water.png'):null,
 full?loader.loadAsync('../assets/cloud-sea-reference.png'):null
]).catch(e=>{msg.textContent='载入失败，请通过本地预览启动';throw e});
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
const art=full?[waterArt,cloud,skyArt]:null;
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
 clock.rewind();
 view=i;target=views[i].slice();sync();
}
buttons.forEach((b,i)=>b.onclick=()=>preset(i));
$('#day').onclick=()=>{awake=1;sync()};$('#sleep').onclick=()=>{awake=0;sync()};
$('#track').onclick=()=>{tracks=!tracks;sync()};$('#clay').onclick=()=>{plain=!plain;sync()};
$('#reset').onclick=()=>{
 clock.reset();
 awake=1;tracks=true;plain=false;
 preset(0);
 pose=target.slice();
};
const adapt=createQuality(renderer,cam,u,exporting);
sync();
let old=0;
const recording=new URLSearchParams(location.search).has('render')&&!!ocean;
import {gravity} from './gravity.js?rev=finish2';
import {direction} from './core/direction.js';
const cinema=full&&!params.has('classic')?direction:null;
const motion=gravity();
const play=$('#play');
play.hidden=!ocean;
const music=ocean&&!recording?createSound():null;
const clock=createPlayback({ocean,recording,motion,music,play,getView:()=>view,preset});
const {pauseMovie,toggleMovie}=clock;
const tools=document.querySelector('#tools');
function showTools(open){
 document.body.classList.toggle('tools-open',open);
 tools.setAttribute('aria-expanded',String(open));
}
tools.onclick=()=>showTools(!document.body.classList.contains('tools-open'));
canvas.addEventListener('pointerdown',()=>showTools(false));
play.addEventListener('click',()=>showTools(false));
const touch=new Map();const gap=()=>{const [a,b]=[...touch.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
function zoom(k){target[5]=T.MathUtils.clamp(target[5]*k,.64,5.8);view=-1;sync()}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);touch.set(e.pointerId,e)};
canvas.onpointermove=e=>{
 const last=touch.get(e.pointerId);if(!last)return;
 const g=touch.size===2?gap():0;touch.set(e.pointerId,e);
 if(ocean){
  if(touch.size===1&&(e.pointerType==='touch'||(clock.progress>5.04&&clock.progress<7.7)))clock.scrub((last.y-e.y)*3);
  return;
 }
 if(g){clock.rewind();zoom(gap()/g);return}
 if(e.pointerType==='touch'){clock.scrub((last.y-e.y)*3);return}
 clock.rewind();
 target[0]-=(e.x-last.x)*.32;target[1]=T.MathUtils.clamp(target[1]+(e.y-last.y)*.25,-72,72);view=-1;sync()
};
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>touch.delete(e.pointerId);
canvas.onwheel=e=>{e.preventDefault();if(e.ctrlKey){if(ocean)return;clock.rewind();zoom(Math.exp(-e.deltaY*.001))}else clock.scrub(e.deltaY*(e.deltaMode===1?30:1))};

canvas.ondblclick=()=>document.body.classList.toggle('clean');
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
import {astral} from './astral.js';
const flow=astral(renderer,recording);
const renderScenes=createSceneRenderer({renderer,scene,guide,tunnel,cam,blend,u,passage,fly,ocean,motion,flow,reduced,recording});
function draw(now){
 const dt=!recording&&document.hidden?0:Math.max(0,Math.min(.08,(now-old)/1000));old=now;
 adapt(dt);
 const k=reduced.matches?1:1-Math.exp(-dt*(recording?10:12));
 u.awake.value+=(awake-u.awake.value)*k;
 if(recording)u.t.value=clock.seconds;
 else if(!reduced.matches)u.t.value+=dt;
 orbit(u.t.value,tracks&&!plain);
 root.position.y=.052*Math.sin(u.t.value*1.05);
 pivot.rotation.z=.054*Math.sin(u.t.value*1.45);
 pose=placeCamera(cam,pose,target,k);
 const previous=clock.advance(dt,k,reduced.matches);
 const {progress,seconds,playing}=clock;
 motion.direction=!reduced.matches&&!plain&&view===0?cinema:null;
 motion.update(progress,previous,dt,reduced.matches||plain||view!==0,!playing&&!recording);
 if(params.has("motionTest"))canvas.dataset.motion=JSON.stringify([progress,0,motion.roll,motion.rush]);
 u.soft.value=motion.focus*1.7;
 applyLens(cam,motion);
 const stagePan=renderScenes(progress,previous,dt,now,plain,playing);
 if(recording)window.stagePan=stagePan;
 else music?.update(progress,seconds,playing,stagePan,(progress-previous)/Math.max(.001,dt));
 if(!recording)requestAnimationFrame(draw);
}
if(recording)installCapture(canvas,clock,draw);
if(ocean&&!recording&&new URLSearchParams(location.search).has('autoplay'))toggleMovie(true);
draw(0);
if(full&&!recording){
 // Submit at most one preparation job per idle frame. Never await on the draw path.
 const queue=[];
 const parallel=renderer.extensions.has('KHR_parallel_shader_compile');
 if(parallel){
  for(const job of flow.warmup??[])queue.push(()=>clock.progress<.45&&job());
  for(const job of passage.warmup)queue.push(()=>clock.progress<.704&&job());
 }
 for(const map of new Set([...art,...ocean.textures])){
  const upload=()=>{if(map.image&&!map.isRenderTargetTexture)renderer.initTexture(map)};
  queue.push(()=>{if(map.image)upload();else queue.push(upload)});
 }
 if(parallel)for(const job of ocean.warmup)queue.push(()=>clock.progress<2.268&&job());
 async function prepare(){
  try{await queue.shift()()}catch(error){console.warn('Scene preparation skipped',error)}
  if(queue.length)requestAnimationFrame(()=>idle(prepare));
 }
 function idle(task){
  if(window.requestIdleCallback)requestIdleCallback(task,{timeout:320});
  else setTimeout(task,60);
 }
 idle(prepare);
}
msg.hidden=true;canvas.dataset.ready='yes';

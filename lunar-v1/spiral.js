import {grade} from '../lumen.js';
import {live,response,transitions,bridge} from '../response.js';
import * as T from '../vendor/three.js';
const S=T.MathUtils.smoothstep,L=T.MathUtils.lerp,V=T.Vector3;
import {galleryStart as first,galleryStep as step,galleryEnd as last,storyEnd as exit,galleryCount} from './movie.js';
export {first,step,last,exit};
// Mean RGB of the 80 brightest chromatic samples on a 32 x 20 grid per photograph.
export const palette=[0xc47165,0xdb8169,0xfda36b,0xa87990,0x237f99,0x22819a,0x41a4b7,0xefb0a9,0xa48489,0x4a3779].map(rgb=>new T.Color(rgb).convertLinearToSRGB());
export function spiral(parent,camera){
 const root=new T.Group();parent.add(root);
 const canvas=document.querySelector('#c'),loader=new T.TextureLoader();
 const cursor=new T.Vector2(5,5),ray=new T.Raycaster();
 const names=['星核月冕','琥珀星蝶','穿过镜面','时空隧道','深海记忆','星河鲸','追光','云上飞行','镜中相遇','双星交汇'];
 const label=document.createElement('div');label.className='reel-label';document.body.append(label);
 const modal=document.createElement('dialog');modal.className='reel-detail';
 modal.innerHTML='<img><div><span></span><button autofocus>返回画廊　×</button></div>';document.body.append(modal);
 modal.onclick=e=>{if(e.target!==modal.querySelector('img'))modal.close()};
 const shape=new T.Shape();
 const w=2.2,h=1.375,r=.091;
 shape.moveTo(-w+r,-h);
 for(const [x,y,angle] of [[w-r,-h+r,-.5],[w-r,h-r,0],[-w+r,h-r,.5],[-w+r,-h+r,1]])shape.absarc(x,y,r,angle*Math.PI,(angle+.5)*Math.PI,false);
 const bevel=new T.ExtrudeGeometry(shape,{depth:.032,bevelSize:.014,bevelThickness:.012,bevelSegments:3,curveSegments:6});bevel.translate(0,0,-.046);
 const sheet=new T.PlaneGeometry(4.4,2.75);
 const cards=names.map((name,i)=>{
  const group=new T.Group();root.add(group);
  const url=new URL('./memories/'+i+'.jpg',import.meta.url).href;
  const image=loader.load(url);image.anisotropy=4;
  const frame=new T.Mesh(bevel,new T.MeshBasicMaterial({color:i%2?0xffbbde:0x96dfff,transparent:true,depthWrite:false,depthTest:false}));
  const face=new T.Mesh(sheet,new T.ShaderMaterial({
   transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide,
   uniforms:{accent:{value:palette[i]},gemLight:{value:new T.Vector3()},image:{value:image},alpha:{value:0},focus:{value:0},hover:{value:0},time:{value:0},pan:{value:new T.Vector2()}},
   vertexShader:`varying vec2 v;varying float tilt;
    void main(){vec4 p=modelViewMatrix*vec4(position,1.);tilt=abs(dot(normalize(normalMatrix*normal),normalize(p.xyz)));v=uv;gl_Position=projectionMatrix*p;}`,
   fragmentShader:`${grade}
   uniform vec3 gemLight,accent;
   varying vec2 v;varying float tilt;uniform float alpha,focus,hover,time;uniform vec2 pan;uniform sampler2D image;
   void main(){
    vec2 p=(v-.5)*vec2(1.6,1.);
    vec2 b=abs(p)-vec2(.767,.467);
    float d=.033-length(max(b,0.))-min(max(b.x,b.y),0.);
    if(d<0.)discard;
    vec2 uv=.5+(v-.5)*.954+pan*.015;
    float border=exp(-d*145.);
    vec2 bend=(v-.5)*border*.064;
    float blur=2.35*(1.-focus)*(1.-hover);
    vec3 c=texture2D(image,uv-bend,blur).rgb;
    c.r=texture2D(image,uv-bend*1.4,blur).r;
    c.b=texture2D(image,uv-bend*.65,blur).b;
    c*=.68+.35*focus;
    vec3 tint=mix(vec3(.43,.8,1.),vec3(1.,.58,.79),v.x);
    float shine=pow(max(0.,cos(4.*v.x-2.*v.y+time*.39+tilt*4.)),22.);
    c+=tint*(.68*border+.19*exp(-abs(d-.012)*410.)+.18*pow(1.-tilt,3.));
    c+=vec3(.91,.93,1.)*shine*(.047+.12*hover);
    vec2 toward=gemLight.xy;
    float facing=smoothstep(-.08,.47,dot(v-.5,toward));
    float pass=exp(-abs(v.x-.28*v.y-.36-.72*toward.x)*15.);
    vec3 gem=mix(vec3(.42,.76,1.),vec3(1.,.44,.69),.5+.5*toward.x);
    c+=gem*gemLight.z*(facing*(.42*border+.16*exp(-d*21.))+.078*pass);
    ${response`c+=accent*focus*(.37*border+.085*exp(-d*18.))*(.42+.58*facing);`}
    c=finishLight(c,.14*focus);
    gl_FragColor=vec4(c,alpha*smoothstep(0.,.002,d));}`}));
  group.add(frame,face);return {name,url,group,frame,face,i,hover:0};
 });
 const count=460;
 const rails=[0,1].map(k=>{
  const geo=new T.PlaneGeometry(1,1,1,count);
  const mesh=new T.Mesh(geo,new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,
   uniforms:{wave:{value:new T.Vector2()},tint:{value:new T.Color(k?0xff519c:0x53cfff)},time:{value:0},fade:{value:0}},
   vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 v;uniform vec3 tint;uniform float fade,time;uniform vec2 wave;void main(){
    float x=v.x-.5,core=exp(-x*x*1030.),pulse=pow(max(0.,cos(v.y*53.+time*1.4)),26.);
    vec3 glow=tint+core*.28;
    ${bridge`
    float front=exp(-abs(1.-v.y-wave.x)*15.)*wave.y;
    glow+=vec3(1.,.74,.46)*front*(.53+.69*core);
    pulse+=front*.74;
    `}
    gl_FragColor=vec4(glow,fade*(core*.93+exp(-x*x*23.)*.24)*( .54+.93*pulse));}`}));
  mesh.frustumCulled=false;mesh.renderOrder=1002.8;root.add(mesh);return mesh;
 });
 let hit=-1,down,heart,heartFit,lastLabel;
 function move(e){const r=canvas.getBoundingClientRect();cursor.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2)}
 canvas.addEventListener('pointermove',move);
 canvas.addEventListener('pointerdown',e=>{move(e);down=[e.clientX,e.clientY]});
 canvas.addEventListener('pointerleave',()=>cursor.set(5,5));
 function pick(){
  ray.setFromCamera(cursor,camera);
  return ray.intersectObjects(cards.filter(c=>c.face.material.uniforms.alpha.value>.32).map(c=>c.face),false)[0]?.object;
 }
 canvas.addEventListener('click',e=>{
  if(!root.visible||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6)return;
  move(e);const face=pick(),card=cards.find(c=>c.face===face);if(!card)return;
  const img=modal.querySelector('img');img.src=card.url;img.alt=card.name;
  modal.querySelector('span').textContent=card.name;modal.showModal();
 });
 root.visible=false;
 return {update(local,fall,fade,dt,now,q,motion){
 const progress=q+3.93,seg=T.MathUtils.clamp((progress-first)/step,0,galleryCount-1);
 const enter=S(progress,first-.19,first),pull=S(progress,last,last+.45),join=S(progress,last+.22,last+.6);
 const release=S(progress,4.91,first+.06);
 const gather=S(progress,last+.48,last+.8);
 const railFade=(transitions?S(progress,4.91,5.12):enter)*(1-S(progress,last+.63,last+.8));
 const appear=enter*(1-S(progress,last+.63,last+.8));
 label.style.opacity=appear*(1-S(progress,last,last+.13));
 root.visible=railFade>.001;
 if(!root.visible){if(hit!==-1)canvas.style.cursor='';hit=-1;return}
 const active=Math.round(seg),t=now*.001,aspect=camera.aspect,fit=Math.min(1,aspect*1.24);
 if(lastLabel!==active){lastLabel=active;label.textContent=String(active+1).padStart(2,'0')+'　/　10　　 '+names[active];}
 const shift=seg+(motion.direction ? .097 : .055)*Math.sin(seg*Math.PI*2)*-1;
 const range=6.96+.46*motion.rush*(1-pull)+Math.max(0,1/aspect-1)*2.6+.55*Math.sin(seg*Math.PI)**2;
 if(heartFit!==fit){heartFit=fit;heart=new T.CatmullRomCurve3([[0,-3.36],[1.58,-2.15],[3.58,-.15],[4,1.28],[3.42,2.49],[2,2.96],[.85,2.55],[0,1.58]].map(([x,y])=>new V(x*fit,y*(.6+.4*fit),-12.8)));}
 function place(i,k,v,card=false){
  const a=(i-shift)*1.06+k*Math.PI;
  const y=(shift-i)*1.72-1.16+.14*motion.drift*(1-pull);
  v.set(Math.sin(a)*5.35,L(y,(4.5-i)*1.68,pull),Math.cos(a)*5.35-5.35-range-pull*10);
  if(join>0){
   const u=card?.105+(i%5)*.193:i/9;
   const dest=heart.getPointAt(T.MathUtils.clamp(u,0,1));
   if(card?i<5:k===0)dest.x*=-1;
   v.lerp(dest,join);
  }
  if(transitions&&!card){
   // Propagate from the gem along the helix. Reverse the front after the heart re-forms.
   const dist=i/9;
   const spread=S(release*1.38-dist,0,.38)*(1-S(gather*1.31+dist,1,1.31));
   v.set(v.x*spread,L(fall,v.y,spread),L(-12,v.z,spread));
  }
 }
 rails.forEach((m,k)=>{
  const buf=m.geometry.attributes.position;
  const v=new V(),prev=new V(),d=new V();
  for(let n=0;n<=count;n++){
   const i=n*9/count;place(i,k,v);
   if(n===0)place(-.01,k,prev);
   d.subVectors(v,prev);d.set(-d.y,d.x,0).normalize().multiplyScalar(.16);
   buf.setXYZ(2*n,v.x-d.x,v.y-d.y,v.z);
   buf.setXYZ(2*n+1,v.x+d.x,v.y+d.y,v.z);prev.copy(v);
  }
  buf.needsUpdate=true;m.material.uniforms.time.value=t;m.material.uniforms.fade.value=railFade*(.68+.32*join);
  const front=gather>0?1-gather*1.31:release*1.38-.25;
  m.material.uniforms.wave.value.set(front,transitions?1:0);
 });
 for(const c of cards){
  const {group,face,frame,i}=c,a=(i-shift)*1.06;
  const focus=Math.exp(-3.8*(i-seg)**2)*(1-pull);
  c.hover=T.MathUtils.damp(c.hover,hit===i?1:0,13,dt);
  place(i,0,group.position,true);
  group.position.y+=.055*Math.sin(t*.67+i)*(1-join);
  group.rotation.set(.07*Math.sin(a)-cursor.y*.026*c.hover,.69*Math.sin(a)*(1-join)+cursor.x*.062*c.hover,-.08*Math.sin(a)*(1-join));
  group.scale.setScalar(L((.73+.42*focus+.04*c.hover)*(.65+.35*fit),.274*fit,join));
  const order=1002.99+.032*(28+group.position.z)+focus*3;
  face.renderOrder=order;frame.renderOrder=order-.005;
  const u=face.material.uniforms;
  const gx=-group.position.x,gy=fall-group.position.y,gz=-12-group.position.z;
  const inv=1/Math.max(.01,Math.hypot(gx,gy));
  u.gemLight.value.set(gx*inv,gy*inv,1/(1+.025*(gx*gx+gy*gy+gz*gz)));
  const clearance=S(Math.hypot(group.position.x,group.position.y+group.position.z*fall/12),1.48,2.65);
  u.alpha.value=appear*L(clearance,1,pull)*L(.39+.59*focus+.16*c.hover,.9,join);
  u.focus.value=Math.max(focus,c.hover,join);u.hover.value=c.hover;u.time.value=t;
  u.pan.value.set(cursor.x*c.hover, cursor.y*c.hover);
  frame.material.opacity=u.alpha.value*.23;
 }
 root.updateWorldMatrix(true,true);camera.updateMatrixWorld(true);
 const face=pick();hit=cards.findIndex(c=>c.face===face);
 canvas.style.cursor=hit<0?'':'zoom-in';
 canvas.dataset.gallery=JSON.stringify({segment:seg,focus:active,hovered:hit});
 }};
}

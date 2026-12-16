import {grade} from '../lumen.js';
import {live,response,light,bridge,transitions} from '../response.js';
import * as T from '../vendor/three.js';
import {whale} from './whale.js';
import {createPaperFlight} from './chase.js';
import {waterMirror} from './mirror.js';
import {ending} from './ending.js';
import {stratus} from './stratus.js';
const S=T.MathUtils.smoothstep;
const vert='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export async function dive(renderer,images,skyMap){
 const sea=new T.Scene(),sky=new T.Scene(),out=new T.Scene(),cam=new T.PerspectiveCamera(55,1,.04,130);
 const canvas=renderer.domElement;canvas.id='c';
 const plane=createPaperFlight(sky,cam,canvas),clouds=await stratus(sky,cam,renderer,images[2],skyMap);
 const finale=ending(renderer,plane.plane,cam);
 const reflectFlight=waterMirror(out,plane);

 const water=new T.WebGLRenderTarget(1,1),air=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
 const u={flightAnchor:{value:new T.Vector3()},shadeCenter:{value:new T.Vector3()},surge:{value:0},whalePos:{value:new T.Vector3()},time:{value:0},fade:{value:1},p:{value:0},aspect:{value:1},sun:{value:images[1]},under:{value:water.texture},above:{value:air.texture}};
 function quad(s,frag){
 const m=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:u,vertexShader:vert,fragmentShader:frag,depthWrite:false,depthTest:false,transparent:s===out}));
 m.frustumCulled=false;m.renderOrder=-20;s.add(m)}
 const common=`varying vec2 v;uniform float time,aspect,p;
 float h(vec2 x){vec3 k=fract(x.xyx*vec3(.1031,.103,.0973));k+=dot(k,k.yzx+33.33);return fract((k.x+k.y)*k.z);}
 float noise(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
 float sea(vec2 x){return noise(x+time*.32)+.48*noise(x*2.4-time*.44)+.2*noise(x*6.+time*.64);}
 `;
 quad(sea,common+`uniform sampler2D sun;uniform vec3 shadeCenter;uniform float fade;
 void main(){
 float up=smoothstep(.43,.87,p);
 vec2 a=(v-.5)*vec2(aspect,1.);
 vec2 q=a-vec2(.15*(1.-up),.69-.65*up);
 float d=length(q);
 vec2 w=q*vec2(6.,mix(48.,10.,up))/(.65+d);
 float n=sea(w);float m=sea(w+vec2(.08,.1));
 float r=abs(m-n);
 float ray=q.x/max(.08,.89-q.y);
 float beam=noise(vec2(ray*16.+time*.17,time*.12))*.74+noise(vec2(ray*43.-time*.38,time*.2))*.26;
 vec3 c=mix(vec3(.003,.021,.088),vec3(.02,.58,.68),exp(-d*2.6));
 c+=vec3(.31,.85,1.)*(beam*beam*.64+.08)*exp(-d*1.92);
 // Surface shafts, occluded below the projected whale.
 float rayFan=(q.x+.18*q.y)/max(.22,1.08-q.y);
 float shaft=pow(.5+.5*cos(29.*rayFan+1.2*sin(11.*rayFan+time*.46)+time*.21),5.);
 vec2 foot=(v-shadeCenter.xy)*vec2(aspect,1.);
 float shadow=fade*shadeCenter.z*exp(-pow(abs(foot.x+.21*foot.y)*4.8,2.))*(1.-smoothstep(-.26,.015,foot.y));
 c*=1.-.34*shadow;
 ${response`c*=1.-shadow*.19*(.52+.48*cos(foot.x*32.+time*2.));`}
 c+=vec3(.17,.67,.79)*(.12+.55*beam)*shaft*exp(-d*1.65)*(1.-shadow)*(1.-up);
 float surface=smoothstep(.68,1.04,v.y+up);
 c+=surface*(.1+n*.17+r*1.5)*vec3(.38,.84,.85)*exp(-d*.92);
 float aperture=.045+.64*smoothstep(.57,.95,p);
 vec2 uv=.5+q*vec2(.58,.89)+vec2(n-.7,m-.7)*.087;
 vec3 cloud=texture2D(sun,clamp(uv,.01,.99)).rgb;
 c=mix(c,cloud+vec3(.31,.19,.07)*n,up*(1.-smoothstep(aperture-.1,aperture+.05,d+.095*(n-.7))));
 ${light`
 float surfaceLight=smoothstep(.48,.89,p);
 float sunpath=exp(-d*3.8)*surfaceLight;
 c+=vec3(.98,.67,.34)*sunpath*(.12+.27*shaft)*(1.-smoothstep(.35,.87,c.g));
 c*=mix(vec3(.91,.98,1.025),vec3(1.),surfaceLight);
 `}
 c+=vec3(1.,.92,.64)*exp(-d*8.)*(.27+up*.72);
 gl_FragColor=vec4(c,1.);}`);
 quad(out,common+grade+`uniform sampler2D under,above;
 uniform float surge;${bridge`uniform vec3 flightAnchor;`}
 void main(){
 // Outside the surface transition there's no water mask or droplet layer.
 if(p>1.10&&p<2.24){
  vec3 color=pow(max(texture2D(above,v).rgb,vec3(0.)),vec3(.81,.84,.86));
  float glare=exp(-length((v-vec2(.33,.55))*vec2(aspect,1.))*3.);
  gl_FragColor=vec4(finishLight(color+vec3(.19,.075,.055)*glare+vec3(.035,.017,.037)*(1.-color),.65-.96*smoothstep(1.45,1.86,p)),1.);
  return;
 }
 float b=smoothstep(.868,1.02,p);
 float wave=sea(vec2(v.x*9.,v.y*2.-b*6.));
 float edge=v.y-1.44+1.82*b+.16*wave+.17*abs(v.x-.5);
 ${response`
 float mound=exp(-pow(abs(v.x-.5)*aspect*4.3,2.))*sin(3.14159*b);
 edge-=.12*mound;
 `}
 ${bridge`
 // Thin the foam around the nose as it crosses the surface.
 if(p>.868 && p<1.02){
  vec2 wing=(v-.5-flightAnchor.xy*.5)*vec2(aspect,1.);
  edge+=.113*exp(-dot(wing,wing)*34.)*sin(3.14159*b);
 }
 `}
 float crossing=smoothstep(.0,.12,b)*(1.-smoothstep(.89,1.,b));
 float crest=exp(-abs(edge)*21.)*crossing;
 vec2 uv=clamp(v+crest*vec2(.025*(wave-.6),.04*wave),.001,.999);
 vec2 cell=vec2(aspect,1.)*v*8.;
 vec2 id=floor(cell);
 vec2 dr=fract(cell)-.5+.4*vec2(h(id)-.5,h(id+5.)-.5);
 dr.y+=.11*sin(p*19.+h(id)*10.);
 ${response`dr.y+=.27*smoothstep(.928,1.092,p)*(.38+h(id));`}
 float l=length(dr*vec2(1.,.75));
 float drop=(1.-smoothstep(.91,1.10,p))*smoothstep(.88,.94,p)*step(.69,h(id+2.));
 uv-=dr*.035*(1.-smoothstep(.06,.103,l))*drop;
 vec3 air=texture2D(above,uv).rgb;
 air=pow(max(air,vec3(0.)),vec3(.81,.84,.86));
 float sun=exp(-length((v-vec2(.33,.55))*vec2(aspect,1.))*3.);
 air+=vec3(.19,.075,.055)*sun+vec3(.035,.017,.037)*(1.-air);
 vec3 c=mix(texture2D(under,uv).rgb,air,smoothstep(-.04,.046,edge));
 c+=vec3(.82,.93,1.)*drop*exp(-abs(l-.083)*130.)*max(0.,dr.y*9.);
 c+=vec3(1.,.94,.84)*crossing*exp(-abs(edge)*9.)*smoothstep(.73,.97,noise(v*vec2(312.,201.)+b*20.));
 ${response`
 vec2 mist=vec2(v.x*aspect,v.y-.18*sin(b*3.14))*vec2(59.,46.);
 vec2 cellId=floor(mist);
 vec2 speck=fract(mist)-.5+.38*vec2(h(cellId)-.5,h(cellId+3.)-.5);
 float spray=exp(-dot(speck,speck)*117.)*step(.76,h(cellId+7.));
 c+=vec3(.79,.94,1.)*spray*crossing*exp(-abs(edge-.08)*4.)*1.6;
 c+=vec3(.58,.83,.92)*crest*smoothstep(.38,.86,noise(v*91.+wave*2.))*.49;
 `}
 c+=vec3(1.,.91,.72)*(crest*(.24+wave*.37)+.16*sin(3.14159*b));
 float split=smoothstep(2.24,2.51,p)*(1.-smoothstep(2.71,2.96,p));
 if(split>0.){
  vec2 coord=vec2(v.x*aspect,v.y);
  float chop=sea(vec2(coord.x*4.,time*.36))-.7;
  float line=.46*split+.042*chop+.004*sin(33.*coord.x+time*2.+wave*4.);
  float z=line-v.y;
  vec2 refr=vec2(.006*wave,.023*chop)*exp(-abs(z)*42.);
  vec3 blue=mix(vec3(.002,.033,.115),vec3(.014,.34,.47),exp(-max(z,0.)*7.));
  float ray=noise(vec2((coord.x-.5*aspect)*18./(.6+z)+time*.16,time*.08));
  blue+=vec3(.15,.61,.84)*ray*ray*exp(-max(z,0.)*5.)*.48;
  blue+=texture2D(above,vec2(v.x,clamp(line+z*.64,.0,1.))+refr).rgb*vec3(.08,.22,.32)*exp(-abs(z)*6.);
  vec2 bxy=coord*vec2(42.,26.)-vec2(0.,time*1.35);
  blue+=vec3(.45,.93,1.)*step(.895,h(floor(bxy)))*exp(-abs(length(fract(bxy)-.5)-.095)*68.)*.72;
  c=mix(c,blue,smoothstep(-.004,.006,z)*split);
  c+=vec3(.64,.86,.95)*exp(-abs(z)*312.)*split*(.19+wave*.34);
 }
 // Carry the corridor exit light into the dive, then the surface glare into air.
 ${light`
 // Modulate the existing moving crest, leaving the waterline geometry intact.
 vec3 scatter=mix(vec3(.12,.56,.78),vec3(1.,.74,.39),smoothstep(-.11,.13,edge));
 c+=scatter*(1.-smoothstep(.42,.95,c.g))*crossing*exp(-abs(edge)*6.)*(.09+.14*wave);
 c+=vec3(.94,.89,.72)*drop*exp(-abs(l-.069)*122.)*max(0.,-dr.y*4.);
 `}
 float portal=1.-smoothstep(-.15,.13,p);
 ${bridge`
 float reveal=smoothstep(-.18,0.,p);
 if(p<0.){
  vec2 lens=(v-.5)*vec2(aspect,1.);
  float radius=length(lens);
  float open=smoothstep(-.16,.17,reveal*(.45+.5*length(vec2(aspect,1.)))-radius-.16);
  // Keep the outer walls in frame until the centre is already underwater.
  reveal=mix(reveal,open,3.35*reveal*(1.-reveal));
  c+=vec3(.04,.34,.51)*exp(-radius*5.)*(1.-reveal);
 }
 if(p>.868 && p<1.10){
  float launch=smoothstep(.868,.99,p);
  float strength=smoothstep(.868,.96,p)*(1.-smoothstep(.984,1.10,p));
  vec2 target=mix(vec2(.5,.54),.5+.5*flightAnchor.xy,launch);
  vec2 rel=(v-target)*vec2(aspect,1.);
  float r=length(rel);
  float glint=exp(-abs(r-.19*(1.-launch)-.043)*69.);
  c+=strength*glint*vec3(.18,.082,.022)*(.5+.5*sin(rel.x*34.+wave*3.));
  float plume=exp(-r*8.)*(1.-smoothstep(.51,.96,c.g));
  vec2 mist=(rel+vec2(.0,launch*.28))*vec2(41.,32.);
  vec2 jitter=fract(mist)-.5;
  float pearl=step(.78,h(floor(mist)))*exp(-dot(jitter,jitter)*113.);
  vec3 tint=mix(vec3(1.,.78,.38),vec3(1.,.31,.58),launch);
  c+=strength*tint*(.35*plume+1.15*pearl*exp(-r*4.));
  c*=1.-.074*strength*smoothstep(.19,.75,r);
 }
 `}

 float light=portal*.16+crossing*(.07+.055*surge);
 c+=vec3(1.,.87,.68)*light*(1.-clamp(c,0.,1.));
 float warmth=-.62+1.27*smoothstep(.7,1.1,p)-.96*smoothstep(1.45,1.86,p)+.54*smoothstep(2.25,2.8,p);
 gl_FragColor=vec4(finishLight(c,warmth),${transitions?'reveal':'smoothstep(-.18,0.,p)'});}`);
 const {g,swim}=whale(u);sea.add(g);
 const cards=[[-4,1,0,4.5],[4,-1.5,-3,5],[-3,-2.4,-6,3],[3,2,-9,3.6],[-3,.1,-13,4.8],[4,-1,-17,4]].map(([x,y,z,w],i)=>{
 const m=new T.Mesh(new T.PlaneGeometry(w,w*.6),new T.ShaderMaterial({transparent:true,side:T.DoubleSide,uniforms:{art:{value:images[i%3]},time:u.time,alpha:{value:1}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 v;uniform sampler2D art;uniform float alpha,time;
 void main(){vec2 b=min(v,1.-v);float d=min(b.x,b.y*.6);vec3 c=texture2D(art,v).rgb;
 c=mix(c,vec3(.06,.42,.61),.17)+vec3(.55,1.,1.)*(exp(-d*135.)+.24*pow(max(0.,cos(v.x*6.+v.y*3.+time)),16.));
 gl_FragColor=vec4(c,alpha);}`}));
 sea.add(m);return {m,x,y,z}});
 const pts=new T.BufferGeometry(),coords=[];let seed=41;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 for(let i=0;i<3900;i++)coords.push(rand()*36-18,rand()*40-8,rand()*50-34);
 pts.setAttribute('position',new T.Float32BufferAttribute(coords,3));
 const wake=new T.Points(pts,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`uniform float p,time;varying float f;
 void main(){float s=smoothstep(.72,.98,p);
 vec3 a=position*vec3(.18,.013,.021);a.y-=.12;
 a*=vec3(1.+s,.95+s*14.,1.+s*5.);a.y+=sin(a.x*2.+time)*.15+s*2.;
 vec4 q=modelViewMatrix*vec4(a,1.);gl_Position=projectionMatrix*q;
 gl_PointSize=1.+3.*fract(position.z);f=smoothstep(.69,.83,p)*(1.-smoothstep(.84,.987,p))*(.6+.4*sin(time+position.x));}`,
 fragmentShader:`varying float f;void main(){vec2 d=gl_PointCoord-.5;gl_FragColor=vec4(1.,.63,.16,f*exp(-dot(d,d)*20.));}`}));
 g.add(wake);wake.frustumCulled=false;
 const bubbles=new T.Points(pts,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`uniform float time,surge,fade;uniform vec3 whalePos;varying float k,f;
 void main(){vec3 a=position;k=fract(abs(a.x)*6.);a.y=mod(a.y+time*(.14+k*.24)+8.,40.)-8.;a.x+=.15*sin(time+a.z);
 vec3 sep=a-whalePos;
 a+=sep*(fade*(.45+surge*.45)*exp(-dot(sep,sep)*.052));
 ${response`
 float eddy=fade*exp(-dot(sep,sep)*.044);
 a.yz+=eddy*vec2(sin(sep.x+time*2.),cos(sep.x+time*2.))*(.6+k);
 `}
 a.y+=surge*(.5+k);
 vec4 q=modelViewMatrix*vec4(a,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp((k>.946?112.:22.)/max(1.,-q.z),1.,48.);f=smoothstep(0.,3.,-q.z);}`,
 fragmentShader:`varying float k,f;void main(){float d=length(gl_PointCoord-.5);
 float a=k>.946?exp(-abs(d-.4)*34.)*(1.-gl_PointCoord.y):exp(-d*d*16.);
 gl_FragColor=vec4(k<.28?vec3(1.,.64,.2):vec3(.53,.92,1.),a*f*.77);}`}));
 sea.add(bubbles);
 const tips=[-1,1].map(()=>Object.assign(new T.Vector3(),{downstream:new T.Vector3()}));
 const update=(p,t,dt,aspect,still,motion,target=null)=>{
 u.surge.value=motion.rush;
 u.aspect.value=cam.aspect=aspect;u.p.value=p;u.time.value=t;
 const w=Math.min(1920,canvas.width,Math.round(1300*aspect)),h=Math.round(w/aspect);
 // Keep the final underwater sample: the composite also reads it after surfacing.
 if(p<1.02){
 water.setSize(w,h);renderer.setRenderTarget(water);
 const rise=S(p,.38,.88),go=S(p,-.18,.58),wide=Math.min(1,aspect*.91);
 cam.fov=55+Math.max(0,1-aspect)*39+motion.rush*(4+6*S(p,.62,.87));cam.updateProjectionMatrix();
 cam.position.set(0,rise*11,16-24*go);
 cam.rotation.set(rise*1.41,0,still?0:.055*Math.sin(p*8));
 // Fit the approaching prints to the horizontal field before they pass the lens.
 const portrait=1-S(aspect,.46,1);
 const turn=S(p,.35,.77);
 const distance=11.6+7.4*turn;
 const elevation=rise*1.41+.115-.22*turn;
 g.position.set(-16+16.5*S(p,.05,.43)-turn,cam.position.y+distance*Math.sin(elevation),cam.position.z-distance*Math.cos(elevation));
 g.rotation.set(.11,.2+turn*1.32,.12+turn*.91,'YXZ');
 g.scale.setScalar((.31+.69*wide)*(1-.15*portrait*(1-S(p,.45,.7)))*(1-.48*S(p,.57,.88)));u.fade.value=S(p,.07,.22)*(1-S(p,.76,.88));g.visible=p>.07&&p<.99;for(const part of g.children)if(part.isMesh)part.visible=u.fade.value>.001;
 u.whalePos.value.copy(g.position);
 if(g.visible&&u.fade.value>.001)swim(t+p*6);
 // Pick up the whale as it crosses the shaft of light, then lead its ascent.
 const follow=S(p,.07,.37)*(1-S(p,.71,.92));
 cam.position.x+=g.position.x*.24*follow;
 cam.rotateY(-.042*follow*g.position.x);
 cam.rotateX(follow*(.048+.065*motion.drift));
 motion.direction?.whale(cam,g.position,p,aspect);
 // The tail extends further left than the whale rig origin.
 if(portrait)cam.rotateY(.067*portrait*S(p,.09,.22)*(1-S(p,.37,.56)));
 motion.frame(cam,1-.52*rise);
 cam.updateMatrixWorld();
 for(const {m,x,y,z} of cards){
 m.position.set(x*wide,y+.12*Math.sin(t+z),z);
 if(portrait&&p<.39){
 m.position.applyMatrix4(cam.matrixWorldInverse);
 const halfWidth=Math.max(0,-m.position.z)*aspect*Math.tan(cam.fov*Math.PI/360);
 const room=.86*halfWidth/(Math.abs(m.position.x)+.64*m.geometry.parameters.width);
 const fit=1-portrait*(1-Math.min(1,room));
 m.scale.setScalar(fit);
 m.position.x*=fit;
 m.position.applyMatrix4(cam.matrixWorld);
 }else m.scale.setScalar(1);
 // Even at zero opacity these cards write depth and occlude bubbles.
 m.rotation.set(.06,-.32*Math.sign(x),.15*Math.sin(z+t*.21+2));
 m.material.uniforms.alpha.value=.91*S(cam.position.z-z,1,6)*(1-S(p,.26,.39));}

 const center=u.shadeCenter.value.copy(g.position).project(cam);
 center.set(.5+.5*center.x,.5+.5*center.y,Math.abs(center.z)<1?1:0);
 renderer.render(sea,cam);
 }
 const q=p-2.53;
 if(p>.868&&q<.51){
 air.setSize(w,h);renderer.setRenderTarget(air);
 cam.position.set(0,0,0);cam.rotation.set(0,0,0);
 const phase=Math.min(1.08242,.401+(p-.868)*.41);
 cam.fov=55;cam.updateProjectionMatrix();
 const view=plane.update(phase,dt,t*1000,q,motion);
 cam.fov+=view.fov;cam.updateProjectionMatrix();
 // Keep advancing the rig and adaptive budget while the sky is hidden.
 const visible=S(p,.868,1.02)>.024;
 clouds(t,w,h,plane.plane,motion,still,dt,visible);
 if(visible)renderer.render(sky,cam);
 if(transitions&&p<1.10){
  cam.updateMatrixWorld();
  u.flightAnchor.value.copy(plane.plane.position).project(cam);
 }
 }
 reflectFlight(q,t,cam);
 renderer.setRenderTarget(target);renderer.autoClear=p>=0;if(q<.51)renderer.render(out,cam);renderer.autoClear=true;
 if(q>=.51)plane.plane.scale.setScalar(.78*Math.min(1,.51+aspect*.56));
 if(q>0)return finale(q,t,dt,aspect,still,motion);
 if(canvas.style.cursor)canvas.style.cursor='';
 if(p>.99){
  // Sample both trailing corners in the same projection as the visible aircraft.
  for(let i=0;i<2;i++){
   const x=i?1.18:-1.18;
   tips[i].set(x,0,1.02).applyMatrix4(plane.plane.matrixWorld).project(cam);
   tips[i].downstream.set(x,0,1.78).applyMatrix4(plane.plane.matrixWorld).project(cam);
  }
  return tips;
 }
 };
 const prepareTarget=target=>{
  const w=Math.min(1920,canvas.width,Math.round(1300*camAspect()));
  target.setSize(w,Math.round(w/camAspect()));
  renderer.initRenderTarget(target);
 };
 function camAspect(){return innerWidth/innerHeight}
 update.warmup=[
  ()=>renderer.compileAsync(sea,cam),
  ()=>renderer.compileAsync(out,cam),
  ()=>prepareTarget(water),
  ()=>renderer.compileAsync(sky,cam),
  ()=>prepareTarget(air),
  finale.prepare
 ];
 update.textures=[clouds.density,...finale.textures];
 return update;
}

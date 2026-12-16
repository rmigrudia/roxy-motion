import {live,response,transitions} from '../response.js';
import * as T from '../vendor/three.js';
import {reflectedCenter} from './mirror.js';
import {galleryStep} from './movie.js';
import {spiral,last,first,palette} from './spiral.js';
import {createNight} from '../night.js';
import {createButterfly} from './flight.js';
const S=T.MathUtils.smoothstep,V=T.Vector3;
export function ending(renderer,source,sourceCam){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.05,100);
 const night=createNight(scene,camera,renderer,spiral);
 const gem=night.rockGroup.getObjectByName('Heart_Brilliant').material;
 gem.defines.MIRROR_END=1;
 const caption=document.createElement('div');
 caption.style.cssText='position:fixed;left:0;right:0;top:75%;text-align:center;pointer-events:none;opacity:0;font:clamp(15px,2vw,25px) serif;letter-spacing:.22em;color:#fff0dd;text-shadow:0 0 15px #ffb8cf';
 caption.id='epilogue';caption.textContent='海的另一面，是重逢。';document.body.appendChild(caption);
 const {butterfly,wings}=createButterfly(scene);
 butterfly.traverse(obj=>{if(obj.material){obj.renderOrder=1030;obj.material.transparent=true;obj.material.depthTest=false}});
 const ripple=new T.Mesh(new T.PlaneGeometry(6,1.27),new T.ShaderMaterial({transparent:true,depthTest:false,blending:T.AdditiveBlending,uniforms:{p:{value:0}},
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 v;uniform float p;void main(){float r=length(v-.5);float d=r-p*.44;
 float a=exp(-abs(d)*97.)+.5*exp(-abs(d+.06)*135.)+.18*exp(-abs(d)*19.);
 gl_FragColor=vec4(.45,.81,1.,a*sin(p*3.14159));}`}));
 ripple.renderOrder=1017;scene.add(ripple);
 const pair=[1,-1].map(sign=>{
  const bird=source.clone(true);
  bird.traverse(o=>{if(o.material){
   o.material=o.material.clone();o.renderOrder+=23;
   if(o.isMesh&&sign<0)o.material.uniforms.paperTint.value.set(.32,.78,1.28);
  }});scene.add(bird);
  const geo=new T.PlaneGeometry(1,1,1,110);
  const mat=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending,depthTest:false,depthWrite:false,
   uniforms:{tint:{value:new T.Color(sign>0?0xff479d:0x56cbff)},power:{value:0}},
   vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 v;uniform vec3 tint;uniform float power;uniform float unity;void main(){
    float x=v.x-.5,k=exp(-x*x*360.);
    vec3 hue=tint;
    ${response`hue=mix(hue,vec3(1.,.69,.95),unity*smoothstep(.61,1.,v.y));`}
    gl_FragColor=vec4(hue+.44*k,(k+.48*exp(-x*x*24.))*power*(.57+.43*v.y));
   }`});
  mat.uniforms.unity={value:0};
  const streak=new T.Mesh(geo,mat);streak.frustumCulled=false;streak.renderOrder=1020;scene.add(streak);
  return {bird,sign,geo,mat};
 });
 const nextShade=new V();
 const burst=new T.BufferGeometry();
 const seeds=Array.from({length:640},(_,i)=>new V(Math.sin(i*14.37),Math.cos(i*7.61),Math.sin(i*41)).multiplyScalar(.35+1.6*(i%37)/37));
 burst.setAttribute('position',new T.BufferAttribute(new Float32Array(1920),3));
 const sparks=new T.Points(burst,new T.PointsMaterial({color:0xffd7a6,size:.049,depthTest:false,transparent:true,blending:T.AdditiveBlending}));
 sparks.frustumCulled=false;sparks.renderOrder=1027;scene.add(sparks);
 const flash=new T.Mesh(new T.PlaneGeometry(12,12),new T.ShaderMaterial({transparent:true,depthTest:false,blending:T.AdditiveBlending,uniforms:{power:{value:0}},
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 v;uniform float power;void main(){vec2 d=v-.5;gl_FragColor=vec4(1.,.74,.52,(1.-smoothstep(.27,.49,length(d)))*power*(exp(-length(d)*8.)+exp(-length(d*vec2(5.,115.)))));}`}));
 flash.position.z=-10;flash.renderOrder=1026;scene.add(flash);
 const startPoint=new V(),trailDelta=new V(),trailOffset=new V(),trailPrev=new V(),trailPoint=new V();
 const base=new V(),rot=new T.Quaternion(),target=new T.Quaternion(),axis=new V(0,1,0);
 let arc,arcFit;
 const update=(q,time,dt,aspect,still,motion)=>{
  const travel=q;
  const unfold=S(q+3.93,5.03,first),pull=S(q+3.93,last,last+.43);
  if(q>1.02)q=1.02+.89*T.MathUtils.clamp((travel-1.02)/(last-4.95),0,1)+.37*S(travel+3.93,last+.58,last+.98);
  caption.style.opacity=S(q,2.18,2.28);
  camera.aspect=aspect;
  const look=S(travel,.04,.35),browse=S(travel,1.05,1.34)*(1-pull);
  camera.position.set(0,0,0);camera.quaternion.identity();
  camera.fov=55+motion.rush*look*(1.2+1.5*browse);
  motion.direction?.finale(camera,travel,aspect);
  motion.frame(camera,look);
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
  const local=S(q,1.02,2.09),heart=S(q,.912,1.022),finish=S(q,2,2.17),y=2.51*unfold*(1-pull);
  const beat=live?Math.exp(-(((q-.977)/.031)**2))+.55*Math.exp(-(((q-1.037)/.024)**2)):0;
  const size=heart*(1+.063*beat)*(1.75-.55*unfold+1.39*finish);
  night.update(.76+.24*local,dt,time*1000,false,{sky:S(q,.06,.51),heart,y,size,gallery:1-unfold,q:travel,motion});
  sourceCam.updateMatrixWorld();
  base.copy(source.position).applyMatrix4(sourceCam.matrixWorldInverse);
  ripple.position.set(base.x-Math.min(1,aspect*.94)*.31,-.65,-9);
  ripple.material.uniforms.p.value=S(q,.176,.35);
  rot.copy(sourceCam.quaternion).invert().multiply(source.quaternion);
  const wide=Math.min(1,aspect*.94),fit=Math.min(1,aspect*(1.08+.14*S(aspect,.46,.82)));
  // Draw each half from the shared lower crossing to the meeting of the beaks.
  if(arcFit!==fit){arcFit=fit;arc=new T.CatmullRomCurve3([[0,-3.08],[1.38,-1.89],[2.84,-.35],[3.16,1.34],[2.53,2.47],[1.33,2.73],[.55,1.91],[.29,1.51],[0,1.32]].map(([x,y])=>new V(x*fit,y*(.62+.38*fit),-10)));}
  const tip=arc.getPoint(1);
  if(live){
   const loc=travel+3.93;
   const index=T.MathUtils.clamp((loc-first)/galleryStep,0,palette.length-1);
   const i=Math.floor(index),next=Math.min(i+1,palette.length-1);
   const shade=gem.uniforms.echo.value;
   shade.setFromColor(palette[i]).lerp(nextShade.setFromColor(palette[next]),S(index-i,0,1))
    .multiplyScalar(.54*S(loc,first-.21,first)*(1-S(loc,last,last+.39))*(.73+.27*Math.cos(index*2*Math.PI)));
   shade.x+=beat*.52;shade.y+=beat*.32;shade.z+=beat*.21;
  }
  const point=(s,sign,v)=>{
   arc.getPointAt(T.MathUtils.clamp((s-.39)/.51,0,1),v);v.x*=sign;return v;
  };
  function at(s,sign,v){
   point(s,sign,v);
   if(s<.39){
    const t=(.39-s)/.23;
    v.x=-sign*wide*2.2*Math.sin(Math.min(1,t)*2.);
    v.y+=t*(1.55+sign*1.6);
    v.z+=sign*.56*Math.sin(t*3.14);
   }
   if(s>=.383)return v;
   const start=startPoint.copy(base);
   if(sign<0)reflectedCenter(start,s,time,aspect);
   else {start.y+=.18*S(s,0,.2);start.x+=wide*.77*S(s,.02,.19)}
   return v.lerp(start,1-S(s,sign<0?.245:.14,.383));
  }
  for(const {bird,sign,geo,mat} of pair){
   mat.uniforms.unity.value=S(q,.75,.905);
   const opacity=(sign>0?S(q,0,.035):S(q,.018,.128)*(transitions ? .64+.36*S(q,.12,.28) : .42+.58*S(q,.16,.3)))*(1-S(q,.9,.934));
   bird.visible=opacity>.001;
   bird.traverse(o=>{if(o.material){if(o.isMesh)o.material.uniforms.opacity.value=opacity;else o.material.opacity=.32*opacity}});
   const orient=(s,v,qu)=>{
    at(s,sign,v);
    const d=at(Math.min(.90,s+.003),sign,new V()).sub(at(Math.min(.897,s-.003),sign,new V()));
    target.setFromEuler(new T.Euler(1.21,0,Math.atan2(-d.x,d.y),'ZXY'));
    qu.copy(rot).slerp(target,S(s,.15,.345));
   };
   orient(q,bird.position,bird.quaternion);
   const scale=source.scale.x*(1-.5*S(q,.24,.55))*(1-S(q,.9,.936));
   bird.position.sub(new V(0,.1,-1.65).multiplyScalar(scale*S(q,.22,.38)).applyQuaternion(bird.quaternion));
   bird.scale.setScalar(scale);
   if(sign<0){
    const flip=1-S(q,.13,.174);
    bird.quaternion.x*=1-2*flip;bird.quaternion.z*=1-2*flip;bird.quaternion.normalize();
    bird.scale.y*=1-2*flip;
   }
   const trailStart=transitions?(sign<0?.065:.09):(sign<0?.14:.16);
   const ink=transitions?1-.58*S(q,.325,.39)+.58*S(q,.39,.45):1-S(q,.32,.39)+S(q,.39,.45);
   mat.uniforms.power.value=S(q,trailStart,.255)*ink*(1-S(q,.955,1.065));
   if(mat.uniforms.power.value>0){
    const pos=geo.attributes.position,prev=trailPrev,v=trailPoint;
    for(let i=0;i<=110;i++){
     // Let the incoming ribbon run off the end as the heart begins, without a blank frame.
     const head=Math.min(.9,q);
     const s=transitions?T.MathUtils.lerp(head,Math.max(Math.min(q,trailStart),T.MathUtils.lerp(q-.132,.39,S(q,.39,.53))),i/110)
       :q<.39?Math.max(Math.min(q,trailStart),q-i*.0012):T.MathUtils.lerp(head,.39,i/110);
     at(s,sign,v);
     const d=i?trailDelta.subVectors(v,prev):at(s-.002,sign,trailDelta).sub(v);
     const off=trailOffset.set(-d.y,d.x,0).normalize().multiplyScalar(.165);
     pos.setXYZ(i*2,v.x-off.x,v.y-off.y,v.z);
     pos.setXYZ(i*2+1,v.x+off.x,v.y+off.y,v.z);prev.copy(v);
    }
    pos.needsUpdate=true;
   }
  }
  flash.position.y=tip.y;
  flash.material.uniforms.power.value=(transitions ? .23 : .14)*beat+1.04*Math.exp(-Math.pow((q-.918)/.016,2));
  sparks.material.opacity=S(q,.898,.924)*(1-S(q,1.02,1.118));
  if(live){
   const draw=S(q,.56,.825)*(1-S(q,.87,.916));
   sparks.material.opacity+=.39*draw;
   sparks.material.color.setRGB(.96,.56+.18*S(q,.87,.93),1.-.54*S(q,.87,.93));
  }
  if(sparks.material.opacity>0){
   const expansion=1-Math.pow(1-S(q,.9,1.028),2),scatter=.05+.52*S(q,.99,1.12);
   const burstPoint=new V();
   seeds.forEach((v,i)=>{
    const dest=point(.39+.51*(i%320)/319,i<320?-1:1,burstPoint);
    if(live&&q<.9){
     const gather=S(q,.57,.84);
     dest.addScaledVector(v,1.1-.98*gather).lerp(tip,S(q,.843,.9));
    }else dest.multiplyScalar(.81+.34*expansion).setZ(-10).lerp(tip,1-expansion).addScaledVector(v,scatter);
    burst.attributes.position.setXYZ(i,dest.x,dest.y,dest.z);
   });burst.attributes.position.needsUpdate=true;
  }
  const land=S(q,2.12,2.28),emerge=S(q,2.07,2.14);
  gem.uniforms.landing.value=S(land,.55,1);
  butterfly.visible=emerge>0;butterfly.scale.setScalar(.54*emerge);
  butterfly.position.set(1.09+wide*1.45*Math.sin(land*Math.PI),y+1.37+1.23*Math.sin(land*Math.PI),-11.35);
  butterfly.rotation.set(-.33,.17,-.77+land*1.1);
  wings[0].rotation.y=.56+(.55-.39*land)*Math.sin(time*10);wings[1].rotation.y=-wings[0].rotation.y;
  renderer.autoClear=q>=.51;
  renderer.render(scene,camera);renderer.autoClear=true;
  if(q<.934)return pair.map(({bird})=>bird.position.clone().project(camera));
  if(butterfly.visible)return [butterfly.position.clone().project(camera)];
 };
 update.prepare=()=>renderer.compileAsync(scene,camera);
 update.textures=[];
 scene.traverse(obj=>{
  const map=obj.material?.uniforms?.image?.value;
  if(map?.isTexture&&!map.isRenderTargetTexture)update.textures.push(map);
 });
 return update;
}

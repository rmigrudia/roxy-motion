import {sceneFades} from './scene-fades.js';
import {createOrbitGallery} from './orbit-gallery.js';
import {createHeartGem} from './heart-gem.js';
import * as T from './vendor/three.js';
export function createNight(scene,camera,renderer,makeGallery=createOrbitGallery){
 let seed=91;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 const group=new T.Group();scene.add(group);const rockGroup=new T.Group();group.add(rockGroup);
 const {rock,seams}=createHeartGem(renderer);rockGroup.add(rock,seams);
 const core=new T.Mesh(new T.IcosahedronGeometry(.085,1),new T.MeshBasicMaterial({color:'#fff2d1',depthTest:false}));core.position.y=-.62;core.visible=false;core.renderOrder=1006;rockGroup.add(core);
 const key=new T.PointLight('#bdb5ff',15,18);key.position.set(-3,3,-8);group.add(key);const rim=new T.PointLight('#ff8645',12,12);rim.position.set(2,-2,-10);group.add(rim);
 const background=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{resonance:{value:0},alpha:{value:0},time:{value:0},aspect:{value:1}},vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`varying vec2 v;uniform float alpha,time,aspect,resonance;void main(){vec2 p=(v-.5)*vec2(aspect,1.);float beam=exp(-p.x*p.x*18.)*exp(-p.y*p.y*.65);float cloud=sin(p.y*5.+sin(p.x*3.)*2.+time*.025)*.5+.5;float aura=exp(-dot(p-vec2(.18,-.08),p-vec2(.18,-.08))*3.5);vec3 c=vec3(.0015,.0025,.012)+vec3(.013,.008,.115)*beam+vec3(.016,.004,.035)*cloud*aura;c+=mix(vec3(.018,.035,.085),vec3(.09,.012,.041),smoothstep(-.26,.26,p.x))*resonance*exp(-dot(p,p)*12.);gl_FragColor=vec4(c,alpha);
#include <colorspace_fragment>
}` }));background.frustumCulled=false;background.renderOrder=1001;scene.add(background);
 const halo=new T.Mesh(new T.PlaneGeometry(5,9),new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,uniforms:{alpha:{value:0}},vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 v;uniform float alpha;void main(){vec2 p=v-.5;float a=exp(-p.x*p.x*28.-p.y*p.y*7.)*smoothstep(0.,.18,v.y)*(1.-smoothstep(.82,1.,v.y));gl_FragColor=vec4(vec3(.12,.035,.8),a*alpha*.26);
#include <colorspace_fragment>
}`}));halo.renderOrder=1002;group.add(halo);
 function points(count,tail){const positions=new Float32Array(count*3),colors=new Float32Array(count*3),sizes=new Float32Array(count),alphas=new Float32Array(count),seeds=[];for(let i=0;i<count;i++){const a=rnd(),b=rnd(),c=rnd();seeds.push({a,b,c,d:rnd()});sizes[i]=tail?1.8+rnd()*3:1.8+rnd()*2.4;const col=new T.Color(tail?(i%4?'#aaa0ff':'#ffdfb7'):(i%5?'#ff9e57':'#ffe8b1'));col.toArray(colors,i*3)}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(positions,3));g.setAttribute('color',new T.BufferAttribute(colors,3));g.setAttribute('aSize',new T.BufferAttribute(sizes,1));g.setAttribute('aAlpha',new T.BufferAttribute(alphas,1));const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,uniforms:{fade:{value:0},dpr:{value:1}},vertexShader:`attribute float aSize,aAlpha;varying vec3 c;varying float a;uniform float dpr;void main(){c=color;a=aAlpha;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=aSize*dpr;}`,fragmentShader:`varying vec3 c;varying float a;uniform float fade;void main(){float d=length(gl_PointCoord-.5)*2.;float glow=exp(-d*d*3.5)*(1.-smoothstep(.65,1.,d));gl_FragColor=vec4(c,glow*a*fade);
#include <colorspace_fragment>
}`,vertexColors:true});const obj=new T.Points(g,mat);obj.frustumCulled=false;obj.renderOrder=1007;group.add(obj);return {obj,seeds,positions,alphas}}
 const trail=points(560,true),sparks=points(290,false);
 const streakPositions=new Float32Array(90*6),streakColors=new Float32Array(90*6);for(let i=0;i<90;i++){streakColors.set([.05,.008,.001,1.,.39,.07],i*6)}const streakGeo=new T.BufferGeometry();streakGeo.setAttribute('position',new T.BufferAttribute(streakPositions,3));streakGeo.setAttribute('color',new T.BufferAttribute(streakColors,3));const streaks=new T.LineSegments(streakGeo,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:0,blending:T.AdditiveBlending,depthTest:false,depthWrite:false}));streaks.renderOrder=1007;streaks.frustumCulled=false;group.add(streaks);
 const starsGeo=new T.BufferGeometry(),starPos=[];for(let i=0;i<260;i++)starPos.push((rnd()-.5)*30,(rnd()-.5)*24,-18-rnd()*12);starsGeo.setAttribute('position',new T.Float32BufferAttribute(starPos,3));const stars=new T.Points(starsGeo,new T.PointsMaterial({color:'#a6add0',size:.025,transparent:true,opacity:0,depthTest:false,depthWrite:false}));stars.renderOrder=1003;group.add(stars);
 const gallery=makeGallery(group,camera);
 let fall=0;return {rockGroup,update(p,dt,now,raw,ending=null){const fade=raw?0:(ending?.sky??sceneFades(p).night);group.visible=background.visible=fade>.001;if(!group.visible)return;const local=T.MathUtils.clamp((p-.76)/.24,0,1);const seconds=now*.001;if(!ending?.motion){group.position.copy(camera.position);group.quaternion.copy(camera.quaternion);}background.material.uniforms.alpha.value=fade;background.material.uniforms.time.value=seconds;background.material.uniforms.aspect.value=camera.aspect;
 // Vertical screen-space descent; tumbling is driven by scroll, so reversing
 // scroll unwinds the rotation rather than restarting it.
 fall=ending?ending.y:T.MathUtils.damp(fall,1.65-local*3.05,4,dt);rockGroup.position.set(0,fall,-12);rockGroup.rotation.set(.13+Math.sin(local*Math.PI*2)*.12,-.2+local*Math.PI*4,Math.sin(local*Math.PI*4)*.06);rock.material.transparent=true;const gemFade=ending?.heart??T.MathUtils.smoothstep(p,.755,.825);if(ending)rockGroup.scale.setScalar(ending.size);rock.visible=seams.visible=gemFade>.001;rock.material.uniforms.opacity.value=gemFade;seams.material.opacity=gemFade*.025;core.material.transparent=true;core.material.opacity=gemFade;
 background.material.uniforms.resonance.value=ending?gemFade*(.65+.35*Math.cos(local*12.)):0;
 const motion=ending?.motion;
 gallery.update(local,fall,fade,dt,now,ending?.q,motion);halo.position.set(0,fall+1.7,-12.8);halo.material.uniforms.alpha.value=gemFade;stars.material.opacity=fade*.32;
 for(let i=0;i<trail.seeds.length;i++){const s=trail.seeds[i],life=(s.a+seconds*(.17+s.d*.09)+local*.8)%1,spread=.045+life*.30;trail.positions.set([(s.b-.5)*spread*2,fall+.48+life*6.4,-12+(s.c-.5)*spread*2],i*3);trail.alphas[i]=Math.pow(1-life,1.8)*(.45+.5*s.d)}
 const q=ending?.q??0;
 const spiral=T.MathUtils.smoothstep(q,1.1,1.38)*(1-T.MathUtils.smoothstep(q,3.1,3.6));
 const pulse=T.MathUtils.smoothstep(q,.895,.94)*(1-T.MathUtils.smoothstep(q,.94,1.16));
 for(let i=0;i<sparks.seeds.length;i++){
  const s=sparks.seeds[i],life=(s.a+seconds*(.06+s.d*.065))%1;
  const angle=q*5.89+s.c*6.28+life*4.;
  const spread=1+pulse*.32*(1-s.c);
  const x=(s.b-.5)*19+Math.sin(seconds*.3+s.a*15)*.07;
  const j=i*3;
  sparks.positions[j]=x*spread+spiral*Math.sin(angle)*1.45;
  sparks.positions[j+1]=1.32+(-9.32+life*17)*spread+spiral*Math.cos(angle)*.44;
  sparks.positions[j+2]=-9-s.c*12+spiral*Math.cos(angle)*1.45;sparks.alphas[i]=Math.sin(life*Math.PI)*(.2+.65*s.d)}
 for(let i=0;i<90;i++){const index=i*3,x=sparks.positions[index*3],y=sparks.positions[index*3+1],z=sparks.positions[index*3+2];streakPositions.set([x,y-.08-sparks.seeds[index].d*.15-(motion?.drift??0)*.32,z,x,y,z],i*6)}streakGeo.attributes.position.needsUpdate=true;streaks.material.opacity=fade*.55;
 for(const p of [trail,sparks]){p.obj.geometry.attributes.position.needsUpdate=true;p.obj.geometry.attributes.aAlpha.needsUpdate=true;p.obj.material.uniforms.fade.value=p===trail?gemFade*(ending?.gallery??1):fade;p.obj.material.uniforms.dpr.value=renderer.getPixelRatio()}
 renderer.domElement.dataset.night=JSON.stringify({gemOpacity:gemFade,local:Number(local.toFixed(3)),y:Number(fall.toFixed(3)),rotation:rockGroup.rotation.toArray().slice(0,3).map(v=>Number(v.toFixed(3))),shape:"heart-cut-glass",trail:560,sparks:290});}}
}

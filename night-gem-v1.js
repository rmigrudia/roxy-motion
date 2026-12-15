import {RoomEnvironment} from './vendor/RoomEnvironment.js';
import * as T from './vendor/three.js';
export function createNight(scene,camera,renderer){
 let seed=91;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 const group=new T.Group();scene.add(group);const rockGroup=new T.Group();group.add(rockGroup);
 // Heart brilliant cut: table, crown facets, thin girdle, deep pavilion
 // and a culet. Each triangle has its own normal, never a smoothed bevel.
 const heart=new T.Shape();heart.moveTo(0,.28);heart.bezierCurveTo(-.35,.85,-1.,.63,-.83,.04);heart.bezierCurveTo(-.72,-.35,-.28,-.62,0,-.86);heart.bezierCurveTo(.28,-.62,.72,-.35,.83,.04);heart.bezierCurveTo(1.,.63,.35,.85,0,.28);
 const outline=heart.getSpacedPoints(32).slice(0,-1),count=outline.length;
 const verts=[],faces=[],rings=[{scale:.53,z:.37},{scale:.79,z:.24},{scale:1,z:.035},{scale:1,z:-.035},{scale:.56,z:-.43}];
 for(const ring of rings)for(const p of outline)verts.push(p.x*ring.scale*.96,p.y*ring.scale*.96,ring.z);
 for(let r=0;r<rings.length-1;r++)for(let i=0;i<count;i++){const j=(i+1)%count,a=r*count+i,b=(r+1)*count+i,c=(r+1)*count+j,d=r*count+j;faces.push(a,b,c,a,c,d)}
 const cap=T.ShapeUtils.triangulateShape(outline.map(p=>p.clone().multiplyScalar(.53)),[]);for(const t of cap)faces.push(...t);
 const point=verts.length/3;verts.push(0,-.06,-.78);for(let i=0;i<count;i++)faces.push((rings.length-1)*count+i,point,(rings.length-1)*count+(i+1)%count);
 let geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(verts,3));geometry.setIndex(faces);geometry=geometry.toNonIndexed();geometry.computeVertexNormals();geometry.computeBoundingSphere();
 const studio=new RoomEnvironment();const envTarget=new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});new T.CubeCamera(.1,100,envTarget).update(renderer,studio);studio.dispose();
 const gemUniforms={environment:{value:envTarget.texture},opacity:{value:1}};
 const rock=new T.Mesh(geometry,new T.ShaderMaterial({uniforms:gemUniforms,transparent:true,depthTest:false,depthWrite:false,vertexShader:`varying vec3 worldP,worldN;void main(){vec4 w=modelMatrix*vec4(position,1.);worldP=w.xyz;worldN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`
 uniform samplerCube environment;uniform float opacity;varying vec3 worldP,worldN;
 void main(){vec3 N=normalize(worldN);vec3 V=normalize(cameraPosition-worldP);float nv=clamp(dot(N,V),0.,1.);float ior=2.18;float f0=pow((ior-1.)/(ior+1.),2.);float fresnel=f0+(1.-f0)*pow(1.-nv,5.);
 vec3 reflected=textureCube(environment,reflect(-V,N)).rgb;
 vec3 rr=refract(-V,N,1./2.15),rg=refract(-V,N,1./2.18),rb=refract(-V,N,1./2.22);
 vec3 transmitted=vec3(textureCube(environment,rr).r,textureCube(environment,rg).g,textureCube(environment,rb).b);
 vec3 internal=textureCube(environment,reflect(rg,normalize(N+vec3(.13,.07,.11)))).rgb;
 transmitted=transmitted/(vec3(1.)+transmitted*.55);internal=internal/(vec3(1.)+internal*.4);
 vec3 tint=exp(-vec3(.32,.56,.08)*(.65/(.4+nv)));vec3 nightTint=vec3(.028,.018,.09);
 vec3 body=mix(nightTint,transmitted*tint,.43)+internal*vec3(.32,.19,.55)*.14;
 vec3 c=mix(body,reflected*1.2,fresnel)+vec3(.021,.009,.05);float rim=pow(1.-nv,3.);c+=vec3(.24,.13,.48)*rim*.25;
 gl_FragColor=vec4(c,opacity);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}));rock.name='Heart_Diamond';rock.renderOrder=1004;rockGroup.add(rock);
 const seams=new T.LineSegments(new T.EdgesGeometry(geometry,26),new T.LineBasicMaterial({color:'#d7c4f5',transparent:true,opacity:.43,blending:T.AdditiveBlending,depthTest:false,depthWrite:false}));seams.renderOrder=1005;rockGroup.add(seams);
 const core=new T.Mesh(new T.IcosahedronGeometry(.085,1),new T.MeshBasicMaterial({color:'#fff2d1',depthTest:false}));core.position.y=-.62;core.visible=false;core.renderOrder=1006;rockGroup.add(core);
 const key=new T.PointLight('#bdb5ff',15,18);key.position.set(-3,3,-8);group.add(key);const rim=new T.PointLight('#ff8645',12,12);rim.position.set(2,-2,-10);group.add(rim);
 const background=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{alpha:{value:0},time:{value:0},aspect:{value:1}},vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`varying vec2 v;uniform float alpha,time,aspect;void main(){vec2 p=(v-.5)*vec2(aspect,1.);float beam=exp(-p.x*p.x*18.)*exp(-p.y*p.y*.65);float cloud=sin(p.y*5.+sin(p.x*3.)*2.+time*.025)*.5+.5;float aura=exp(-dot(p-vec2(.18,-.08),p-vec2(.18,-.08))*3.5);vec3 c=vec3(.0015,.0025,.012)+vec3(.013,.008,.115)*beam+vec3(.016,.004,.035)*cloud*aura;gl_FragColor=vec4(c,alpha);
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
 let fall=0;return {update(p,dt,now,raw){const fade=raw?0:T.MathUtils.smoothstep(p,.72,.82);group.visible=background.visible=fade>.001;if(!group.visible)return;const local=T.MathUtils.clamp((p-.76)/.24,0,1);const seconds=now*.001;group.position.copy(camera.position);group.quaternion.copy(camera.quaternion);background.material.uniforms.alpha.value=fade;background.material.uniforms.time.value=seconds;background.material.uniforms.aspect.value=camera.aspect;
 // Vertical screen-space descent; tumbling is driven by scroll, so reversing
 // scroll unwinds the rotation rather than restarting it.
 fall=T.MathUtils.damp(fall,1.65-local*3.05,4,dt);rockGroup.position.set(0,fall,-12);rockGroup.rotation.set(.13+Math.sin(local*Math.PI*2)*.12,-.2+local*Math.PI*4,Math.sin(local*Math.PI*4)*.06);rock.material.transparent=true;rock.material.uniforms.opacity.value=fade;seams.material.opacity=fade*.075;core.material.transparent=true;core.material.opacity=fade;
 halo.position.set(0,fall+1.7,-12.8);halo.material.uniforms.alpha.value=fade;stars.material.opacity=fade*.32;
 for(let i=0;i<trail.seeds.length;i++){const s=trail.seeds[i],life=(s.a+seconds*(.17+s.d*.09)+local*.8)%1,spread=.045+life*.30;trail.positions.set([(s.b-.5)*spread*2,fall+.48+life*6.4,-12+(s.c-.5)*spread*2],i*3);trail.alphas[i]=Math.pow(1-life,1.8)*(.45+.5*s.d)}
 for(let i=0;i<sparks.seeds.length;i++){const s=sparks.seeds[i],life=(s.a+seconds*(.06+s.d*.065))%1;sparks.positions.set([(s.b-.5)*19+Math.sin(seconds*.3+s.a*15)*.07,-8+life*17,-9-s.c*12],i*3);sparks.alphas[i]=Math.sin(life*Math.PI)*(.2+.65*s.d)}
 for(let i=0;i<90;i++){const index=i*3,x=sparks.positions[index*3],y=sparks.positions[index*3+1],z=sparks.positions[index*3+2];streakPositions.set([x,y-.08-sparks.seeds[index].d*.15,z,x,y,z],i*6)}streakGeo.attributes.position.needsUpdate=true;streaks.material.opacity=fade*.55;
 for(const p of [trail,sparks]){p.obj.geometry.attributes.position.needsUpdate=true;p.obj.geometry.attributes.aAlpha.needsUpdate=true;p.obj.material.uniforms.fade.value=fade;p.obj.material.uniforms.dpr.value=renderer.getPixelRatio()}
 renderer.domElement.dataset.night=JSON.stringify({local:Number(local.toFixed(3)),y:Number(fall.toFixed(3)),rotation:rockGroup.rotation.toArray().slice(0,3).map(v=>Number(v.toFixed(3))),shape:"heart-cut-glass",trail:560,sparks:290});}}
}

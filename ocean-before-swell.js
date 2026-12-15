import * as T from './vendor/three.js';
export function createOcean(scene,texture,shared){
 const camera=new T.PerspectiveCamera(55,innerWidth/innerHeight,.1,2500);camera.position.set(0,3.5,4);camera.rotation.x=.146;
 const projection=new T.Matrix4();const {drawingBuffer,...uniforms}=shared;const impulses=Array.from({length:12},()=>new T.Vector4(0,0,-100,0));const u={debugWater:{value:new URLSearchParams(location.search).has("waterDebug")?1:0},...uniforms,impulses:{value:impulses},oceanVP:{value:projection},oceanEye:{value:camera.position.clone()},resolution:{value:new T.Vector2(innerWidth,innerHeight)}};
 const geometry=new T.PlaneGeometry(2,2,160,110),positions=geometry.attributes.position;
 for(let i=0;i<positions.count;i++){const x=positions.getX(i),row=(positions.getY(i)+1)*.5;const distance=6+Math.pow(row,2.7)*1600;positions.setXYZ(i,x*distance*2.5,0,4-distance)}
 geometry.computeBoundingSphere();
 const material=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,depthTest:false,toneMapped:false,side:T.DoubleSide,vertexShader:`
 uniform float time;uniform vec4 impulses[12];uniform mat4 oceanVP;varying vec3 world;varying vec3 nrm;
 void wave(inout vec3 p,inout vec2 slope,vec2 direction,float wavelength,float amplitude,float speed){float k=6.2831853/wavelength;float phase=dot(direction,p.xz)*k-time*speed;float c=cos(phase),s=sin(phase);p.y+=amplitude*s;slope+=direction*k*amplitude*c;}
 void main(){vec3 p=position;vec2 slope=vec2(0.);wave(p,slope,normalize(vec2(.85,.5)),3.8,.012,1.05);wave(p,slope,normalize(vec2(-.4,1.)),1.7,.008,1.42);wave(p,slope,normalize(vec2(.2,1.)),.68,.0025,1.8);wave(p,slope,normalize(vec2(-.7,.4)),.27,.0007,2.4);for(int i=0;i<12;i++){float age=time-impulses[i].z;if(age>0.&&age<6.){vec2 delta=p.xz-impulses[i].xy;float d=length(delta);float front=age*3.2;float x=d-front;float width=1.1;float envelope=exp(-x*x/(width*width))*exp(-age*.28)*impulses[i].w;float k=5.;float h=envelope*sin(x*k);float dh=envelope*(k*cos(x*k)-2.*x/(width*width)*sin(x*k));p.y+=h;}}
 world=p;nrm=normalize(vec3(-slope.x,1.,-slope.y));gl_Position=oceanVP*vec4(p,1.);}`,
 fragmentShader:`uniform float debugWater;uniform vec4 impulses[12];uniform sampler2D image;uniform float aspect,imageAspect,progress,time,alpha;uniform vec2 pointer,resolution;uniform vec3 oceanEye;varying vec3 world;varying vec3 nrm;
 void main(){vec2 screenUV=gl_FragCoord.xy/resolution;float push=smoothstep(.025,.23,progress);float zoom=1.025+push*push*6.;vec2 cover=vec2(min(1.,aspect/imageAspect),min(1.,imageAspect/aspect));vec2 pivot=mix(vec2(.5),vec2(.467,.625),smoothstep(.025,.16,progress));vec2 source=(screenUV-.5)*cover/zoom+pivot;source+=pointer*.0012*(1.-push);
 float mask=(1.-smoothstep(.345,.368,source.y))*alpha*(1.-smoothstep(.06,.17,progress));float protect=smoothstep(.302,.312,source.y)*(1.-smoothstep(.21,.255,abs(source.x-.47)));mask*=1.-protect;if(mask<.002)discard;
 vec2 rippleSlope=vec2(0.);float crest=0.;
 for(int i=0;i<12;i++){float age=time-impulses[i].z;if(age>0.&&age<6.){
 vec2 delta=world.xz-impulses[i].xy;float d=length(delta);float x=d-age*3.2;float width=1.1;
 float envelope=exp(-x*x/(width*width))*exp(-age*.28)*impulses[i].w*(1.-smoothstep(4.5,6.,age));
 float derivative=envelope*(5.*cos(x*5.)-2.*x/(width*width)*sin(x*5.));
 rippleSlope+=delta/max(.001,d)*derivative;
 crest+=envelope*sin(x*5.);
 }}
 vec3 N=normalize(nrm+vec3(-rippleSlope.x,0.,-rippleSlope.y));float small=sin(world.x*15.+world.z*8.-time*1.7)*cos(world.z*17.-time*1.1);N=normalize(N+vec3(small*.009,0.,small*.007));vec3 V=normalize(oceanEye-world);float fresnel=.025+.975*pow(1.-max(0.,dot(N,V)),5.);float distanceToEye=length(oceanEye-world);float near=1.-smoothstep(15.,160.,distanceToEye);
 // The illustration is projected onto the geometry; wave normals refract its
 // existing reflection rather than painting extra rings or glitter on top.
 vec2 bend=N.xz*vec2(.065,.026)*(.3+near*.7);vec2 refraction=source+bend;refraction.y=min(refraction.y,.363);
 vec3 original=texture2D(image,clamp(refraction,vec2(.001),vec2(.999))).rgb;
 float horizon=.366;vec2 reflected=vec2(.10+source.x*.1+N.x*.02,horizon+(horizon-source.y)*.8+N.z*.022);reflected.y=clamp(reflected.y,horizon,.98);vec3 reflection=texture2D(image,clamp(reflected,vec2(.001),vec2(.999))).rgb;
 vec3 deep=vec3(.025,.014,.055);vec3 color=mix(original,reflection,.012+fresnel*.025);color=mix(color,deep,.06*(1.-fresnel));
 // Broad sunset lobe broken up by the actual surface orientation.
 vec3 L=normalize(vec3(-.12,.24,-1.));vec3 H=normalize(V+L);float spec=pow(max(0.,dot(N,H)),36.);float reflectedGold=exp(-pow((source.x-.49)/(.06+near*.13),2.));color+=vec3(.85,.39,.13)*spec*reflectedGold*.04;
 float flatFresnel=.025+.975*pow(1.-max(0.,dot(normalize(nrm+vec3(small*.009,0.,small*.007)),V)),5.);
 vec3 reflectedSky=mix(vec3(.24,.16,.38),vec3(.9,.45,.17),reflectedGold);
 color+=reflectedSky*clamp(fresnel-flatFresnel,-.18,.18)*.4;
 color=max(color,vec3(0.));
 color*=clamp(1.+rippleSlope.y*.35,.85,1.15);if(debugWater>.5)color=vec3(.1,.3,.5)+vec3(1.,.4,.1)*abs(crest)*50.;gl_FragColor=vec4(color,mask);
 #include <colorspace_fragment>
 }`});
 const ocean=new T.Mesh(geometry,material);ocean.frustumCulled=false;ocean.renderOrder=985;scene.add(ocean);
 let nextDrop=0,slot=0,foot=0;
 const rayPoint=new T.Vector3();
 return {update(p,seconds){ocean.visible=p<.17;if(new URLSearchParams(location.search).has("waterDebug"))document.querySelector("canvas").dataset.water=JSON.stringify({time:seconds,events:impulses.filter(v=>v.w>0).map(v=>v.toArray())});camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();camera.updateMatrixWorld();projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);const drawing=shared.drawingBuffer;u.resolution.value.copy(drawing);
 if(!nextDrop)nextDrop=seconds+.5;
 if(seconds>=nextDrop){nextDrop=seconds+2.25;if(p<.06){const push=T.MathUtils.smoothstep(p,.025,.23),zoom=1.025+push*push*6.;const pivot=new T.Vector2(.5,.5).lerp(new T.Vector2(.467,.625),T.MathUtils.smoothstep(p,.025,.16));const cover=new T.Vector2(Math.min(1,camera.aspect/shared.imageAspect.value),Math.min(1,shared.imageAspect.value/camera.aspect));const source=new T.Vector2(foot===0?.402:.558,.29);source.sub(pivot).multiplyScalar(zoom).divide(cover).addScalar(.5);rayPoint.set(source.x*2-1,source.y*2-1,.5).unproject(camera).sub(camera.position).normalize();const dist=-camera.position.y/rayPoint.y;impulses[slot].set(camera.position.x+rayPoint.x*dist,camera.position.z+rayPoint.z*dist,seconds,.085);slot=(slot+1)%impulses.length;foot=1-foot;}}
}};
}

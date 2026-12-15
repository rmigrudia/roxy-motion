import * as T from './vendor/three.js';
import {openingGradeGLSL} from './opening-lighting.js';
export function createOcean(scene,texture,shared){
 const camera=new T.PerspectiveCamera(55,innerWidth/innerHeight,.1,2500);camera.position.set(0,3.5,4);camera.rotation.x=.146;
 const projection=new T.Matrix4();const {drawingBuffer,...uniforms}=shared;const impulses=Array.from({length:12},()=>new T.Vector4(0,0,-100,0));const u={debugWater:{value:new URLSearchParams(location.search).has("waterDebug")?1:0},...uniforms,impulses:{value:impulses},oceanVP:{value:projection},oceanEye:{value:camera.position.clone()},resolution:{value:new T.Vector2(innerWidth,innerHeight)}};
 const geometry=new T.PlaneGeometry(2,2,160,110),positions=geometry.attributes.position;
 for(let i=0;i<positions.count;i++){const x=positions.getX(i),row=(positions.getY(i)+1)*.5;const distance=6+Math.pow(row,2.7)*1600;positions.setXYZ(i,x*distance*2.5,0,4-distance)}
 geometry.computeBoundingSphere();
 const material=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,depthTest:false,toneMapped:false,side:T.DoubleSide,vertexShader:`
 uniform float time;uniform vec4 impulses[12];uniform mat4 oceanVP;varying vec3 world;varying vec3 nrm;
 void wave(inout vec3 p,inout vec2 slope,vec2 direction,float wavelength,float amplitude,float speed){float k=6.2831853/wavelength;float phase=dot(direction,p.xz)*k-time*speed;float c=cos(phase),s=sin(phase);p.y+=amplitude*s;slope+=direction*k*amplitude*c;}
 
 void seaWave(inout float height,inout vec2 slope,vec2 p,vec2 dir,float length,float amplitude,float rate){float k=6.2831853/length;float phase=dot(p,dir)*k-time*rate;height+=amplitude*(sin(phase)+.16*sin(phase*2.));slope+=dir*k*amplitude*(cos(phase)+.32*cos(phase*2.));}
 void seaSurface(vec2 p,out float height,out vec2 slope){height=0.;slope=vec2(0.);
 seaWave(height,slope,p,normalize(vec2(.12,1.)),13.,.25,1.95);
 seaWave(height,slope,p,normalize(vec2(-.33,1.)),6.5,.10,2.35);
 seaWave(height,slope,p,normalize(vec2(.7,.8)),2.8,.022,3.1);
 vec2 delta=p-vec2(0.,-47.);float d=max(length(delta),.001);float k=.62831853;float phase=d*k-time*2.45;float attenuation=.105/(1.+d*.009);height+=attenuation*sin(phase);slope+=delta/d*k*attenuation*cos(phase);
 }
void main(){vec3 p=position;vec2 slope;float height;seaSurface(p.xz,height,slope);p.y+=height;for(int i=0;i<12;i++){float age=time-impulses[i].z;if(age>0.&&age<6.){vec2 delta=p.xz-impulses[i].xy;float d=length(delta);float front=age*3.2;float x=d-front;float width=1.1;float envelope=exp(-x*x/(width*width))*exp(-age*.28)*impulses[i].w;float k=5.;float h=envelope*sin(x*k);float dh=envelope*(k*cos(x*k)-2.*x/(width*width)*sin(x*k));p.y+=h;}}
 world=p;nrm=normalize(vec3(-slope.x,1.,-slope.y));gl_Position=oceanVP*vec4(p,1.);}`,
 fragmentShader:`uniform float debugWater;uniform vec4 impulses[12];uniform sampler2D image;uniform float aspect,imageAspect,progress,time,alpha;uniform vec2 pointer,resolution;uniform vec3 oceanEye;varying vec3 world;varying vec3 nrm;
 ${openingGradeGLSL}
 
 void seaWave(inout float height,inout vec2 slope,vec2 p,vec2 dir,float length,float amplitude,float rate){float k=6.2831853/length;float phase=dot(p,dir)*k-time*rate;height+=amplitude*(sin(phase)+.16*sin(phase*2.));slope+=dir*k*amplitude*(cos(phase)+.32*cos(phase*2.));}
 void seaSurface(vec2 p,out float height,out vec2 slope){height=0.;slope=vec2(0.);
 seaWave(height,slope,p,normalize(vec2(.12,1.)),13.,.25,1.95);
 seaWave(height,slope,p,normalize(vec2(-.33,1.)),6.5,.10,2.35);
 seaWave(height,slope,p,normalize(vec2(.7,.8)),2.8,.022,3.1);
 vec2 delta=p-vec2(0.,-47.);float d=max(length(delta),.001);float k=.62831853;float phase=d*k-time*2.45;float attenuation=.105/(1.+d*.009);height+=attenuation*sin(phase);slope+=delta/d*k*attenuation*cos(phase);
 }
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
 vec2 seaSlope;float seaHeight;seaSurface(world.xz,seaHeight,seaSlope);
 vec3 N=normalize(vec3(-seaSlope.x-rippleSlope.x,1.,-seaSlope.y-rippleSlope.y));
 vec3 V=normalize(oceanEye-world);float fresnel=.025+.975*pow(1.-max(0.,dot(N,V)),5.);float distanceToEye=length(oceanEye-world);float near=1.-smoothstep(15.,160.,distanceToEye);
 // The illustration is projected onto the geometry; wave normals refract its
 // existing reflection rather than painting extra rings or glitter on top.
 vec2 bend=N.xz*vec2(.085,.042)*(.3+near*.7);vec2 refraction=source+bend;refraction.y=min(refraction.y,.363);
 vec3 original=texture2D(image,clamp(refraction,vec2(.001),vec2(.999))).rgb;
 float horizon=.366;vec2 reflected=vec2(.10+source.x*.1+N.x*.02,horizon+(horizon-source.y)*.8+N.z*.022);reflected.y=clamp(reflected.y,horizon,.98);vec3 reflection=texture2D(image,clamp(reflected,vec2(.001),vec2(.999))).rgb;
 vec3 deep=vec3(.025,.014,.055);vec3 color=mix(original,reflection,.012+fresnel*.025);color=mix(color,deep,.06*(1.-fresnel));
 // Rough-surface sun reflection: broad response rather than added glitter.
 vec3 L=normalize(vec3(-.10,.14,-1.));vec3 H=normalize(V+L);float nh=max(0.,dot(N,H));float a2=.0042;float denom=nh*nh*(a2-1.)+1.;float D=a2/(3.14159265*denom*denom+.00001);
 float reflectedGold=exp(-pow((source.x-.487-N.x*.018)/(.035+near*.125),2.));
 float solar=D/(1.+D*.22)*.014*reflectedGold;
 color+=vec3(1.,.62,.28)*solar;
 float flatFresnel=.025+.975*pow(1.-max(0.,V.y),5.);
 vec3 reflectedSky=mix(vec3(.18,.17,.31),vec3(.8,.43,.21),reflectedGold);
 color+=reflectedSky*clamp(fresnel-flatFresnel,-.12,.16)*.29;
 // Blue-violet sky fill keeps wave troughs from falling to ink black.
 float luminance=dot(color,vec3(.2126,.7152,.0722));float shadowFill=1.-smoothstep(.015,.12,luminance);
 color+=vec3(.009,.010,.021)*shadowFill;
 color*=clamp(1.+(rippleSlope.y+seaSlope.y)*.23,.90,1.10);
 float haze=(1.-exp(-distanceToEye*.004))*.24;
 vec3 horizonLight=texture2D(image,vec2(clamp(source.x,.05,.95),.372)).rgb;
 color=mix(max(color,vec3(0.)),horizonLight*vec3(1.05,.98,.96),haze);
 color=mix(vec3(dot(color,vec3(.2126,.7152,.0722))),color,.96);
 color=gradeOpening(color);
 if(debugWater>.5)color=vec3(.1,.3,.5)+vec3(1.,.4,.1)*abs(crest)*50.;gl_FragColor=vec4(color,mask);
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

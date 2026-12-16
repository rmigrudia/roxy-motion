import {live,response} from '../response.js';
import * as T from '../vendor/three.js';

export function solarSystem(scene,u){
 const system=new T.Group(); scene.add(system);
 if(live){
  const seeds=new Float32Array(420*3);
  for(let i=0;i<420;i++)seeds.set([i*2.4,1.7+3.5*(i%67)/67,(i%29)/29],i*3);
  const dust=new T.BufferGeometry();
  dust.setAttribute('position',new T.BufferAttribute(seeds,3));
  const motes=new T.Points(dust,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`uniform float travel,t;uniform vec3 amber;varying float power;
   void main(){
    float k=position.z,a=position.x+t*(.035+.07*k);
    vec3 p=vec3(cos(a),.68*sin(a),.28*sin(a*3.))*position.y;
    vec3 d=amber-p;
    float pull=smoothstep(.06,.35,travel)*(1.-smoothstep(.55,.69,travel))*exp(-.09*dot(d,d));
    p+=pull*(.8*d+.22*vec3(-d.y,d.x,0.));
    power=(.15+.57*pull)*(.56+.44*sin(t*1.7+position.x))*(1.-smoothstep(.53,.68,travel));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=2.+4.*k;
   }`,fragmentShader:`varying float power;void main(){vec2 p=gl_PointCoord-.5;gl_FragColor=vec4(1.,.71,.32,power*exp(-19.*dot(p,p)));}`}));
  motes.frustumCulled=false;system.add(motes);
 }
 const sphere=new T.SphereGeometry(1,64,40);
 const bodies=[
 // distance, tilt, inclination, period, phase, radius, atmosphere
 [5.55,.28,.34,24,2.53,.235,0xffba74],
 [4.94,.08,.18,15,.46,.155,0x9ecfff],
 [5.29,.19,.43,19,4.44,.085,0xffdfb0]
 ].map(([r,tilt,incl,period,phase,size,color],i)=>{
  const plane=new T.Group();system.add(plane);
  plane.rotation.order='ZXY';plane.rotation.x=Math.PI/2+incl;
  const pivot=new T.Group();plane.add(pivot);
  const rock=new T.Mesh(sphere,new T.ShaderMaterial({
   uniforms:{tint:{value:new T.Color(color)},awake:u.awake},
   vertexShader:`varying vec3 n,p,w;
    void main(){p=position;n=normalize(mat3(modelMatrix)*normal);
    vec4 world=modelMatrix*vec4(position,1.);w=world.xyz;
    gl_Position=projectionMatrix*viewMatrix*world;}`,
   fragmentShader:`varying vec3 n,p,w;uniform vec3 tint;uniform float awake;
    void main(){
     vec3 N=normalize(n),V=normalize(cameraPosition-w),L=normalize(-w);
     float d=dot(N,L),rim=1.-clamp(dot(N,V),0.,1.);
     float h=p.y+.042*sin(6.*p.x+sin(7.*p.z))+.015*sin(p.x*17.);
     float bands=.65+.18*sin(h*21.)+.12*sin(54.*h+sin(h*16.))+.05*sin(h*131.);
     vec3 c=mix(vec3(.085,.045,.18),tint,bands)*(.25+1.23*smoothstep(-.27,.86,d));
     c+=pow(rim,2.4)*mix(vec3(.48,.46,.95),vec3(1.,.85,.58),smoothstep(-.7,.3,d));
     c+=vec3(1.,.92,.78)*pow(max(dot(N,normalize(L+V)),0.),42.);
     gl_FragColor=vec4(c*mix(vec3(.57,.68,1.),vec3(1.),awake),1.);
    }`
  }));
  pivot.add(rock);rock.position.x=r;rock.scale.setScalar(size);
  rock.rotation.order='ZXY';rock.rotation.x=-Math.PI/2;rock.rotation.z=.34;
  const line=new T.Mesh(new T.TorusGeometry(r,.009,6,512),new T.ShaderMaterial({
    uniforms:{awake:u.awake,base:{value:i===2?0:.43}},transparent:true,depthWrite:false,
    vertexShader:`varying float phase;void main(){phase=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying float phase;uniform float awake,base;
     void main(){float trail=exp(-phase*17.);
     gl_FragColor=vec4(mix(vec3(.64,.72,1.),vec3(1.,.78,.46),awake)+trail*.44,base+.82*trail);}`
  }));
  pivot.add(line);
  return time=>{
   plane.rotation.z=tilt+.055*Math.sin(.17*time+i);
   pivot.rotation.z=phase-time*2*Math.PI/period;
   rock.rotation.y=time*.52;
  };
 });
 return (time,visible)=>{system.visible=visible;if(visible)bodies.forEach(update=>update(time))};
}

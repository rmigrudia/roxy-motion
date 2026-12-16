import {live,response,light,transitions} from '../response.js';
import * as T from '../vendor/three.js';

// The aircraft, chase camera and afterglow sample the same world path.
export function createPaperFlight(scene,camera,canvas){
 const rig=new T.Group(),plane=new T.Group(),airframe=new T.Group();
 plane.add(airframe);rig.add(plane);scene.add(rig);
 const N=[0,.10,-1.65],R=[0,.24,.84],C=[0,-.17,.98];
 const L=[-1.22,0,1.05],F=[-.26,.035,.83],G=[.26,.035,.83],W=[1.22,0,1.05];
 const faces=[
  [N,L,F,[.94,.94,.91]],[N,F,R,[.73,.78,.84]],
  [N,G,W,[1.,.98,.91]],[N,R,G,[.87,.88,.88]],
  [N,R,C,[.57,.64,.74]],[N,C,F,[.68,.73,.80]],[N,G,C,[.82,.84,.84]],
 ];
 const positions=[],colors=[];
 for(const [a,b,c,color] of faces)for(const v of [a,b,c]){positions.push(...v);colors.push(...color);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
 const uniforms={opacity:{value:0},paperTint:{value:new T.Vector3(1,1,1)},skyLight:{value:0},seaBounce:{value:0}};
 const material=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,
  toneMapped:false,side:T.DoubleSide,vertexColors:true,uniforms,
  vertexShader:`varying vec3 shade,n,p;void main(){shade=color;n=normalMatrix*normal;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 shade,n,p;uniform float opacity,skyLight,seaBounce;uniform vec3 paperTint;void main(){
   vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
   float light=max(0.,dot(N,normalize(vec3(-.65,.9,.6))));
   float grain=fract(sin(dot(p.xz,vec2(132.7,319.3)))*43758.54)-.5;
   vec3 paper=shade*(vec3(.68,.56,.67)+light*vec3(.46,.43,.31))+grain*.036;
   float fold=exp(-abs(p.x)*19.);
   float fiber=sin(180.*p.x+6.*p.z+grain*2.)/(1.+fwidth(p.x)*190.);
   paper*=1.-.17*fold+.022*fiber;
   paper+=vec3(.16,.065,.013)*skyLight*(.3+.7*light);
   ${light`
   vec3 sunDir=normalize(mat3(viewMatrix)*vec3(-.46,.58,-.67));
   vec3 upDir=normalize(mat3(viewMatrix)*vec3(0.,1.,0.));
   float skySide=.5+.5*dot(N,upDir);
   float key=smoothstep(-.32,.74,dot(N,sunDir));
   vec3 reflected=mix(vec3(1.,.45,.43),vec3(.14,.57,1.),seaBounce);
   vec3 skylight=mix(vec3(.46,.69,1.),vec3(1.,.79,.58),key);
   float exposed=smoothstep(.1,.54,abs(p.x));
   paper*=mix(vec3(.74,.81,.96),vec3(1.015,.99,.95),key);
   paper*=.88+.12*exposed;
   paper+=.115*mix(reflected,skylight,skySide)*(.42+.58*exposed);
   paper+=seaBounce*vec3(.013,.043,.087)*(1.-light);
   `}
   paper+=vec3(.11,.028,.064)*smoothstep(.25,1.,p.z);
   gl_FragColor=vec4(paper*paperTint,opacity);
   #include <colorspace_fragment>
  }`,
 });
 const mesh=new T.Mesh(geo,material);mesh.frustumCulled=false;mesh.renderOrder=999.2;airframe.add(mesh);
 const edgePoints=[];
 for(const [a,b] of [[N,L],[L,F],[F,R],[R,G],[G,W],[W,N],[N,R],[N,F],[N,G],[R,C]])edgePoints.push(new T.Vector3(...a),new T.Vector3(...b));
 const edgeMaterial=new T.LineBasicMaterial({color:'#8994a6',transparent:true,opacity:0,depthTest:false,depthWrite:false});
 const edges=new T.LineSegments(new T.BufferGeometry().setFromPoints(edgePoints),edgeMaterial);
 edges.frustumCulled=false;edges.renderOrder=999.3;airframe.add(edges);

 const S=T.MathUtils.smoothstep,V=T.Vector3;
 const fade={value:0},clock={value:0};
 const sprayGeo=new T.BufferGeometry();
 const droplets=new T.BufferAttribute(new Float32Array(480*3),3);
 sprayGeo.setAttribute('position',droplets);
 const spray=new T.Points(sprayGeo,new T.PointsMaterial({color:0xbffaff,size:.033,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
 spray.frustumCulled=false;spray.renderOrder=998;scene.add(spray);
 const count=96,strip=new T.PlaneGeometry(1,1,1,count-1);
 const ribbon=new T.Mesh(strip,new T.ShaderMaterial({
  uniforms:{fade,clock},transparent:true,side:T.DoubleSide,depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;uniform float fade,clock;
  void main(){
   float x=2.*v.x-1.,t=1.-v.y;
   float halo=exp(-x*x*5.);
   float core=exp(-x*x*117.);
   float line=exp(-pow(abs(x-.29*sin(12.*t-clock*1.7)),2.)*480.);
   vec3 color=mix(vec3(1.,.045,.37),vec3(1.,.54,.79),core);
   gl_FragColor=vec4(color,(.5*halo+.67*core+.38*line)*fade*smoothstep(0.,.84,v.y));
  }`}));
 ribbon.frustumCulled=false;ribbon.renderOrder=999;scene.add(ribbon);
 const wisps=live?[-1,1].map(sign=>{
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array(32*3),3));
  geo.setAttribute('age',new T.BufferAttribute(Float32Array.from({length:32},(_,i)=>i/31),1));
  const mat=new T.ShaderMaterial({uniforms:{fade,wind:{value:0}},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
   vertexShader:`attribute float age; varying float a;void main(){a=age;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform float fade,wind;varying float a;void main(){gl_FragColor=vec4(.85,.81,1.,fade*wind*(1.-a)*(1.-a));}`});
  const line=new T.Line(geo,mat);line.frustumCulled=false;line.renderOrder=998;scene.add(line);
  return {sign,mat,attr:geo.attributes.position};
 }):[];
 const sparks=new T.BufferGeometry(),num=52;
 sparks.setAttribute('position',new T.BufferAttribute(new Float32Array(num*3),3));
 sparks.setAttribute('life',new T.BufferAttribute(new Float32Array(num),1));
 const stars=new T.Points(sparks,new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,
 uniforms:{fade,px:{value:1}},vertexShader:`attribute float life;varying float k;uniform float px;
 void main(){k=life;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=px*(5.+36.*k);}`,
 fragmentShader:`varying float k;uniform float fade;void main(){
 vec2 d=abs(gl_PointCoord-.5)*2.;float r=length(d);
 float a=exp(-r*4.)+exp(-8.*sqrt(d.x*d.y)-r*.96)+exp(-r*r*72.);
 gl_FragColor=vec4(1.,.48+.48*exp(-7.*r),.85,a*k*fade);}`}));
 stars.frustumCulled=false;stars.renderOrder=999.1;scene.add(stars);
 const still=matchMedia('(prefers-reduced-motion: reduce)');
 const up=new V(0,1,0),m=new T.Matrix4(),quat=new T.Quaternion(),delta=new V();
 const rollAxis=new V(0,0,1),bankRotation=new T.Quaternion();
 const points=Array.from({length:count},()=>new V());
 const fract=x=>x-Math.floor(x);
 return {plane,body:mesh,ribbon,update(p,dt,now,exit=0,motion){
  const t=(p-.415)/.265,quiet=still.matches,amp=quiet?.26:1;
  const narrow=Math.min(1,camera.aspect);
  // A continuous descending S turn, brief flare, then a long pull-out.
  const fall=s=>S(s,.985,1.54);
  const path=(s,v)=>{v.set(amp*narrow*(4.6*Math.cos(7.6*s+.18)+1.1*Math.sin(12*s)),
   amp*(1.4*Math.sin(8*s-.7)-8.2*S(s,.39,.83)+2.5*S(s,.78,1.04))-36*fall(s),-54*s);
   const glide=S(s,1.54,1.94);
   v.x=T.MathUtils.lerp(v.x,narrow*(2.8+1.4*Math.sin((s-1.76)*4.)),S(s,1.53,2.04));
   v.y=T.MathUtils.lerp(v.y,-46.52+1.04*S(s,2.18,2.47),glide);
   return v;
  };
  function pose(s,v,q){
   path(s,v);const f=path(s+.001,delta);
   m.lookAt(v,f,up);q.setFromRotationMatrix(m);
   q.multiply(bankRotation.setFromAxisAngle(rollAxis,amp*((.49*Math.cos(7.6*s+.18)+.19*Math.sin(12*s))*(1-S(s,1.6,1.87))+.59*S(s,1.82,2.03)-.97*S(s,2.16,2.39))));
  }
  pose(t,plane.position,plane.quaternion);
  const size=.78*Math.min(1,.51+camera.aspect*.56);plane.scale.setScalar(size);
  const enter=1-S(t,0,.27),dive=S(t,.38,.75);
  const plunge=S(t,.96,1.24)*(1-S(t,1.44,1.69));
  const swing=S(t,.01,.3)*(1-S(t,1.59,1.97));
  const follow=.148+.056*enter-.089*plunge+.014*motion.rush*swing;
  const lead=.012*motion.drift*swing;
  path(t-follow,camera.position);
  camera.position.z-=2.55*plunge;
  camera.position.y+=3.2+.32*plunge+amp*.76*Math.sin(6*t+.1);
  camera.position.x-=amp*narrow*(3.8*enter+1.4*Math.sin(t*6.7));
  const aim=path(t+.032-.021*plunge+lead,new V());
  const bank=motion.direction?.chase(camera,aim,t,narrow)??0;
  // Keep the camera above the wing plane through the pitch break.
  const dorsal=new V(0,1,0).applyQuaternion(plane.quaternion);
  const clearance=delta.subVectors(camera.position,plane.position).dot(dorsal);
  const lift=2.55-clearance;
  camera.position.addScaledVector(dorsal,.5*(lift+Math.hypot(lift,.38))*S(t,.89,1.02));
  aim.y+=(.46-.82*amp*Math.sin(t*7.6))*(1-plunge);
  aim.x+=narrow*amp*(Math.sin(t*7.6)*.68-2.4*enter);
  const skim=S(t,1.62,2.04),split=S(t,2.13,2.5);
  camera.position.lerp(new V(plane.position.x+1.55*narrow, -45.68-.98*split,plane.position.z+6.65),skim);
  aim.lerp(new V(plane.position.x-.25*narrow,-46.12-.84*split,plane.position.z),skim);
  camera.position.x+=.34*narrow*motion.drift*swing*Math.cos(t*7.6);
  camera.position.y+=.34*motion.rush*swing*(1-plunge);
  camera.lookAt(aim);
  const roll=bank+amp*(1-skim)*(.095*Math.cos(7.6*(t-.05))-.14*plunge);
  const breach=S(p,.401,.467);
  camera.rotateZ(T.MathUtils.lerp(still.matches?0:.055*Math.sin((.868+(p-.401)/.41)*8),roll,breach));
  motion.frame(camera,T.MathUtils.lerp(.48,1-.6*skim,breach));
  camera.updateMatrixWorld();
  uniforms.seaBounce.value=S(t,1.16,1.64);
  uniforms.skyLight.value=1-S(t,.96,1.45);
  uniforms.opacity.value=(transitions?S(p,.403,.433):S(p,.411,.444))*(1-S(exit,0,.035));fade.value=S(p,.411,.444)*(1-S(exit,0,.145));
  clock.value=now*.001;edgeMaterial.opacity=uniforms.opacity.value*.48;
  const contact=S(t,1.925,2.01)*(1-S(t,2.18,2.35));
  spray.material.color.setRGB(.6+contact*.4,.88-contact*.4,1.);
  spray.visible=contact>0;spray.material.opacity=contact*(.78+.22*motion.rush);
  if(spray.visible){
   const anchor=new V();
   for(let i=0;i<480;i++){
    const a=fract(i*.61803399+now*.0013),r=fract(i*.317);
    pose(t-a*.105,anchor,quat);
    anchor.add(delta.set(-1.22,0,1.05).multiplyScalar(size).applyQuaternion(quat));
    droplets.setXYZ(i,anchor.x+Math.sin(i*13.)*a*(.29+r*.63),-46.99+Math.sin(a*Math.PI)*r*r*.49,anchor.z);
   }
   droplets.needsUpdate=true;
  }
  const buf=strip.attributes.position,side=new V(),prev=new V(1,0,0);
  for(let i=0;i<count;i++){
   const a=i/(count-1),s=t-a*.146;
   pose(s,points[i],quat);
   if(i<32)for(const {sign,mat,attr} of wisps){
    const age=i/31;
    delta.set(sign*(1.18+.26*age)*size,.09*age*Math.sin(7*age+now*.002),1.02*size).applyQuaternion(quat).add(points[i]);
    attr.setXYZ(i,delta.x,delta.y,delta.z);
    if(i===31){attr.needsUpdate=true;mat.uniforms.wind.value=(.21+.54*S(t,.88,1.18))*(1-S(t,1.35,1.67))}
   }
   points[i].add(delta.set(0,-.105*size,.91*size).applyQuaternion(quat));
  }
  for(let i=0;i<count;i++){
   const a=i/(count-1),v=points[i];
   side.subVectors(points[Math.min(count-1,i+1)],points[Math.max(0,i-1)]).cross(delta.subVectors(camera.position,v)).normalize();
   if(side.dot(prev)<0)side.negate();prev.copy(side);side.multiplyScalar(.23+.16*a);
   buf.setXYZ(i*2,v.x-side.x,v.y-side.y,v.z-side.z);
   buf.setXYZ(i*2+1,v.x+side.x,v.y+side.y,v.z+side.z);
  }
  buf.needsUpdate=true;
  const {position,life}=sparks.attributes;
  for(let i=0;i<num;i++){
   const a=fract(i*.61803399+t/.146),k=a*(count-1),j=Math.floor(k),r=.079+a*.56;
   delta.lerpVectors(points[j],points[j+1],k-j);
   if(live)delta.x+=a*a*.45*Math.sin(now*.0016+i);
   position.setXYZ(i,delta.x+r*Math.sin(i*72.),delta.y+r*Math.cos(i*31.),delta.z);
   const pulse=.5+.5*Math.cos(i*37+now*.0025);
   life.setX(i,S(a,0,.16)*(1-S(a,.48,.97))*(.16+.84*pulse));
  }
  position.needsUpdate=life.needsUpdate=true;
  stars.material.uniforms.px.value=Math.min(canvas.height,1080)/720;
  const ndc=plane.position.clone().project(camera);
  canvas.dataset.paperPlane=JSON.stringify({x:ndc.x,y:ndc.y,p});
  return {x:camera.position.x*.56,y:camera.position.y*.31,roll,pitch:amp*(-.042-.075*Math.sin(dive*Math.PI)),dive,fov:amp*(6*Math.sin(dive*Math.PI)-2+12*plunge+7*Math.sin(skim*Math.PI)+motion.rush*(9*(1-S(t,0,.3))+4*swing+3*plunge))};
 }};
}


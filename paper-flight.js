import * as T from './vendor/three.js';

// A small folded mesh, not a screen-aligned icon. Course, bank and the
// delayed virtual tracking camera are deliberately separate signals.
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
 const uniforms={opacity:{value:0}};
 const material=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,
  toneMapped:false,side:T.DoubleSide,vertexColors:true,uniforms,
  vertexShader:`varying vec3 shade,n,p;void main(){shade=color;n=normalMatrix*normal;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 shade,n,p;uniform float opacity;void main(){
   vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
   float light=max(0.,dot(N,normalize(vec3(-.65,.9,.6))));
   float grain=fract(sin(dot(p.xz,vec2(132.7,319.3)))*43758.54)-.5;
   vec3 paper=shade*(vec3(.76,.81,.91)+light*vec3(.25,.20,.12))+grain*.003;
   gl_FragColor=vec4(paper,opacity);
   #include <colorspace_fragment>
  }`,
 });
 const mesh=new T.Mesh(geo,material);mesh.frustumCulled=false;mesh.renderOrder=999.2;airframe.add(mesh);
 const edgePoints=[];
 for(const [a,b] of [[N,L],[L,F],[F,R],[R,G],[G,W],[W,N],[N,R],[N,F],[N,G],[R,C]])edgePoints.push(new T.Vector3(...a),new T.Vector3(...b));
 const edgeMaterial=new T.LineBasicMaterial({color:'#8994a6',transparent:true,opacity:0,depthTest:false,depthWrite:false});
 const edges=new T.LineSegments(new T.BufferGeometry().setFromPoints(edgePoints),edgeMaterial);
 edges.frustumCulled=false;edges.renderOrder=999.3;airframe.add(edges);
 // Camera-facing ribbon rebuilt from the real tail's recent positions.
 const count=100,trailGeo=new T.BufferGeometry();
 const trailPositions=new Float32Array(count*6),ages=new Float32Array(count*2),sides=new Float32Array(count*2),indices=[];
 for(let i=0;i<count;i++){sides[i*2]=-1;sides[i*2+1]=1;if(i<count-1){const j=i*2;indices.push(j,j+1,j+2,j+1,j+3,j+2);}}
 trailGeo.setAttribute('position',new T.BufferAttribute(trailPositions,3));
 trailGeo.setAttribute('aAge',new T.BufferAttribute(ages,1));
 trailGeo.setAttribute('aSide',new T.BufferAttribute(sides,1));trailGeo.setIndex(indices);
 const trailU={opacity:{value:0}};
 const trail=new T.Mesh(trailGeo,new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,
  side:T.DoubleSide,toneMapped:false,uniforms:trailU,
  vertexShader:`attribute float aAge,aSide;varying float age,side;void main(){age=aAge;side=aSide;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying float age,side;uniform float opacity;void main(){
   float core=exp(-side*side*16.),glow=exp(-side*side*3.5);
   float life=pow(max(0.,1.-age),1.45);
   vec3 blue=mix(vec3(.22,.57,.94),vec3(.72,.90,1.),core);
   gl_FragColor=vec4(blue,(core*.78+glow*.17)*life*opacity);
   #include <colorspace_fragment>
  }`,
 }));trail.frustumCulled=false;trail.renderOrder=999.1;rig.add(trail);
 const view={x:0,y:0,roll:0,pitch:0,dive:0,fov:0};
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const {smoothstep:S,damp,clamp}=T.MathUtils;
 // Integrate a constant-speed flight with a short flare before the dive.
 const angle=t=>.13*S(t,.51,.54)-1.38*S(t,.542,.594);
 const route=[new T.Vector3()];
 for(let i=0;i<600;i++){
  const a=angle(.3005+i*.001);
  route.push(route[i].clone().add(new T.Vector3(0,.16*Math.sin(a),-.16*Math.cos(a))));
 }
 function at(t){
  const k=clamp((t-.3)*1000,0,599),i=Math.floor(k);
  return route[i].clone().lerp(route[i+1],k-i);
 }
 const lens=new T.Quaternion(),inv=new T.Quaternion();
 const glow=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
  transparent:true,depthWrite:false,depthTest:false,uniforms:{power:{value:0}},
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;uniform float power;void main(){vec2 d=v-.5;float r=length(d);
   gl_FragColor=vec4(mix(vec3(.45,.76,1.),vec3(1.),exp(-r*36.)),power*(exp(-r*11.)+.85*exp(-r*65.)));
  }`
 }));
 glow.renderOrder=1001;rig.add(glow);
 let tracked=null,previous=0;
 return {update(p,dt,now,raw){
  rig.visible=!raw&&p>.38&&p<.827;
  if(!rig.visible){
   tracked=null;Object.keys(view).forEach(k=>view[k]=0);
   canvas.dataset.paperPlane=JSON.stringify({visible:false});return view;
  }
  const still=reduced.matches;
  if(tracked===null||still||Math.abs(p-previous)>.055)tracked=p;
  tracked=damp(tracked,p,5,dt);previous=p;
  const lag=clamp(p-tracked,-.015,.015);
  const t=p-lag,orbit=S(t,.445,.535),drop=S(t,.562,.624);
  const exit=S(p,.666,.743),clear=1-S(p,.69,.783);
  const bank=still?0:(-.33*Math.sin(orbit*Math.PI)+.26*Math.sin(drop*Math.PI));
  view.roll=still?0:bank*.23+lag*1.4*clear;
  view.x=still?0:-1.55*orbit*clear;
  view.y=still?0:drop*clear*2;
  view.pitch=still?0:-.105*drop*clear;
  view.dive=still?0:drop*clear;
  view.fov=still?0:(-3*orbit+15*drop)*clear;
  rig.position.copy(camera.position);rig.quaternion.copy(camera.quaternion);rig.rotateZ(-view.roll);
  // Camera orbits from a port-side view to a raised trailing position.
  const pitch=-.47-.06*orbit-1.20*drop;
  lens.setFromEuler(new T.Euler(pitch,-1.17*(1-orbit),0,'YXZ'));
  inv.copy(lens).invert();
  airframe.rotation.set(angle(p),0,bank,'XYZ');
  plane.quaternion.copy(inv);
  const dist=12-5.7*orbit+2*drop+12*exit;
  const h=dist*Math.tan(camera.fov*Math.PI/360);
  const x=(1.32-1.05*S(p,.418,.48)-.33*orbit+.06*drop-lag*4)*camera.aspect;
  const y=.23-.26*S(p,.43,.51)+.13*S(p,.51,.54)
   -(still?.17:1.16)*S(p,.545,.592)+(still?.18:1.23)*drop-.21*exit;
  const focus=new T.Vector3(x*h,y*h,-dist);
  plane.position.copy(focus);
  plane.scale.setScalar(.76*Math.min(1,Math.max(.58,camera.aspect*1.32)));
  const fade=S(p,.414,.446)*(1-S(p,.683,.734));
  uniforms.opacity.value=fade;edgeMaterial.opacity=fade*.45;
  // Reproject earlier tail points through today's lens so reversing is deterministic.
  const center=at(p),tail=new T.Vector3(0,0,.94),dir=new T.Vector3();
  let n=0,prevX=1,prevY=0;
  for(let i=0;i<count;i++){
   const age=i/(count-1),u=p-age*.057;
   const q=tail.clone().multiplyScalar(plane.scale.x).applyAxisAngle(new T.Vector3(1,0,0),angle(u))
    .add(at(u)).sub(center).applyQuaternion(inv).add(focus);
   if(q.z>-.45)break;
   dir.set(0,Math.sin(angle(u)),-Math.cos(angle(u))).applyQuaternion(inv);
   // Project the tangent before constructing a continuous ribbon normal.
   const tx=dir.x-dir.z*q.x/q.z,ty=dir.y-dir.z*q.y/q.z;
   const len=Math.hypot(tx,ty);
   if(len>.01){
    const side=(-ty*prevX+tx*prevY)<0?-1:1;
    prevX=-side*ty/len;prevY=side*tx/len;
   }
   const w=.105;
   for(let side=0;side<2;side++){
    const j=i*6+side*3,k=side?w:-w;
    trailPositions[j]=q.x+prevX*k;trailPositions[j+1]=q.y+prevY*k;trailPositions[j+2]=q.z;
    ages[i*2+side]=age;
   }
   n++;
  }
  trail.visible=!still&&fade>0;trailU.opacity.value=fade*.87;
  trailGeo.setDrawRange(0,Math.max(0,n-1)*6);
  trailGeo.attributes.position.needsUpdate=trailGeo.attributes.aAge.needsUpdate=true;
  const spark=S(p,.697,.743)*(1-S(p,.777,.82));
  glow.position.set(0,(.14+.39*S(p,.697,.738)-.30*S(p,.738,.8))*6.25,-12);
  glow.scale.setScalar(3.0);glow.material.uniforms.power.value=spark;
  canvas.dataset.paperPlane=JSON.stringify({visible:fade>.001,opacity:fade,orbit,drop,lag,roll:view.roll,fov:camera.fov,x:x/camera.aspect,y,spark});
  return view;
 }};
}

import * as T from '../vendor/three.js';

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
 const history=[];let lastTrail=-1;
 const view={x:0,y:0,roll:0,pitch:0,pov:0,dive:0};
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let clock=0,active=false;
 const smooth=T.MathUtils.smoothstep;
 return {update(p,dt,now,raw){
  const approach=T.MathUtils.clamp((p-.418)/.142,0,1);
  const turn=smooth(approach,0,1);
  const fall=Math.max(0,(p-.56)/.142);
  const dive=.68*fall+.58*fall*fall;
  rig.visible=!raw&&p>.374&&p<.75;
  if(!rig.visible){
   active=false;history.length=0;view.roll=0;
   canvas.dataset.paperPlane=JSON.stringify({visible:false});return view;
  }
  if(!active){clock=0;lastTrail=-1;active=true;}
  clock+=dt;
  const fade=smooth(p,.374,.411)*(1-smooth(p,.711,.75));
  const z=-11;
  const halfH=-z*Math.tan(T.MathUtils.degToRad(camera.fov*.5));
  const remaining=1-approach;
  const span=.48*camera.aspect;
  // The curved entry joins the vertical descent with the same downward speed.
  const point=new T.Vector3(span*remaining*remaining*halfH,
   (.20-.34*approach*approach-dive)*halfH,z);
  const heading=Math.atan2(-(.68*approach+1.16*fall),-2*span*remaining);
  view.roll=reduced.matches?0:fade*(Math.sin(clock*1.6)*.018+Math.sin(approach*Math.PI)*.026);
  rig.position.copy(camera.position);rig.quaternion.copy(camera.quaternion);rig.rotateZ(-view.roll);
  plane.position.copy(point);
  plane.scale.setScalar(camera.aspect<1?.52:.72);
  airframe.rotation.set(.66+.21*turn,.16*(1-turn),-.22*(1-turn),'YXZ');
  const nose=new T.Vector3(0,0,-1).applyQuaternion(airframe.quaternion);
  plane.rotation.z=heading-Math.atan2(nose.y,nose.x);
  mesh.renderOrder=999.2;
  edges.renderOrder=999.3;
  const tail=new T.Vector3(0,0,.94).applyQuaternion(airframe.quaternion)
   .applyQuaternion(plane.quaternion).multiplyScalar(plane.scale.x).add(point);
  if(reduced.matches||p<.418||(history.length&&history[0].p.distanceToSquared(tail)>4))history.length=0;
  if(!reduced.matches&&p>=.418&&clock-lastTrail>=1/45){
   history.unshift({p:tail,t:clock});lastTrail=clock;
  }
  while(history.length&&(clock-history.at(-1).t>2.15||history.length>count))history.pop();
  trail.visible=history.length>1;
  trailU.opacity.value=fade;
  for(let i=0;i<history.length;i++){
   const h=history[i],a=history[Math.max(0,i-1)].p,b=history[Math.min(history.length-1,i+1)].p;
   const tangent=a.clone().sub(b);const len=Math.max(.001,Math.hypot(tangent.x,tangent.y));
   const age=(clock-h.t)/2.15,width=.15+age*.05;
   const dx=-tangent.y/len*width,dy=tangent.x/len*width;
   for(let side=0;side<2;side++){
    const sign=side?1:-1,j=i*6+side*3;
    trailPositions[j]=h.p.x-view.x+dx*sign;trailPositions[j+1]=h.p.y-view.y+dy*sign;trailPositions[j+2]=h.p.z;
    ages[i*2+side]=age;
   }
  }
  trailGeo.setDrawRange(0,Math.max(0,history.length-1)*6);
  trailGeo.attributes.position.needsUpdate=trailGeo.attributes.aAge.needsUpdate=true;
  uniforms.opacity.value=fade;edgeMaterial.opacity=fade*.42;
  canvas.dataset.paperPlane=JSON.stringify({visible:fade>.001,opacity:fade,dive,
   noseY:nose.applyQuaternion(plane.quaternion).y,position:plane.position.toArray()});
  return view;
 }};
}


import * as T from './vendor/three.js';

// A small folded mesh, not a screen-aligned icon. Course, bank and the
// delayed virtual tracking camera are deliberately separate signals.
export function createPaperFlight(scene,camera,canvas){
 const rig=new T.Group(),plane=new T.Group();rig.add(plane);scene.add(rig);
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
 const mesh=new T.Mesh(geo,material);mesh.frustumCulled=false;mesh.renderOrder=999.2;plane.add(mesh);
 const edgePoints=[];
 for(const [a,b] of [[N,L],[L,F],[F,R],[R,G],[G,W],[W,N],[N,R],[N,F],[N,G],[R,C]])edgePoints.push(new T.Vector3(...a),new T.Vector3(...b));
 const edgeMaterial=new T.LineBasicMaterial({color:'#8994a6',transparent:true,opacity:0,depthTest:false,depthWrite:false});
 const edges=new T.LineSegments(new T.BufferGeometry().setFromPoints(edgePoints),edgeMaterial);
 edges.frustumCulled=false;edges.renderOrder=999.3;plane.add(edges);
 const follow=new T.Vector2(),target=new T.Vector2(),view={x:0,y:0,roll:0};
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let clock=0,active=false,roll=0;
 const route=t=>new T.Vector3(
  Math.sin(t*.48)*4.60+Math.sin(t*.91+1.1)*.70+Math.sin(t*.19)*.80,
  .68+Math.sin(t*.61+.3)*.45+Math.sin(t*1.07)*.14,
  -10+Math.sin(t*.29)*.60,
 );
 return {update(p,dt,now,raw){
  const fade=raw?0:T.MathUtils.smoothstep(p,.385,.425)*(1-T.MathUtils.smoothstep(p,.64,.705));
  rig.visible=fade>.001;
  if(!rig.visible){active=false;follow.set(0,0);view.x=view.y=view.roll=0;canvas.dataset.paperPlane=JSON.stringify({visible:false,opacity:0});return view;}
  if(!active){clock=0;follow.set(0,0);roll=0;active=true;}
  if(!reduced.matches)clock+=dt;
  const routeTime=reduced.matches?0:clock+(p-.425)*2.5;
  const point=route(routeTime),next=route(routeTime+.04),velocity=next.clone().sub(point).multiplyScalar(25);
  const phone=camera.aspect<1;
  target.set(point.x*(phone?.70:.40),(point.y-.68)*.48);
  if(reduced.matches)follow.copy(target);
  else follow.lerp(target,1-Math.exp(-dt*(phone?1.9:1.10)));
  // Bank aggressively into the turn, with a soft limit (~68 degrees) rather
  // than sticking to a hard clamp through the middle of each wide sweep.
  const bank=1.18*Math.tanh(-velocity.x*.72);
  roll=reduced.matches?0:T.MathUtils.damp(roll,bank,4.2,dt);
  view.x=follow.x*fade;view.y=follow.y*fade;
  view.roll=reduced.matches?0:T.MathUtils.clamp(-roll*.018,-.018,.018)*fade;
  rig.position.copy(camera.position);rig.quaternion.copy(camera.quaternion);rig.rotateZ(-view.roll);
  plane.position.set(point.x-view.x,point.y-view.y,point.z);
  const halfH=-point.z*Math.tan(T.MathUtils.degToRad(camera.fov*.5));
  const edge=halfH*camera.aspect*(phone?.52:.70);
  // Ease before reaching the edge instead of clipping a wing or snapping
  // position. Narrow screens use a closer chase camera and a smaller sweep.
  plane.position.x=edge*Math.tanh(plane.position.x*(phone?.72:1)/edge);
  plane.scale.setScalar(phone?.76:1);
  plane.rotation.set(.57+velocity.y*.35+Math.sin(routeTime*.8)*.05,
    .68*Math.tanh(-velocity.x*.48),roll,'YXZ');
  uniforms.opacity.value=fade;edgeMaterial.opacity=fade*.42;
  canvas.dataset.paperPlane=JSON.stringify({visible:true,opacity:+fade.toFixed(3),
   position:plane.position.toArray().map(v=>+v.toFixed(3)),bank:+roll.toFixed(3),
   follow:[+view.x.toFixed(3),+view.y.toFixed(3)],cameraRoll:+view.roll.toFixed(4),
   focusNdc:[+(plane.position.x/(halfH*camera.aspect)).toFixed(3),+(plane.position.y/halfH).toFixed(3)]});
  return view;
 }};
}

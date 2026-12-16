import {live,response,light} from './response.js';
import * as T from './vendor/three.js';

// The rear wall is rendered first. Glass samples it at the projected exit of
// the transmitted ray, so the cost is independent of the number of panels.
export function buildHall(rear,front,u){
 let seed=421;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const panels=[],beds=[],obj=new T.Object3D();
 function place(list,a,r,x,z,w,h,d,twist=0){
  obj.position.set(Math.cos(a)*x-Math.sin(a)*r,Math.sin(a)*x+Math.cos(a)*r,-z);
  obj.rotation.set(twist,twist*.4,a,'ZXY');obj.scale.set(w,h,d);
  obj.updateMatrix();list.push(obj.matrix.clone());
 }
 for(let i=0;i<48;i++){
  const z=i*2.3,spin=.27*Math.sin(i*.18)+.12;
  for(let k=0;k<4;k++){
   const a=k*Math.PI/2+spin;
   let x=-4.6;
   while(x<4.59){
    const w=Math.min(4.6-x,.68+rand()*2.65),h=.45+rand()*1.65;
    place(beds,a,5.75,x+w/2,z,w-.024,.33,2.27);
    if(w>.2&&rand()>.075)place(panels,a,5.23-h*.5,x+w/2,z,w-.072,h,2.2,(rand()-.5)*.15);
    x+=w;
   }
   if(i%5===0)place(panels,a,3.42,0,z,6.94,.13,.27);
  }
 }
 if(live)for(let i=0;i<38;i++){
  // Separate prisms stay outside the clear flight corridor.
  place(panels,i*2.4,3.28+.5*rand(),rand()-.5,5+i*2.56,.19+.32*rand(),.35+.62*rand(),.32,rand());
 }
 const vertexShader=`uniform float time;
 varying mat3 toLocal;varying vec3 world,n,local;varying vec2 st;varying float id;
 void main(){
  mat4 model=instanceMatrix;
  ${response`if(length(model[2].xyz)<.4 && length(model[0].xyz)<1.){
    float a=time*.42+model[3].z;
    mat2 turn=mat2(cos(a),sin(a),-sin(a),cos(a));
    model[0].xy=turn*model[0].xy;model[1].xy=turn*model[1].xy;model[2].xy=turn*model[2].xy;
    model[3].xy+=.13*vec2(sin(a),cos(a));
  }`}
  world=(model*vec4(position,1.)).xyz;
  toLocal=inverse(mat3(model));local=position;st=uv;n=normalize(mat3(model)*normal);
  id=fract(sin(dot(instanceMatrix[3].xyz,vec3(3.17,7.91,1.37)))*2134.37);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`;
 const common=`
 varying mat3 toLocal;varying vec3 world,n,local;varying vec2 st;varying float id;
 uniform float time;
 float border(){
  vec2 edge=min(st,1.-st)/max(fwidth(st),vec2(.00001));
  return min(edge.x,edge.y);
 }
 vec3 amber=vec3(1.,.65,.32),ice=vec3(.56,.67,1.);
 `;
 function batch(group,list,shader){
  const mat=new T.ShaderMaterial({vertexShader,fragmentShader:common+shader,uniforms:u,toneMapped:false});
  const box=new T.InstancedMesh(new T.BoxGeometry(),mat,list.length);
  list.forEach((m,i)=>box.setMatrixAt(i,m));box.frustumCulled=false;group.add(box);
 }
 batch(rear,beds,`
 void main(){
  float g=border(),p=.5+.5*cos(world.z*.43+time*.2);
  vec3 base=mix(vec3(.035,.025,.11),vec3(.31,.27,.58),id*id);
  base+=amber*step(.77,id)*(.14+.65*p)*smoothstep(.18,.9,st.y);
  base+=mix(ice,amber,step(.61,id))*exp(-g*.6)*(.21+p*.42);
  gl_FragColor=vec4(base,1.);
 }`);
 batch(front,panels,`
 uniform sampler2D back;uniform vec2 resolution;
 uniform mat4 vp;
 vec3 env(vec3 r){
  float a=atan(r.y,r.x),z=r.z;
  float strip=pow(abs(sin(a*3.+z*3.)),36.);
  float band=pow(abs(cos(z*8.+a)),22.);
  return vec3(.065,.045,.17)+ice*(strip*.72+.12)+amber*(band*.8+pow(max(0.,-z),6.));
 }
 void main(){
  vec3 I=normalize(world-cameraPosition);
  vec3 ray=refract(I,n,.68);
  vec3 rd=toLocal*ray;
  vec3 dist=(.5-sign(rd)*local)/max(abs(rd),vec3(.00001));
  float path=max(.001,min(dist.x,min(dist.y,dist.z)));
  vec4 clip=vp*vec4(world+ray*path,1.);
  vec2 coord=gl_FragCoord.xy/resolution;
  vec2 delta=clamp(.5*clip.xy/max(.01,clip.w)+.5-coord,vec2(-.24),vec2(.24));
  ${response`
  float distanceZ=cameraPosition.z-world.z;
  float pulse=exp(-abs(distanceZ-4.+id*2.)*.41);
  delta*=1.+.19*pulse;
  `}
  ${light`
  // Narrow dispersion on flat faces. The near bevel catches the wider spectrum.
  float lip=exp(-border()*.31);
  float angleFalloff=1.-clamp(abs(dot(n,I)),0.,1.);
  vec2 prismOffset=delta*(.009+.045*lip+.033*angleFalloff*angleFalloff);
  `}
  vec2 dst=coord+delta;
  vec2 splitOffset=delta*.047;
  ${light`splitOffset=prismOffset;`}
  vec3 transmitted=vec3(texture2D(back,dst+splitOffset).r,texture2D(back,dst).g,texture2D(back,dst-splitOffset).b);
  if(id>.83)transmitted=mix(transmitted,texture2D(back,dst+.008).rgb,.48);
  float edge=border(),grazing=1.-abs(dot(n,I));
  float fres=.16+.67*pow(grazing,3.);
  vec3 r=reflect(I,n);
  vec3 tint=mix(vec3(.29,.34,.053),vec3(.036,.25,.38),smoothstep(.61,.74,id));
  ${light`
  float thickness=1.-exp(-min(path,5.)*.94);
  tint=mix(tint*.62,vec3(.31,.12,.032),.48*thickness);
  fres=.078+.79*pow(angleFalloff,3.)+.09*lip;
  `}
  vec3 color=mix(transmitted*exp(-tint*path),env(r),fres);
  float caustic=pow(max(0.,cos(dot(world,vec3(.5,.65,.78))+id*12.+time*.23)),12.);
  vec3 light=mix(ice,amber,smoothstep(.42,.76,id));
  color+=light*(.13*caustic+exp(-edge*.23)*.14+exp(-edge*1.65)*(.38+caustic*.68));
  ${response`
  float deep=smoothstep(54.,99.,-world.z);
  vec3 beam=mix(light,vec3(.12,.78,1.),deep);
  color+=beam*(.05+.76*exp(-edge*2.7))*pulse;
  color=mix(color,color*vec3(.52,.94,1.14)+beam*.12,deep*.68);
  `}
  ${light`
  float glint=exp(-abs(r.y+.32*r.x-.18)*28.);
  color+=vec3(.49,.82,1.)*glint*(.08+.48*lip+.26*thickness);
  vec3 over=max(color-.76,0.);
  color-=over-over/(1.+over*4.);
  `}
  float fog=smoothstep(12.,72.,length(world-cameraPosition));
  gl_FragColor=vec4(mix(color,vec3(.73,.39,.36),fog*.75),1.);
 }`);
 return panels.length;
}

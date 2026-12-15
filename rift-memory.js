import * as T from './vendor/three.js';

export function createMemories(scene,u,shared=null){
 const root=new T.Group();scene.add(root);
 const loader=new T.TextureLoader();
 const art=shared??['reliquary-calm-water','orbit-cloud-sea','cloud-sea-reference'].map(f=>loader.load(new URL('./assets/'+f+'.png',import.meta.url).href));
 const sheet=new T.PlaneGeometry(1,1);
 const cards=[];
 // Leave a clear central corridor. A narrow portrait crop moves the cards inward.
 const layout=[
  [-4,1.3,119,0,4.2],[5,-1.6,123,1,5],[-6,-3.4,129,2,3.6],
  [3,2.6,132,0,3.2],[-4.2,.1,137,1,5.1],[4,-1,142,2,4.7],
  [-3.8,-2.2,149,0,4.4],[4.9,1.4,154,1,5.3],[-3.6,1.1,159,2,4.5]
 ];
 layout.forEach(([x,y,z,i,w],k)=>{
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,
   uniforms:{art:{value:art[i]},fade:{value:0},time:u.time,seed:{value:k}},
   vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 v;uniform sampler2D art;uniform float fade,time,seed;
    void main(){
     vec2 b=abs(v-.5)*vec2(1.,.61)-vec2(.475,.28);
     float d=.025-length(max(b,0.))-min(max(b.x,b.y),0.);
     if(d<0.)discard;
     vec2 uv=(v-.5)*(.95-.24*mod(seed,3.))+.5;
     vec3 c=texture2D(art,uv).rgb;
     float shine=pow(max(0.,cos(v.x*3.+v.y+seed*5.+time*.27)),18.);
     c=mix(vec3(.18,.13,.32),c,.85)+vec3(.56,.64,1.)*(shine*.32+.06);
     c+=vec3(1.,.73,.47)*exp(-d*135.)+vec3(.3,.4,.7)*exp(-abs(d-.016)*430.);
     gl_FragColor=vec4(c,fade*.94);
    }`});
  const card=new T.Mesh(sheet,mat);card.scale.set(w,w*.61,1);
  root.add(card);cards.push({card,x,y,z,k});
 });
 let seed=142;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const points=[],o=new T.Object3D();
 const crystal=new T.InstancedMesh(new T.PlaneGeometry(1,1,14,26),new T.ShaderMaterial({
  uniforms:u,side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false,
  vertexShader:`uniform float time;varying vec2 v;varying vec3 eye;varying float seed;
  void main(){
   v=uv;seed=instanceMatrix[3].z;
   float a=time*(.31+.14*sin(seed))+seed;
   float y=v.y,x=2.*v.x-1.;
   float w=pow(max(.0001,sin(3.14159*y)),.57)*(.29+.39*y);
   float scallop=.035*sin(22.*y+seed)*smoothstep(.4,1.,y);
   vec3 p=vec3(x*w+y*y*.54+scallop,2.*y-1.+.23*x*w,.32*x*x*w+.23*y*y);
   float b=.78*sin(a);p.xz=mat2(cos(b),sin(b),-sin(b),cos(b))*p.xz;
   vec4 pos=instanceMatrix*vec4(p,1.);
   pos.xy+=vec2(sin(a),cos(a*.8))*.21;
   eye=pos.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*pos;
  }`,
  fragmentShader:`varying vec2 v;varying vec3 eye;varying float seed;
   uniform sampler2D back;uniform vec2 resolution;uniform float time,travel;
   void main(){
    float d=length(eye);
    vec3 n=normalize(cross(dFdx(eye),dFdy(eye)));
    float x=v.x,y=v.y,blur=1.-smoothstep(3.,9.,d);
    float edge=min(min(x,1.-x),min(y,1.-y));
    float rim=exp(-edge*26.);
    float mid=x-.47-.12*sin(y*3.);
    float branch=fract(4.*y-1.45*abs(mid)+.1*sin(seed+y*6.));
    float dist=min(abs(mid),min(branch,1.-branch)*.36);
    float vein=1.-smoothstep(.001,.009+fwidth(dist)*.6+blur*.032,dist);
    float shine=pow(max(0.,cos(n.y*6.+n.x*4.+time*.23)),18.);
    vec2 uv=gl_FragCoord.xy/resolution;
    vec2 offset=n.xy*.034;
    vec3 glass=vec3(texture2D(back,uv+offset*1.3).r,texture2D(back,uv+offset).g,texture2D(back,uv+offset*.7).b);
    vec3 gold=vec3(1.,.66,.29),tint=mix(vec3(.52,.39,.94),gold,smoothstep(.12,.91,y));
    vec3 col=glass*.69+tint*(.46+rim*.83)+gold*vein*.89+vec3(.84,.76,1.)*shine*.61;
    float haze=smoothstep(8.,48.,d);
    col=mix(col,vec3(.16,.21,.46)+glass*.36,haze*.5);
    col+=vec3(.21,.67,1.)*rim*(1.-haze)*(.26+.47*shine);
    float opacity=(.39+rim*.47+vein*.26+shine*.22)*smoothstep(76.,107.,travel)*smoothstep(2.,7.,d)*(1.-smoothstep(23.,54.,d));
    gl_FragColor=vec4(col,opacity*smoothstep(0.,.018+.17*blur,edge));
   }`}),88);
 // Fine tapered trails sit behind the photographs.
 const thread=new T.InstancedMesh(new T.PlaneGeometry(1,1,192,1),new T.ShaderMaterial({
  uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  vertexShader:`uniform float time,travel,aspect;varying vec2 v;varying float id;
   void main(){
    v=uv;id=float(gl_InstanceID);
    float a=uv.x*3.65+id*2.36+time*.105+travel*.026;
    float r=.11+.078*id+.055*uv.x+.014*sin(3.*a+id)+(uv.y-.5)*.009;
    vec2 xy=r*vec2(cos(a),.59*sin(a));
    float b=.43+.12*sin(id*2.);
    xy=mat2(cos(b),sin(b),-sin(b),cos(b))*xy;
    gl_Position=vec4(2.*xy/vec2(aspect,1.),0.,1.);
   }`,
  fragmentShader:`varying vec2 v;varying float id;uniform float time,travel;
   void main(){
    float pulse=pow(max(0.,cos(8.*v.x-time*.92+id)),14.);
    float line=exp(-abs(v.y-.5)*12.);
    gl_FragColor=vec4(1.,.57,.24,line*(.28+.64*pulse)*sin(v.x*3.14159)*smoothstep(99.,117.,travel));
   }`}),6);
 thread.frustumCulled=false;thread.renderOrder=-3;crystal.renderOrder=-2;root.add(thread);

 for(let i=0;i<1800;i++){
  const a=rand()*Math.PI*2,r=2.7+rand()*13;
  o.position.set(Math.cos(a)*r,Math.sin(a)*r,-105-rand()*69);
  points.push(...o.position.toArray());
  if(i<crystal.count){
   const s=.21+.43*rand()**2;
   o.scale.set(s,s*(.82+rand()*.36),s);o.rotation.set(rand()-.5,rand()-.5,rand()*6);
   o.updateMatrix();crystal.setMatrixAt(i,o.matrix);
  }
 }
 root.add(crystal);
 const dust=new T.BufferGeometry();dust.setAttribute('position',new T.Float32BufferAttribute(points,3));
 const spark=new T.Points(dust,new T.PointsMaterial({color:0xffdaa4,size:.041,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 root.add(spark);
 return (z,aspect,t)=>{
  root.visible=z>76;if(!root.visible)return;
  const S=T.MathUtils.smoothstep;
  spark.material.opacity=S(z,76,109)*.73;
  crystal.rotation.z=.026*Math.sin(t*.37);
  for(const {card,x,y,z:depth,k} of cards){
   const dist=depth-z;
   card.visible=dist>1&&dist<39;
   if(!card.visible)continue;
   card.position.set(x*Math.min(1,.58+.36*aspect),y+.16*Math.sin(t*.43+k),-depth);
   card.rotation.set(.12*Math.sin(k+t*.36),-.38*Math.sign(x)+.18*Math.sin(k+dist*.08),.21*Math.sin(k*3.7+t*.19));
   card.material.uniforms.fade.value=S(dist,1,4)*(1-S(dist,25,39));
  }
 };
}

import {live,response,light} from '../response.js';
import * as T from '../vendor/three.js';

// Longitudinal sections in metres: station, elevation, radius, beam.
export function whale(uniforms){
 const g=new T.Group(),parts=[];
 const skin=new T.ShaderMaterial({uniforms,side:T.DoubleSide,transparent:true,depthWrite:true,
 vertexShader:`varying vec3 w,n,q;attribute vec3 rest;
 void main(){q=rest;n=normalize(mat3(modelMatrix)*normal);vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`varying vec3 w,n,q;uniform float time,fade;
 float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
 float stars(vec3 p){vec3 k=floor(p);vec3 d=fract(p)-.5;return exp(-dot(d,d)*39.)*step(.76,hash(k));}
 void main(){
 vec3 V=normalize(cameraPosition-w),N=normalize(n);if(dot(N,V)<0.)N=-N;
 float rim=pow(1.-clamp(abs(dot(N,V)),0.,1.),2.5);
 float l=smoothstep(-.65,1.,N.y);
 float belly=smoothstep(.18,.85,-N.y)*smoothstep(.4,4.,q.x);
 float lines=sin(27.*atan(q.z,max(.02,-q.y))+.24*q.x);
 float fleck=hash(floor(q*90.));
 float caustic=pow(max(0.,sin(q.x*4.+sin(q.z*5.+time)+q.y*3.)*cos(q.z*3.+q.x+time*.6)),6.);
 vec3 c=mix(vec3(.014,.045,.109),vec3(.046,.36,.49),l*l);
 c+=belly*vec3(.25,.46,.52)*(.68+.25*lines)+vec3(.2,.9,1.)*(.72*rim+caustic*.34*l);
 float band=exp(-abs(q.y-.38*sin(q.x*1.04+time*.32)+.26)*2.);
 float glint=.7+.3*sin(q.x*5.+time*2.);
 c+=vec3(1.,.65,.24)*(.35*band+(.13+band)*(stars(q*6.)*2.+stars(q*18.)*1.5)*glint);
 // Project broken sun ribbons in world space while the skin swims underneath.
 vec2 water=w.xz+w.y*vec2(.27,.15);
 float curl=sin(water.x*2.36+sin(water.y*2.9+time*.71)+time*.57)
           +cos(water.y*2.67+sin(water.x*2.14-time*.86));
 float caustics=exp(-abs(curl)*9.)+.29*exp(-abs(curl)*2.7);
 float shaft=.5+.5*cos(water.x*.96+water.y*.52+time*.36);
 c+=vec3(.38,.86,.94)*(.06+.52*shaft)*caustics*max(0.,N.y);
 ${light`
 // Surface light is projected in world space, independent of the tracking camera.
 vec3 key=normalize(vec3(-.31,.89,-.34));
 float lit=smoothstep(-.26,.87,dot(N,key));
 float glancing=pow(1.-clamp(dot(N,V),0.,1.),3.);
 float specular=pow(max(0.,dot(reflect(-key,N),V)),30.);
 float web=exp(-abs(curl+.36*sin(water.x*4.1+water.y*1.9-time*.83))*15.);
 c*=mix(vec3(.84,.83,.98),vec3(.97,1.06,1.07),lit);
 c+=vec3(.37,.87,1.)*(web*.25+caustics*.13)*lit*shaft;
 c+=vec3(.61,.88,1.)*(.44*specular+.18*glancing)*lit*(.42+.58*shaft);
 c+=vec3(.018,.032,.065)*(1.-lit)*(.42+.58*belly);
 c+=vec3(.094,.041,.009)*band*(1.-lit);
 `}
 c*=.96+.08*fleck;
 float jaw=q.y+.27-.13*(q.x-4.)-.042*(q.x-4.)*(q.x-4.);
 float lip=smoothstep(3.8,4.6,q.x);
 c=mix(c,vec3(.31,.54,.62)*(.74+.2*lines),lip*(1.-smoothstep(-.17,-.025,jaw))*.73);
 c*=1.-.85*exp(-abs(jaw)*43.)*lip;
 c+=vec3(.42,.65,.71)*exp(-abs(jaw+.05)*72.)*lip;
 vec2 eye=(q.xy-vec2(3.87,-.16))*vec2(6.,8.);
 float d=length(eye);
 c=mix(c,vec3(.012,.023,.046),1.-smoothstep(.65,1.4,d));
 c+=vec3(.98,.58,.17)*exp(-abs(d-.55)*9.);
 c+=vec3(.86,1.,1.)*exp(-length(eye-vec2(.22,.24))*6.);
 c+=vec3(.21,.39,.56)*exp(-abs(d-1.12)*9.);
 float fog=smoothstep(10.,36.,distance(cameraPosition,w));
 ${response`
 float tide=.5+.5*cos(1.4*q.x+time*1.8+q.z*.64);
 c+=vec3(.04,.73,.92)*tide*tide*(.31*rim+.46*stars(q*6.)*l);
 `}
 gl_FragColor=vec4(mix(c,vec3(.018,.20,.31),fog*.5),fade);}`});
 function loft(rows,axis,side=1){
 const curve=new T.CatmullRomCurve3(rows.map(([a,b,c])=>new T.Vector3(a,b,c)));
 const geom=new T.PlaneGeometry(1,1,32,64),p=geom.attributes.position;
 for(let i=0;i<p.count;i++){
  const t=Math.floor(i/33)/64,a=(i%33)*Math.PI/16;
  const {x,y,z}=curve.getPoint(t),j=t*(rows.length-1),k=Math.floor(j);
  const r=T.MathUtils.lerp(rows[k][3],rows[Math.min(rows.length-1,k+1)][3],j-k);
  if(axis==='body'){
   const top=Math.max(0,Math.cos(a)),hump=.4*Math.exp(-((x+2.98)**2)/.13)*top**28;
   const bumps=.046*Math.max(0,Math.cos(x*12))**4*top**4*T.MathUtils.smoothstep(x,3.9,5.9);
   p.setXYZ(i,x,y+z*Math.cos(a)+hump+bumps,r*Math.sin(a));
  }
  else p.setXYZ(i,y+z*Math.cos(a),r+z*.18*Math.sin(a),x*side);
 }
 geom.setAttribute('rest',p.clone());geom.computeVertexNormals();
 const mesh=new T.Mesh(geom,skin);mesh.frustumCulled=false;g.add(mesh);parts.push({geom,p,axis});
 }
 loft([[-7,.14,.04,.04],[-6,.08,.25,.22],[-4.5,0,.5,.38],[-2,0,1.04,.91],[.5,0,1.46,1.29],[2.6,.03,1.55,1.45],[4.3,.02,1.33,1.28],[5.6,.01,.99,1.05],[6.25,.07,.67,.74],[6.55,.19,.33,.41],[6.62,.27,.01,.01]],'body');
 for(const side of [-1,1]){
 loft([[0,-6.45,.48,.1],[.66,-6.81,.89,.12],[1.65,-7.03,.74,.25],[2.58,-7.46,.39,.42],[3.36,-8.14,.012,.64]],'tail',side);
 loft([[.72,2.45,.66,-.49],[1.32,2.14,.67,-.66],[1.91,1.52,.86,-.94],[2.86,.48,.67,-1.38],[3.8,-.82,.39,-1.58],[4.45,-1.75,.015,-1.46]],'fin',side);
 }
 if(live){
  // Reconstruct each bubble's launch from the same local tail phase as swim().
  const seeds=new Float32Array(3*176);
  for(let i=0;i<176;i++)seeds.set([i/176,(i*.618034)%1,(i*.39127)%1],i*3);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(seeds,3));
  const foam=new T.Points(geo,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`uniform float p,time,fade;varying float alpha;
   void main(){
    float t=time+p*6.,age=fract(position.x+t*.61);
    float span=position.y*2.-1.,x=-6.6-1.25*abs(span);
    float kick=(t-age/.61)*1.5+x*.39;
    float lift=1.36*pow(min(1.,(1.-x)/9.),2.)*sin(kick);
    vec3 pos=vec3(x-age*(3.+position.z*4.),lift+age*(1.3+position.z)+.15,span*(3.+age));
    vec4 eye=modelViewMatrix*vec4(pos,1.);
    gl_Position=projectionMatrix*eye;
    gl_PointSize=clamp((17.+position.z*53.)/max(1.,-eye.z),1.,10.);
    alpha=fade*(1.-age)*(.13+.6*abs(cos(kick)));
   }`,
   fragmentShader:`varying float alpha;void main(){
    vec2 q=gl_PointCoord-.5;
    float rim=exp(-abs(length(q)-.32)*18.);
    gl_FragColor=vec4(.47,.87,1.,alpha*rim*(.64-q.y));
   }`}));
  foam.frustumCulled=false;g.add(foam);
 }
 function swim(t){
 for(const {geom,p,axis} of parts){
 const r=geom.attributes.rest;
 for(let i=0;i<p.count;i++){
 const x=r.getX(i),y=r.getY(i),z=r.getZ(i);
 const wave=Math.min(1,Math.max(0,(1-x)/9));
 const lift=axis==='fin'?Math.max(0,Math.abs(z)-1)*Math.sin(t*1.1)*.28:0;
 p.setY(i,y+lift+wave*wave*1.36*Math.sin(t*1.5+x*.39));
 }
 p.needsUpdate=true;geom.computeVertexNormals();
 }}
 return {g,swim};
}

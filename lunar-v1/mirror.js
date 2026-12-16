import {bridge,transitions} from '../response.js';
import * as T from '../vendor/three.js';

// Both the image in the water and the emerging aircraft use this anchor.
export function reflectedCenter(v,q,time,aspect){
 const s=T.MathUtils.smoothstep,wide=Math.min(1,aspect*.94);
 v.y=-.52-v.y-.18*s(q,0,.2)+.038*Math.sin(time*3.)+4.8*s(q,.14,.258);
 v.x+=wide*(.77*s(q,.02,.19)-2.1*s(q,.145,.265));
 return v;
}

// Reuse the two moving geometries. No second world render or reflection buffer.
export function waterMirror(scene,flight){
 const u={clock:{value:0},opacity:{value:0},handoff:{value:0},offset:{value:new T.Vector3()}};
 const copies=[flight.body,flight.ribbon].map((source,i)=>{
  const material=new T.ShaderMaterial({
   uniforms:u,defines:i?{TRAIL:1}:{},transparent:true,side:T.DoubleSide,
   depthTest:false,depthWrite:false,blending:i?T.AdditiveBlending:T.NormalBlending,
   vertexShader:`uniform float clock,handoff;uniform vec3 offset;
   varying vec2 st;varying float phase;
   void main(){
    st=uv;
    vec4 w=modelMatrix*vec4(position,1.);
    vec4 eye=viewMatrix*w;
    vec3 mirrored=vec3(eye.x,-eye.y,eye.z)+offset;
    w.y=-94.-w.y;
    phase=w.z*5.+w.x*2.1;
    w.y+=(.036*sin(phase+clock*2.1)+.024*cos(w.z*11.-clock*3.));
    vec3 reflected=mix((viewMatrix*w).xyz,mirrored,handoff);
    gl_Position=projectionMatrix*vec4(reflected,1.);
   }`,
   fragmentShader:`uniform float clock,opacity,handoff;varying vec2 st;varying float phase;
   void main(){
    float chop=sin(phase+clock*2.3+1.6*sin(gl_FragCoord.y*.26-clock*2.));
    float glints=.22+.78*smoothstep(-.62,.86,chop);
    float a=opacity*mix(glints,.86,handoff);
    #ifdef TRAIL
     float x=2.*st.x-1.+.22*chop;
     vec3 hue=vec3(1.,.115,.43);
     float strength=1.-handoff;
     ${bridge`
     x-=.22*chop*handoff;
     hue=mix(hue,vec3(.13,.65,1.),smoothstep(.06,.87,handoff));
     strength+=handoff*smoothstep(.35,.95,st.y)*(.45+.62*exp(-x*x*80.));
     `}
     gl_FragColor=vec4(hue,a*exp(-x*x*5.)*st.y*strength*1.35);
    #else
     gl_FragColor=vec4(mix(vec3(1.,.67,.72),vec3(.53,.78,1.),handoff),a);
    #endif
   }`
  });
  const mesh=new T.Mesh(source.geometry,material);
  mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.renderOrder=-15+i;
  mesh.visible=false;scene.add(mesh);return {mesh,source};
 });
 const center=new T.Vector3(),s=T.MathUtils.smoothstep;
 return (q,time,cam)=>{
  const opacity=(.5+(transitions ? .19*s(q,-.24,.0):0))*s(q,-.6,-.32)*(1-s(q,.018,.128));
  for(const {source,mesh} of copies){
   mesh.visible=opacity>.001;
   if(mesh.visible){mesh.matrix.copy(source.matrixWorld);mesh.matrixWorldNeedsUpdate=true}
  }
  if(!opacity)return;
  u.clock.value=time;u.opacity.value=opacity;u.handoff.value=s(q,-.19,.018);
  center.copy(flight.plane.position).applyMatrix4(cam.matrixWorldInverse);
  reflectedCenter(u.offset.value.copy(center),q,time,cam.aspect);
  center.y*=-1;u.offset.value.sub(center);
 };
}

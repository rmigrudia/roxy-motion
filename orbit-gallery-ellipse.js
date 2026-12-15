import * as T from './vendor/three.js';
export function createOrbitGallery(parent,camera){
 const root=new T.Group();parent.add(root);const loader=new T.TextureLoader(),cache=new Map();
 function texture(path){if(cache.has(path))return cache.get(path);const t=loader.load(path);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;cache.set(path,t);return t}
 const pictures=[
 {src:'./assets/orbit-cloud-sea.png',focus:[.5,.5],zoom:1},
 {src:'./assets/reliquary-calm-water.png',focus:[.47,.62],zoom:1.9},
 {src:'./assets/orbit-cloud-sea.png',focus:[.73,.55],zoom:1.8},
 {src:'./assets/reliquary-hero.png',focus:[.5,.22],zoom:2.8},
 {src:'./assets/orbit-cloud-sea.png',focus:[.3,.55],zoom:2.0},
 {src:'./assets/reliquary-calm-water.png',focus:[.5,.5],zoom:1}
 ];
 const width=3.25,height=2.05,r=.12,x=-width/2,y=-height/2;const outline=new T.Shape();outline.moveTo(x+r,y);outline.lineTo(x+width-r,y);outline.quadraticCurveTo(x+width,y,x+width,y+r);outline.lineTo(x+width,y+height-r);outline.quadraticCurveTo(x+width,y+height,x+width-r,y+height);outline.lineTo(x+r,y+height);outline.quadraticCurveTo(x,y+height,x,y+height-r);outline.lineTo(x,y+r);outline.quadraticCurveTo(x,y,x+r,y);
 const frameGeometry=new T.ExtrudeGeometry(outline,{depth:.065,bevelEnabled:true,bevelSize:.018,bevelThickness:.018,bevelSegments:2,steps:1,curveSegments:6});frameGeometry.translate(0,0,-.085);
 const faceGeometry=new T.PlaneGeometry(width-.035,height-.035);
 const cards=pictures.map((picture,index)=>{const group=new T.Group();root.add(group);const frame=new T.Mesh(frameGeometry,new T.MeshBasicMaterial({color:'#424860',transparent:true,opacity:0,depthTest:false,depthWrite:false}));group.add(frame);const mat=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{image:{value:texture(picture.src)},fade:{value:0},focus:{value:new T.Vector2(...picture.focus)},zoom:{value:picture.zoom},brightness:{value:1}},vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform sampler2D image;uniform float fade,zoom,brightness;uniform vec2 focus;varying vec2 v;void main(){vec2 p=(v-.5)*vec2(1.585,1.);vec2 q=abs(p)-vec2(.7925-.065,.5-.065);float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.065;float a=1.-smoothstep(-.002,.002,d);if(a<.001)discard;vec2 uv=(v-.5)*vec2(.90,1.)/zoom+focus;vec3 c=texture2D(image,clamp(uv,vec2(.001),vec2(.999))).rgb*brightness;float edge=smoothstep(-.017,-.002,d);c=mix(c,vec3(.32,.32,.48),edge*.65);c+=vec3(.06,.045,.10)*pow(v.y,8.);gl_FragColor=vec4(c,a*fade);
#include <colorspace_fragment>
}`});const face=new T.Mesh(faceGeometry,mat);group.add(face);return {group,frame,face,index}});
 let phase=0;
 return {update(local,fall,fade,dt,now){root.visible=fade>.001;if(!root.visible)return;phase+=dt*.13;const scrollPhase=local*Math.PI*1.6;const angle=phase+scrollPhase;const radius=Math.min(6.15,Math.max(3.6,camera.aspect*3.9));const scale=T.MathUtils.clamp(camera.aspect/.95,.68,1);const appear=T.MathUtils.smoothstep(local,.02,.18)*fade;
 for(const c of cards){const theta=c.index/cards.length*Math.PI*2+angle,s=Math.sin(theta),co=Math.cos(theta);c.group.position.set(co*radius,fall+s*2.9,-13-s*3.35);c.group.rotation.set(-.06,-co*.50,co*.035);c.group.scale.setScalar(scale);const near=(1-s)*.5,order=s>-.29?1003:1006;c.face.renderOrder=order;c.frame.renderOrder=order-.1;c.face.material.uniforms.fade.value=appear*(.57+near*.43);c.face.material.uniforms.brightness.value=.58+near*.42;c.frame.material.opacity=appear*(.22+near*.40)}
 root.userData.angle=angle;parent.userData.gallery={angle,phase,count:cards.length};document.querySelector("canvas").dataset.gallery=JSON.stringify({angle:Number(angle.toFixed(4)),phase:Number(phase.toFixed(4)),cards:cards.length});}
 };
}

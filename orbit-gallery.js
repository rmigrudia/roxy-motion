import * as T from './vendor/three.js';
export function createOrbitGallery(parent,camera){
 const root=new T.Group();parent.add(root);const loader=new T.TextureLoader(),cache=new Map();
 function texture(path){if(cache.has(path))return cache.get(path);const t=loader.load(new URL(path,import.meta.url).href);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;cache.set(path,t);return t}
 const pictures=[
 {src:'./assets/orbit-cloud-sea.png',focus:[.5,.5],zoom:1},
 {src:'./assets/reliquary-calm-water.png',focus:[.47,.62],zoom:1.9},
 {src:'./assets/orbit-cloud-sea.png',focus:[.73,.55],zoom:1.8},
 {src:'./assets/reliquary-hero.png',focus:[.5,.22],zoom:2.8},
 {src:'./assets/orbit-cloud-sea.png',focus:[.3,.55],zoom:2.0},
 {src:'./assets/reliquary-calm-water.png',focus:[.5,.5],zoom:1},
 {src:'./assets/orbit-cloud-sea.png',focus:[.6,.35],zoom:2.3},
 {src:'./assets/reliquary-calm-water.png',focus:[.67,.7],zoom:3.0},
 {src:'./assets/orbit-cloud-sea.png',focus:[.45,.65],zoom:1.5},
 {src:'./assets/reliquary-hero.png',focus:[.45,.47],zoom:1.4}
 ];
 const width=4.4,height=2.77,r=.12,x=-width/2,y=-height/2;const outline=new T.Shape();outline.moveTo(x+r,y);outline.lineTo(x+width-r,y);outline.quadraticCurveTo(x+width,y,x+width,y+r);outline.lineTo(x+width,y+height-r);outline.quadraticCurveTo(x+width,y+height,x+width-r,y+height);outline.lineTo(x+r,y+height);outline.quadraticCurveTo(x,y+height,x,y+height-r);outline.lineTo(x,y+r);outline.quadraticCurveTo(x,y,x+r,y);
 const frameGeometry=new T.ExtrudeGeometry(outline,{depth:.18,bevelEnabled:true,bevelSize:.035,bevelThickness:.035,bevelSegments:3,steps:1,curveSegments:6});frameGeometry.translate(0,0,-.20);
 const faceGeometry=new T.PlaneGeometry(width-.09,height-.09);
 const cards=pictures.map((picture,index)=>{const group=new T.Group();root.add(group);const frameMaterials=[new T.MeshStandardMaterial({color:'#24283e',metalness:.35,roughness:.3,transparent:true,opacity:0,depthTest:false,depthWrite:false}),new T.MeshStandardMaterial({color:'#667191',metalness:.65,roughness:.2,transparent:true,opacity:0,depthTest:false,depthWrite:false})];const frame=new T.Mesh(frameGeometry,frameMaterials);group.add(frame);const mat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthTest:false,depthWrite:false,uniforms:{image:{value:texture(picture.src)},fade:{value:0},focus:{value:new T.Vector2(...picture.focus)},zoom:{value:picture.zoom},brightness:{value:1},hover:{value:0},pointer:{value:new T.Vector2(.5,.5)}},vertexShader:`varying vec2 v;varying vec3 nView,vView;void main(){v=uv;vec4 mv=modelViewMatrix*vec4(position,1.);nView=normalize(normalMatrix*normal);vView=-mv.xyz;gl_Position=projectionMatrix*mv;}`,fragmentShader:`uniform sampler2D image;uniform float fade,zoom,brightness,hover;uniform vec2 focus,pointer;varying vec2 v;varying vec3 nView,vView;void main(){vec2 p=(v-.5)*vec2(1.585,1.);vec2 q=abs(p)-vec2(.7925-.065,.5-.065);float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.065;float a=1.-smoothstep(-.002,.002,d);if(a<.001)discard;vec2 uv=(v-.5)*vec2(.90,1.)/zoom+focus;vec3 c=texture2D(image,clamp(uv,vec2(.001),vec2(.999))).rgb*brightness;float edge=smoothstep(-.017,-.002,d);c=mix(c,mix(vec3(.28,.32,.48),vec3(.72,.76,1.),hover),edge*(.65+hover*.25));float fresnel=pow(1.-abs(dot(normalize(nView),normalize(vView))),3.);c+=vec3(.10,.12,.20)*fresnel;float sheen=exp(-pow((v.x-v.y*.45-pointer.x*.3-.25)/.13,2.));c+=vec3(.075,.08,.13)*sheen*(.12+hover*.65);c+=vec3(.035,.035,.06)*pow(v.y,8.);gl_FragColor=vec4(c,a*fade);
#include <colorspace_fragment>
}`});const face=new T.Mesh(faceGeometry,mat);face.position.z=.028;group.add(face);return {group,frame,frameMaterials,face,index,hover:0}});
 // Static helical stair: the camera tours the planes, rather than orbiting
 // every card in a flat ring. Parameters follow the observed work-page logic.
 const radius=5.4,step=T.MathUtils.degToRad(58),rise=1.35;
 const worldPositions=cards.map((_,i)=>new T.Vector3(radius*Math.cos(-i*step),-i*rise,radius*Math.sin(-i*step)));
 const worldRotations=cards.map((_,i)=>new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI/2+i*step));
 const targets=worldPositions.map(p=>new T.Vector3(p.x*(radius+3.8)/radius,p.y,p.z*(radius+3.8)/radius));
 const eye=targets[0].clone(),viewRotation=worldRotations[0].clone(),wantedEye=new T.Vector3(),wantedRotation=new T.Quaternion(),inverse=new T.Quaternion();
 const canvas=document.querySelector('#c'),pointer=new T.Vector2(),raycaster=new T.Raycaster(),pointerUV=new T.Vector2(.5,.5);let pointerActive=false,hovered=-1;
 addEventListener('pointermove',e=>{if(e.pointerType==='touch'||e.target.closest?.('.panel,header,a,button')){pointerActive=false;return}const rect=canvas.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);pointerActive=true},{passive:true});addEventListener('pointerleave',()=>pointerActive=false);addEventListener('blur',()=>pointerActive=false);
 let initialized=false;
 return {update(local,fall,fade,dt,now){root.visible=fade>.001;if(!root.visible){initialized=false;hovered=-1;canvas.style.cursor="";cards.forEach(c=>c.hover=0);return}const normalized=T.MathUtils.smoothstep(local,.035,.975);const segment=normalized*(cards.length-1),i=Math.floor(segment),j=Math.min(cards.length-1,i+1),fraction=segment-i;
 wantedEye.copy(targets[i]).lerp(targets[j],fraction);wantedRotation.copy(worldRotations[i]).slerp(worldRotations[j],fraction);
 if(!initialized){eye.copy(wantedEye);viewRotation.copy(wantedRotation);initialized=true}else{const follow=1-Math.exp(-10*dt);eye.lerp(wantedEye,follow);viewRotation.slerp(wantedRotation,follow)}inverse.copy(viewRotation).invert();
 const appear=T.MathUtils.smoothstep(local,.015,.12)*fade;const mobile=camera.aspect<1;const scale=mobile?.74:1;
 const ranked=cards.map((c,index)=>({c,index,d:worldPositions[index].distanceToSquared(eye)})).sort((a,b)=>b.d-a.d);
 ranked.forEach(({c,index,d},rank)=>{c.group.position.copy(worldPositions[index]).sub(eye).applyQuaternion(inverse);c.group.position.z-=mobile?2.8:2.2;c.group.position.y+=fall-.9;c.group.quaternion.copy(inverse).multiply(worldRotations[index]);const angleError=2*Math.acos(T.MathUtils.clamp(Math.abs(viewRotation.dot(worldRotations[index])),0,1));const centered=1-T.MathUtils.smoothstep(angleError,.025,.19);const targetScale=scale*(1+.05*centered+.03*c.hover);c.group.scale.setScalar(T.MathUtils.damp(c.group.scale.x,targetScale,12,dt));
 const focus=Math.exp(-Math.pow((index-segment)*1.5,2.));const order=rank===cards.length-1?1006:1003+rank*.08;c.face.renderOrder=order;c.frame.renderOrder=order-.01;c.face.material.uniforms.fade.value=appear*Math.min(.96,.48+focus*.38+c.hover*.1);c.face.material.uniforms.brightness.value= .62+focus*.38+c.hover*.22;c.face.material.uniforms.hover.value=c.hover;c.face.material.uniforms.pointer.value.lerp(pointerUV,.1);c.frameMaterials.forEach((m,k)=>{m.opacity=appear*(.5+focus*.22+c.hover*.15);m.emissive.setRGB(c.hover*.018,c.hover*.022,c.hover*.045);m.emissiveIntensity=k?1.5:1;})});
 root.updateWorldMatrix(true,true);camera.updateMatrixWorld(true);hovered=-1;
 if(pointerActive&&appear>.15){raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects(cards.map(c=>c.face),false);for(const hit of hits){if(!hit.uv)continue;const a=Math.abs((hit.uv.x-.5)*1.585),b=Math.abs(hit.uv.y-.5);if(Math.hypot(Math.max(a-(.7925-.065),0),Math.max(b-(.5-.065),0))>.065)continue;hovered=cards.findIndex(c=>c.face===hit.object);pointerUV.copy(hit.uv);break}}
 cards.forEach(c=>c.hover=T.MathUtils.damp(c.hover,c.index===hovered?1:0,10,dt));canvas.style.cursor=hovered>=0?'pointer':'';
 const focusScreen=cards[Math.round(segment)].face.getWorldPosition(new T.Vector3()).project(camera);
 root.userData.focus=Math.round(segment);parent.userData.gallery={segment,focus:i,count:cards.length};document.querySelector('canvas').dataset.gallery=JSON.stringify({layout:'helical-stair',segment:Number(segment.toFixed(3)),focus:Math.round(segment),focusedScale:Number((cards[Math.round(segment)].group.scale.x/scale).toFixed(4)),fraction:Number(fraction.toFixed(3)),cards:cards.length,hovered,hoverScale:hovered>=0?Number((cards[hovered].group.scale.x/scale).toFixed(4)):null,focusNdc:focusScreen.toArray().slice(0,2).map(v=>Number(v.toFixed(4))),camera:eye.toArray().map(v=>Number(v.toFixed(3)))});
 }};
}

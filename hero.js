import {sceneFades} from './scene-fades.js';
import {createOcean} from './ocean.js';
import {openingGradeGLSL} from './opening-lighting.js';
import * as T from './vendor/three.js';
// Concept illustration is the opening's source of truth. A screen-space layer
// supplies shallow parallax, water movement and a portal-centred push-in.
export async function loadHero(scene,renderer,ring){
 ring.visible=false;
 const texture=await new T.TextureLoader().loadAsync('./assets/reliquary-calm-water.png');texture.colorSpace=T.SRGBColorSpace;texture.minFilter=T.LinearFilter;texture.generateMipmaps=false;
 const u={image:{value:texture},aspect:{value:innerWidth/innerHeight},imageAspect:{value:texture.image.width/texture.image.height},progress:{value:0},time:{value:0},pointer:{value:new T.Vector2()},alpha:{value:1}};
 const material=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:u,toneMapped:false,vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`
 varying vec2 v;uniform sampler2D image;uniform float aspect,imageAspect,progress,time,alpha;uniform vec2 pointer;
 ${openingGradeGLSL}
 void main(){float push=smoothstep(.025,.23,progress);float zoom=1.025+push*push*6.;vec2 cover=vec2(min(1.,aspect/imageAspect),min(1.,imageAspect/aspect));vec2 pivot=mix(vec2(.5),vec2(.467,.625),smoothstep(.025,.16,progress));vec2 uv=(v-.5)*cover/zoom+pivot;
 // Very shallow parallax; no side-to-side camera wobble.
 float ringRegion=1.-smoothstep(.85,1.2,length((uv-vec2(.467,.625))/vec2(.23,.35)));uv+=pointer*.002*(1.-push)*mix(.6,1.,ringRegion);
 vec3 color=texture2D(image,clamp(uv,vec2(.001),vec2(.999))).rgb;
 // Restrained atmospheric unification of the illustration and realtime sea.
 float luminance=dot(color,vec3(.2126,.7152,.0722));color=mix(vec3(luminance),color,.96);
 float shadowFill=(1.-smoothstep(.008,.085,luminance))*.35;color+=vec3(.006,.007,.014)*shadowFill;
 float horizonHaze=exp(-pow((uv.y-.371)/.048,2.))*.035;
 color=mix(color,vec3(.38,.18,.14),horizonHaze);
 float glint=exp(-dot((uv-vec2(.669,.715))*vec2(1.,1.77),(uv-vec2(.669,.715))*vec2(1.,1.77))*15000.);color+=vec3(1.,.45,.09)*glint*(.05+.04*sin(time*1.4))*(1.-push);
 color=gradeOpening(color);
 gl_FragColor=vec4(color,alpha);
 #include <colorspace_fragment>
 }`});
 const layer=new T.Mesh(new T.PlaneGeometry(2,2),material);layer.frustumCulled=false;layer.renderOrder=980;scene.add(layer);
 const drawingBuffer=new T.Vector2();u.drawingBuffer=drawingBuffer;renderer.getDrawingBufferSize(drawingBuffer);const ocean=createOcean(scene,texture,u);
 const target=new T.Vector2();addEventListener('pointermove',e=>target.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),{passive:true});addEventListener('pointerleave',()=>target.set(0,0));
 return {update(p,now){layer.visible=p<.255;u.progress.value=p;u.time.value=now*.001;u.aspect.value=innerWidth/innerHeight;u.pointer.value.lerp(target,.045);u.alpha.value=sceneFades(p).hero;renderer.getDrawingBufferSize(drawingBuffer);ocean.update(p,now*.001);}};
}

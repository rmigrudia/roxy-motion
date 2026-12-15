import * as T from './vendor/three.js';
// Concept illustration is the opening's source of truth. A screen-space layer
// supplies shallow parallax, water movement and a portal-centred push-in.
export async function loadHero(scene,renderer,ring){
 ring.visible=false;
 const texture=await new T.TextureLoader().loadAsync('./assets/reliquary-hero.png');texture.colorSpace=T.SRGBColorSpace;texture.minFilter=T.LinearFilter;texture.generateMipmaps=false;
 const u={image:{value:texture},aspect:{value:innerWidth/innerHeight},imageAspect:{value:texture.image.width/texture.image.height},progress:{value:0},time:{value:0},pointer:{value:new T.Vector2()},alpha:{value:1}};
 const material=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:u,toneMapped:false,vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`
 varying vec2 v;uniform sampler2D image;uniform float aspect,imageAspect,progress,time,alpha;uniform vec2 pointer;
 void main(){float push=smoothstep(.025,.23,progress);float zoom=1.025+push*push*6.;vec2 cover=vec2(min(1.,aspect/imageAspect),min(1.,imageAspect/aspect));vec2 pivot=mix(vec2(.5),vec2(.467,.625),smoothstep(.025,.16,progress));vec2 uv=(v-.5)*cover/zoom+pivot;
 // Very shallow parallax; no side-to-side camera wobble.
 float ringRegion=1.-smoothstep(.85,1.2,length((uv-vec2(.467,.625))/vec2(.23,.35)));uv+=pointer*.002*(1.-push)*mix(.6,1.,ringRegion);
 // All emitters live in source-image UV space, so zoom and parallax keep
 // the droplets attached to the painted feet instead of the screen.
 vec2 base=uv;float fade=1.-smoothstep(.05,.16,progress);
 float water=1.-smoothstep(.315,.355,base.y);float nearWater=1.-smoothstep(.02,.36,base.y);
 vec2 distortion=vec2(0.);float rings=0.;float dropLight=0.;float splash=0.;
 float waveA=sin(base.x*91.+base.y*54.-time*1.65);
 float waveB=sin(base.x*171.-base.y*102.+time*1.1);
 distortion+=vec2(waveA*.0016+waveB*.0005,sin(base.x*110.+time*1.4)*.0011)*water*(.35+nearWater);
 if(base.y<.325 && fade>.001){
 for(int foot=0;foot<2;foot++){
   vec2 tip=vec2(foot==0?.402:.558,.316);vec2 impact=vec2(tip.x,.291);
   float cycle=1.7;float elapsed=mod(time+float(foot)*.83,cycle);
   float fall=clamp(elapsed/.42,0.,1.);float dropY=mix(tip.y,impact.y,fall*fall);
   vec2 delta=(base-vec2(tip.x,dropY))*vec2(1.,.565);
   float falling=1.-step(.42,elapsed);float radius=.00105;
   float body=exp(-dot(delta/vec2(radius,radius*(1.3+fall)),delta/vec2(radius,radius*(1.3+fall)))*2.);
   dropLight+=body*falling;
   vec2 q=(base-impact)*vec2(1.,3.8);float d=length(q);
   for(int old=0;old<2;old++){
     float age=elapsed-.42+float(old)*cycle;float alive=step(0.,age)*(1.-smoothstep(.25,2.85,age));
     float front=age*.046;float envelope=exp(-pow((d-front)/.009,2.));
     float phase=(d-front)*670.;float ripple=sin(phase)*envelope*alive;
     distortion+=normalize(q+vec2(.00001))*vec2(1.,.24)*ripple*.0023;
     rings+=max(0.,ripple)*.17;
     splash+=exp(-d*d*42000.)*exp(-age*18.)*step(0.,age)*.6;
   }
 }
 }
 uv=base+distortion*fade;
 vec3 color=texture2D(image,clamp(uv,vec2(.001),vec2(.999))).rgb;
 // Short glints ride the wave crests. Warm near the sunset reflection,
 // cooler and fainter toward the edges, with dark troughs for contrast.
 float ridge=sin(base.x*580.+waveA*3.+time*.8)*sin(base.y*610.-waveB*2.-time*1.9);
 float spark=pow(max(0.,ridge),12.);
 float reflection=exp(-pow((base.x-.48)/(.07+nearWater*.12),2.));
 vec3 warm=vec3(1.,.57,.22),cool=vec3(.33,.39,.64);
 color+=mix(cool,warm,reflection)*spark*water*(.012+reflection*.19)*fade;
 color*=1.-water*max(0.,-waveA)*.035*fade;
 color+=warm*(rings+splash)*water*fade;
 color+=vec3(1.,.83,.54)*dropLight*.9*fade;
 float glint=exp(-dot((uv-vec2(.669,.715))*vec2(1.,1.77),(uv-vec2(.669,.715))*vec2(1.,1.77))*15000.);color+=vec3(1.,.45,.09)*glint*(.05+.04*sin(time*1.4))*(1.-push);
 gl_FragColor=vec4(color,alpha);
 #include <colorspace_fragment>
 }`});
 const layer=new T.Mesh(new T.PlaneGeometry(2,2),material);layer.frustumCulled=false;layer.renderOrder=980;scene.add(layer);
 const target=new T.Vector2();addEventListener('pointermove',e=>target.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),{passive:true});addEventListener('pointerleave',()=>target.set(0,0));
 return {update(p,now){layer.visible=p<.255;u.progress.value=p;u.time.value=now*.001;u.aspect.value=innerWidth/innerHeight;u.pointer.value.lerp(target,.045);u.alpha.value=1-T.MathUtils.smoothstep(p,.19,.25);}};
}

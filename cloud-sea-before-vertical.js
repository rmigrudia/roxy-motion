import * as T from './vendor/three.js';

// Painted far vista + alpha cloud billboards at independent depths. Scroll
// moves through the banks, rather than merely zooming the same flat picture.
export async function createCloudSea(scene, camera) {
  const loader=new T.TextureLoader();
  const [artwork,atlas]=await Promise.all([
    loader.loadAsync('./assets/cloud-sea-reference.png'),
    loader.loadAsync('./assets/cloud-banks-atlas.png'),
  ]);
  artwork.colorSpace = T.SRGBColorSpace;
  artwork.minFilter = T.LinearMipmapLinearFilter;
  atlas.colorSpace=T.SRGBColorSpace;
  atlas.minFilter=T.LinearMipmapLinearFilter;
  const u = {
    artwork: {value: artwork}, aspect: {value: camera.aspect},
    imageAspect: {value: artwork.image.width / artwork.image.height},
    opacity: {value: 0}, progress: {value: 0}, time: {value: 0},
    pointer: {value: new T.Vector2()},
  };
  const material = new T.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: u,
    vertexShader: `varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
      varying vec2 v;
      uniform sampler2D artwork;
      uniform float aspect,imageAspect,opacity,progress,time;
      uniform vec2 pointer;
      void main(){
        float drift=smoothstep(.38,.61,progress);
        float dive=smoothstep(.59,.76,progress);
        float zoom=1.025+drift*.045+dive*.46;
        vec2 cover=vec2(min(1.,aspect/imageAspect),min(1.,imageAspect/aspect));
        vec2 halfView=cover*.5/zoom;
        // Open on the full vista, then lower our gaze into the illuminated sea.
        vec2 center=vec2(.5,.5-dive*.22);
        center=clamp(center,halfView+.004,1.-halfView-.004);
        vec2 uv=(v-.5)*cover/zoom+center;
        float nearCloud=1.-smoothstep(.12,.47,uv.y);
        uv+=pointer*vec2(.003,.0018)*(1.+nearCloud*1.6);
        // Very restrained forward drift only in the foreground, preserving
        // the crisp golden cloud edges and keeping the horizon steady.
        uv.x+=sin(uv.y*13.+time*.035)*.0012*nearCloud;
        uv.y+=sin(uv.x*10.+time*.045)*.00065*nearCloud;
        vec3 color=texture2D(artwork,uv).rgb;
        // Mild local contrast, no blur or full-screen orange atmospheric wash.
        vec2 texel=vec2(1./3992.,1./2480.)*1.8;
        vec3 nearby=(texture2D(artwork,uv+vec2(texel.x,0.)).rgb
          +texture2D(artwork,uv-vec2(texel.x,0.)).rgb
          +texture2D(artwork,uv+vec2(0.,texel.y)).rgb
          +texture2D(artwork,uv-vec2(0.,texel.y)).rgb)*.25;
        color=max(vec3(0.),color+(color-nearby)*.32);
        float dusk=smoothstep(.66,.80,progress);
        color=mix(color,color*vec3(.21,.24,.45),dusk*.87);
        gl_FragColor=vec4(color,opacity);
        #include <colorspace_fragment>
      }
    `,
  });
  const vista=new T.Mesh(new T.PlaneGeometry(2,2),material);
  vista.renderOrder=995;
  vista.frustumCulled=false;
  scene.add(vista);
  const cloudGroup=new T.Group();scene.add(cloudGroup);
  const rows=[[.755,.985],[.425,.72],[.015,.39]];
  // x/y are world positions, z is the encounter distance, width is world size.
  const arrangement=[
    [-25,-12,30,45,2],[27,-13,39,51,1],
    [-24,-11,54,49,1],[30,-14,64,58,2],[0,-21,67,58,0],
    [-29,-11,82,57,2],[27,-10,94,51,1],
    [-27,-9,111,55,1],[29,-12,121,61,2],[0,-18,126,66,0],
    [-29,-7,143,64,2],[28,-8,153,59,1],
    [-17,-10,171,70,2],[24,-9,185,70,1],
  ];
  const plane=new T.PlaneGeometry(1,1);
  const banks=arrangement.map(([x,y,z,width,row],i)=>{
    const range=rows[row];
    const uniforms={atlas:{value:atlas},range:{value:new T.Vector2(...range)},fade:{value:0},dusk:{value:0}};
    const bank=new T.Mesh(plane,new T.ShaderMaterial({
      transparent:true,depthTest:false,depthWrite:false,toneMapped:false,uniforms,
      vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 v;uniform sampler2D atlas;uniform vec2 range;uniform float fade,dusk;
        void main(){
          vec4 cloud=texture2D(atlas,vec2(v.x,mix(range.x,range.y,v.y)));
          // Remove broad halo in the sprite; retain the painted scalloped edge.
          float alpha=smoothstep(.13,.76,cloud.a)*fade;
          if(alpha<.004)discard;
          vec3 color=cloud.rgb;
          color=mix(color,color*vec3(.17,.21,.38),dusk);
          gl_FragColor=vec4(color,alpha);
          #include <colorspace_fragment>
        }`,
    }));
    bank.scale.set(width,width*(range[1]-range[0])*1024/1536,1);
    bank.frustumCulled=false;cloudGroup.add(bank);
    return {bank,uniforms,x,y,z,width,i};
  });
  // A brief local passage through cloud density, instead of permanent haze.
  const mistU={cover:{value:0},time:{value:0},aspect:{value:1},dusk:{value:0}};
  const mist=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,toneMapped:false,uniforms:mistU,
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 v;uniform float cover,time,aspect,dusk;
      void main(){vec2 p=(v-.5)*vec2(aspect,1.);
        float folds=sin(p.x*4.5+p.y*3.+time*.12)*sin(p.y*5.-p.x*2.);
        float density=.79+folds*.12+smoothstep(.1,.8,length(p))*.09;
        vec3 color=mix(vec3(.56,.54,.66),vec3(.88,.78,.63),v.y*.5+.2);
        color=mix(color,vec3(.035,.035,.095),dusk);
        gl_FragColor=vec4(color,cover*density);
        #include <colorspace_fragment>
      }`,
  }));
  mist.renderOrder=1000;mist.frustumCulled=false;scene.add(mist);
  const pointer=new T.Vector2();
  addEventListener('pointermove',event=>pointer.set(event.clientX/innerWidth-.5,.5-event.clientY/innerHeight),{passive:true});
  addEventListener('pointerout',event=>{if(!event.relatedTarget)pointer.set(0,0);});
  return {update(p,dt,now,raw){
    const alpha=raw?0:T.MathUtils.smoothstep(p,.35,.39)*(1-T.MathUtils.smoothstep(p,.825,.84));
    vista.visible=alpha>.001;
    u.opacity.value=alpha;
    u.progress.value=p;
    u.time.value=now*.001;
    u.aspect.value=camera.aspect;
    u.pointer.value.lerp(pointer,1-Math.exp(-dt*3));
    cloudGroup.position.copy(camera.position);
    cloudGroup.quaternion.copy(camera.quaternion);
    cloudGroup.visible=!raw&&p>.385&&p<.805;
    const travel=T.MathUtils.smoothstep(p,.425,.755)*170;
    const descent=T.MathUtils.smoothstep(p,.575,.735)*9;
    const appearance=T.MathUtils.smoothstep(p,.385,.43)*(1-T.MathUtils.smoothstep(p,.745,.805));
    let visibleBanks=0;
    for(const b of banks){
      const distance=b.z-travel;
      b.bank.visible=cloudGroup.visible&&distance>1.3&&distance<160;
      if(!b.bank.visible)continue;
      visibleBanks++;
      b.bank.position.set(b.x+u.pointer.value.x*.26,b.y+descent,-distance);
      b.bank.rotation.z=(b.i%2?1:-1)*.015;
      // Stable back-to-front painter order within the 995..999 cloud stack.
      b.bank.renderOrder=996+(160-distance)/160*2;
      b.uniforms.fade.value=appearance*T.MathUtils.smoothstep(distance,1.3,5)*(1-T.MathUtils.smoothstep(distance,120,160));
      b.uniforms.dusk.value=T.MathUtils.smoothstep(p,.69,.8)*.92;
    }
    const cover=raw?0:T.MathUtils.smoothstep(p,.684,.725)*(1-T.MathUtils.smoothstep(p,.748,.797))*.93;
    mist.visible=cover>.001;mistU.cover.value=cover;mistU.time.value=now*.001;
    mistU.dusk.value=T.MathUtils.smoothstep(p,.73,.79);mistU.aspect.value=camera.aspect;
    rendererState(p,alpha,visibleBanks,travel,cover);
  }};
  function rendererState(p,alpha,visibleBanks,travel,cover){
    document.querySelector('#c').dataset.cloudSea=JSON.stringify({artwork:'cloud-sea-reference.png',progress:+p.toFixed(3),opacity:+alpha.toFixed(3),mode:'depth-billboard-2.5D',visibleBanks,travel:+travel.toFixed(2),mist:+cover.toFixed(3)});
  }
}

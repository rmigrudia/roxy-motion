import * as T from './vendor/three.js';

// Preserve the supplied painted clouds; depth-dependent UV movement gives the
// foreground a gentle parallax without replacing the artwork with cloud blobs.
export async function createCloudSea(scene, camera) {
  const artwork = await new T.TextureLoader().loadAsync('./assets/cloud-sea-reference.png');
  artwork.colorSpace = T.SRGBColorSpace;
  artwork.minFilter = T.LinearMipmapLinearFilter;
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
        float zoom=1.025+drift*.085+dive*.92;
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
  const pointer=new T.Vector2();
  addEventListener('pointermove',event=>pointer.set(event.clientX/innerWidth-.5,.5-event.clientY/innerHeight),{passive:true});
  addEventListener('pointerout',event=>{if(!event.relatedTarget)pointer.set(0,0);});
  return {update(p,dt,now,raw){
    const alpha=raw?0:T.MathUtils.smoothstep(p,.35,.39)*(1-T.MathUtils.smoothstep(p,.745,.825));
    vista.visible=alpha>.001;
    u.opacity.value=alpha;
    u.progress.value=p;
    u.time.value=now*.001;
    u.aspect.value=camera.aspect;
    u.pointer.value.lerp(pointer,1-Math.exp(-dt*3));
    rendererState(p,alpha);
  }};
  function rendererState(p,alpha){
    document.querySelector('#c').dataset.cloudSea=JSON.stringify({artwork:'cloud-sea-reference.png',progress:+p.toFixed(3),opacity:+alpha.toFixed(3),mode:'painted-2.5D'});
  }
}

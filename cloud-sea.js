import {sceneFades} from './scene-fades.js';
import * as T from './vendor/three.js';

// Depth-weighted chase through painted cloud strata.

export async function createCloudSea(scene, camera, chase=false) {
  const loader=new T.TextureLoader();
  const [artwork,atlas]=await Promise.all([
    loader.loadAsync(new URL('./assets/cloud-sea-reference.png',import.meta.url).href),
    loader.loadAsync(new URL('./assets/cloud-banks-atlas.png',import.meta.url).href),
  ]);
  artwork.colorSpace = T.SRGBColorSpace;
  artwork.minFilter = T.LinearMipmapLinearFilter;
  atlas.colorSpace=T.SRGBColorSpace;
  atlas.minFilter=T.LinearMipmapLinearFilter;
  const u = {
    artwork: {value: artwork}, aspect: {value: camera.aspect},
    imageAspect: {value: artwork.image.width / artwork.image.height},
    opacity: {value: 0}, progress: {value: 0},
    follow: {value:new T.Vector2()},cameraRoll:{value:0},pitch:{value:0},
  };
  const material = new T.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: u,
    vertexShader: `varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
      varying vec2 v;
      uniform sampler2D artwork;
      uniform float aspect,imageAspect,opacity,progress;
      uniform vec2 follow;uniform float cameraRoll,pitch;
      void main(){
        float descent=smoothstep(.425,.755,progress);
        float zoom=1.03+abs(cameraRoll)*1.5+abs(follow.x)*2.5;
        vec2 cover=vec2(min(1.,aspect/imageAspect),min(1.,imageAspect/aspect));
        // The distant horizon rises as the viewer falls.

        vec2 screen=(v-.5)*vec2(aspect,1.);
        float cs=cos(cameraRoll),sn=sin(cameraRoll);
        screen=mat2(cs,sn,-sn,cs)*screen;
        vec2 tracked=screen/vec2(aspect,1.)+.5;
        vec2 sourceUV=(tracked-.5)*cover/zoom+vec2(.5,.5-descent*.67+pitch*.5)+follow;
        vec2 uv=clamp(sourceUV,vec2(.001),vec2(.999));
        vec3 color=texture2D(artwork,uv).rgb;
        // Mild local contrast, no blur or full-screen orange atmospheric wash.
        vec2 texel=vec2(1./3992.,1./2480.)*1.8;
        vec3 nearby=(texture2D(artwork,uv+vec2(texel.x,0.)).rgb
          +texture2D(artwork,uv-vec2(texel.x,0.)).rgb
          +texture2D(artwork,uv+vec2(0.,texel.y)).rgb
          +texture2D(artwork,uv-vec2(0.,texel.y)).rgb)*.25;
        color=max(vec3(0.),color+(color-nearby)*.32);
        // A slower distant cloud shelf continues beneath the painting. This
        // avoids a blank strip when the horizon leaves the upper edge.
        float shelfY=.005+(1.-abs(fract(v.y/.4)*2.-1.))*.195;
        vec2 shelfUV=vec2(uv.x,shelfY);
        vec3 shelf=texture2D(artwork,shelfUV).rgb;
        color=mix(shelf,color,smoothstep(-.04,.05,sourceUV.y));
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
  // Rest positions before camera motion.
  const arrangement=[
    [-13,-15,27,42,2],[13,-18,31,49,1],
    [-11,-30,23,42,2],[13,-34,35,55,1],[0,-42,42,78,0],
    [-15,-51,28,52,1],[15,-55,22,48,2],
    [-13,-68,34,59,2],[15,-75,26,52,1],[0,-85,32,69,2],
    [-16,-99,27,60,1],[14,-104,36,70,2],
    [-11,-115,23,54,2],[15,-122,30,60,1],
    // Intermediate, staggered strata close the long vertical gaps.

    [1,-22,36,65,1],[-7,-26,30,58,2],
    [-2,-38,29,59,2],[9,-46,34,64,1],
    [-3,-59,37,70,2],[8,-63,30,58,1],
    [-6,-72,28,60,1],[3,-80,38,74,2],
    [-7,-91,31,65,2],[8,-95,35,68,1],
    [-2,-109,32,67,2],[5,-119,37,72,1],
    [-3,-128,29,64,2],
  ];
  const plane=new T.PlaneGeometry(1,1);
  const banks=arrangement.map(([x,y,z,width,row],i)=>{
    const range=rows[row];
    const uniforms={depthTint:{value:chase?(z-20)/26:0},atlas:{value:atlas},range:{value:new T.Vector2(...range)},fade:{value:0},dusk:{value:0}};
    const bank=new T.Mesh(plane,new T.ShaderMaterial({
      transparent:true,depthTest:false,depthWrite:false,toneMapped:false,uniforms,
      vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 v;uniform sampler2D atlas;uniform vec2 range;uniform float fade,dusk,depthTint;
        void main(){
          vec4 cloud=texture2D(atlas,vec2(v.x,mix(range.x,range.y,v.y)));
          // Remove broad halo in the sprite; retain the painted scalloped edge.
          float alpha=smoothstep(.13,.76,cloud.a)*fade;
          if(alpha<.004)discard;
          vec3 color=cloud.rgb;
          if(depthTint>0.){
            float rangeFog=depthTint*.34;
            color=mix(color,vec3(.65,.46,.55),rangeFog);
            alpha*=smoothstep(.0,.19,v.y)*(1.-smoothstep(.39,.5,abs(v.x-.5)));
          }
          color=mix(color,color*vec3(.17,.21,.38),dusk);
          gl_FragColor=vec4(color,alpha);
          #include <colorspace_fragment>
        }`,
    }));
    bank.scale.set(width,width*(range[1]-range[0])*1024/1536,1);
    if(chase){
      bank.scale.x*=i%3===1?-1:1;
      bank.scale.y*=.86+.29*(.5+.5*Math.sin(i*31.7));
    }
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
  return {update(p,dt,now,raw,flightView={x:0,y:0,roll:0}){
    const alpha=raw?0:sceneFades(p).cloudBackdrop;
    vista.visible=alpha>.001;
    u.opacity.value=alpha;
    u.progress.value=p;
    u.aspect.value=camera.aspect;
    u.follow.value.set(flightView.x*.029-(chase?.078:0),flightView.y*.009);
    u.cameraRoll.value=flightView.roll;
    u.pitch.value=flightView.pitch;
    cloudGroup.position.copy(camera.position);
    cloudGroup.quaternion.copy(camera.quaternion);
    cloudGroup.rotateZ(-flightView.roll);
    cloudGroup.rotateX(flightView.pitch);
    cloudGroup.visible=!raw&&p>.385&&p<.805;
    const glide=T.MathUtils.smoothstep(p,.425,.755);
    const dive=T.MathUtils.smoothstep(p,.58,.745);
    const descent=T.MathUtils.lerp(glide,dive,.58)*110;
    const appearance=T.MathUtils.smoothstep(p,.385,.43)*sceneFades(p).clouds;
    let visibleBanks=0;
    for(const b of banks){
      const height=b.y+descent;
      const near=T.MathUtils.clamp((36-b.z)/14,0,1);
      const surge=near*flightView.dive*T.MathUtils.smoothstep(height,-26,10);
      const depth=b.z-9*surge;
      const halfView=b.z*Math.tan(T.MathUtils.degToRad(camera.fov*.5));
      b.bank.visible=cloudGroup.visible&&Math.abs(height)<halfView+b.bank.scale.y*.6+b.z*Math.abs(flightView.pitch);
      if(!b.bank.visible)continue;
      visibleBanks++;
      b.bank.position.set(b.x*(1+surge*.31)+(chase?Math.sin(b.i*8.2)*4:0)-flightView.x*(1+near*1.6),height-flightView.y*.32,-depth);
      b.bank.rotation.z=chase?.057*Math.sin(b.i*5.6):0;
      // One bank crosses the lens. Change draw order only between shots.
      const foreground=!chase&&b.i===9;
      b.bank.renderOrder=foreground?999.6:996+(45-depth)/45*2;
      b.uniforms.fade.value=appearance*(foreground?.82:1);
      b.uniforms.dusk.value=T.MathUtils.smoothstep(p,.69,.8)*.92;
    }
    const cover=raw?0:T.MathUtils.smoothstep(p,.683,.727)*(1-T.MathUtils.smoothstep(p,.732,.803))*.97;
    mist.visible=cover>.001;mistU.cover.value=cover;mistU.time.value=now*.001;
    mistU.dusk.value=T.MathUtils.smoothstep(p,.73,.79);mistU.aspect.value=camera.aspect;
    rendererState(p,alpha,visibleBanks,descent,cover);
  }};
  function rendererState(p,alpha,visibleBanks,descent,cover){
    const reference=banks[4];
    document.querySelector('#c').dataset.cloudSea=JSON.stringify({artwork:'cloud-sea-reference.png',progress:+p.toFixed(3),opacity:+alpha.toFixed(3),mode:'chase-dive',totalBanks:banks.length,visibleBanks,descent:+descent.toFixed(2),mist:+cover.toFixed(3),referenceBank:{x:reference.x,y:+(reference.y+descent).toFixed(3),z:-reference.z,width:reference.width}});
  }
}

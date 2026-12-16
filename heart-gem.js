import {live,response,light} from './response.js';
import * as T from './vendor/three.js';
export function createHeartGem(renderer){
 const heart=new T.Shape();heart.moveTo(0,.28);heart.bezierCurveTo(-.35,.85,-1.,.63,-.83,.04);heart.bezierCurveTo(-.72,-.35,-.28,-.62,0,-.86);heart.bezierCurveTo(.28,-.62,.72,-.35,.83,.04);heart.bezierCurveTo(1.,.63,.35,.85,0,.28);
 const count=32,profile=[{s:.22,z:.54,o:0},{s:.46,z:.48,o:.5},{s:.71,z:.34,o:0},{s:.9,z:.17,o:.5},{s:1,z:.025,o:0},{s:1,z:-.025,o:0},{s:.88,z:-.16,o:.5},{s:.64,z:-.30,o:0},{s:.34,z:-.37,o:.5}];
 const vertices=[],indices=[],contours=[];for(const ring of profile){const contour=[];for(let i=0;i<count;i++){const p=heart.getPointAt(((i+ring.o)/count)%1);contour.push(p.clone().multiplyScalar(ring.s));vertices.push(p.x*ring.s*.96,p.y*ring.s*.96,ring.z)}contours.push(contour)}
 for(let r=0;r<profile.length-1;r++)for(let i=0;i<count;i++){const j=(i+1)%count,a=r*count+i,b=(r+1)*count+i,c=(r+1)*count+j,d=r*count+j;if((i+r)%2)indices.push(a,b,d,b,c,d);else indices.push(a,b,c,a,c,d)}
 for(const t of T.ShapeUtils.triangulateShape(contours[0],[]))indices.push(...t);const last=(profile.length-1)*count;for(const t of T.ShapeUtils.triangulateShape(contours.at(-1),[]))indices.push(last+t[2],last+t[1],last+t[0]);
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo=geo.toNonIndexed();geo.computeVertexNormals();geo.computeBoundingSphere();
 // Black flags and small white light cards create jewellery-style contrast.
 const studio=new T.Scene();studio.background=new T.Color(.075,.078,.095);const cards=[[[-4,3,4],[2,5],[5,5.2,6]],[[4,5,-3],[2,4],[7,7,7]],[[3,-1,5],[1,4],[3,3.4,4]],[[0,5,0],[5,2],[3.5,3.5,3.5]],[[-5,-2,-3],[1.5,3],[1.1,.7,1.8]]];for(const [position,size,color] of cards){const m=new T.Mesh(new T.PlaneGeometry(...size),new T.MeshBasicMaterial({color:new T.Color(...color),side:T.DoubleSide,toneMapped:false}));m.position.fromArray(position);m.lookAt(0,0,0);studio.add(m)}
 const environment=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});new T.CubeCamera(.01,50,environment).update(renderer,studio);studio.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
 // Capture the actual faceted rear surface from inside the gem. Store normal
 // plus distance, then use it for a bounded internal-reflection approximation.
 const normalScene=new T.Scene();normalScene.background=new T.Color(0,0,0);const normalMat=new T.ShaderMaterial({side:T.BackSide,vertexShader:`varying vec3 n,p;void main(){n=normal;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 n,p;void main(){gl_FragColor=vec4(normalize(n)*.5+.5,length(p));}`});normalScene.add(new T.Mesh(geo,normalMat));const normalTarget=new T.WebGLCubeRenderTarget(512,{type:T.HalfFloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter});new T.CubeCamera(.005,5,normalTarget).update(renderer,normalScene);normalMat.dispose();
 const uniforms={echo:{value:new T.Vector3()},landing:{value:0},environment:{value:environment.texture},surfaces:{value:normalTarget.texture},orientation:{value:new T.Matrix3()},orientationInverse:{value:new T.Matrix3()},opacity:{value:1}};
 const material=new T.ShaderMaterial({uniforms,transparent:true,depthTest:false,depthWrite:false,vertexShader:`varying vec3 wp,lp,ln;void main(){vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;lp=position;ln=normal;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`
 uniform samplerCube environment,surfaces;uniform mat3 orientation,orientationInverse;uniform float opacity,landing;uniform vec3 echo;varying vec3 wp,lp,ln;
 vec3 environmentColor(vec3 d){return textureCube(environment,normalize(orientation*d)).rgb;}
 void main(){vec3 V=normalize(orientationInverse*(cameraPosition-wp)),N=normalize(ln);float nv=clamp(dot(N,V),0.,1.);float ior=2.38;float f0=pow((ior-1.)/(ior+1.),2.);float entryF=f0+(1.-f0)*pow(1.-nv,5.);vec3 result=environmentColor(reflect(-V,N))*entryF;
 vec3 ray=refract(-V,N,1./ior),p=lp+ray*.006;vec3 energy=vec3(1.-entryF);for(int bounce=0;bounce<4;bounce++){
 float b=dot(p,ray);float t=-b+sqrt(max(.001,b*b-dot(p,p)+1.35));vec3 estimate=p+ray*t;vec4 surface=textureCube(surfaces,normalize(estimate));vec3 hitN=normalize(surface.rgb*2.-1.);float distance=max(.18,surface.a);vec3 hit=normalize(estimate)*distance;
 vec3 exitRay=refract(ray,-hitN,ior);float incidence=clamp(abs(dot(ray,hitN)),0.,1.);float F=f0+(1.-f0)*pow(1.-incidence,5.);float canExit=step(.001,dot(exitRay,exitRay));F=mix(1.,F,canExit);
 if(canExit>.5){vec3 r=environmentColor(exitRay+hitN*.004),g=environmentColor(exitRay),bl=environmentColor(exitRay-hitN*.005);result+=energy*(1.-F)*vec3(r.r,g.g,bl.b);}
 energy*=F*vec3(.985,.975,1.);ray=reflect(ray,hitN);p=hit+ray*.008;
 }
 result+=energy*environmentColor(ray)*.55;result*=vec3(.96,.965,1.);result+=vec3(.006,.005,.014);
 #ifdef MIRROR_END
 vec3 tint=mix(vec3(.17,.48,1.),vec3(1.,.19,.42),smoothstep(-.5,.52,lp.x+.24*ln.y));
 float fire=.5+.5*sin(dot(ray,vec3(7.,12.,4.))+lp.y*4.);
 result=result*(.32+tint*.72)+tint*(.018+.28*fire*fire)+vec3(.045,.018,.087)*(1.-nv);
 vec3 flare=normalize(orientation*reflect(-V,N));
 float angle=dot(flare,normalize(vec3(-.38,.73,.57)));
 vec3 prism=exp(-abs(vec3(angle)-vec3(.988,.981,.974))*320.);
 result+=prism*.83+vec3(.94,.81,.74)*pow(1.-nv,6.)*.22;
 vec3 gap=wp-vec3(1.09,1.37,-11.35);
 ${response`result+=echo*(.23+.76*pow(1.-nv,2.)+.34*max(0.,flare.y));`}
 result+=landing*vec3(1.,.44,.072)*exp(-2.9*dot(gap,gap))*(.31+.69*nv);
 ${light`
 // Reflected light strips follow the rotating facets, not screen coordinates.
 float skyStrip=exp(-abs(flare.y-.43+.31*flare.x)*26.);
 float horizon=exp(-abs(flare.y+.48-.14*flare.z)*34.);
 float edgeLight=pow(1.-nv,3.);
 float value=dot(result,vec3(.2126,.7152,.0722));
 result*=mix(vec3(.52,.54,.76),vec3(1.02,.99,1.02),smoothstep(.09,.72,value));
 result+=vec3(.54,.83,1.)*skyStrip*(.34+.52*edgeLight);
 result+=vec3(1.,.48,.29)*horizon*(.33+.41*fire);
 result+=echo*(.16+.37*skyStrip)*edgeLight;
 `}
 result=result/(1.+result*.49);
 ${light`vec3 hot=max(result-.69,0.);result-=hot-hot/(1.+hot*3.35);`}
 #endif
 gl_FragColor=vec4(result,opacity);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const rotationOnly=new T.Matrix4();
 const rock=new T.Mesh(geo,material);rock.name='Heart_Brilliant';rock.renderOrder=1004;rock.onBeforeRender=()=>{if(rock.scale.x!==0&&rock.matrixWorld.elements[0]**2+rock.matrixWorld.elements[1]**2+rock.matrixWorld.elements[2]**2>1e-10)uniforms.orientation.value.setFromMatrix4(rotationOnly.extractRotation(rock.matrixWorld));uniforms.orientationInverse.value.copy(uniforms.orientation.value).transpose()};
 const seams=new T.LineSegments(new T.EdgesGeometry(geo,25),new T.LineBasicMaterial({color:'#dfe5ff',transparent:true,opacity:.02,blending:T.AdditiveBlending,depthTest:false,depthWrite:false}));seams.renderOrder=1005;
 return {rock,seams};
}

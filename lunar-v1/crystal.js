import {live,response,light} from '../response.js';
import * as T from '../vendor/three.js';
const vert=`
varying vec3 wp,N,local;
void main(){
 wp=(modelMatrix*vec4(position,1.)).xyz;
 N=normalize(mat3(modelMatrix)*normal);local=position;
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`;
const shared=`
uniform float awake,t,travel;
uniform vec3 amber;
// Project the same moving emitter onto the mineral seams and the curved glass.
vec3 amberLight(vec3 P,vec3 normal,vec3 refl,float edge){
 vec3 L=amber-P;
 float decay=smoothstep(.015,.12,travel)*(1.-smoothstep(.66,.79,travel));
 float power=decay/(1.+1.45*dot(L,L));
 L=normalize(L+vec3(.0001));
 float caustic=pow(max(0.,dot(refl,L)),26.);
 return vec3(1.,.48,.12)*power*(.48+.65*max(dot(normal,L),0.)+caustic*2.4+edge);
}
vec3 shoulder(vec3 rgb){
 ${light`
 // Preserve hue as the highest channel approaches the display limit.
 float peak=max(rgb.r,max(rgb.g,rgb.b));
 float spill=max(peak-.78,0.);
 float compression=spill/(1.+4.65*spill);
 float retain=(.78+compression)/max(.78,peak);
 rgb*=mix(1.,retain,.31);
 `}
 vec3 h=max(rgb-.79,0.);
 return min(rgb,vec3(.79))+h/(1.+h*4.3);
}
uniform sampler2D sky,cloud;
varying vec3 wp,N,local;
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float dust(vec2 p){
 vec2 i=floor(p),d=fract(p)-.5;float h=hash(i);
 return step(.92,h)*exp(-dot(d,d)*92.)*(.6+.4*cos(h*120.+t));
}
vec3 gold=vec3(1.,.49,.145),lav=vec3(.68,.62,1.);
vec3 env(vec3 a){
 vec2 uv=vec2(.5+.45*a.x,.53+.44*a.y);
 vec3 e=texture2D(sky,uv).rgb;
 float strip=pow(max(0.,1.-abs(dot(a,normalize(vec3(.37,.76,.53)))-.34)),55.);
 float line=pow(max(0.,1.-abs(a.y+.22)),48.);
 return e*mix(vec3(.32,.34,.62),vec3(1.),awake)+
 (strip*vec3(.86,.86,1.)+gold*line*awake)*1.35;
}
vec2 cell(vec2 p){
 vec2 i=floor(p),f=p-i;float n=9.,s=9.,id=0.;
 for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){
  vec2 b=vec2(float(j),float(k));
  vec2 d=b+vec2(hash(i+b),hash(i+b+67.))-f;
  float h=dot(d,d);
  if(h<n){s=n;n=h;id=hash(i+b+12.);}
  else s=min(s,h);
 }
 return vec2(sqrt(s)-sqrt(n),id);
}
`;
const stone=`
void main(){
 vec3 I=normalize(wp-cameraPosition),n=normalize(N);
 vec2 p=local.xy+local.z*vec2(.33,-.25);
 vec2 uv=p*1.18;
 vec2 cut=cell(uv);
 vec2 inc=cell((p+.16*I.xy)*3.1);
 vec3 norm=normalize(n+.36*vec3(cut.y-.5,fract(cut.y*13.)-.5,0.));
 float f=pow(1.-max(0.,dot(-I,n)),3.);
 vec3 R=reflect(I,norm),ray=refract(I,norm,.645);
 vec2 q=p+.38*ray.xy;
 float neb=noise(q*2.4)*.55+noise(q*6.8)*.3+noise(q*23.)*.15;
 vec3 e=env(R);
 vec3 base=mix(vec3(.035,.013,.102),vec3(.26,.078,.42),smoothstep(.29,.78,neb));
 base*=.55+.75*inc.y;
 base+=lav*(dust(q*25.)*.68+dust((p+.12*ray.xy)*52.)*.46);
 base+=vec3(.09,.13,.29)*smoothstep(.49,.71,neb)*(.5+.5*inc.y);
 base+=vec3(.115,.031,.165)*inc.y*pow(1.-min(inc.x,1.),7.);
 vec3 col=base*(.15+.26*awake)+e*(.024+pow(cut.y,4.)*.38+.82*f);
 col+=vec3(.74,.81,1.)*smoothstep(.65,.99,R.y)*(.22+.52*cut.y);
 col+=vec3(.76,.88,1.)*pow(max(0.,dot(R,normalize(vec3(-.84,.48,.25)))),36.);
 float rim=1.-smoothstep(0.,.22,abs(length(wp.xy)-2.05));
 float shine=pow(max(0.,dot(R,normalize(vec3(-.68,.36,.65)))),110.);
 vec2 broken=(uv+.15*ray.xy)*.87+vec2(noise(uv*6.),noise(uv*8.+8.))*.056+noise(uv*33.)*.018;
 vec2 seam=cell(broken);
 float line=1.-smoothstep(.003,.011+min(.025,fwidth(seam.x)),seam.x);
 float hot=smoothstep(.36,.77,noise(p*2.+.2))*awake;
 float vein=exp(-abs(sin(14.*q.x+7.*q.y+neb*13.))*20.);
 col*=mix(vec3(.75,.68,.88),vec3(1.),smoothstep(.12,.84,f+.52*neb));
 ${response`
 float flow=.5+.5*cos(6.*atan(wp.y,wp.x)+neb*6.-t*.83-travel*7.);
 float charge=smoothstep(.16,.63,travel);
 col+=gold*awake*(.15+.57*charge)*flow*flow*(.12+.68*line+.49*vein);
 `}
 col+=lav*vein*.11*(.38+inc.y);
 col+=amberLight(wp,n,R,line*1.45+exp(-seam.x*14.));
 col+=gold*(line*1.14+exp(-seam.x*19.)*.65)*hot;
 col+=vec3(1.,.32,.052)*awake*(rim*(.59+cut.y*.77)+.20*pow(max(0.,-R.y),6.));
 ${light`
 // A cool sky strip above and a warm horizon below, broken by mineral facets.
 float stripLight=exp(-abs(R.y-.39-.12*R.x)*15.);
 float bevel=exp(-abs(seam.x-.016)*80.);
 col*=mix(vec3(.84,.88,1.04),vec3(1.),smoothstep(.02,.41,neb));
 col+=vec3(.43,.71,1.)*(.35*stripLight+.18*bevel)*(.23+.77*f);
 col+=gold*.23*exp(-abs(R.y+.18)*24.)*awake*(.42+inc.y);
 `}
 col+=vec3(1.,.89,.78)*shine+lav*exp(-cut.x*185.)*.17;
 gl_FragColor=vec4(shoulder(col),1.);
}`;
const glass=`
void main(){
 vec3 n=normalize(N),I=normalize(wp-cameraPosition);
 float f=1.-clamp(-dot(I,n),0.,1.);
 vec3 R=reflect(I,n);
 vec2 v=vec2(dot(n,vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])),dot(n,vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])));
 vec2 uv=.5+vec2(-.047,.011)+v*vec2(.42,.495)*(.83+.32*f)+I.xy*.08;
 vec2 fringe=v*.009*f*f;
 vec3 day=texture2D(cloud,uv).rgb;
 day.r=texture2D(cloud,uv+fringe).r;
 day.b=texture2D(cloud,uv-fringe).b;
 day=mix(day,day*vec3(1.29,.84,.71),.64);
 float sun=length(v-vec2(-.59,.065));
 day+=vec3(1.,.57,.14)*(.98*exp(-sun*7.)+1.8*(1.-smoothstep(.025,.043,sun)));
 vec3 night=texture2D(sky,uv).rgb*vec3(.21,.19,.47)+lav*(dust(uv*128.)+dust(uv*58.));
 vec3 col=mix(night,day,awake);
 col+=env(R)*(.044+.39*f*f);
 col+=mix(lav,gold,awake)*(.58*exp(-abs(f-.71)*23.)+.64*pow(f,5.));
 col+=vec3(1.,.92,.85)*pow(max(0.,dot(R,normalize(vec3(-.51,.74,-.32)))),430.)*.83;
 float inside=smoothstep(.68,.89,travel);
 vec2 worldUV=vec2(.46,.51)+I.xy*vec2(.41,.62);
 vec3 inner=mix(texture2D(sky,worldUV).rgb*vec3(.21,.19,.47)+lav*dust(worldUV*112.),texture2D(cloud,worldUV).rgb*vec3(1.14,.94,.84),awake);
 col+=amberLight(wp,n,R,f*.8);
 col+=vec3(.32,.49,.78)*exp(-abs(f-.56)*74.)*(.55+.45*R.y);
 ${light`
 float rimSky=smoothstep(-.32,.48,R.y);
 float optical=1.-smoothstep(.0,.97,1.-f);
 vec3 rimColor=mix(vec3(1.,.49,.17),vec3(.36,.69,1.),rimSky);
 col*=exp(-vec3(.21,.13,.035)*optical);
 col+=rimColor*(.21*optical+.32*exp(-abs(f-.62)*46.));
 col+=vec3(.66,.83,1.)*exp(-abs(R.y-.32+.16*R.x)*45.)*(.045+.42*f);
 `}
 col=mix(col,inner,inside);
 ${response`
 float range=length(wp.xy-vec2(-.30,.23));
 float pre=smoothstep(.42,.65,travel)*(1.-smoothstep(.67,.74,travel));
 col+=gold*pre*(.19*exp(-range*2.)+.31*exp(-abs(range-.12-.6*(1.-pre))*32.));
 float arc=atan(range,max(.08,abs(n.z)*2.));
 float echo=arc-3.65*(travel-.68);
 col+=gold*smoothstep(.68,.71,travel)*(1.-smoothstep(.76,.82,travel))*(.34*exp(-abs(echo)*62.)+.13*exp(-abs(echo+.14)*49.));
 `}
 float wave=length(wp.xy-vec2(-.30,.23))-(travel-.67)*7.;
 col+=mix(lav,gold,awake)*exp(-abs(wave)*19.)*smoothstep(.64,.69,travel)*(1.-inside);
 gl_FragColor=vec4(shoulder(col),1.);
}`;
const trim=`
void main(){
 vec3 n=normalize(N),I=normalize(wp-cameraPosition),R=reflect(I,n);
 vec3 col;
 #if KIND==1
 col=(vec3(.18,.046,.012)+env(R)*vec3(1.65,.91,.31))*(.48+.8*awake);
 #elif KIND==2
 col=mix(lav*.18,vec3(1.,.72,.34),awake)*(1.0+.28*sin(wp.x*2.+t*.3));
 #elif KIND==3
 col=vec3(.13,.04,.17)+env(R)*.68+gold*pow(abs(R.y),4.)*.45+gold*awake*exp(-length(local.xy)*6.)*1.7;
 #else
 col=mix(lav,vec3(1.,.93,.54),awake)*1.34;
 #endif
 gl_FragColor=vec4(shoulder(col),1.);
}`;
export function finish(obj,u){
 const name=obj.name;
 const kind=name.startsWith('Orbit')?2:name==='Star'?3:name==='Heart'?4:1;
 return new T.ShaderMaterial({side:name==="Orb"?T.DoubleSide:T.FrontSide,uniforms:u,defines:{KIND:kind},vertexShader:vert,fragmentShader:shared+((name==='Luna'||name.startsWith('Finial'))?stone:name==='Orb'?glass:trim),toneMapped:false});
}

import {MathUtils,Vector3,Quaternion} from '../../vendor/three.js';
import {galleryStart,galleryStep,galleryEnd,galleryCount} from '../movie.js';

const {smoothstep:S,clamp}=MathUtils;
const windowed=(p,a,b,c,d)=>S(p,a,b)*(1-S(p,c,d));
const pi=Math.PI;
const initial=new Quaternion();
const ahead=new Vector3();

// All moves are functions of story position. Reversing the wheel retraces the shot.
export const direction={
  butterfly(eye,aim,p,aspect){
    const w=windowed(p,.045,.265,.53,.735);
    const reach=w*Math.min(1,aspect);
    const sweep=S(p,.13,.65);
    eye.x+=reach*(-2.65+4.5*sweep);
    eye.y+=w*(.78*Math.cos(2*pi*sweep)-.5);
    eye.z-=w*1.62;
    aim.x+=reach*.34*(1-1.6*sweep);
    aim.y+=w*.24*Math.sin(2*pi*sweep-.7);
  },
  passage(cam,p,z){
    // Follow a shallow S through the clear centre of the glass corridor.
    const t=clamp((p-.222)/.101,0,1);
    const envelope=Math.sin(pi*t)**2;
    const angle=2*pi*t-.52;
    const side=Math.min(1,cam.aspect);
    cam.position.x+=1.72*side*envelope*Math.sin(angle);
    cam.position.y+=.86*envelope*Math.cos(angle);
    cam.lookAt(.82*side*envelope*Math.sin(angle+.94),.55*envelope*Math.cos(angle+.8),-z-32+20.5*S(t,0,.08));
    cam.rotateZ(.145*envelope*Math.cos(angle-.26));
  },
  whale(cam,subject,p,aspect){
    const w=windowed(p,.055,.32,.51,.82);
    if(!w)return;
    // Dolly below the belly and lift the gaze along the whale's ascent.
    const arc=S(p,.135,.68);
    const side=w*Math.min(1,aspect);
    cam.translateX(side*(2.55-5.4*arc));
    cam.translateY(-w*(1.38+1.05*Math.sin(pi*arc)));
    cam.translateZ(w*(2.2-5*S(aspect,.6,1.75)));
    ahead.copy(subject);
    ahead.x+=side*(1-arc)*1.65;
    ahead.y-=.68*w;
    // Ease into tracking only after the whale enters the composition.
    const start=initial.copy(cam.quaternion);
    cam.lookAt(ahead);
    cam.quaternion.slerp(start,1-.82*w);
    cam.rotateZ(.087*w*(1-2*arc));
  },
  chase(cam,aim,t,narrow){
    const takeoff=windowed(t,-.034,.13,.14,.43);
    const arc=windowed(t,.08,.49,.7,1.06);
    const dive=windowed(t,.915,1.16,1.37,1.8);
    cam.position.x+=narrow*(1.9*takeoff-3.6*arc+1.6*dive);
    cam.position.y+=-.98*takeoff+.95*arc+1.7*dive;
    cam.position.z+=-.84*takeoff-1.52*arc+1.95*dive;
    aim.x+=narrow*(.65*takeoff-.68*arc+.21*dive);
    // Let the nose pitch before the eye line tips over the cloud bank.
    aim.y+=.46*takeoff+.97*windowed(t,.905,1.016,1.035,1.22)-.38*dive;
    return -.075*takeoff+.108*arc-.093*dive;
  },
  finale(cam,travel,aspect){
    const side=Math.min(1,aspect),p=travel+3.93;
    const orbit=windowed(travel,.16,.37,.56,.855);
    const theta=orbit*(.34-.64*S(travel,.32,.73))*side;
    const close=windowed(travel,.62,.895,.91,1.16);
    const radius=10-.89*close+orbit*.7;
    cam.position.set(radius*Math.sin(theta),.75*orbit*Math.sin(6*travel),radius*Math.cos(theta)-10);
    const browse=windowed(p,5.04,galleryStart,galleryEnd,galleryEnd+.5);
    const seg=clamp((p-galleryStart)/galleryStep,0,galleryCount-1);
    const pause=Math.cos(2*pi*seg);
    const arc=Math.sin(pi*seg);
    cam.position.x+=side*browse*(.87*arc+.31*Math.cos(pi*seg));
    cam.position.y+=browse*(-.37+.26*arc);
    cam.position.z+=browse*(.16-.67*pause)*side;
    cam.position.z+=1.42*windowed(p,galleryEnd,galleryEnd+.52,7.46,7.81);
    cam.lookAt(0,-.39*browse+.28*close,-10+2.7*browse);
    cam.rotateZ(.055*orbit-.034*arc*browse);
  }
};

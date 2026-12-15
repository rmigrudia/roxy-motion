import {MathUtils as M} from './vendor/three.js';
export function sceneFades(p){
 const tunnelIn=M.smoothstep(p,.18,.25);
 const cloudIn=M.smoothstep(p,.33,.40);
 const nightIn=M.smoothstep(p,.72,.82);
 return {hero:1-tunnelIn,tunnel:tunnelIn*(1-cloudIn),
  cloudBackdrop:cloudIn*(1-M.smoothstep(p,.825,.84)),
  clouds:cloudIn*(1-nightIn),night:nightIn};
}

// Shared display-space shoulder. Keep dark values intact and roll off bright channels.
import {light} from './response.js';
export const grade=`
vec3 finishLight(vec3 rgb, float warmth){
 vec3 c=max(rgb,vec3(0.));
 float y=dot(c,vec3(.2126,.7152,.0722));
 c+=vec3(.010,.009,.025)*(1.-smoothstep(.05,.56,y));
 c*=vec3(1.+warmth*.045,1.,1.-warmth*.033);
 ${light`
 // Split-tone the middle values, preserve black detail and neutral whites.
 float mid=smoothstep(.035,.32,y)*(1.-smoothstep(.56,.98,y));
 float cool=1.-smoothstep(.09,.51,y);
 c+=mid*mix(vec3(.023,.005,-.009),vec3(-.012,.008,.029),cool);
 c+=.11*(y-.39)*mid;
 c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.+.055*mid);
 float peak=max(c.r,max(c.g,c.b));
 float over=max(0.,peak-.77);
 c*=mix(1.,(.77+over/(1.+4.35*over))/max(peak,.77),.28);
 c=max(c,vec3(0.));
 `}
 vec3 excess=max(c-.80,0.);
 return min(c,vec3(.80))+excess/(1.+4.85*excess);
}
`;

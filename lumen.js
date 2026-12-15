// Shared display-space shoulder. Keep dark values intact and roll off bright channels.
export const grade=`
vec3 finishLight(vec3 rgb, float warmth){
 vec3 c=max(rgb,vec3(0.));
 float y=dot(c,vec3(.2126,.7152,.0722));
 c+=vec3(.010,.009,.025)*(1.-smoothstep(.05,.56,y));
 c*=vec3(1.+warmth*.045,1.,1.-warmth*.033);
 vec3 excess=max(c-.80,0.);
 return min(c,vec3(.80))+excess/(1.+4.85*excess);
}
`;

// One linear-light grade for the painted opening and the animated sea, so
// the water boundary cannot reveal two different exposures or sky colours.
export const openingGradeGLSL=`
vec3 gradeOpening(vec3 source){
  vec3 c=max(source,vec3(0.));
  float luminance=dot(c,vec3(.2126,.7152,.0722));
  float gold=smoothstep(.012,.16,c.r-c.b);
  float middle=smoothstep(.012,.065,luminance)*(1.-smoothstep(.38,.85,luminance));
  // Open the blue-violet middle values while keeping the deepest obsidian
  // dark, and preserve the warm star, sunset and molten reflections.
  vec3 balance=mix(vec3(.88,1.22,1.20),vec3(1.),gold);
  c=c*balance*mix(1.90,1.16,gold)/(1.+c*.18);
  c+=vec3(.008,.065,.075)*middle*(1.-gold);
  return c;
}
`;

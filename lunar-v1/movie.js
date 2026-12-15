// Seconds to scroll position. Ease into each frame of the gallery.
export const galleryStart=5.24, galleryStep=.18, galleryCount=10;
export const galleryEnd=galleryStart+(galleryCount-1)*galleryStep;
export const storyEnd=7.84;
const marks=[[0,0],[1.5,0],[9,.7],[11,.843],[15,1.4],[20,1.81],[25,2.27],[28,2.48],[33,2.9],[36,3.286],[39,3.635],[43,4.066],[46,4.32],[51,4.829],[54,5.04]];
for(let i=0;i<galleryCount;i++) marks.push([56+i*2,galleryStart+i*galleryStep],[56.8+i*2,galleryStart+i*galleryStep]);
marks.push([79,7.45],[83,storyEnd],[86,storyEnd]);
export const duration=marks.at(-1)[0];
const slope=i=>(marks[i+1][1]-marks[i][1])/(marks[i+1][0]-marks[i][0]);
function tangent(i){
 if(!i||i===marks.length-1)return 0;
 const a=slope(i-1),b=slope(i);
 return a*b?2*a*b/(a+b):0;
}
export function sample(t){
 const i=marks.findIndex(m=>m[0]>t)-1;
 if(i<0)return t<=0?0:storyEnd;
 const [start,a]=marks[i],[end,b]=marks[i+1],d=end-start,x=(t-start)/d;
 return a+(b-a)*x*x*(3-2*x)+d*x*(1-x)*((1-x)*tangent(i)-x*tangent(i+1));
}
export function seek(p){
 if(p<=0)return 0;
 let lo=0,hi=duration;
 for(let i=0;i<28;i++){
  const mid=(lo+hi)/2;
  if(sample(mid)<p)lo=mid;else hi=mid;
 }
 return lo;
}

// Scroll space is independent of the artwork's existing animation timeline.
// Compress the cloud descent without changing its density or vertical path.
const points=[[0,0],[.425,.425],[.64,.755],[1,1]];
function remap(value,reverse=false){
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],axis=reverse?1:0,out=1-axis;
  if(value<=b[axis])return a[out]+(b[out]-a[out])*(value-a[axis])/(b[axis]-a[axis]);
 }return 1;
}
export const timeline=p=>remap(p);
export const scrollPosition=p=>remap(p,true);
export function createSceneFlow(){
 const anchors=[0,.1,.244,.346,.421,.524,.646];
 // Match the existing gallery's eased helix positions, one stop per card.
 for(let i=0;i<10;i++){
  let lo=0,hi=1;
  for(let n=0;n<32;n++){const t=(lo+hi)/2;if(t*t*(3-2*t)<i/9)lo=t;else hi=t;}
  const anchor=.76+.24*(.035+(lo+hi)/2*.94);
  if(anchor>=.81)anchors.push(anchor); // never park halfway through night's fade
 }
 anchors.push(1);
 const stops=anchors.map(scrollPosition);
 const extent=()=>Math.max(1,document.documentElement.scrollHeight-innerHeight);
 let pending=false,lastInput=0,direction=0,held=false,animation=null,lastY=scrollY,snapTarget=null;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function cancel(){animation=null;snapTarget=null;}
 function input(dir){cancel();pending=true;lastInput=performance.now();if(dir)direction=dir;}
 addEventListener('wheel',e=>{if(!e.ctrlKey&&e.deltaY)input(Math.sign(e.deltaY));},{passive:true});
 addEventListener('keydown',e=>{
  if(e.target.closest?.('input,textarea,select,button,[contenteditable]'))return;
  const dirs={ArrowDown:1,PageDown:1,' ':e.shiftKey?-1:1,End:1,ArrowUp:-1,PageUp:-1,Home:-1};
  if(e.key in dirs)input(dirs[e.key]);
 });
 addEventListener('touchstart',()=>{held=true;input(0);},{passive:true});
 addEventListener('touchend',()=>{held=false;lastInput=performance.now();},{passive:true});
 addEventListener('touchcancel',()=>{held=false;pending=false;},{passive:true});
 addEventListener('pointerdown',e=>{if(e.clientX>=document.documentElement.clientWidth){held=true;input(0);}},{passive:true});
 addEventListener('pointerup',()=>{if(held){held=false;lastInput=performance.now();}},{passive:true});
 addEventListener('scroll',()=>{
  const delta=scrollY-lastY;lastY=scrollY;
  if(!animation&&pending){if(Math.abs(delta)>.5)direction=Math.sign(delta);lastInput=performance.now();}
 },{passive:true});
 return {update(now,disabled=false){
  if(disabled){cancel();pending=false;return;}
  if(animation){
   const t=Math.min(1,(now-animation.start)/animation.duration),e=t*t*(3-2*t);
   scrollTo(0,animation.from+(animation.to-animation.from)*e);
   if(t===1)animation=null;
   return;
  }
  if(!pending||held||now-lastInput<300)return;
  pending=false;
  const at=scrollY/extent();
  // Proximity snapping avoids dragging users across an entire scene. Prefer
  // a stop in their direction; never pull a downward gesture back uphill.
  const choices=stops.filter(s=>(!direction||(s-at)*direction>=-.001)&&Math.abs(s-at)<.035);
  if(!choices.length)return;
  const nearest=choices.reduce((a,b)=>Math.abs(a-at)<Math.abs(b-at)?a:b);
  if(Math.abs(nearest-at)<.0004)return;
  snapTarget=nearest;
  if(reduced.matches){scrollTo(0,nearest*extent());return;}
  animation={from:scrollY,to:nearest*extent(),start:now,duration:550+Math.abs(nearest-at)*7000};
 },state(){return {snapping:!!animation,snapTarget,stops};}};
}

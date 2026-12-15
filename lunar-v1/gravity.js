import * as T from '../vendor/three.js';
const {smoothstep:S,clamp}=T.MathUtils;
// Exact critically damped spring, so a slow frame never causes a bounce.
class Spring {
 value=0; velocity=0;
 reset(x=0){this.value=x;this.velocity=0}
 step(target,rate,dt){
  const e=Math.exp(-rate*dt),x=this.value-target,c=this.velocity+rate*x;
  this.value=target+(x+c*dt)*e;
  this.velocity=(this.velocity-rate*c*dt)*e;
  return this.value;
 }
}

export function gravity(){
 const speed=new Spring(),bank=new Spring(),track=new Spring();
 const m={
  roll:0,rush:0,drift:0,focus:0,
  reset(){track.reset();speed.reset();bank.reset();},
  advance(current,goal,dt){
   if(Math.abs(current-goal)<.0001){track.reset(goal);return goal}
   const deep=S(current,1.35,1.65)*(1-S(current,2,2.32));
   const rate=23-6*deep+4*S(current,5,5.3);
   track.value=current;
   const next=track.step(goal,rate,dt);
   const limit=dt*((1.32-.65*S(current,2.02,2.31))+Math.abs(goal-current)*2.6);
   const delta=clamp(next-current,-limit,limit);
   if(Math.abs(delta)>=limit&&dt>0)track.velocity=delta/dt;
   if((goal-current)*(goal-current-delta)<=0){track.reset(goal);return goal}
   return current+delta;
  },
  update(pos,prev,dt,still,manual){
   const jump=Math.abs(pos-prev)>.42;
   if(still||jump){m.reset();m.roll=m.rush=m.drift=m.focus=0;return}
   const velocity=clamp((pos-prev)/Math.max(.001,dt),-1,1);
   const signed=speed.step(velocity,Math.abs(velocity)>.01?17:10,dt);
   m.rush=S(Math.abs(signed),.018,manual?.46:.27);
   m.drift=clamp(signed*2,-1,1);
   const turn=Math.cos(11.75*(pos-2.302))*S(pos,2.3,2.58)*(1-S(pos,3.36,3.77));
   m.roll=bank.step(.065*turn*m.drift+.02*m.drift*Math.sin(pos*5),8,dt);
   // The same bank crosses both sides of each dissolve.
   m.focus=S(pos,.09,.33)*(1-S(pos,.49,.7));
  },
  frame(cam,strength=1){
   cam.rotateZ(m.roll*strength);
  }
 };
 return m;
}

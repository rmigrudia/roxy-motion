import {seek as timeAt,galleryStart,galleryStep,galleryCount} from './movie.js';

const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const hz=n=>440*2**((n-69)/12);
// Two-bar phrases in D major / B minor. The descending answer returns at the landing.
const harmony=[
 [38,57,61,64,66],[33,52,59,61,64],[35,54,57,62,66],[31,50,54,59,62],
 [35,54,57,62,66],[30,52,57,61,66],[31,50,54,59,62],[38,57,61,64,66],
 [33,52,57,59,64],[35,54,57,62,66],[31,50,54,59,62],[33,52,57,62,64],
 [31,50,54,59,62],[38,54,57,61,64],[35,54,57,62,66],[33,52,57,61,64],
 [31,50,54,59,62],[38,54,57,61,64],[31,50,54,59,62],[33,52,57,62,64],
 [38,57,61,64,66],[38,54,57,62,66]
];
const melody=[
 [69,0,76,78,0,0,74,0],[73,0,0,71,69,0,64,0],[66,0,69,0,74,0,0,0],[71,0,0,0,0,0,0,0],
 [54,0,0,0,62,0,0,0],[61,0,0,0,0,0,0,0],[62,0,66,69,71,0,74,0],[78,0,0,76,74,0,69,0],
 [76,0,73,0,69,0,0,0],[66,0,69,0,74,0,73,0],[71,0,0,0,0,0,0,0],[64,0,69,0,71,0,73,0],
 [74,0,78,0,81,0,0,0],[78,0,0,76,74,0,0,0],[],[],[],[],[],[64,0,69,0,71,0,73,0],
 [69,0,76,78,0,0,74,0],[62]
];
const photos=[74,78,81,76,71,69,73,78,76,74];
export function score(ctx){
 const gain=(v,to)=>{const g=ctx.createGain();g.gain.value=v;g.connect(to);return g};
 const master=gain(0,ctx.destination),limiter=ctx.createDynamicsCompressor();
 limiter.threshold.value=-13;limiter.ratio.value=5;limiter.knee.value=9;limiter.connect(master);
 const notes=gain(.78,limiter),effects=gain(.85,limiter);
 // Two quiet echoes with different arrival times keep high notes off the centre.
 for(const side of [-1,1]){
  const delay=ctx.createDelay(),pan=ctx.createStereoPanner(),filter=ctx.createBiquadFilter();
  delay.delayTime.value=side<0?.375:.5625;pan.pan.value=side*.72;filter.frequency.value=2350;
  notes.connect(delay);delay.connect(filter);filter.connect(pan);pan.connect(gain(.21,limiter));
  filter.connect(gain(.34,delay));
 }
 const noise=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate);
 let seed=3709;const samples=noise.getChannelData(0);
 for(let i=0;i<samples.length;i++){seed=(1664525*seed+1013904223)>>>0;samples[i]=seed/2147483648-1}
 function env(dest,t,a,length,level,pan){
  const p=ctx.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan));p.connect(dest);
  const g=gain(0,p);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level,t+a);
  g.gain.exponentialRampToValueAtTime(.00001,t+length);
  return g;
 }
 function tone(t,hz,end,vol,len,attack,pan,dest=notes){
  const osc=ctx.createOscillator();
  osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(end,t+len*.72);
  osc.connect(env(dest,t,attack,len,vol,pan));osc.start(t);osc.stop(t+len+.01);
 }
 function bell(t,n,level,pan=0){
  const f=hz(n);
  for(const [mul,amp,len] of [[1,1,3.5],[2.001,.29,1.8],[3.008,.104,1.2],[5.04,.051,.66]])
   tone(t,f*mul*1.002,f*mul,level*amp,len,.014,pan);
 }
 function beat(t,index,level){
  const bar=Math.floor(index/8)%harmony.length,k=index%8,c=harmony[bar],n=melody[bar][k];
  if(!k){
   for(let i=0;i<c.length;i++){
    const f=hz(c[i]),pan=(i-2)*.21;
    for(const detune of [.998,1.002])tone(t+i*.049,f*detune,f*detune,(i?.033:.064)*level,8,1.54,pan+(detune-1)*70);
   }
  }
  if(n)bell(t,n,.124*level,.16*Math.sin(index));
  if(bar>=6&&bar<13&&k%2===1)bell(t,c[1+(k-1)/2],.038*level,-.36);
 }
 function wind(freq,pan){
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),st=ctx.createStereoPanner();
  src.buffer=noise;src.loop=true;filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=.55;
  src.connect(filter);filter.connect(st);const g=gain(0,effects);st.connect(g);st.pan.value=pan;
  src.start(0,Math.abs(freq%4.7));return {g:g.gain,f:filter.frequency,pan:st.pan};
 }
 const sea=wind(570,-.36),foam=wind(2950,.45),depth=wind(116,0),air=wind(980,0),wings=wind(5400,0);
 function wash(t,f,to,vol,len,pan=0){
  const s=ctx.createBufferSource(),b=ctx.createBiquadFilter();s.buffer=noise;b.type='bandpass';b.Q.value=.74;
  b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(to,t+len);
  s.connect(b);b.connect(env(effects,t,.055,len,vol,pan));s.start(t);s.stop(t+len);
 }
 let before=null,prevTime=-1,beatIndex=-1,lastCue=-10,lastPhoto=-10,manualStart=0,wasAuto=false,manualIndex=0;
 const played=new Map();
 function cue(t,p,pan){
  if(p===.71){[81,85,88].forEach((n,i)=>bell(t+i*.105,n,.096,pan));wash(t,1950,270,.29,2)}
  if(p===.91){tone(t,154,39,.22,2.7,.32,0,effects);wash(t,230,1890,.4,2.9)}
  if(p===1.65){for(const m of [1,2.007,3.02])tone(t,163*m,74*m,.19/m,4.1,.89,-.28,effects)}
  if(p===2.33){wash(t,4600,360,.75,2.65,-.38);wash(t+.13,2200,680,.63,2.8,.38);tone(t,113,43,.24,1.6,.05,0,effects)}
  if(p===3.12)wash(t,700,3200,.46,1.48,pan);
  if(p===3.62)for(let i=0;i<9;i++)wash(t+i*.076,4800-i*160,1450,.17,.36,pan);
  if(p===4.04){bell(t,81,.11,-.5);bell(t+.27,88,.08,.5)}
  if(p===4.83){tone(t,120,48,.25,2,.025,0,effects);[62,69,74,78,81,88].forEach((n,i)=>bell(t+i*.055,n,.104,i*.22-.55))}
  if(p===7.74)bell(t,90,.063,.24);
 }
 const cues=[.71,.91,1.65,2.33,3.12,3.62,4.04,4.83,7.74];
 function frame(t,p,seconds,auto,x,velocity){
  if(t-prevTime<.031&&auto===wasAuto)return;
  prevTime=t;
  const pan=Math.min(.82,Math.max(-.82,x||0)),speed=clamp(Math.abs(velocity)*3.2);
  const zone=(a,b,w)=>ease((p-a)/w)*(1-ease((p-b)/w));
  const surf=(1-ease((p-.32)/.46))+zone(3.22,3.91,.29),seaLevel=.66+.28*Math.sin(t*1.32)+.06*Math.sin(t*3.76);
  const dive=zone(1.14,2.21,.26),sky=zone(2.31,3.94,.22),tube=zone(.74,1.23,.2);
  const whoosh=zone(2.91,3.19,.19),wing=zone(.045,.57,.145);
  const smooth=(param,value)=>param.setTargetAtTime(value,t,.095);
  smooth(sea.g,.28*surf*seaLevel);smooth(foam.g,.082*surf*seaLevel**2);
  smooth(depth.g,.44*dive+.21*tube);smooth(depth.f,107+65*dive+speed*126);
  smooth(air.g,(tube*.5+sky*.22+whoosh*.2)*(.36+speed));
  smooth(air.f,480+whoosh*1360+speed*580);smooth(air.pan,pan*.8);
  smooth(wings.g,wing*(.017+.014*Math.sin(t*11)));smooth(wings.pan,pan);
  const restart=before!==null&&p<.02&&before>1;
  if(auto!==wasAuto||restart||before===null){
   manualStart=t;manualIndex=Math.floor((auto?seconds:timeAt(p))/4)*8;beatIndex=-1;
   if(restart)played.clear();
  }
  const index=auto?Math.floor(seconds*2+.0001):manualIndex+Math.floor((t-manualStart)*2);
  if(index!==beatIndex){
   if(auto){
    if(beatIndex===-1&&index%8)beat(t,index-index%8,.52);
    beat(t,index,1);
   }
   else {
    const k=(index-manualIndex)%16;
    const bar=Math.min(20,Math.floor(timeAt(p)/4));
    if(k<8||k===8)beat(t,bar*8+(k%8),k===8?.35:.68);
   }
   beatIndex=index;
  }
  if(before!==null&&!restart&&Math.abs(p-before)<.33){
   const cueKey=cues.find(k=>before<k&&k<=p);
   if(cueKey&&t-lastCue>.22&&t-(played.get(cueKey)??-10)>2.2){
    cue(t,cueKey,pan);lastCue=t;played.set(cueKey,t);
   }
   const slot=v=>Math.max(-1,Math.min(galleryCount-1,Math.round((v-galleryStart)/galleryStep)));
   const j=slot(p);
   if(j>=0&&j!==slot(before)&&p<7&&t-lastPhoto>.38){bell(t,photos[j],.102,.45*Math.sin(j*1.06));lastPhoto=t}
  }
  wasAuto=auto;before=p;
 }
 return {frame,master,photo:()=>bell(ctx.currentTime,86,.075),reset(){before=null;played.clear();lastCue=lastPhoto=-10}};
}


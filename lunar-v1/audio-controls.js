import {score} from './sound.js';
import {duration} from './movie.js';
export function createSound(){
 const nav=document.createElement('nav');
 nav.id='sound';
 nav.innerHTML='<button aria-pressed="false">♫ 开启声音</button><input hidden type="range" aria-label="音量" min="0" max="100" value="60">';
 document.body.append(nav);
 const [button,volume]=nav.children;
 let ctx,mix,enabled=false,paused=false,timer,fade=1;
 const active=()=>enabled&&!paused&&!document.hidden;
 function sync(){
  clearTimeout(timer);
  if(!ctx)return;
  const gain=mix.master.gain;
  if(active()&&ctx.state!=='running')ctx.resume().catch(()=>{button.textContent='重试声音'});
  gain.setTargetAtTime(active()?volume.valueAsNumber*.01*fade:0,ctx.currentTime,.025);
  if(!active())timer=setTimeout(()=>ctx.suspend(),140);
 }
 button.onclick=()=>{
  try{
   if(!ctx){ctx=new AudioContext();mix=score(ctx)}
   enabled=!enabled;
   volume.hidden=!enabled;
   button.textContent=enabled?'♫ 静音':'♫ 开启声音';
   button.setAttribute('aria-pressed',String(enabled));
   sync();
  }catch(error){button.textContent='声音不可用';console.warn(error)}
 };
 volume.oninput=sync;
 document.addEventListener('visibilitychange',sync);
 return {
  pause(){paused=true;sync()},
  resume(reset=false){if(!reset&&!paused&&fade===1)return;if(reset)mix?.reset();paused=false;fade=1;sync()},
  update(p,s,auto,x,v){
   if(!active()||ctx.state!=='running')return;
   const f=auto?Math.min(1,(duration-s)/3.4):1;
   if(f!==fade){fade=f;sync()}
   mix.frame(ctx.currentTime,p,s,auto,x,v);
  }
 };
}

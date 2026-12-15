export function installReel(reset){
 const old=location.pathname.endsWith('original.html');
 const params=new URLSearchParams(location.search);
 const rift=params.has('rift'),enabled=rift||params.has('flight');
 const bar=document.createElement('nav');
 bar.style.cssText='position:fixed;top:14px;right:14px;display:flex;gap:12px;align-items:center;white-space:nowrap;background:#120f23a8;border-radius:32px;padding:8px 17px;font:13px system-ui;backdrop-filter:blur(12px)';
 bar.innerHTML='<button style="margin:0;background:none;border:none;padding:4px" id="replay">重播跟拍</button><a style="color:white;text-decoration:none" href="'+(old?'index':'original')+'.html?flight">'+(old?'看新版':'看原版')+'</a>';
 if(rift){
  const v=Number(params.get('v')??3);
  bar.style.gap='9px';bar.style.padding='5px 12px';
  bar.innerHTML='<button id="replay" style="margin:0;padding:5px 7px;border:0">重播</button>'+
    ['原版','V1','V2','V3'].map((title,i)=>'<a href="?rift&v='+i+'" style="text-decoration:none;color:'+(v===i?'#ffd19a':'#fff')+'">'+title+'</a>').join('');
 }
 document.body.append(bar);
 if(enabled){
  document.querySelectorAll('header,.panel').forEach(el=>el.hidden=true);
 }else{
  bar.remove();
  const a=document.createElement('a');
  a.href='?flight';a.textContent='  预览跟拍';a.style.color='white';
  const b=a.cloneNode();b.href='?rift';b.textContent='  水晶隧道';b.style.color='#ffce98';
  document.querySelector('.panel').append(a,b);
 }
 let time=null;
 const extent=()=>document.documentElement.scrollHeight-innerHeight;
 function start(){
  const from=rift?.052:.30;
  time=0;scrollTo(0,from*extent());reset(from);
 }
 const stop=()=>{time=null};
 if(enabled){
  bar.querySelector('button').onclick=start;
  for(const e of ['wheel','touchstart','keydown','pointerdown'])addEventListener(e,stop,{passive:true});
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)start();
  else{const at=rift?.244:.49;scrollTo(0,at*extent());reset(at)}
 }
 // Continuous velocity at the release, turn and plunge.
 const keys=rift?[[0,.052,.023],[3,.13,.026],[6,.223,.019],[8,.262,.022],
  [9.55,.312,.022],[12,.346,.011],[15,.384,.019],[16.55,.422,.013],[21,.493,0]]:[[0,.30,.055],[2.6,.418,.019],[5.1,.451,.013],[9,.50,.011],[12,.566,.032],[15,.649,.024],[21,.8,0]];
 return dt=>{
  if(time===null)return false;
  time=Math.min(21,time+dt);
  const i=keys.findIndex(k=>k[0]>=time&&k[0]>0);
  const [a,x,u]=keys[i-1],[b,y,v]=keys[i],h=b-a,t=(time-a)/h;
  scrollTo(0,extent()*(x+(y-x)*t*t*(3-2*t)+h*t*(1-t)*(u*(1-t)-v*t)));
  if(time>=21)stop();
  return true;
 };
}


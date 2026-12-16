const {chromium}=require('../../.qa-tools/node_modules/playwright-core');
const {serve,chrome}=require('./local.cjs');
const fs=require('node:fs'),path=require('node:path');
const root=process.argv[2]?path.resolve(process.argv[2]):path.resolve(__dirname,'../..');
const fixed=process.env.ROXY_FIXED==='1';
const out=path.resolve(__dirname,'../proof',process.env.ROXY_RESULT||(process.argv[2]?'before.json':'after.json'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const segments=process.env.ROXY_SWEEP?[['破水',2.21,2.48],['云海',2.5,2.91],['俯冲',2.91,3.27],['全程',0,7.84]]:[['月冕',0,.63],['隧道',.88,1.29],['深海',1.5,2.12],['破水',2.21,2.48],['云海',2.5,3.19],['海面',3.3,3.91],['双机',4.1,4.94],['相册',5.24,6.68],['收尾',7,7.82]];
serve(root,async url=>{
 const b=await chromium.launch({executablePath:chrome,args:process.env.ROXY_GPU==='1'?['--force-high-performance-gpu']:['--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1,reducedMotion:'no-preference'});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 // Only the comparative run pins both revisions to their original highest presets.
 const pinned=new Set();
 if(fixed)await p.route('**/*',async route=>{
  const name=new URL(route.request().url()).pathname.split('/').pop();
  const rules={'quality.js':['function adapt(dt){','function adapt(dt){return;'],
   'stratus.js':['if(!film&&','if(false&&!film&&'],
   'astral.js':['if(!recording&&!compact){','if(false&&!recording&&!compact){'],
   'rift-stage.js':['if(++frames>=30){','if(false&&++frames>=30){']};
  if(!Object.hasOwn(rules,name))return route.continue();
  const response=await route.fetch(),body=await response.text();
  if(body.includes(rules[name][0]))pinned.add(name);
  await route.fulfill({response,body:body.replace(...rules[name])});
 });
 await p.addInitScript(()=>{
  const obs=new MutationObserver(()=>{
   const c=document.querySelector('canvas[data-ready=yes]');
   if(!c)return;
   obs.disconnect();
   requestAnimationFrame(()=>requestAnimationFrame(()=>window.startupMs=Math.round(performance.now())));
  });
  obs.observe(document,{attributes:true,attributeFilter:['data-ready'],subtree:true});
 });
 await p.goto(url+'?sea&motionTest');
 await p.waitForSelector('canvas[data-ready=yes]');
 await p.waitForLoadState('networkidle');
 if(fixed&&pinned.size!==4)throw Error('pin failed '+[...pinned]);
 await p.waitForTimeout(1800);
 const data=await p.evaluate(async segments=>{
  const c=document.querySelector('#c'),gl=c.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
  const renderer=gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER);
  const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  const progress=()=>JSON.parse(c.dataset.motion)[0];
  const wheel=delta=>c.dispatchEvent(new WheelEvent('wheel',{deltaY:delta*2400,cancelable:true}));
  const rows=[];
  for(const [name,start,end] of segments){
   // Settle after the preceding gesture, including the gallery snap timer.
   wheel(start-progress());
   const until=performance.now()+5000;
   while(Math.abs(progress()-start)>.001&&performance.now()<until)await frame();
   if(Math.abs(progress()-start)>.01)throw Error(name+' missed start '+progress());
   const duration=name==='全程'?12000:name==='俯冲'?2200:end===2.91?2800:1400;
   const widths=new Set(),samples=[];
   let time=await frame(),begin=time,prev=start;
   do{
    const target=start+(end-start)*Math.min(1,(time-begin+16)/duration);
    wheel(target-prev);prev=target;
    const next=await frame();samples.push(next-time);time=next;widths.add(c.width);
   }while(time-begin<duration);
   const sorted=samples.slice().sort((a,b)=>a-b);
   const pct=q=>+sorted[Math.ceil(sorted.length*q)-1].toFixed(1);
   rows.push({name,samples:samples.map(v=>+v.toFixed(2)),n:samples.length,widths:[...widths],fps:+(samples.length*1000/(time-begin)).toFixed(1),median:pct(.5),p95:pct(.95),max:pct(1),over50:samples.filter(x=>x>50).length});
   await new Promise(resolve=>setTimeout(resolve,320));
   const settle=performance.now()+2500;
   while(performance.now()<settle){
    const v=progress();await frame();if(progress()===v)break;
   }
  }
  return {renderer,rows,startupMs:window.startupMs};
 },process.env.ROXY_SHORT?segments.slice(2,5):segments);
 if(errors.length)throw Error(errors.join('\\n'));
 fs.writeFileSync(out,JSON.stringify({fixed,chrome:b.version(),viewport:[1920,1080],...data},null,2)+'\n');
 console.table(data.rows.map(({samples,...metrics})=>metrics));
 }finally{await b.close()}
}).catch(e=>{console.error(e);process.exitCode=1});

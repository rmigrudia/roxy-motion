const {chrome,base}=require('./qa/local.cjs');
const {chromium}=require('../.qa-tools/node_modules/playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:chrome,args:['--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:800,height:450}});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 const url=base+'?sea&motionTest';
 const load=async suffix=>{await p.goto(url+suffix);await p.waitForSelector('canvas[data-ready=yes]')};
 await load('#gallery');
 const result=await p.evaluate(async()=>{
 const progress=()=>JSON.parse(document.querySelector('#c').dataset.motion)[0];
 const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
 document.querySelector('#reset').click();await next();
 const reset=progress();
 document.querySelector('#play').click();await next();
 const replay=progress();
 document.querySelector('#play').click();
 const {sample,seek,duration}=await import('./movie.js');
 let prev=0;
 for(let frame=0;frame<=duration*30;frame++){
  const v=sample(frame/30);
  if(!Number.isFinite(v)||v<prev-1e-9||Math.abs(sample(seek(v))-v)>1e-5)throw Error('timeline '+frame);
  prev=v;
 }
 return {reset,replay,prev};
 });
 console.log(result);
 assert.equal(result.reset,0);assert.equal(result.replay,0);
 await load('&endCheck#end');
 await p.click('#play');
 await p.waitForFunction(()=>JSON.parse(document.querySelector('#c').dataset.motion)[0]===0);
 await p.click('#sound button');
 await p.focus('#sound input');await p.keyboard.press('2');
 assert.equal(await p.getAttribute('#play','aria-pressed'),'true');
 await p.click('#play');
 await load('&render=1');
 await p.waitForLoadState('networkidle');
 const frames=await p.evaluate(()=>[0,8,12,18,23,25,29,34,39,45,51,53,56,68,79,85].map(t=>renderFrame(t)));
 const fs=require('node:fs');
 fs.mkdirSync('proof',{recursive:true});
 frames.forEach((data,i)=>fs.writeFileSync('proof/review-'+i+'.jpg',Buffer.from(data.split(',')[1],'base64')));
 assert(frames.every(n=>n.length>3000));assert.deepEqual(errors,[]);
 console.log('16 export frames, no load or script errors');
 }finally{await b.close()}
})()

// Run the actual interactive renderer, including the non-export warm-up path.
// Supply identical wheel events and frame timestamps, including reverse travel.
const {chromium}=require('../../.qa-tools/node_modules/playwright-core');
const {serve,chrome}=require('./local.cjs');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const oldRoot=path.resolve(process.argv[2]),newRoot=path.resolve(process.argv[3]||'..');
const sum=png=>crypto.createHash('sha256').update(png).digest('hex');
const out=path.resolve(__dirname,'../proof/interactive');
fs.mkdirSync(out,{recursive:true});
async function sample(browser,url,version){
 const p=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1,reducedMotion:'no-preference'});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error'||m.text().includes('preparation skipped'))errors.push(m.text())});
 await p.addInitScript(()=>{
  const raf=window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame=callback=>{
   if(callback.name!=='draw')return raf(callback);
   window.sceneTick=callback;return 0;
  };
  let n=55;Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
 });
 await p.goto(url+'?sea&motionTest');
 await p.waitForSelector('canvas[data-ready=yes]');
 await p.waitForLoadState('networkidle');
 await p.waitForTimeout(1600);
 const shots=[];
 for(const [from,to,frames] of [[0,2.14,70],[2.14,2.62,44],[2.62,4.02,58],[4.02,2.12,88]]){
  const frameset=await p.evaluate(({from,to,frames})=>{
   const c=document.querySelector('#c'),result=[];
   window.stepCount??=0;
   for(let i=1;i<=frames;i++){
    c.dispatchEvent(new WheelEvent('wheel',{deltaY:(to-from)*2400/frames,cancelable:true}));
    window.sceneTick(++window.stepCount*1000/60);
    if(i%4===0||i===frames){
     const pos=JSON.parse(c.dataset.motion)[0];
     result.push([pos,c.toDataURL('image/png').split(',')[1]]);
    }
   }
   return result;
  },{from,to,frames});
  for(const [pos,png] of frameset){
   const bytes=Buffer.from(png,'base64');
   fs.writeFileSync(path.join(out,version+'-'+shots.length+'.png'),bytes);
   shots.push([pos,sum(bytes)]);
  }
 }
 await p.close();
 if(errors.length)throw Error(errors.join('\n'));
 if(!shots.some(([pos])=>pos>3.6))throw Error('Incomplete scroll');
 return shots;
}
(async()=>{
 const b=await chromium.launch({executablePath:chrome,args:['--enable-unsafe-swiftshader']});
 try{
  const before=await serve(oldRoot,url=>sample(b,url,'before'));
  const after=await serve(newRoot,url=>sample(b,url,'after'));
  const changes=before.flatMap(([pos,hash],i)=>after[i]?.[0]===pos&&after[i]?.[1]===hash?[]:[{i,pos}]);
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({before,after,changes}));
  console.log(before.length,'live samples, differences:',changes);
  if(changes.length)process.exitCode=1;
 }finally{await b.close()}
})()

const {chromium}=require('../../.qa-tools/node_modules/playwright-core');
const {serve,chrome}=require('./local.cjs');
const path=require('node:path');
serve(process.env.ROXY_ROOT||path.resolve(__dirname,'../..'),async url=>{
 const browser=await chromium.launch({executablePath:chrome});
 try{
  const page=await browser.newPage({viewport:{width:960,height:540},reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.goto(url+'?sea&motionTest');
  await page.waitForSelector('canvas[data-ready=yes]');
  await page.waitForTimeout(900);
  const stops=[.64,.766,1.18,1.32,1.81,2.34,2.38,3.08,3.64,3.91,4.06,4.32,4.83,5.08,5.24,6.32,7.53,7.84];
  let last=0;
  await page.mouse.move(440,267);
  for(const target of [...stops,...stops.slice(0,-1).reverse(),0]){
   await page.mouse.wheel(0,(target-last)*2400);
   await page.waitForFunction(t=>{
    const c=document.querySelector('#c'),motion=JSON.parse(c.dataset.motion);
    return Math.abs(motion[0]-t)<.002 && motion.every(Number.isFinite)&&!c.getContext('webgl2').isContextLost();
   },target,{timeout:8000});
   last=target;
   console.log(target);
  }
  if(errors.length)throw Error(errors.join('\n'));
 }finally{await browser.close()}
}).catch(e=>{console.error(e);process.exitCode=1})

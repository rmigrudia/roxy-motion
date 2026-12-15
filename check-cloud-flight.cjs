const {chromium}=require('C:/Users/HP/AppData/Local/npm-cache/_npx/ad9a3fdbcad992c6/node_modules/playwright-core');
const fs=require('fs');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const context=await browser.newContext({viewport:{width:1280,height:800},recordVideo:{dir:'cloud-recordings',size:{width:1280,height:800}}});
 const page=await context.newPage(),errors=[],states=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto('http://127.0.0.1:8770/');
 await page.waitForFunction(()=>document.querySelector('#c').dataset.cloudSea);
 await page.evaluate(()=>scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*.4));
 await page.waitForTimeout(1700);
 const performance=await page.evaluate(()=>new Promise(resolve=>{
  const start=window.performance.now(),gaps=[];let previous=start;
  function tick(t){gaps.push(t-previous);previous=t;
   const k=Math.min(1,(t-start)/11000);
   scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*(.4+k*.41));
   if(k<1)requestAnimationFrame(tick);
   else{gaps.sort((a,b)=>a-b);resolve({fps:1000/(gaps.reduce((a,b)=>a+b)/gaps.length),p95ms:gaps[Math.floor(gaps.length*.95)]});}
  }requestAnimationFrame(tick);
 }));
 await page.waitForTimeout(1200);
 for(const p of [.41,.52,.62,.72,.41]){
  await page.evaluate(v=>scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*v),p);
  await page.waitForTimeout(1700);
  states.push(JSON.parse(await page.locator('#c').getAttribute('data-cloud-sea')));
  await page.screenshot({path:`cloud-vertical-${Math.round(p*100)}.png`});
 }
 const state=JSON.parse(await page.locator('#c').getAttribute('data-cloud-sea'));
 if(state.mode!=='vertical-descent-2.5D'||state.descent!==0||state.visibleBanks<1)errors.push('Reverse scroll did not restore the distant cloud vista.');
 for(let i=1;i<4;i++){
  const a=states[i-1].referenceBank,b=states[i].referenceBank;
  if(a.x!==b.x||a.z!==b.z||a.width!==b.width||b.y<=a.y)errors.push('Cloud movement must be strictly vertical, with fixed depth and size.');
 }
 const video=page.video();await context.close();await video.saveAs('cloud-vertical.webm');
 const result={errors,performance,states,reverse:state};
 fs.writeFileSync('cloud-vertical-check.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
 await browser.close();if(errors.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});

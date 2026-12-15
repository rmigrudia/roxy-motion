const {chromium}=require('./.qa-tools/node_modules/playwright-core');
const fs=require('fs');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const context=await browser.newContext({viewport:{width:1440,height:900},recordVideo:{dir:'paper-recordings',size:{width:1440,height:900}}});
 const page=await context.newPage(),errors=[],samples=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto('http://127.0.0.1:8770/');await page.waitForFunction(()=>document.querySelector('#c').dataset.paperPlane);
 const seek=async at=>{await page.evaluate(p=>scrollTo(0,p*(document.documentElement.scrollHeight-innerHeight)),at);await page.waitForTimeout(1300);};
 const state=()=>page.locator('#c').evaluate(c=>JSON.parse(c.dataset.paperPlane));
 await seek(.425);
 for(let i=0;i<7;i++){
  samples.push(await state());
  if(i===1||i===4)await page.screenshot({path:`paper-flight-${i}.png`});
  await page.waitForTimeout(1000);
 }
 if(!samples.filter(s=>s.phase>.07&&s.phase<.89).every(s=>s.visible&&s.opacity>.95))errors.push('Plane did not remain visible during diagonal pass.');
 for(let i=1;i<samples.length;i++){
  if(samples[i].focusNdc[0]>=samples[i-1].focusNdc[0]||samples[i].focusNdc[1]>=samples[i-1].focusNdc[1])errors.push('Aircraft must travel consistently left and down.');
 }
 if(samples[0].focusNdc[0]-samples.at(-1).focusNdc[0]<1.0)errors.push('Screen crossing is too short.');
 if(!samples.every(s=>s.nose[0]<0&&s.nose[1]<0))errors.push('Nose does not point downhill to the left.');
 if(!samples.slice(1).every(s=>s.trailSamples>10))errors.push('Actual flight history trail is missing.');
 if(!samples.every(s=>Math.abs(s.focusNdc[0])<1&&Math.abs(s.cameraRoll)<.019))errors.push('Camera or aircraft excursion exceeded limits.');
 await seek(.60);const fade=await state();
 await seek(.85);const night=await state();if(night.visible)errors.push('Plane leaked into night scene.');
 await seek(0);const opening=await state();if(opening.visible)errors.push('Plane leaked into opening.');
 await page.setViewportSize({width:390,height:844});await seek(.425);await page.waitForTimeout(2000);
 const mobile=await state();await page.screenshot({path:'paper-flight-mobile.png'});
 if(!mobile.visible||Math.abs(mobile.focusNdc[0])>.9)errors.push('Mobile flight escaped focus.');
 await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(200);const reducedA=await state();
 await page.waitForTimeout(1200);const reducedB=await state();
 if(JSON.stringify(reducedA.position)!==JSON.stringify(reducedB.position))errors.push('Reduced-motion route kept flying.');
 const video=page.video();await context.close();await video.saveAs('paper-flight.webm');
 const result={errors,samples,fade,night,opening,mobile};fs.writeFileSync('paper-flight-check.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
 await browser.close();if(errors.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});

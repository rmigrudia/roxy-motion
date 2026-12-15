const {chromium}=require('./.qa-tools/node_modules/playwright-core');
const fs=require('fs');
(async()=>{
 const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const page=await b.newPage({viewport:{width:1280,height:800}}),errors=[],states=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto('http://127.0.0.1:8770/');await page.waitForFunction(()=>document.querySelector('#c').dataset.sceneFlow);
 const state=()=>page.locator('#c').evaluate(c=>JSON.parse(c.dataset.sceneFlow));
 const seek=async p=>{await page.evaluate(p=>scrollTo(0,p*(document.documentElement.scrollHeight-innerHeight)),p);await page.waitForTimeout(1100);};
 await seek(.405);await page.mouse.wheel(0,12);await page.waitForTimeout(1800);
 const down=await state();states.push({type:'down',...down});if(Math.abs(down.scroll-.425)>.002)errors.push('Downward proximity snap failed');
 await seek(.445);await page.mouse.wheel(0,-12);await page.waitForTimeout(1800);
 const up=await state();states.push({type:'up',...up});if(Math.abs(up.scroll-.425)>.002)errors.push('Upward proximity snap failed');
 await seek(.405);await page.mouse.wheel(0,12);await page.waitForTimeout(430);
 const during=await state();await page.mouse.wheel(0,-700);await page.waitForTimeout(80);
 const interrupted=await state();states.push({type:'interrupted',wasSnapping:during.snapping,...interrupted});
 if(!during.snapping||interrupted.snapping)errors.push('New gesture did not interrupt snap');
 for(const at of [.215,.365,.425,.55,.68,.86]){
  await seek(at);states.push({type:'scene',...await state()});
  if([.365,.55,.68].includes(at))await page.screenshot({path:`scene-flow-${at}.png`});
 }
 await page.emulateMedia({reducedMotion:'reduce'});await seek(.405);await page.mouse.wheel(0,12);await page.waitForTimeout(1300);
 const reduced=await state();if(reduced.snapping||Math.abs(reduced.scroll-.425)>.003)errors.push('Reduced motion snap failed');
 await page.setViewportSize({width:390,height:844});await seek(.55);await page.screenshot({path:'scene-flow-mobile.png'});
 const result={errors,states,reduced};fs.writeFileSync('scene-flow-check.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
 await b.close();if(errors.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});

const {chromium}=require('C:/Users/HP/AppData/Local/npm-cache/_npx/ad9a3fdbcad992c6/node_modules/playwright-core');
const fs=require('fs');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],states=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 const response=await page.goto('http://127.0.0.1:8770/');
 await page.waitForFunction(()=>document.querySelector('#c').dataset.cloudSea);
 for(const progress of [.41,.52,.67,.77,.93,.41,0]){
  await page.evaluate(p=>scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*p),progress);
  await page.waitForTimeout(1900);
  states.push({progress,cloud:JSON.parse(await page.locator('#c').getAttribute('data-cloud-sea'))});
  if([.41,.67,.77,.93].includes(progress))await page.screenshot({path:`cloud-sea-${Math.round(progress*100)}.png`});
 }
 await page.setViewportSize({width:390,height:844});
 await page.evaluate(()=>scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*.48));
 await page.waitForTimeout(1900);
 await page.screenshot({path:'cloud-sea-mobile.png'});
 const result={http:response.status(),errors,states};
 fs.writeFileSync('cloud-sea-check.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
 await browser.close();
 if(errors.length)process.exitCode=1;
})().catch(error=>{console.error(error);process.exitCode=1});

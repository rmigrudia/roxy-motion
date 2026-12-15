const {chromium}=require('../.qa-tools/node_modules/playwright-core');
(async()=>{const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
try{const p=await b.newPage({viewport:{width:1280,height:800}});
p.on('pageerror',e=>{console.error(e);process.exitCode=1});
await p.goto('http://127.0.0.1:18773/lunar-v1/');
await p.waitForSelector('canvas[data-ready]');
async function shot(name){await p.waitForTimeout(950);await p.screenshot({path:__dirname+'/proof/'+name+'.jpg',quality:95})}
for(let i=1;i<=5;i++){await p.click(i===5?'#sleep':'#views button:nth-child('+i+')');await p.keyboard.press('h');await shot('view'+i);await p.keyboard.press('h')}
await p.click('#track');await p.click('#clay');await p.mouse.move(500,400);await p.mouse.down();await p.mouse.move(650,420);await p.mouse.up();await p.mouse.wheel(0,-100);await shot('inspect');await p.click('#reset');await p.setViewportSize({width:390,height:844});await shot('mobile');
}finally{await b.close()}})()

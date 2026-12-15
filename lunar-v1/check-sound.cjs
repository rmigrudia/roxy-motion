const {chromium}=require('../.qa-tools/node_modules/playwright-core');
(async()=>{
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
try{
 const p=await b.newPage({viewport:{width:960,height:540}});
 p.on('pageerror',e=>{console.error(e);process.exitCode=1});
 await p.addInitScript(()=>{window.AudioContext=class extends AudioContext{constructor(){super();window.ac=this}}});
 await p.goto('http://127.0.0.1:18773/lunar-v1/?sea&sound1');
 await p.waitForSelector('canvas[data-ready=yes]');
 const click=s=>p.click(s);
 const check=async state=>{
 await p.waitForFunction(s=>window.ac?.state===s,state,{timeout:4000});
 console.log(state,await p.textContent('#play'));
 };
 await click('#play');await click('#sound button');await check('running');
 await p.fill('#sound input','35');
 await click('#play');await check('suspended');
 await click('#play');await check('running');
 await click('#play');await check('suspended');
 await p.mouse.move(360,280);await p.mouse.wheel(0,620);await check('running');
 await p.mouse.wheel(0,-320);await click('#sound button');await check('suspended');
}finally{await b.close()}
})()

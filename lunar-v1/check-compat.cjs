const {chromium}=require('../.qa-tools/node_modules/playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({hasTouch:true,viewport:{width:960,height:540}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const url='http://127.0.0.1:18773/lunar-v1/?sea&motionTest';
 const ready=()=>p.waitForSelector('canvas[data-ready=yes]');
 const at=async v=>p.waitForFunction(v=>Math.abs(JSON.parse(document.querySelector('canvas[data-ready]').dataset.motion||'[-1]')[0]-v)<.001,v,{timeout:5000});
 await p.goto(url);await ready();await at(0);
 await p.evaluate(()=>localStorage.setItem('roxy.journey.v5',JSON.stringify({skip:true,p:4.066})));
 await p.reload();await ready();await at(0);
 assert.equal(await p.locator('#journey,#guide,#skipIntro,#continueTrip,#stops').count(),0);
 assert(await p.isVisible('#views'));
 console.log('old state ignored, controls restored');
 await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('blocked')}}));
 await p.setViewportSize({width:390,height:844});
 await p.emulateMedia({reducedMotion:'reduce'});
 await p.goto(url+'&mobile');await ready();
 const touch=await p.context().newCDPSession(p);
 for(const [type,y] of [['touchStart',580],['touchMove',350],['touchEnd',0]]){
  await touch.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{x:180,y}]:[]});
 }
 await p.waitForFunction(()=>JSON.parse(document.querySelector('canvas[data-ready]').dataset.motion)[0]>0);
 await p.goto(url+'#gallery');await ready();await at(5.24);
  console.log('narrow, reduced, blocked storage OK');
 await p.goto(url+'&render=1');await ready();assert.equal(await p.locator('#journey').count(),0);
 assert.deepEqual(errors,[]);console.log('render OK');
 }finally{await b.close()}
})()

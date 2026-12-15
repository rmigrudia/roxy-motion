const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
(async()=>{
 const source=fs.readFileSync(path.resolve(__dirname,'../core/quality.js'));
 const {createQuality}=await import('data:text/javascript;base64,'+source.toString('base64'));
 const pending=[];
 let resize;
 Object.assign(globalThis,{innerWidth:1920,innerHeight:1080,devicePixelRatio:1,document:{hidden:false},
  addEventListener(type,cb){if(type==='resize')resize=cb},
  requestAnimationFrame(cb){pending.push(cb);return pending.length}});
 const canvas={style:{}};
 const renderer={domElement:canvas,setDrawingBufferSize(w,h,r){canvas.width=Math.floor(w*r);canvas.height=Math.floor(h*r)}};
 const adapt=createQuality(renderer,{updateProjectionMatrix(){}},{aspect:{}},false);
 const frame=(n,dt)=>{for(let i=0;i<n;i++)adapt(dt)};
 const high=canvas.width;
 frame(1,.08);frame(34,.0235);
 assert.equal(canvas.width,high,'a single spike should not reduce quality');
 frame(28,.032);
 assert(canvas.width<high,'sustained slow frames should adapt');
 frame(700,.015);
 assert.equal(canvas.width,high,'return to original tier');
 globalThis.innerWidth=1280;
 for(let i=0;i<8;i++)resize();
 assert.equal(pending.length,1);
 pending.shift()();
 assert.equal(canvas.width,1280);
 console.log('Passed: single spike, sustained load, recovery and resize batching');
})()

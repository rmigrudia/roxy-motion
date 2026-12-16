// Silent side-by-side proof. Run from lunar-v1. Both views use the same export clock.
const {chromium}=require('../../.qa-tools/node_modules/playwright-core');
const {chrome,serve}=require('./local.cjs');
const {spawn,execFileSync}=require('node:child_process');
const {once}=require('node:events');
const path=require('node:path');
const fs=require('node:fs');
const fps=24,shots=[[8,11],[13,16],[24,28],[40,47],[51,56],[77,81]];
serve(path.resolve(__dirname,'../..'),async url=>{
 const ff=execFileSync('py',['-3','-c','import imageio_ffmpeg as f;print(f.get_ffmpeg_exe())'],{encoding:'utf8'}).trim();
 const b=await chromium.launch({executablePath:chrome,args:['--enable-unsafe-swiftshader']});
 const errors=[];
 let enc;
 try{
  const p=await b.newPage({viewport:{width:1536,height:960},reducedMotion:'no-preference'});
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await p.addInitScript(()=>{let n=55;Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)});
  await p.route(url+'comparison.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><link rel="icon" href="data:,"><body></body>'}));
  p.on('response',r=>{if(!r.ok())errors.push(r.url())});
  await p.goto(url+'comparison.html');
  await p.evaluate(url=>{
   document.body.innerHTML='';
   const views=['v8','v9'].map(version=>{
    const frame=document.createElement('iframe');
    frame.width=768;frame.height=432;frame.src=url+'?sea&render=1&'+version;
    document.body.append(frame);
    return frame;
   });
   const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
   canvas.width=1536;canvas.height=488;
   window.capturePair=t=>{
    c.fillStyle='#0a0d1c';c.fillRect(0,0,1536,488);
    views.forEach((f,i)=>{
     const child=f.contentWindow;
     child.renderFrame(t);
     c.drawImage(child.document.querySelector('#c'),768*i,0,768,432);
     c.font='bold 20px Arial';c.fillStyle=i?'#ffd695':'#bdcbeb';
     c.fillText('V'+(8+i),768*i+24,466);
     c.font='17px Consolas';c.fillText(t.toFixed(2)+' s',768*i+642,466);
    });
    return canvas.toDataURL('image/jpeg',.97).split(',')[1];
   };
  },url);
  await p.waitForFunction(()=>[...document.querySelectorAll('iframe')].every(f=>f.contentDocument?.querySelector('#c[data-ready=yes]')));
  await p.waitForFunction(()=>Array.from(frames).every(w=>typeof w.renderFrame==='function'&&w.document.readyState==='complete'));
  await p.waitForTimeout(900);
  fs.mkdirSync('proof/v9',{recursive:true});
  enc=spawn(ff,['-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart','proof/v9/V8-V9.mp4'],{stdio:['pipe','ignore','inherit']});
  const done=once(enc,'close');
  for(const [start,end] of shots){
   for(let i=-8;i<(end-start)*fps;i++){
    const jpeg=await p.evaluate(t=>capturePair(t),start+i/fps);
    if(errors.length)throw Error(errors.join(';'));
    if(i>=0&&!enc.stdin.write(Buffer.from(jpeg,'base64')))await once(enc.stdin,'drain');
   }
   console.log(start,end);
  }
  enc.stdin.end();if((await done)[0])throw Error('FFmpeg failed');
 }finally{enc?.stdin.end();await b.close()}
}).catch(e=>{console.error(e);process.exitCode=1})

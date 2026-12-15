const {chrome,base}=require('./qa/local.cjs');
const {chromium}=require('../.qa-tools/node_modules/playwright-core');
const {spawn,execFileSync}=require('child_process');
const {once}=require('events');
const width=+(process.argv[2]||1920), fps=+(process.argv[3]||30);
(async()=>{
 require('fs').mkdirSync('proof',{recursive:true});
 const ff=execFileSync('py',['-3','-c','import imageio_ffmpeg as f;print(f.get_ffmpeg_exe())'],{encoding:'utf8'}).trim();
 const browser=await chromium.launch({executablePath:chrome,args:['--enable-unsafe-swiftshader']});
 try{
 const p=await browser.newPage({viewport:{width,height:width*9/16}});
 p.on('pageerror',console.error);p.on('console',m=>{if(m.type()==='error')console.error(m.text())});
 await p.goto(base+'?sea&render=1');
 await p.waitForSelector('canvas[data-ready]');
 await p.waitForLoadState('networkidle');
 const pan=[];
 const count=await p.evaluate(()=>window.movieDuration)*fps;
 const enc=spawn(ff,['-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-c:v','libx264','-threads','6','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart','proof/v4-picture.mp4'],{stdio:['pipe','ignore','inherit']});
 const done=once(enc,'close'),start=Date.now();
 for(let i=0;i<count;i++){
 const [img,x]=await p.evaluate(t=>[window.renderFrame(t),window.stagePan],i/fps);
 pan.push(x);
 if(!enc.stdin.write(Buffer.from(img.split(',')[1],'base64')))await once(enc.stdin,'drain');
 if(i%fps===0)console.log(i,count,(Date.now()-start)/1000);
 }
 require('fs').writeFileSync('proof/v4-pan.json',JSON.stringify(pan));enc.stdin.end();if((await done)[0])throw Error('encoding failed');
 }finally{await browser.close()}
 execFileSync(process.execPath,['sound-export.cjs'],{stdio:'inherit'});
})().catch(e=>{console.error(e);process.exitCode=1})

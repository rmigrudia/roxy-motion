const {chrome,base}=require('./qa/local.cjs');
const {chromium}=require('../.qa-tools/node_modules/playwright-core');
const {execFileSync}=require('child_process'),fs=require('fs');
(async()=>{
 const ff=execFileSync('py',['-3','-c','import imageio_ffmpeg as f;print(f.get_ffmpeg_exe())'],{encoding:'utf8'}).trim();
 const browser=await chromium.launch({executablePath:chrome});
 try{
 const p=await browser.newPage();
 await p.goto(base+'movie.js');
 const length=await p.evaluate(async pan=>{
  const {score}=await import('./sound.js'),{sample,duration}=await import('./movie.js');
  const ctx=new OfflineAudioContext(2,44100*duration,44100),s=score(ctx);
  s.master.gain.setValueAtTime(0,0).linearRampToValueAtTime(.85,.55).setValueAtTime(.85,duration-3.4).linearRampToValueAtTime(0,duration-.03);
  let prev=0;
  pan.forEach((x,i)=>{const t=i*duration/pan.length,v=sample(t);s.frame(t,v,t,true,x,(v-prev)*pan.length/duration);prev=v});
  window.mix=await ctx.startRendering();
  return mix.length;
 },require('./proof/v4-pan.json'));
 const chunks=[];
 for(let start=0;start<length;start+=176400){
 chunks.push(Buffer.from(await p.evaluate(start=>{
 const pcm=new Int16Array(2*Math.min(176400,mix.length-start));
 for(let c=0;c<2;c++){
 const data=mix.getChannelData(c);
 for(let i=0;i<pcm.length/2;i++)pcm[i*2+c]=32767*Math.min(1,Math.max(-1,data[start+i]));
 }
 let s='';const bytes=new Uint8Array(pcm.buffer);
 for(let j=0;j<bytes.length;j+=16384)s+=String.fromCharCode(...bytes.subarray(j,j+16384));
 return btoa(s);
 },start),'base64'));
 }
 fs.writeFileSync('proof/v4.pcm',Buffer.concat(chunks));
 }finally{await browser.close()}
 execFileSync(ff,['-loglevel','error','-y','-f','s16le','-ar','44100','-ac','2','-i','proof/v4.pcm','-i','proof/v4-picture.mp4','-map','1:v','-map','0:a','-c:v','copy','-c:a','aac','-b:a','192k','-af','loudnorm=I=-17:TP=-1.5:LRA=11','-ar','48000','-movflags','+faststart',process.env.ROXY_OUTPUT || 'Roxy-Ocean-'+Date.now()+'.mp4']);
})().catch(e=>{console.error(e);process.exitCode=1})

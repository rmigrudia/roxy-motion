const {chromium}=require('../../.qa-tools/node_modules/playwright-core');
const {serve,chrome}=require('./local.cjs');
const fs=require('node:fs'),path=require('node:path');
const out=path.resolve(__dirname,'../proof/v9');
fs.mkdirSync(out,{recursive:true});
const times=[8.9,9.35,9.65,10,10.4,10.8,13.5,13.9,14.2,14.6,15,17.8,24.4,25,25.6,26,26.5,27.2,39,40.5,41.2,41.8,42.5,43.4,44.4,45.5,49.8,51.3,52.7,54,54.8,55.6,75,77.5,78.8,80];
serve(path.resolve(__dirname,'../..'),async url=>{
 const b=await chromium.launch({executablePath:chrome,args:['--enable-unsafe-swiftshader']});
 const errors=[];
 try{
 for(const [w,h] of [[1280,720],[390,844]]){
  for(const classic of [false,true]){
   const p=await b.newPage({viewport:{width:w,height:h},reducedMotion:'no-preference'});
   await p.addInitScript(()=>{let n=55;Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)});
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url+'?sea&render=1'+(classic?'&v8':''));
   await p.waitForSelector('canvas[data-ready=yes]',{timeout:15000});
   await p.waitForLoadState('networkidle');
   const {img,frames}=await p.evaluate(times=>{
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),screen=document.getElementById('c');
    const cols=innerWidth>500?4:9,w=innerWidth>500?320:138,h=Math.round(w*innerHeight/innerWidth);
    canvas.width=w*cols;canvas.height=h*times.length/cols;
    const frames=[];let i=0;
    for(const t of times){
     frames.push(renderFrame(t));
     const x=(i%cols)*w,y=Math.floor(i/cols)*h;
     ctx.drawImage(screen,x,y,w,h);
     ctx.fillStyle='#0c0a20b0';ctx.fillRect(x,y,33,17);ctx.fillStyle='white';ctx.font='12px sans-serif';ctx.fillText(t,x+3,y+13);
     i++;
    }
    return {frames,img:canvas.toDataURL('image/jpeg',.95)};
   },times);
   const label=classic?'before':'after';
   fs.writeFileSync(path.join(out,label+w+'.jpg'),Buffer.from(img.split(',')[1],'base64'));
   frames.forEach((data,i)=>fs.writeFileSync(path.join(out,label+w+'-'+i+'.jpg'),Buffer.from(data.split(',')[1],'base64')));
   console.log(label,w);
   await p.close();
  }
 }
 if(errors.length)throw Error(errors.join(';'));
 }finally{await b.close()}
}).catch(e=>{console.error(e);process.exitCode=1})

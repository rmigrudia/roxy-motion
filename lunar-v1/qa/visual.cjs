const {chromium}=require('../../.qa-tools/node_modules/playwright-core');
const {serve,chrome}=require('./local.cjs');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const v8=process.argv[2]==='v8';
const v7=process.argv[2]==='v7';
const v6=process.argv[2]==='v6';
const classic=process.argv[2]==='classic';
const baseline=process.argv[2]==='baseline';
const root=process.argv[3]?path.resolve(process.argv[3]):path.resolve(__dirname,'../..');
const output=path.resolve(__dirname,'../proof',classic?'classic':baseline?'v9/baseline':v6?'v6/current':v7?'v7/current':v8?'v8/current':'v9/current');
const reference=path.join(__dirname,classic?'reference.json':v6?'reference-v6.json':v7?'reference-v7.json':v8?'reference-v8.json':'reference-v9.json');
if(baseline&&fs.existsSync(reference))throw Error('Baseline already exists');
const legacyTimes=[0,3,8,9,10,12,14,18,23,25,26,27,29,33,34,36,39,43,45,48,51,53,56,60,68,74,79,83,85];
const times=(classic||v6||v7||v8)?legacyTimes:[...new Set([...legacyTimes,9.65,10.4,13.9,14.2,25.6,26.3,41.2,42.5,44.4,46,52.7,54.8,55.6,78.8])].sort((a,b)=>a-b);
const hash=data=>crypto.createHash('sha256').update(data).digest('hex');
async function capture(url){
 const b=await chromium.launch({executablePath:chrome,args:['--enable-unsafe-swiftshader']});
 const files=new Set(),errors=[],frames={},info={chrome:b.version()};
 fs.mkdirSync(output,{recursive:true});
 try{
 for(const [width,height] of [[1920,1080],[390,844]]){
  const page=await b.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'no-preference'});
  await page.addInitScript(()=>{let n=55;Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)});
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{
   if(!r.ok())errors.push(r.url());
   let name=new URL(r.url()).pathname.slice(1);
   files.add(name.endsWith('/')?name+'index.html':name);
  });
  await page.goto(url+'?sea&render=1'+(classic?'&classic':v6?'&v6':v7?'&v7':v8?'&v8':''));
  await page.waitForSelector('canvas[data-ready=yes]');
  await page.waitForLoadState('networkidle');
  info.renderer=await page.evaluate(()=>{
   const gl=document.querySelector('#c').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
   return gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER);
  });
  for(const t of times){
   const [jpeg,png]=await page.evaluate(t=>[renderFrame(t),document.querySelector('#c').toDataURL('image/png')],t);
   const id=width+'x'+height+'-'+t;
   const raw=Buffer.from(png.split(',')[1],'base64');
   fs.writeFileSync(path.join(output,id+'.png'),raw);
   frames[id]=[hash(raw),hash(jpeg)];
  }
  await page.close();
 }
 if(errors.length)throw Error(errors.join(';'));
 const manifest=[...files].sort();
 const result={info,frames,manifest};
 const json=x=>JSON.stringify(x,null,2)+'\n';
 if(baseline)fs.writeFileSync(reference,json(result),{flag:'wx'});
 else{
  const ref=require(reference);
  const changes=[...new Set([...Object.keys(ref.frames),...Object.keys(frames)])].filter(k=>json(ref.frames[k])!==json(frames[k]));
  fs.writeFileSync(path.join(output,'results.json'),json({...result,changes}));
  if(changes.length)throw Error('Different frames: '+changes.join(', '));
  if(!process.argv[2])fs.writeFileSync(path.join(__dirname,'runtime.json'),json(manifest));
 }
 console.log(info,Object.keys(frames).length,'frames',baseline?'captured':'matched');
 }finally{await b.close()}
}
serve(root,capture).catch(e=>{console.error(e);process.exitCode=1});

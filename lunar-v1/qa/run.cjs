const {serve}=require('./local.cjs');
const {spawn}=require('node:child_process');
const path=require('node:path'),fs=require('node:fs');
const cwd=path.resolve(__dirname,'..');
fs.mkdirSync(path.join(cwd,'proof'),{recursive:true});
const mode=process.argv[2]||'test';
const scripts={
 test:['check-review.cjs','check-compat.cjs','check-sound.cjs','check.cjs'],
 export:['export.cjs'],sound:['sound-export.cjs']
};
if(!Object.hasOwn(scripts,mode))throw Error('Expected test, export or sound');
serve(process.env.ROXY_ROOT||path.resolve(cwd,'..'),async url=>{
 for(const file of scripts[mode]){
  console.log(file);
  await new Promise((ok,fail)=>{
   const proc=spawn(process.execPath,[file,...process.argv.slice(3)],{cwd,stdio:'inherit',env:{...process.env,ROXY_URL:url}});
   proc.on('error',fail).on('close',code=>code===0?ok():fail(Error(file+' failed: '+code)));
  });
 }
}).catch(e=>{console.error(e);process.exitCode=1});

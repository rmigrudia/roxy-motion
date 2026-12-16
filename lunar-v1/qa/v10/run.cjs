// Run serially to avoid two WebGL benchmarks competing for the same GPU.
const {execFileSync}=require('node:child_process');
const path=require('node:path');
if(!process.argv[2])throw Error('Pass a checkout of the V9 project root');
const old=path.resolve(process.argv[2]);
const cwd=path.resolve(__dirname,'../..');
for(const id of ['oldE','newE','newF','oldF','oldG','newG','newH','oldH','oldI','newI','newJ','oldJ']){
 const env={...process.env,ROXY_RESULT:'v10/'+id+'.json',
  ROXY_FIXED:/[HI]$/.test(id)?'0':'1',ROXY_GPU:/[GIJ]$/.test(id)?'1':'0',
  ROXY_SWEEP:id.endsWith('H')?'':'1',ROXY_SHORT:''};
 const args=['qa/perf.cjs'];
 if(id.startsWith('old'))args.push(old);
 console.log(id);
 execFileSync(process.execPath,args,{env,cwd,stdio:'inherit'});
}
require('./report.cjs');

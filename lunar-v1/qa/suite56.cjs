// From lunar-v1: node qa/suite56.cjs path-to-v5.5-root
const {execFileSync}=require('node:child_process');
const path=require('node:path');
if(!process.argv[2])throw Error('Expected the V5.5 project root');
const baseline=path.resolve(process.argv[2]);
const cwd=path.resolve(__dirname,'..');
const run=(file,args=[],env={})=>execFileSync(process.execPath,[path.resolve(__dirname,file),...args],{cwd,stdio:'inherit',env:{...process.env,...env}});
run('quality.cjs');
for(const fixed of [true,false]){
 for(const [old,n] of [[true,1],[false,1],[false,2],[true,2]]){
  const result=(fixed?(old?'old':'new'):(old?'autoOld':'autoNew'))+n+'.json';
  run('perf.cjs',old?[baseline]:[],{ROXY_FIXED:fixed?'1':'0',ROXY_RESULT:result,ROXY_SHORT:''});
 }
}
run('compare56.cjs');
run('visual.cjs');
run('live-compare.cjs',[baseline]);
run('run.cjs');
run('audit56.cjs');

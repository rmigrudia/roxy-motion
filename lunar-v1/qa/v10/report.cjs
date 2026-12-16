const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../proof/v10');
const output=(file,data)=>fs.writeFileSync(path.join(__dirname,file),JSON.stringify(data,null,2)+'\n');
function summarize(rows){
 const times=rows.flatMap(r=>r.samples).sort((a,b)=>a-b);
 const duration=times.reduce((s,t)=>s+t,0);
 const round=v=>Math.round(v*10)/10;
 return {fps:round(times.length*1000/duration),p95:times[Math.ceil(.95*times.length)-1],
  slow:times.filter(t=>t>50).length,max:times.at(-1),n:times.length,
  widths:[...new Set(rows.flatMap(r=>r.widths))].sort((a,b)=>a-b)};
}
const raw={},summary={};
for(const [group,ids] of Object.entries({fixed:['E','F'],gpu:['G','J'],normal:['H'],gpuNormal:['I']})){
 const load=prefix=>ids.map(suffix=>{
  const id=prefix+suffix;
  const data=JSON.parse(fs.readFileSync(path.join(root,id+'.json'),'utf8'));
  if(data.fixed!==['fixed','gpu'].includes(group))throw Error(id);
  return raw[id]=data;
 });
 const before=load('old'),after=load('new');
 for(const r of [...before,...after]){
  if(r.chrome!==before[0].chrome||r.renderer!==before[0].renderer)throw Error('Environment mismatch');
 }
 const aggregate=(runs,i)=>summarize(i<0?runs.flatMap(b=>b.rows):runs.map(b=>b.rows[i]));
 const row=(name,i)=>({name,old:aggregate(before,i),new:aggregate(after,i)});
 const list=before[0].rows.map((r,i)=>row(r.name,i));
 if(group==='normal')list.push(row('九段合计',-1));
 summary[group]=list;
 console.table(list.map(({name,old,new:v})=>({name,fps:[old.fps,v.fps].join(' / '),p95:[old.p95,v.p95].join(' / '),slow:[old.slow,v.slow].join(' / '),max:[old.max,v.max].join(' / ')})));
}
output('samples.json',raw);output('summary.json',summary);

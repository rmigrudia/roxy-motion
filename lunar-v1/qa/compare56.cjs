// Two interleaved runs per revision. Keep time and frame counts paired.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const input=path.resolve(process.argv[2]||path.join(__dirname,'../proof'));
const out=path.join(__dirname,'v56');
fs.mkdirSync(out,{recursive:true});
const runs={};
const read=name=>JSON.parse(fs.readFileSync(path.join(input,name+'.json'),'utf8'));
const average=a=>a.reduce((s,v)=>s+v,0)/a.length;
const round=n=>Math.round(n*10)/10;
function summary(rows){
 const t=rows.flatMap(r=>r.samples).sort((a,b)=>a-b);
 const pct=q=>round(t[Math.ceil(q*t.length)-1]);
 return {fps:round(1000/average(t)),p50:pct(.5),p95:pct(.95),worst:pct(1),
  peak:round(average(rows.map(r=>r.max))),slow:t.filter(x=>x>50).length,
  widths:[...new Set(rows.flatMap(r=>r.widths))].sort((a,b)=>b-a).join('/')};
}
const results=[];
for(const fixed of [true,false]){
 const pair=(fixed?['old','new']:['autoOld','autoNew']).map(prefix=>[1,2].map(i=>{
  const name=prefix+i,r=read(name);
  runs[name]=r;
  assert.equal(r.fixed,fixed);
  assert(Number.isFinite(r.startupMs)&&r.startupMs>0);
  assert.equal(r.renderer,runs.old1.renderer);
  assert.equal(r.chrome,runs.old1.chrome);
  assert.deepEqual(r.rows.map(x=>x.name),runs.old1.rows.map(x=>x.name));
  if(fixed)for(const row of r.rows)assert.deepEqual(row.widths,[1712]);
  return r.rows;
 }));
 const table=runs.old1.rows.map(({name},i)=>({name,stats:pair.map(r=>summary(r.map(arr=>arr[i])))}));
 table.push({name:'合并',stats:pair.map(r=>summary(r.flat()))});
 const startup=(fixed?['old','new']:['autoOld','autoNew']).map(key=>Math.round(average([runs[key+'1'].startupMs,runs[key+'2'].startupMs])));
 results.push({fixed,table,startup});
 console.table(table.map(({name,stats:[a,b]})=>({name,fps:a.fps+' → '+b.fps,p95:a.p95+' → '+b.p95,peak:a.peak+' → '+b.peak,slow:a.slow+' → '+b.slow})));
}
fs.writeFileSync(path.join(out,'samples.json'),JSON.stringify(runs)+'\n');
fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(results,null,2)+'\n');
const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>星核月冕 · V5.6 流畅度对照</title><style>
body{background:#080f20;color:#ebedf5;margin:4vh auto;padding:0 4vw;max-width:1140px;font:16px/1.7 system-ui}
h1,h2{font-weight:500}small,th{color:#ffdda5}p{color:#bccae3}a{color:#88e4d5}
table{width:100%;font-variant-numeric:tabular-nums;white-space:nowrap;text-align:left;border-collapse:collapse}
td,th{padding:10px;border-bottom:1px solid #39425c}tr:last-child{background:#192540}div{overflow:auto}
button{padding:10px 18px;border:1px solid #39425c;border-radius:20px;background:none;color:inherit;cursor:pointer}
button[aria-pressed=true]{color:#051427;background:#ffdda5}
</style><small>ROXY　/　星核月冕　　V5.5 → V5.6</small><h1>滚动流畅度对照</h1>
<p>每格从左到右为旧版 → 新版。帧率越高越好，其余耗时和慢帧数量越低越好。</p>
<button>固定最高档</button> <button>默认自适应</button>
${results.map(({fixed,table,startup})=>`<section><p>${fixed?'只在测试页锁定主画面、流体、隧道和云层的原有最高档，比较相同分辨率下的表现。':'保留网站实际的动态画质。最后一列列出主画布宽度，不代表云层等内部缓冲尺寸。'}</p><p>启动参考耗时（两轮平均） ${startup.join(' → ')} ms。计时到画布标记就绪后两次动画回调，包含页面加载，未测网络部署。</p><div><table><tr><th>场景</th><th>帧率</th><th>中位数 ms</th><th>P95 ms</th><th>最慢帧 ms</th><th>超过 50 ms</th><th>画布宽度 px</th></tr>
${table.map(({name,stats})=>'<tr><th>'+name+'</th>'+['fps','p50','p95','worst','slow','widths'].map(k=>'<td>'+stats.map(x=>x[k]).join(' → ')+'</td>').join('')+'</tr>').join('')}</table></div></section>`).join('')}
<h2>如何读这些数字</h2>
<p>同一台电脑，Chrome ${runs.old1.chrome}，${runs.old1.renderer}，1920 × 1080 窗口。每种设置各跑两轮，顺序为旧、新、新、旧。每轮九段，每段约 1.4 秒连续滚轮输入，统计浏览器动画帧回调间隔。开始前等待资源加载和 1.8 秒预热。没有计入加载、停顿等待与片段间跳转。</p>
<p>P95 表示 95% 的帧间隔不超过该值。最慢帧取两轮最大值。合并帧率按样本数和总时间计算，高帧率片段影响较大。测试不代表实体手机或完整 86 秒播放，系统负载会影响结果。</p>
<p><a href="samples.json">下载原始样本</a>　<a href="summary.json">查看统计数据</a></p>
<script>const btn=[...document.querySelectorAll('button')];function show(i){document.querySelectorAll('section').forEach((s,j)=>{s.hidden=i!==j;btn[j].setAttribute('aria-pressed',i===j)})}btn.forEach((b,i)=>b.onclick=()=>show(i));show(0)</script></html>`;
fs.writeFileSync(path.join(out,'index.html'),html);

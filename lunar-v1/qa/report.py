"""Verify the two sets of snapshots and build a local comparison viewer."""
from pathlib import Path
import hashlib,json
qa=Path(__file__).resolve().parent
proof=qa.parent/'proof'
read=lambda p: json.loads(p.read_text(encoding='utf-8-sig'))
ref=read(qa/'reference.json')
now=read(proof/'current/results.json')
if now['frames']!=ref['frames']:
    raise ValueError('Frame mismatch. Check proof/current/results.json')
for frame,hashes in ref['frames'].items():
    for mode in ['baseline','current']:
        if hashlib.sha256((proof/mode/(frame+'.png')).read_bytes()).hexdigest()!=hashes[0]:
            raise ValueError(frame)
runs=[read(qa/(f+'.json'))['rows'] for f in ['before-run1','after-run1','before','after']]
rows=''
for row in zip(*runs):
    rows+='<tr><th>'+row[0]['name']+'</th>'+''.join(f"<td>{x['median']} / {x['max']}</td>" for x in row)+'</tr>'
times=[key.split('-')[1] for key in ref['frames'] if key.startswith('1920x1080-')]
html="""<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>星核月冕 · V5.5 画面对照</title><style>
body{background:#090d1c;color:#f4edf5;font:16px/1.7 system-ui;margin:4vh auto;padding:0 4vw;max-width:1100px}
h1,h2{font-weight:500;letter-spacing:.05em}small,th{color:#ffcfa1}p{color:#bdc8dc}
figure{position:relative;margin:16px auto;max-width:100%}img{display:block;width:100%}#new{position:absolute;inset:0}#line{position:absolute;top:0;bottom:0;width:1px;background:#ffdcad}
select,button{background:#191e36;color:white;border:1px solid #424966;padding:8px;border-radius:8px;font:inherit}
input{width:100%;accent-color:#ffcf9f}table{width:100%;text-align:left;font-variant-numeric:tabular-nums;white-space:nowrap}td,th{padding:8px;border-bottom:1px solid #303650}
</style><small>ROXY　/　V5.5　　58 组画面一致</small>
<h1>星核月冕 · 画面对照</h1>
<select aria-label="尺寸" id="size"><option value="1920x1080">横屏 1920 × 1080</option><option value="390x844">竖屏 390 × 844</option></select>
<select aria-label="时间" id="time">OPTIONS</select>
<p>左侧是旧版，右侧是独立包。拖动下方滑杆对照原始画布。片尾另绘的字幕已通过导出图校验。</p>
<figure><img id="old" alt="旧版"><img id="new" alt="新版"><div id="line"></div></figure>
<input type="range" id="split" aria-label="分界线位置">
<h2>连续滚动的帧间隔</h2>
<p>每格为中位数 / 最慢一帧，单位为毫秒，越低越好。第一轮先旧后新，第二轮先新后旧。动态分辨率生效，不能单凭两轮断言性能升降。</p>
<div style="overflow:auto"><table><tr><th>场景</th><th>旧版 1</th><th>新版 1</th><th>旧版 2</th><th>新版 2</th></tr>ROWS</table></div>
<p>Chrome 158 · Intel UHD · 1920 × 1080 · 每段约 1.4 秒模拟滚动。破水和隧道在四次测试中都出现了超过 200 毫秒的帧间隔。</p>
<script>
const el=id=>document.getElementById(id);
function draw(){
 const f=el('size').value+'-'+el('time').value+'.png';
 document.querySelector('figure').style.width=f.startsWith('390')?'310px':'100%';
 el('old').src='baseline/'+f;el('new').src='current/'+f;
}
function splitAt(){const x=el('split').value+'%';el('new').style.clipPath='inset(0 0 0 '+x+')';el('line').style.left=x}
el('time').onchange=el('size').onchange=draw;el('split').oninput=splitAt;draw();splitAt();
</script></html>"""
(proof/'V55.html').write_text(html.replace('ROWS',rows).replace('OPTIONS',''.join(f'<option value="{t}">{t} 秒</option>' for t in times)),encoding='utf8')
print('Verified',len(now['frames']),'pairs')

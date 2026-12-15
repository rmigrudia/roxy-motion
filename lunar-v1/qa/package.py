"""Build a runtime-only copy. Never clear an existing directory."""
from pathlib import Path
import shutil, json, tempfile, zipfile
from datetime import datetime

qa = Path(__file__).resolve().parent
root = qa.parents[1]
files = json.loads((qa/'runtime.json').read_text(encoding='utf8'))
out = root/'dist'
out.mkdir(exist_ok=True)
build = Path(tempfile.mkdtemp(prefix='roxy-'+datetime.now().strftime('%Y%m%d-'), dir=out))
archive = build.with_suffix('.zip')
with zipfile.ZipFile(archive, 'x', zipfile.ZIP_DEFLATED) as z:
    for name in files:
        source = (root/name).resolve()
        target = (build/name).resolve()
        if not source.is_relative_to(root) or not target.is_relative_to(build):
            raise ValueError(name)
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, target)
        z.write(target, name)
    (build/'index.html').write_text('<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=./lunar-v1/?sea">',encoding='utf8')
    z.write(build/'index.html','index.html')
print('../dist/'+build.name)

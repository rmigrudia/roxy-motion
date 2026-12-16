"""Bundle local Chrome preview separately from the static web deployment."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import sys

app = Path(__file__).resolve().parents[2]
web = Path(sys.argv[1]).resolve()
output = web.with_name(web.stem + '-Windows.zip')
with ZipFile(web) as source, ZipFile(output, 'x', ZIP_DEFLATED) as archive:
    for name in source.namelist():
        archive.writestr(name, source.read(name))
    archive.write(app / 'preview_v5.py', 'lunar-v1/preview_v5.py')
    for entry in ['Preview-GPU.cmd', 'Preview.cmd']:
        command = (app / entry).read_text(encoding='ascii').replace('cd /d "%~dp0"', 'cd /d "%~dp0lunar-v1"')
        archive.writestr(entry, command.replace('\n', '\r\n'))
    archive.writestr('使用说明.txt', """星核月冕 V10 · Windows 本地预览
请先解压整个压缩包。需要 Python 3 和 py 启动器，独显入口还需要 Google Chrome。
双击 Preview-GPU.cmd，使用单独的 Chrome 窗口请求高性能显卡。是否启用由电脑和浏览器决定。
预览使用 %LOCALAPPDATA%\\RoxyMotion\\ChromeGPU 独立目录，不修改默认浏览器和系统显卡设置。
双击 Preview.cmd 可以在默认浏览器中打开。预览期间请保留命令行窗口，关闭窗口即可停止本次启动的本地服务。
网站部署请使用不带 Windows 后缀的静态包。
""".encode('utf-8-sig'))
print(output)

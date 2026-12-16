from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.request import urlopen
import os
import webbrowser
import subprocess
import sys


def open_preview(address):
    if '--gpu' in sys.argv:
        for root in ('ProgramFiles', 'ProgramFiles(x86)', 'LOCALAPPDATA'):
            if not os.environ.get(root):
                continue
            chrome = Path(os.environ[root]) / 'Google/Chrome/Application/chrome.exe'
            if chrome.is_file():
                profile = Path(os.environ['LOCALAPPDATA']) / 'RoxyMotion' / 'ChromeGPU'
                subprocess.Popen([str(chrome), f'--user-data-dir={profile}',
                                  '--no-first-run', '--no-default-browser-check',
                                  '--force-high-performance-gpu', '--app=' + address])
                return
        print('Chrome not found. Using the default browser.')
    webbrowser.open(address)


# Windows permits two listeners on the same port when address reuse is enabled.
class PreviewServer(ThreadingHTTPServer):
    allow_reuse_address = False
    allow_reuse_port = False


os.chdir(Path(__file__).resolve().parent.parent)
for port in (18773, 18774, 18775, 0):
    url = f'http://127.0.0.1:{port}/lunar-v1/'
    try:
        server = PreviewServer(('127.0.0.1', port), SimpleHTTPRequestHandler)
    except OSError:
        try:
            with urlopen(url + 'viewer.js', timeout=1) as response:
                if response.read(100000) == Path('lunar-v1/viewer.js').read_bytes():
                    open_preview(url + '?sea&v10')
                    break
        except OSError:
            pass
        continue
    with server:
        open_preview(f'http://127.0.0.1:{server.server_port}/lunar-v1/?sea&v10')
        server.serve_forever()
    break

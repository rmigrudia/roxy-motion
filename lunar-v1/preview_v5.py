from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.request import urlopen
import os
import webbrowser

os.chdir(Path(__file__).resolve().parent.parent)
for port in (18773, 18774, 18775, 0):
    url = f'http://127.0.0.1:{port}/lunar-v1/'
    try:
        server = ThreadingHTTPServer(('127.0.0.1', port), SimpleHTTPRequestHandler)
    except OSError:
        try:
            with urlopen(url + 'viewer.js', timeout=1) as response:
                if response.read(100000) == Path('lunar-v1/viewer.js').read_bytes():
                    webbrowser.open(url + '?sea&compat54')
                    break
        except OSError:
            pass
        continue
    with server:
        webbrowser.open(f'http://127.0.0.1:{server.server_port}/lunar-v1/?sea&compat54')
        server.serve_forever()
    break

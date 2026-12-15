@echo off
cd /d "%~dp0"
py -3 -c "import http.server as h,webbrowser as w; s=h.ThreadingHTTPServer(('127.0.0.1',0),h.SimpleHTTPRequestHandler); w.open('http://127.0.0.1:'+str(s.server_port)+'/?rift'); s.serve_forever()"


@echo off
cd /d "%~dp0"
echo Open http://127.0.0.1:8770/ in your browser.
echo Keep this window open while previewing the website.
python -m http.server 8770 --bind 127.0.0.1
pause

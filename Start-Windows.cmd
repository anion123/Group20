@echo off
cd /d "%~dp0run"
echo Open http://127.0.0.1:8080/ in Chrome after startup. Press Ctrl+C to stop.
java -jar group20.jar
pause

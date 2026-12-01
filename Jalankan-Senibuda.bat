@echo off
title Senibuda - Server Nilai
cd /d "%~dp0"
start "" /b cmd /c "ping -n 4 127.0.0.1 >nul & start http://localhost:3000"
call npm run dev
pause

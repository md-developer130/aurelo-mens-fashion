@echo off
title AURELO Launcher
cd /d "%~dp0"
echo Starting AURELO backend (http://localhost:5000)...
start "AURELO Backend" cmd /k "cd /d "%~dp0backend" && npm run dev"
echo Starting AURELO frontend (http://localhost:5173)...
start "AURELO Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"
echo.
echo Both starting. Open http://localhost:5173 in ~15 seconds.

timeout /t 6

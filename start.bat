@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 22 from nodejs.org & pause & exit /b)
if not exist node_modules\.bin\vite.cmd call npm install --legacy-peer-deps
call npm run dev -- --open
pause

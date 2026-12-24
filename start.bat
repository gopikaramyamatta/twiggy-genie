@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Please install Node.js 22 from nodejs.org & pause & exit /b)
if not exist node_modules call npm install
start "" cmd /c "timeout /t 3 >nul & start http://localhost:3000"
node server.js --demo
pause

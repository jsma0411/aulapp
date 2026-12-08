@echo off
cd /d "%~dp0"
if not exist .env (
 echo Falta .env. Revisa que no se llame .env.txt.
 pause
 exit /b 1
)
node -e "require('nodemailer')" >nul 2>nul
if errorlevel 1 call npm install --no-audit --no-fund
node probar-correo.js
pause

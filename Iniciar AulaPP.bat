@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Instala Node.js 22.13 o posterior y vuelve a ejecutar este archivo.
  pause
  exit /b 1
)
node -e "require('node:sqlite')" >nul 2>nul
if errorlevel 1 (
  echo Tu version de Node.js no incluye SQLite. Actualiza a Node.js 22.13 o posterior.
  pause
  exit /b 1
)
if not exist .env (
  if exist .env.txt echo ATENCION: existe .env.txt. Cambia el nombre a .env.
  echo Falta el archivo .env. Copia .env.example a .env y configura SMTP_PASS.
  pause
  exit /b 1
)
node -e "require('nodemailer')" >nul 2>nul
if errorlevel 1 (
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo No se pudo instalar Nodemailer. Revisa tu conexion a internet.
    pause
    exit /b 1
  )
)
echo Abre http://127.0.0.1:4173 en el navegador.
start "" http://127.0.0.1:4173
node server.js
pause

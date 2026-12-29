@echo off
cd /d %~dp0
if not exist .env (
  echo Falta el archivo .env. Copie .env.example como .env y complete los datos de Supabase.
  pause
  exit /b 1
)
if not exist node_modules call npm install
call npm run build
if errorlevel 1 (
  pause
  exit /b 1
)
start "" http://localhost:4173
npm run preview
pause

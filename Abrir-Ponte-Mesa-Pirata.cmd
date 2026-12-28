@echo off
setlocal
cd /d "%~dp0"
set "NODE_EXE=node.exe"
if defined MESA_NODE set "NODE_EXE=%MESA_NODE%"
if exist "%~dp0node.exe" set "NODE_EXE=%~dp0node.exe"
"%NODE_EXE%" -e "if(Number(process.versions.node.split('.')[0])!==24)process.exit(1)" >nul 2>nul
if errorlevel 1 (
  echo A ponte precisa de Node.js 24. Instale em https://nodejs.org/ ou configure MESA_NODE.
  if not "%~1"=="--verificar" pause
  exit /b 1
)
if not exist "firebase-public\naval\firebase-config.js" (
  echo Pacote incompleto. Extraia todo o ZIP numa pasta nova.
  if not "%~1"=="--verificar" pause
  exit /b 1
)
if "%~1"=="--verificar" (
  "%NODE_EXE%" -e "const b=require('./naval/fg/ponte.cjs').load(['--campanha']); if(!b.setup.config||b.setup.mode!=='campaign')process.exit(1); console.log('Pacote pronto, sem conectar ao Firebase.')"
  if errorlevel 1 exit /b 1
  exit /b 0
)
"%NODE_EXE%" naval\fg\ponte.cjs --campanha --abrir
if errorlevel 1 (
  echo Se uma ponte antiga estiver ligada, feche a janela dela antes de tentar novamente.
  pause
  exit /b 1
)
endlocal


@echo off
chcp 65001 >nul
cd /d "%~dp0"

where npm >nul 2>nul
if errorlevel 1 (
  echo.
  echo No encuentro Node.js en esta computadora.
  echo Instala la version LTS desde https://nodejs.org y vuelve a intentar.
  echo.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Preparando la tienda por primera vez...
  call npm install
  if errorlevel 1 (
    echo.
    echo No se pudieron instalar las dependencias.
    pause
    exit /b 1
  )
)

echo.
echo Abriendo AnLover en el navegador...
echo Si no se abre solo, entra a http://localhost:5173
echo Para cerrar la tienda, cierra esta ventana.
echo.
call npm run dev -- --open
pause

@echo off
chcp 65001 >nul
title Tatami Live
cd /d "%~dp0"

rem --- Descomenta la linea siguiente para proteger crear/editar con un PIN ---
rem set TORNEO_PIN=1234

where node >nul 2>nul
if errorlevel 1 (
  echo No se encuentra Node.js. Instalalo desde https://nodejs.org y vuelve a ejecutar este archivo.
  pause
  exit /b 1
)

rem Abre el navegador un par de segundos despues de arrancar el servidor
start "" cmd /c "timeout /t 2 >nul & start http://localhost:3000"

node server.js
echo.
echo El servidor se ha detenido.
pause

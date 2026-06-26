@echo off
setlocal
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Iniciar-FaCComer.ps1"
if errorlevel 1 (
    echo.
    echo Hubo un problema al iniciar FaCComer.
    pause
)

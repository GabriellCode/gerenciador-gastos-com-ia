@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

title FinAI — Inicializador Modular

set "ROOT=%~dp0"
set "RUNTIME_FILE=%ROOT%.finai-runtime.json"

echo ========================================================
echo   FinAI — Gerenciador de Gastos com IA
echo   Java 22 + Spring Boot + Javelit + Google Gemini + React
echo ========================================================
echo.

if not exist "%ROOT%frontend\node_modules" (
    echo [1/3] Instalando dependencias do frontend React...
    pushd "%ROOT%frontend"
    call npm.cmd install
    popd
    echo.
)

if exist "%RUNTIME_FILE%" del /f /q "%RUNTIME_FILE%" >nul 2>&1

echo [1/2] Iniciando Backend (Spring Boot + Javelit em portas modulares)...
start "FinAI - Backend (Spring Boot + Javelit)" cmd /k "cd /d ""%ROOT%backend"" && mvn spring-boot:run"

echo       Aguardando portas dinamicas serem registradas em .finai-runtime.json...
set /a TRIES=0
:wait_runtime
if exist "%RUNTIME_FILE%" goto runtime_ready
set /a TRIES+=1
if %TRIES% GEQ 60 (
    echo [AVISO] Backend ainda esta iniciando. Iniciando frontend mesmo assim...
    goto start_frontend
)
timeout /t 1 /nobreak >nul
goto wait_runtime

:runtime_ready
for /f "usebackq delims=" %%L in (`powershell -NoProfile -Command "$r = Get-Content -Raw '%RUNTIME_FILE%' | ConvertFrom-Json; Write-Output ('      Backend API : ' + $r.backendUrl); Write-Output ('      Javelit UI  : ' + $r.javelitUrl)"`) do (
    echo %%L
)

:start_frontend
echo.
echo [2/2] Iniciando Frontend React + Vite (porta modular + abre navegador)...
start "FinAI - Frontend (React + Vite)" cmd /k "cd /d ""%ROOT%frontend"" && npm.cmd run dev -- --open"

echo.
echo Tudo iniciado com enderecos locais modulares!
echo Feche as janelas do Backend e Frontend quando quiser encerrar.
echo.
pause

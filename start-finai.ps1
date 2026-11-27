# Inicia o FinAI completo com endereços locais modulares (portas livres dinâmicas a cada execução)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "Iniciando FinAI Backend (Spring Boot + Javelit com portas modulares)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\backend'; mvn spring-boot:run"

Write-Host "Aguardando registro dinâmico (.finai-runtime.json)..." -ForegroundColor DarkGray
$runtimePath = Join-Path $root ".finai-runtime.json"
for ($i = 0; $i -lt 45; $i++) {
    if (Test-Path $runtimePath) { break }
    Start-Sleep -Seconds 1
}

if (Test-Path $runtimePath) {
    $info = Get-Content $runtimePath | ConvertFrom-Json
    Write-Host "Backend ativo em: $($info.backendUrl)" -ForegroundColor Green
    Write-Host "Javelit ativo em: $($info.javelitUrl)" -ForegroundColor Yellow
}

Write-Host "Iniciando FinAI Frontend (React + Vite em porta livre dinâmica)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\frontend'; npm.cmd run dev"

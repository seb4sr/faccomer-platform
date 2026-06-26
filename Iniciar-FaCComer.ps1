param(
    [switch]$NoBrowser
)

$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$backendDir = Join-Path $projectRoot "backend"
$frontendDir = Join-Path $projectRoot "frontend"
$pythonExe = Join-Path $backendDir "venv\Scripts\python.exe"
$browserUrl = "http://localhost:3000"

function Start-LoggedProcess {
    param(
        [Parameter(Mandatory = $true)][string]$Command,
        [Parameter(Mandatory = $true)][string[]]$ArgumentList,
        [Parameter(Mandatory = $true)][string]$WorkingDirectory,
        [Parameter(Mandatory = $true)][string]$DisplayName
    )

    if (-not (Test-Path $WorkingDirectory)) {
        throw "No existe la carpeta de ${DisplayName}: $WorkingDirectory"
    }

    $resolvedCommand = $Command
    if (-not (Test-Path $Command)) {
        $cmdInfo = Get-Command $Command -ErrorAction SilentlyContinue
        if ($null -eq $cmdInfo) {
            throw "No se encontro el ejecutable para ${DisplayName}: $Command"
        }
        $resolvedCommand = $cmdInfo.Source
    }

    Start-Process -FilePath $resolvedCommand -ArgumentList $ArgumentList -WorkingDirectory $WorkingDirectory -WindowStyle Normal
}

function Wait-ForPort {
    param(
        [Parameter(Mandatory = $true)][int]$Port,
        [int]$TimeoutSeconds = 60
    )

    $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
    while ((Get-Date) -lt $deadline) {
        try {
            $tcp = Test-NetConnection -ComputerName "127.0.0.1" -Port $Port -WarningAction SilentlyContinue
            if ($tcp.TcpTestSucceeded) {
                return
            }
        } catch {
        }
        Start-Sleep -Seconds 1
    }

    throw "El puerto $Port no respondio dentro de $TimeoutSeconds segundos."
}

Write-Host "Iniciando backend..." -ForegroundColor Cyan
Start-LoggedProcess -Command $pythonExe -ArgumentList @("main.py") -WorkingDirectory $backendDir -DisplayName "backend"

Write-Host "Iniciando frontend..." -ForegroundColor Cyan
Start-LoggedProcess -Command "pnpm.cmd" -ArgumentList @("dev") -WorkingDirectory $frontendDir -DisplayName "frontend"

Write-Host "Esperando a que los servicios esten listos..." -ForegroundColor Yellow
Wait-ForPort -Port 5000 -TimeoutSeconds 60
Wait-ForPort -Port 3000 -TimeoutSeconds 90

if (-not $NoBrowser) {
    Start-Process $browserUrl
}

Write-Host ""
Write-Host "FaCComer ya quedo levantado." -ForegroundColor Green
Write-Host "Frontend: $browserUrl"
Write-Host "Backend:   http://localhost:5000"
Write-Host "Puedes cerrar las ventanas del backend y frontend cuando termines."

<#
.SYNOPSIS
    Script unificado de despliegue para la estación meteorológica (Frontend y Backend).

.DESCRIPTION
    Compila y despliega el frontend React en Nginx (/var/www/html/tiempo)
    y/o despliega los servicios Python del backend en (/opt/meteo).

.PARAMETER Target
    Objetivo del despliegue: 'all' (por defecto), 'frontend' o 'backend'.

.PARAMETER Server
    Dirección IP o hostname del servidor remoto (por defecto: 192.168.1.4).

.PARAMETER User
    Usuario SSH del servidor remoto (por defecto: pi).

.PARAMETER SkipBuild
    Omite la compilación de Vite ('npm run build') antes de subir el frontend.

.EXAMPLE
    .\deploy.ps1                    # Despliega frontend y backend
    .\deploy.ps1 -Target frontend  # Solo frontend
    .\deploy.ps1 -Target backend   # Solo backend
    .\deploy.ps1 -SkipBuild        # Despliega sin recompilar frontend
#>

[CmdletBinding()]
param(
    [ValidateSet('all', 'frontend', 'backend')]
    [string]$Target = 'all',

    [string]$Server = "192.168.1.4",
    [string]$User = "pi",
    [string]$RemoteFrontendPath = "/var/www/html/tiempo",
    [string]$RemoteBackendPath = "/opt/meteo",
    [string]$BackendServiceName = "meteo",
    [switch]$SkipBuild
)

$ErrorActionPreference = "Stop"
$ScriptRoot = $PSScriptRoot
$FrontendDist = Join-Path $ScriptRoot "dist"
$BackendDir = Join-Path $ScriptRoot "meteo_service"

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "   DESPLIEGUE METEO ($($Target.ToUpper()))" -ForegroundColor Cyan
Write-Host "   Servidor: $User@$Server" -ForegroundColor Cyan
Write-Host "=========================================`n" -ForegroundColor Cyan

# 0. Test conexión SSH
Write-Host "[0/4] Verificando conexión SSH..." -ForegroundColor Yellow
try {
    $sshCheck = & ssh -o ConnectTimeout=5 -o StrictHostKeyChecking=no "${User}@${Server}" "echo SSH_OK" 2>$null
    if ($sshCheck -ne "SSH_OK") {
        throw "No se pudo conectar a ${User}@${Server}"
    }
    Write-Host "  -> Conexión SSH establecida con éxito.`n" -ForegroundColor Green
} catch {
    Write-Error "Fallo en la conexión SSH con ${User}@${Server}: $_"
    exit 1
}

# --- DESPLIEGUE FRONTEND ---
if ($Target -eq 'all' -or $Target -eq 'frontend') {
    Write-Host "--- DESPLEGANDO FRONTEND ---" -ForegroundColor Magenta

    # 1. Compilación
    if (-not $SkipBuild) {
        Write-Host "1. Compilando frontend ('npm run build')..." -ForegroundColor Yellow
        Push-Location $ScriptRoot
        try {
            npm run build
            if ($LASTEXITCODE -ne 0) {
                throw "Error al ejecutar 'npm run build'"
            }
        } finally {
            Pop-Location
        }
        Write-Host "  -> Compilación completada.`n" -ForegroundColor Green
    } else {
        Write-Host "1. Omitiendo compilación (-SkipBuild activo).`n" -ForegroundColor DarkGray
    }

    if (-not (Test-Path $FrontendDist)) {
        Write-Error "No se encontró el directorio 'dist'. Ejecuta 'npm run build' primero."
        exit 1
    }

    # 2. Transferencia
    Write-Host "2. Subiendo archivos frontend a /tmp/tiempo_dist..." -ForegroundColor Yellow
    & ssh -o StrictHostKeyChecking=no "${User}@${Server}" "rm -rf /tmp/tiempo_dist"
    & scp -o StrictHostKeyChecking=no -r "$FrontendDist" "${User}@${Server}:/tmp/tiempo_dist"
    Write-Host "  -> Archivos transferidos.`n" -ForegroundColor Green

    # 3. Instalación en webroot y Nginx
    Write-Host "3. Instalando en $RemoteFrontendPath y recargando Nginx..." -ForegroundColor Yellow
    $remoteScript = @"
sudo mkdir -p $RemoteFrontendPath && \
sudo rm -rf $RemoteFrontendPath/* && \
sudo cp -r /tmp/tiempo_dist/* $RemoteFrontendPath/ && \
sudo rm -rf /tmp/tiempo_dist && \
sudo chown -R www-data:www-data $RemoteFrontendPath && \
sudo chmod -R 755 $RemoteFrontendPath && \
sudo systemctl reload nginx
"@
    & ssh -o StrictHostKeyChecking=no "${User}@${Server}" $remoteScript
    Write-Host "  -> Frontend desplegado y Nginx recargado con éxito.`n" -ForegroundColor Green
}

# --- DESPLIEGUE BACKEND ---
if ($Target -eq 'all' -or $Target -eq 'backend') {
    Write-Host "--- DESPLEGANDO BACKEND ---" -ForegroundColor Magenta

    if (-not (Test-Path $BackendDir)) {
        Write-Error "No se encontró la carpeta 'meteo_service'."
        exit 1
    }

    # 1. Subir archivos Python del backend
    Write-Host "1. Subiendo archivos de $BackendDir..." -ForegroundColor Yellow
    & ssh -o StrictHostKeyChecking=no "${User}@${Server}" "rm -rf /tmp/meteo_backend && mkdir -p /tmp/meteo_backend"

    $pyFiles = Get-ChildItem -Path $BackendDir -Filter "*.py"
    foreach ($file in $pyFiles) {
        & scp -o StrictHostKeyChecking=no "$($file.FullName)" "${User}@${Server}:/tmp/meteo_backend/$($file.Name)"
    }

    # 2. Mover a /opt/meteo y reiniciar servicio
    Write-Host "2. Actualizando $RemoteBackendPath y reiniciando $BackendServiceName..." -ForegroundColor Yellow
    $backendRemoteScript = @"
sudo mkdir -p $RemoteBackendPath && \
sudo cp /tmp/meteo_backend/*.py $RemoteBackendPath/ && \
sudo rm -rf /tmp/meteo_backend && \
sudo chown -R ${User}:${User} $RemoteBackendPath && \
sudo systemctl restart $BackendServiceName && \
sleep 2 && \
sudo systemctl --no-pager status $BackendServiceName
"@
    & ssh -o StrictHostKeyChecking=no "${User}@${Server}" $backendRemoteScript
    Write-Host "  -> Backend desplegado y servicio reiniciado con éxito.`n" -ForegroundColor Green
}

# --- VERIFICACIÓN FINAL ---
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "   VERIFICACIÓN DEL SISTEMA" -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan

$verifyScript = @"
echo -n 'Nginx Frontend (/tiempo/): '
curl -s -o /dev/null -w '%{http_code}\n' http://localhost/tiempo/

echo -n 'Backend API Health (/api/health): '
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:3001/api/health
"@

& ssh -o StrictHostKeyChecking=no "${User}@${Server}" $verifyScript

Write-Host "`n=== Despliegue finalizado exitosamente ===" -ForegroundColor Green

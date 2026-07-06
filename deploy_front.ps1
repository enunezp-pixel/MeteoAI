# Deploy Script for Meteo Frontend (PowerShell)
param(
    [string]$Server = "192.168.1.4",
    [string]$User = "pi",
    [string]$RemotePath = "/var/www/html/tiempo"
)

$ErrorActionPreference = "Stop"
$ScriptDir = $PSScriptRoot
$SSHKey = Join-Path $ScriptDir ".ssh\id_agent"
$DistDir = Join-Path $ScriptDir "dist"

Write-Host "=== Deploying Frontend to $User@$Server ===" -ForegroundColor Cyan

# Check if dist exists
if (-not (Test-Path $DistDir)) {
    Write-Error "dist directory not found! Run 'npm run build' first."
}

# 1. Clear old files (optional, or just overwrite)
Write-Host "`n1. Preparing remote directory..." -ForegroundColor Yellow
& ssh -i $SSHKey -o StrictHostKeyChecking=no "${User}@${Server}" "sudo mkdir -p $RemotePath && sudo chown -R ${User}:${User} $RemotePath"

# 2. Copy Files
Write-Host "`n2. Copying files..." -ForegroundColor Yellow
# We verify we are in the root and dist exists
# Using scp -r to copy directory contents. 
# Note: scp -r dist/* ... doesn't work well in PS/Windows scp usually.
# Better to copy the folder 'dist' to temp and then move contents.

& scp -i $SSHKey -o StrictHostKeyChecking=no -r "$DistDir" "${User}@${Server}:/tmp/tiempo_dist"

# 3. Move to final location
Write-Host "`n3. Updating webroot..." -ForegroundColor Yellow
& ssh -i $SSHKey -o StrictHostKeyChecking=no "${User}@${Server}" "sudo rm -rf $RemotePath/* && sudo cp -r /tmp/tiempo_dist/* $RemotePath/ && rm -rf /tmp/tiempo_dist"

# 4. Permissions and Nginx Reload
Write-Host "`n4. Setting permissions and reloading Nginx..." -ForegroundColor Yellow
& ssh -i $SSHKey -o StrictHostKeyChecking=no "${User}@${Server}" "sudo chown -R www-data:www-data $RemotePath && sudo chmod -R 755 $RemotePath && sudo systemctl reload nginx"

Write-Host "`n=== Frontend Deployment Complete ===" -ForegroundColor Green

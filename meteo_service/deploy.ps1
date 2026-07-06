# Deploy Script for Meteo Service (PowerShell)
param(
    [string]$Server = "192.168.1.4",
    [string]$User = "pi",
    [string]$RemotePath = "/opt/meteo",
    [string]$ServiceName = "meteo"
)

$ErrorActionPreference = "Stop"
$ScriptDir = $PSScriptRoot
$SSHKey = Join-Path (Split-Path $ScriptDir -Parent) ".ssh\id_agent"

Write-Host "=== Deploying to $User@$Server ===" -ForegroundColor Cyan

# 1. Stop Service
Write-Host "`n1. Stopping service..." -ForegroundColor Yellow
& ssh -i $SSHKey -o StrictHostKeyChecking=no "${User}@${Server}" "sudo systemctl stop $ServiceName || true"

# 2. Copy Files
Write-Host "`n2. Copying files..." -ForegroundColor Yellow
& ssh -i $SSHKey -o StrictHostKeyChecking=no "${User}@${Server}" "sudo mkdir -p $RemotePath"

# Copy all python files
Write-Host "   - Copying Python files..."
$PyFiles = Get-ChildItem "$ScriptDir/*.py"
foreach ($file in $PyFiles) {
    Write-Host "     - $($file.Name)..."
    & scp -i $SSHKey -o StrictHostKeyChecking=no "$($file.FullName)" "${User}@${Server}:/tmp/$($file.Name)"
    & ssh -i $SSHKey -o StrictHostKeyChecking=no "${User}@${Server}" "sudo mv /tmp/$($file.Name) $RemotePath/$($file.Name)"
}

# Copy __init__.py if exists
if (Test-Path "$ScriptDir/__init__.py") {
    & scp -i $SSHKey -o StrictHostKeyChecking=no "$ScriptDir/__init__.py" "${User}@${Server}:/tmp/__init__.py"
    & ssh -i $SSHKey -o StrictHostKeyChecking=no "${User}@${Server}" "sudo mv /tmp/__init__.py $RemotePath/__init__.py"
}

# Copy .env
if (Test-Path "$ScriptDir/.env") {
    Write-Host "   - Copying .env..."
    & scp -i $SSHKey -o StrictHostKeyChecking=no "$ScriptDir/.env" "${User}@${Server}:/tmp/.env"
    & ssh -i $SSHKey -o StrictHostKeyChecking=no "${User}@${Server}" "sudo mv /tmp/.env $RemotePath/.env"
}

# Copy config
Write-Host "   - Copying config..."
& scp -i $SSHKey -o StrictHostKeyChecking=no "$ScriptDir/config.example.json" "${User}@${Server}:/tmp/config.json"
& ssh -i $SSHKey -o StrictHostKeyChecking=no "${User}@${Server}" "sudo mkdir -p /etc/meteo && if [ -f /etc/meteo/config.json ]; then echo '   ! Config exists. Saving as config.json.new' && sudo mv /tmp/config.json /etc/meteo/config.json.new; else sudo mv /tmp/config.json /etc/meteo/config.json; fi"

# 3. Dependencies
Write-Host "`n3. Setting up dependencies..." -ForegroundColor Yellow
& ssh -i $SSHKey -o StrictHostKeyChecking=no "${User}@${Server}" "if [ ! -d $RemotePath/venv ]; then cd $RemotePath && sudo python3 -m venv venv; fi && sudo $RemotePath/venv/bin/pip install paho-mqtt aiohttp aiohttp-cors"

# 4. Systemd
Write-Host "`n4. Updating systemd..." -ForegroundColor Yellow
$ServiceContent = @"
[Unit]
Description=Meteo Weather Station Service (Unified)
After=network.target

[Service]
Type=simple
User=pi
Group=pi
WorkingDirectory=/opt/meteo
Environment="PATH=/opt/meteo/venv/bin:/usr/local/bin:/usr/bin:/bin"
EnvironmentFile=/opt/meteo/.env
ExecStart=/opt/meteo/venv/bin/python /opt/meteo/meteo.py
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
"@

$ServiceContent | Out-File -Encoding ASCII "$ScriptDir/meteo.service"
& scp -i $SSHKey -o StrictHostKeyChecking=no "$ScriptDir/meteo.service" "${User}@${Server}:/tmp/meteo.service"
& ssh -i $SSHKey -o StrictHostKeyChecking=no "${User}@${Server}" "sudo mv /tmp/meteo.service /etc/systemd/system/meteo.service"
Remove-Item "$ScriptDir/meteo.service"

# 5. Permissions
Write-Host "`n5. Permissions..." -ForegroundColor Yellow
& ssh -i $SSHKey -o StrictHostKeyChecking=no "${User}@${Server}" "sudo chown -R pi:pi $RemotePath /etc/meteo"

# 6. Nginx
Write-Host "`n6. Updating Nginx..." -ForegroundColor Yellow
if (Test-Path "$ScriptDir/nginx_default_new") {
    & scp -i $SSHKey -o StrictHostKeyChecking=no "$ScriptDir/nginx_default_new" "${User}@${Server}:/tmp/nginx_default"
    & ssh -i $SSHKey -o StrictHostKeyChecking=no "${User}@${Server}" "sudo mv /tmp/nginx_default /etc/nginx/sites-available/default && sudo ln -sf /etc/nginx/sites-available/default /etc/nginx/sites-enabled/default && sudo systemctl reload nginx"
}
else {
    Write-Warning "nginx_default_new not found in $ScriptDir, skipping..."
}

# 7. Start
Write-Host "`n7. Starting service..." -ForegroundColor Yellow
& ssh -i $SSHKey -o StrictHostKeyChecking=no "${User}@${Server}" "sudo systemctl daemon-reload && sudo systemctl enable meteo && sudo systemctl start meteo && sleep 5"

Write-Host "`n=== Service Status ===" -ForegroundColor Cyan
& ssh -i $SSHKey -o StrictHostKeyChecking=no "${User}@${Server}" "sudo systemctl status meteo --no-pager"

Write-Host "`n=== Recent Logs ===" -ForegroundColor Cyan
& ssh -i $SSHKey -o StrictHostKeyChecking=no "${User}@${Server}" "sudo journalctl -u meteo -n 20 --no-pager"

Write-Host "`n=== Listening Ports ===" -ForegroundColor Cyan
& ssh -i $SSHKey -o StrictHostKeyChecking=no "${User}@${Server}" "sudo ss -tulpn | grep 3001 || echo 'Port 3001 not listening'"

Write-Host "`n=== Deployment Complete ===" -ForegroundColor Green

#!/bin/bash
# Deploy captura.py as the main system service

set -e

# Configuration
REMOTE_USER="pi"
REMOTE_HOST="192.168.1.4"  # Using IP as seen in previous commands
REMOTE_PATH="/opt/meteo"
SERVICE_NAME="meteo"

# Ensure we are in the script's directory
cd "$(dirname "$0")"

echo "=== Deploying captura.py ==="
echo ""

# 1. Stop existing service
echo "1. Stopping service..."
ssh -o StrictHostKeyChecking=no $REMOTE_USER@$REMOTE_HOST "sudo systemctl stop $SERVICE_NAME || true"

# 2. Copy files
echo "2. Copying files..."
ssh -o StrictHostKeyChecking=no $REMOTE_USER@$REMOTE_HOST "sudo mkdir -p $REMOTE_PATH"

# Copy script
echo "   - Copying meteo.py..."
scp -o StrictHostKeyChecking=no meteo.py $REMOTE_USER@$REMOTE_HOST:/tmp/meteo.py
ssh -o StrictHostKeyChecking=no $REMOTE_USER@$REMOTE_HOST "sudo mv /tmp/meteo.py $REMOTE_PATH/meteo.py"

# Copy config
echo "   - Copying config..."
scp -o StrictHostKeyChecking=no config.example.json $REMOTE_USER@$REMOTE_HOST:/tmp/config.json
ssh -o StrictHostKeyChecking=no $REMOTE_USER@$REMOTE_HOST "sudo mkdir -p /etc/meteo && sudo mv /tmp/config.json /etc/meteo/config.json"

# 3. Setup Python Environment and Dependencies
echo "3. Setting up dependencies..."
ssh -o StrictHostKeyChecking=no $REMOTE_USER@$REMOTE_HOST "
    if [ ! -d $REMOTE_PATH/venv ]; then
        cd $REMOTE_PATH && sudo python3 -m venv venv
    fi
    sudo $REMOTE_PATH/venv/bin/pip install paho-mqtt aiohttp aiohttp-cors
"

# 4. Update Service File
echo "4. Updating systemd service..."
# We create a temporary service file locally with the correct ExecStart
cat > meteo.service <<EOL
[Unit]
Description=Meteo Weather Station Service (Unified)
After=network.target

[Service]
Type=simple
User=pi
Group=pi
WorkingDirectory=/opt/meteo
Environment="PATH=/opt/meteo/venv/bin:/usr/local/bin:/usr/bin:/bin"
ExecStart=/opt/meteo/venv/bin/python /opt/meteo/meteo.py
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOL

scp -o StrictHostKeyChecking=no meteo.service $REMOTE_USER@$REMOTE_HOST:/tmp/meteo.service
ssh -o StrictHostKeyChecking=no $REMOTE_USER@$REMOTE_HOST "sudo mv /tmp/meteo.service /etc/systemd/system/meteo.service"
rm meteo.service

# 5. Permissions
echo "5. Setting permissions..."
ssh -o StrictHostKeyChecking=no $REMOTE_USER@$REMOTE_HOST "sudo chown -R pi:pi $REMOTE_PATH /etc/meteo"

# 6. Update Nginx
echo "6. Updating Nginx config..."
scp -o StrictHostKeyChecking=no nginx_default_new $REMOTE_USER@$REMOTE_HOST:/tmp/nginx_default
ssh -o StrictHostKeyChecking=no $REMOTE_USER@$REMOTE_HOST "
    sudo mv /tmp/nginx_default /etc/nginx/sites-available/default
    # Ensure it's symlinked correctly
    sudo ln -sf /etc/nginx/sites-available/default /etc/nginx/sites-enabled/default
    sudo systemctl reload nginx
"

# 6. Start Service
echo "6. Starting service..."
ssh -o StrictHostKeyChecking=no $REMOTE_USER@$REMOTE_HOST "
    sudo systemctl daemon-reload
    sudo systemctl enable meteo
    sudo systemctl start meteo
    sleep 5
    echo \"--- Service Status ---\"
    sudo systemctl status meteo --no-pager
    echo \"--- Recent Logs ---\"
    sudo journalctl -u meteo -n 20 --no-pager
    echo \"--- Listening Ports (3001) ---\"
    sudo ss -tulpn | grep 3001 || echo \"Port 3001 not listening\"
"

echo ""
echo "=== Deployment Complete ==="
echo "Service is running on port 3001"

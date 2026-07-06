---
description: How to access and deploy to the remote server
---

# Server Access Information

The application is deployed on a Raspberry Pi accessible via SSH.

## Connection Details
- **IP Address:** `192.168.1.4` (Internal) / `areal.duckdns.org` (External DuckDNS)
- **User:** `pi`
- **SSH Key:** `c:/Users/putam/.gemini/antigravity/playground/nodal-crater/.ssh/id_agent`

## Main Paths
- **Frontend Path:** `/var/www/html/tiempo`
- **Backend Service Path:** `/opt/meteo`
- **Database Path:** `/var/lib/weewx/weewx.sdb`
- **Environment File:** `/opt/meteo/.env`

## Common Commands

### 1. SSH into the server
```powershell
ssh -i .ssh\id_agent pi@192.168.1.4
```

### 2. Check Service Status
```powershell
ssh -i .ssh\id_agent pi@192.168.1.4 "sudo systemctl status meteo"
```

### 3. Deploy Frontend
Run the `deploy_front.ps1` script from the root directory.
```powershell
./deploy_front.ps1
```

### 4. Deploy Backend
Run the `deploy.ps1` script from the `meteo_service` directory.
```powershell
cd meteo_service
./deploy.ps1
```

## Troubleshooting
- If the connection fails, verify the internal IP or check if Fail2Ban has blocked the client IP.
- The DuckDNS address `areal.duckdns.org` can be used if the internal IP changes.

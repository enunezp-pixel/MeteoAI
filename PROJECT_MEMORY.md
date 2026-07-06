# 🧠 PROJECT MEMORY - DO NOT DELETE

> [!IMPORTANT]
> **READ THIS AT THE START OF EVERY SESSION.** 
> This document is the source of truth for the project's state, server access, and critical technical details. Follow these instructions to avoid repeating questions and making known mistakes.

## 🚀 Current Status (Last Updated: 2026-01-21)
- **Active Feature:** Database Performance Maintenance.
- **Project Location:** `c:/Users/putam/.gemini/antigravity/playground/nodal-crater` (⚠️ ALWAYS WORK HERE)
- **Previous Milestone:** Database indices optimized for high-volume data (>1.1M records).
- **Latest Deployment:** SQL Indices applied (`idx_tempExt_val`, `idx_velViento_val`, `idx_lluvia_dt`).
- **Recent Change:** Verified performance of `dia`/`mes`/`ano` generated columns.

## 🏗️ System Architecture
```mermaid
graph TD
    WS["Weather Station (Ecowitt)"] -->|HTTP POST| MS["Meteo Service (Python/FastAPI)"]
    MS -->|Store| DB[("SQLite (weewx.sdb)")]
    MS -->|Publish| MQTT["MQTT Broker"]
    MS -->|Stream| WS_LIVE["WebSocket /api/live"]
    MS -->|REST API| FE["React Frontend (Vite)"]
    FE -->|Visualizes| User((User))
```

## 🔑 Server Access (Raspberry Pi)
- **Host:** `192.168.1.4` (Internal) / `areal.duckdns.org` (External DuckDNS)
- **User:** `pi`
- **SSH Key:** `c:/Users/putam/.gemini/antigravity/playground/nodal-crater/.ssh/id_agent`
- **Frontend Path:** `/var/www/html/tiempo`
- **Backend Service Path:** `/opt/meteo`
- **Database Path:** `/var/lib/meteo/meteo.db` (⚠️ IMPORTANT: Use this, NOT weewx.sdb)
- **Database Table:** `meteo` (~1.15 million records)
- **Service Name:** `meteo`

### Quick Access Commands
```powershell
# SSH Access
ssh -i .ssh\id_agent pi@192.168.1.4

# Check Service Status
ssh -i .ssh\id_agent pi@192.168.1.4 "sudo systemctl status meteo"

# View Logs
ssh -i .ssh\id_agent pi@192.168.1.4 "sudo journalctl -u meteo -f"

# Ping Server
ping 192.168.1.4
```

## 🛠️ Common Workflows
- **Deploy Front:** From root -> `./deploy_front.ps1` (Ensure `npm run build` is run first)
- **Deploy Back:** From `meteo_service` -> `./deploy.ps1`
- **Restart Backend:** `ssh -i .ssh\id_agent pi@192.168.1.4 "sudo systemctl restart meteo"`

## ⚠️ Critical Reminders (Avoid these mistakes!)
1. **Spanish Column Names:** The database uses Spanish names (`tempExt`, `Humedad`, `dirViento`). **NEVER** rename them to English in the code or queries; it breaks the production API.
2. **Date Columns:** The database contains indexed columns `dia`, `mes`, and `ano`. **ALWAYS** use these for date filtering instead of `strftime`.
3. **Measurement Indices:** I added `idx_tempExt_val`, `idx_velViento_val`, and `idx_lluvia_dt` to speed up trend/max/min queries on >1M rows.
4. **SSH Failures:** If SSH times out, check if Fail2Ban blocked the IP.
5. **Database Consistency:** Use `PRAGMA` commands to verify schema.
4. **Environment:** Check `.env.production` for production-specific URLs and keys.

## 📋 Mandatory Pre-Flight Checklist
- [ ] Read `PROJECT_MEMORY.md`.
- [ ] Verify server connectivity (ping).
- [ ] Check `meteo` service status.
- [ ] Review recent logs if there were reported errors.

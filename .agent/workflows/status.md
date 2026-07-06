---
description: Check project status and memory
---

# Project Status Check

This workflow is used to quickly synchronize the agent with the current project state.

## Steps

1. **Read Project Memory**
   View the `PROJECT_MEMORY.md` file to understand the current state, architecture, and recent changes.
   ```powershell
   Get-Content PROJECT_MEMORY.md
   ```

2. **Verify Server Connectivity**
   Ping the local IP to ensure the server is reachable.
   ```powershell
   ping 192.168.1.4
   ```

3. **Check Remote Service Status**
   Check if the `meteo` service is running on the Raspberry Pi.
   ```powershell
   ssh -i .ssh\id_agent pi@192.168.1.4 "sudo systemctl is-active meteo"
   ```

4. **Verify Local Environment**
   Check if `meteo_service/config.json` exists and is correctly configured.

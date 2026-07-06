# Acceso SMB al Proyecto Meteo

## Configuración Completada

Se ha creado una compartición SMB en Windows para acceder al proyecto desde Linux.

### Detalles de la Compartición

- **Nombre**: `meteo`
- **Ruta local**: `C:\Users\putam\.gemini\antigravity\scratch\meteo`
- **Servidor**: `192.168.1.102`
- **Usuario**: `putam`

### Acceso desde Linux (192.168.1.107)

#### Opción 1: Montar temporalmente
```bash
# Crear punto de montaje
sudo mkdir -p /mnt/meteo

# Montar la compartición
sudo mount -t cifs //192.168.1.102/meteo /mnt/meteo -o username=putam,vers=3.0

# Copiar el proyecto
cp -r /mnt/meteo /ruta/destino/

# Desmontar
sudo umount /mnt/meteo
```

#### Opción 2: Montar permanentemente
Editar `/etc/fstab`:
```bash
//192.168.1.102/meteo /mnt/meteo cifs username=putam,password=TU_PASSWORD,vers=3.0,uid=1000,gid=1000 0 0
```

#### Opción 3: Usar smbclient (sin montar)
```bash
# Listar archivos
smbclient //192.168.1.102/meteo -U putam

# Copiar recursivamente
smbget -R smb://192.168.1.102/meteo -U putam
```

### Verificación

Desde el portátil Linux, verifica la conectividad:
```bash
# Ping al servidor
ping 192.168.1.102

# Verificar puerto SMB
nc -zv 192.168.1.102 445

# Listar comparticiones disponibles
smbclient -L //192.168.1.102 -U putam
```

### Solución de Problemas

Si no puedes conectar:

1. **Firewall Windows**: Asegúrate de que el firewall permite SMB (puerto 445)
2. **Credenciales**: Usa las credenciales de Windows del usuario `putam`
3. **Versión SMB**: Prueba con `vers=2.0` si `vers=3.0` no funciona
4. **Permisos**: Verifica que el usuario tiene permisos de lectura en la carpeta

### Desinstalar la Compartición

Si necesitas eliminar la compartición:
```powershell
Remove-SmbShare -Name "meteo" -Force
```

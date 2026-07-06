# 🐍 Documentación del Backend - MeteoAreal

## 📋 Índice
1. [Visión General](#visión-general)
2. [Arquitectura del Backend](#arquitectura-del-backend)
3. [Componentes Principales](#componentes-principales)
4. [Flujo de Datos](#flujo-de-datos)
5. [Base de Datos](#base-de-datos)
6. [API REST](#api-rest)
7. [Sistema MQTT](#sistema-mqtt)
8. [Cálculos Meteorológicos](#cálculos-meteorológicos)
9. [Deployment](#deployment)

---

## 🎯 Visión General

El backend de MeteoAreal es un **servicio Python asíncrono** construido con `aiohttp` que:
- ✅ Recibe datos de la estación meteorológica Ecowitt vía TCP/HTTP
- ✅ Procesa y calcula métricas meteorológicas derivadas
- ✅ Almacena datos en SQLite (~1.15M registros)
- ✅ Publica datos en tiempo real vía MQTT
- ✅ Expone API REST para consultas históricas
- ✅ Ofrece WebSocket para streaming de datos en vivo
- ✅ Incluye asistente IA para consultas en lenguaje natural

### Tecnologías Principales
```
Python 3.12+
├── aiohttp 3.13+        # Framework web asíncrono
├── aiohttp-cors         # CORS para API REST
├── paho-mqtt 2.1+       # Cliente MQTT
├── sqlite3              # Base de datos
└── asyncio              # Programación asíncrona
```

---

## 🏗️ Arquitectura del Backend

```
┌─────────────────────────────────────────────────────────────────┐
│                    METEO SERVICE (meteo.py)                     │
│                      Puerto TCP: 9002                           │
└─────────────────────────────────────────────────────────────────┘
                               │
                               │ Recibe datos de estación
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                    PROCESAMIENTO DE DATOS                       │
│  1. Parser regex (soporta formato Ecowitt)                     │
│  2. Conversión de unidades (US → Métrico)                      │
│  3. Cálculos derivados:                                         │
│     • Punto de Rocío (Magnus formula)                          │
│     • Sensación Térmica (Wind Chill / Heat Index)              │
│     • Base de Nubes                                             │
│     • Evapotranspiración (Penman-Monteith)                     │
│     • Cobertura Nubosa (radiación solar)                       │
│     • Horas de Sol (threshold WMO 120 W/m²)                    │
└─────────────────────────────────────────────────────────────────┘
                               │
                ┌──────────────┼──────────────┐
                │              │              │
                ▼              ▼              ▼
┌──────────────────┐  ┌──────────────┐  ┌──────────────┐
│   DATABASE.PY    │  │  MQTT_CLIENT │  │   API.PY     │
│   SQLite Async   │  │  Publisher   │  │  REST + WS   │
│                  │  │              │  │              │
│ • Inserciones    │  │ • Topic:     │  │ • 20+ rutas  │
│ • Consultas      │  │   estacion/  │  │ • Histórico  │
│ • Agregaciones   │  │   meteo/     │  │ • Stats      │
│ • Índices        │  │   actual     │  │ • IA Chat    │
└──────────────────┘  └──────────────┘  └──────────────┘
       │                    │                  │
       │                    │                  │
       ▼                    ▼                  ▼
 /var/lib/meteo/      MQTT Broker        Frontend React
   meteo.db           (Puerto 1883)      (Puerto 5173)
```

---

## 📦 Componentes Principales

### 1. **meteo.py** - Servicio Principal
**Propósito:** Coordina todos los componentes del backend.

**Responsabilidades:**
- ✅ Escucha conexiones TCP en puerto 9002
- ✅ Parsea datos de la estación meteorológica
- ✅ Calcula métricas derivadas
- ✅ Coordina Database, MQTT y API Server
- ✅ Maneja estado persistente (lluvia diaria)
- ✅ Gestiona shutdown graceful

**Código Clave:**
```python
class MeteoService:
    def __init__(self):
        self.config = Config()
        self.db = AsyncDatabase(self.config)
        self.mqtt = MQTTClient(self.config)
        self.api = APIServer(self.config, self.db, self)
        self.current_data = None
        self.raw_records = []
        self.last_daily_rain = 0
```

**Flujo de Procesamiento:**
1. **Recepción**: `handle_station_connection()` recibe datos TCP
2. **Parsing**: Regex extrae campos del formato Ecowitt
3. **Conversión**: `convert_unit()` transforma US → Métrico
4. **Cálculos**: Aplica fórmulas meteorológicas (utils.py)
5. **Almacenamiento**: Inserta en SQLite
6. **Publicación**: Envía a MQTT broker
7. **Actualización**: Notifica WebSockets conectados

---

### 2. **database.py** - Capa de Acceso a Datos
**Propósito:** Gestión asíncrona de base de datos SQLite.

**Características:**
- ✅ Pool de conexiones con ThreadPoolExecutor
- ✅ Consultas asíncronas con `asyncio`
- ✅ Optimización con índices en campos clave
- ✅ Agregaciones pre-calculadas

**Esquema de Tabla `meteo`:**
```sql
CREATE TABLE meteo (
    dateTime INTEGER PRIMARY KEY,    -- Timestamp Unix (único)
    tempExt REAL,                    -- Temperatura exterior (°C)
    Humedad REAL,                    -- Humedad relativa (%)
    velViento REAL,                  -- Velocidad viento (m/s)
    dirViento INTEGER,               -- Dirección viento (0-360°)
    Rafaga REAL,                     -- Ráfaga máxima (m/s)
    Barometro REAL,                  -- Presión barométrica (mb)
    lluvia REAL,                     -- Lluvia acumulada (mm)
    intLluvia REAL,                  -- Intensidad lluvia (mm/h)
    Radiacion REAL,                  -- Radiación solar (W/m²)
    UV REAL,                         -- Índice UV
    tempInt REAL,                    -- Temperatura interior (°C)
    HumedadInt REAL,                 -- Humedad interior (%)
    puntoRocio REAL,                 -- Punto de rocío (°C)
    sensacion REAL,                  -- Sensación térmica (°C)
    baseNubes REAL,                  -- Base de nubes (m)
    ET REAL,                         -- Evapotranspiración (mm)
    cobertura REAL,                  -- Cobertura nubosa (%)
    horasSol REAL,                   -- Horas de sol (decimal)
    dia INTEGER,                     -- Día (generado)
    mes INTEGER,                     -- Mes (generado)
    ano INTEGER                      -- Año (generado)
);

-- Índices para optimizar consultas
CREATE INDEX idx_date_parts ON meteo(ano, mes, dia);
CREATE INDEX idx_tempExt_val ON meteo(tempExt);
CREATE INDEX idx_velViento_val ON meteo(velViento);
CREATE INDEX idx_lluvia_dt ON meteo(dateTime, lluvia);
```

**Métodos Principales:**
```python
# Inserción de registro
await db.insert_observation(data_dict)

# Consultas de series temporales
await db.get_last_24h()
await db.get_week_hourly()
await db.get_month_hourly()

# Estadísticas agregadas
await db.get_stats_day(timestamp)
await db.get_stats_month(year, month)
await db.get_stats_year(year)

# Histórico
await db.get_monthly_history(year, month)
await db.get_annual_summary()
```

---

### 3. **api.py** - Servidor REST y WebSocket
**Propósito:** Expone datos meteorológicos vía HTTP y WebSocket.

**Puerto:** 3001  
**Framework:** aiohttp  
**CORS:** Habilitado para todos los orígenes

#### Endpoints Principales

##### 📊 **Estado y Configuración**
```http
GET /api/health          # Health check
GET /api/config          # Configuración del servicio
GET /api/current         # Datos actuales
```

##### 📈 **Estadísticas Agregadas**
```http
GET /api/day             # Resumen del día actual
GET /api/week            # Resumen semanal
GET /api/month           # Resumen mensual
GET /api/year            # Resumen anual
GET /api/alltime         # Récords históricos
```

**Ejemplo Respuesta `/api/day`:**
```json
{
  "data": {
    "temperatures": {
      "max": 18.5,
      "maxtime": 1705932000,
      "min": 8.2,
      "mintime": 1705896000,
      "avg": 13.4
    },
    "wind": {
      "max_gust": 12.8,
      "wmaxtime": 1705920000,
      "avg_speed": 3.2
    },
    "rain": {
      "total": 5.2,
      "max_rate": 18.4,
      "diasLluvia": 1
    }
  }
}
```

##### 📉 **Series Temporales**
```http
GET /api/last24h         # Últimas 24h (5min)
GET /api/week-1h         # Semana (1h)
GET /api/month-1h        # Mes (1h)
GET /api/month-1d        # Mes (diario)
GET /api/year-1d         # Año (diario)
GET /api/alltime-1d      # Todo (diario)
```

**Ejemplo Respuesta `/api/last24h`:**
```json
{
  "data": [
    {
      "timestamp": 1705932000,
      "tempExt": 15.2,
      "Humedad": 75,
      "velViento": 3.5,
      "lluvia": 0.2
    }
  ]
}
```

##### 🗂️ **Histórico**
```http
GET /api/history/2024/1                  # Datos enero 2024
GET /api/history/annual                  # Resumen anual por años
GET /api/history/summary/all             # Lista de años disponibles
GET /api/historica                       # Temperatura histórica promedio
```

##### 🤖 **Inteligencia Artificial**
```http
POST /api/ai            # Chat con IA (consultas SQL naturales)
POST /api/sql           # Ejecución directa SQL (admin)
```

##### 🔴 **WebSocket en Vivo**
```http
GET /ws                 # Stream de datos en tiempo real
```

**Comportamiento WebSocket:**
- Envía datos cada 5 minutos cuando llegan de la estación
- Mantiene conexiones abiertas con `weakref.WeakSet`
- Formato JSON idéntico a `/api/current`

---

### 4. **mqtt_client.py** - Publicador MQTT
**Propósito:** Publica datos meteorológicos en broker MQTT.

**Configuración:**
```json
{
  "mqtt": {
    "habilitado": true,
    "servidor": "localhost",
    "puerto": 1883,
    "topic_live": "estacion/meteo/actual",
    "qos": 0,
    "retain": false
  }
}
```

**Comportamiento:**
- Conexión automática al iniciar servicio
- Reconexión automática si se pierde conexión
- Publica cada vez que llegan datos nuevos
- Soporta TCP (puerto 1883) y WebSockets (puerto 8000)

**Payload Ejemplo:**
```json
{
  "timestamp": 1705932000,
  "tempExt": 15.2,
  "Humedad": 75,
  "velViento": 3.5,
  "dirViento": 180,
  "Rafaga": 8.2,
  "Barometro": 1013.2,
  "lluvia": 0.2,
  "intLluvia": 2.4,
  "Radiacion": 350,
  "UV": 2.5
}
```

---

### 5. **utils.py** - Cálculos Meteorológicos
**Propósito:** Funciones para métricas derivadas.

#### Funciones Principales

##### 🌡️ **Punto de Rocío (Magnus Formula)**
```python
def calculate_dewpoint(temp, humidity):
    """
    temp: °C
    humidity: %
    return: °C
    """
    a = 17.27
    b = 237.7
    alpha = ((a * temp) / (b + temp)) + math.log(humidity/100.0)
    return (b * alpha) / (a - alpha)
```

##### ☁️ **Base de Nubes**
```python
def calculate_cloud_base(temp, dewpoint):
    """
    Regla: 125m por cada grado de diferencia
    return: metros
    """
    return (temp - dewpoint) * 125
```

##### 🥶 **Sensación Térmica**
```python
def calculate_apparent_temp(temp, humidity, wind_speed):
    """
    Wind Chill (< 10°C) o Heat Index (> 20°C)
    return: °C
    """
    if temp <= 10 and wind_speed > 1.3:
        # Wind Chill
        v_kmh = wind_speed * 3.6
        return 13.12 + 0.6215*temp - 11.37*(v_kmh**0.16) + ...
    
    if temp >= 20 and humidity > 40:
        # Heat Index
        return -8.78469 + 1.61139*temp + 2.33855*humidity - ...
    
    return temp
```

##### 💧 **Evapotranspiración (Penman-Monteith)**
```python
def calculate_et_penman_monteith(temp, humidity, wind, radiation, pressure):
    """
    Modelo FAO-56 simplificado para intervalos de 5 minutos
    return: mm
    """
    delta = (4098 * (0.6108 * exp(17.27*temp/(temp+237.3)))) / ((temp+237.3)**2)
    gamma = 0.665e-3 * pressure
    # ... cálculo completo
    return et_mm
```

##### ☁️ **Cobertura Nubosa**
```python
def calculate_cloud_coverage(radiation, timestamp, lat, lon):
    """
    Estima % nubes comparando radiación real vs teórica
    return: % (0-100)
    """
    # Calcula radiación máxima teórica según posición solar
    # Ratio = radiación_real / radiación_teórica
    # coverage = 100 * (1 - ratio ajustado)
    return coverage_percent
```

##### ☀️ **Horas de Sol**
```python
def calculate_sunshine(radiation, threshold=120):
    """
    WMO standard: >120 W/m² = sol directo
    return: 1.0 o 0.0
    """
    return 1.0 if radiation >= threshold else 0.0
```

---

### 6. **config.py** - Configuración
**Propósito:** Carga y valida configuración desde `config.json`.

**Parámetros Principales:**
```python
class Config:
    # Red
    tcp_port = 9002
    api_port = 3001
    
    # Base de Datos
    db_path = "/var/lib/meteo/meteo.db"
    db_table = "meteo"
    
    # MQTT
    mqtt_enabled = True
    mqtt_server = "localhost"
    mqtt_port = 1883
    mqtt_topic = "estacion/meteo/actual"
    
    # Ubicación
    latitude = 42.8002
    longitude = -8.63527
    timezone = "Europe/Madrid"
```

---

## 🔄 Flujo de Datos Completo

### Escenario: Estación envía datos cada 5 minutos

```
1. RECEPCIÓN (meteo.py)
   ├─ Estación Ecowitt → TCP Puerto 9002
   ├─ Parser regex extrae campos
   └─ Timestamp actual: 1705932000

2. PROCESAMIENTO (meteo.py + utils.py)
   ├─ Conversión unidades: °F→°C, inHg→mb, mph→m/s, in→mm
   ├─ Cálculo punto rocío: 15.2°C, 75% → 10.8°C
   ├─ Cálculo sensación térmica: Wind Chill aplicado
   ├─ Cálculo base nubes: (15.2-10.8)*125 = 550m
   ├─ Cálculo ET: Penman-Monteith → 0.0234mm
   ├─ Cálculo cobertura: 350 W/m² → 25% nubes
   └─ Cálculo horas sol: 350 > 120 → 1.0

3. ALMACENAMIENTO (database.py)
   ├─ INSERT INTO meteo VALUES (...)
   ├─ Índices actualizados automáticamente
   └─ Columnas generadas: dia=21, mes=1, ano=2026

4. PUBLICACIÓN (mqtt_client.py)
   ├─ Topic: estacion/meteo/actual
   ├─ Payload: JSON completo
   └─ QoS 0 (Fire and forget)

5. NOTIFICACIÓN (api.py)
   ├─ Actualiza current_data en memoria
   ├─ Broadcast a WebSockets conectados
   └─ Cache invalidado para /api/current

6. DISPONIBILIDAD
   ├─ Frontend recibe vía MQTT (tiempo real)
   ├─ Frontend recibe vía WebSocket (alternativo)
   └─ Disponible en /api/current (HTTP polling)
```

---

## 🗄️ Base de Datos - Detalles

### Ubicación
```
/var/lib/meteo/meteo.db
```

### Tamaño y Rendimiento
- **Registros:** ~1.15 millones
- **Tamaño:** ~450 MB
- **Frecuencia:** 1 registro cada 5 minutos
- **Crecimiento:** ~105,120 registros/año

### Optimizaciones Aplicadas

#### 1. Índices Compuestos
```sql
-- Para consultas históricas por fecha
CREATE INDEX idx_date_parts ON meteo(ano, mes, dia);

-- Para consultas de temperaturas extremas
CREATE INDEX idx_tempExt_val ON meteo(tempExt);

-- Para consultas de viento
CREATE INDEX idx_velViento_val ON meteo(velViento);

-- Para consultas de lluvia
CREATE INDEX idx_lluvia_dt ON meteo(dateTime, lluvia);
```

#### 2. Columnas Generadas
```sql
-- Evita usar strftime en cada query
dia INTEGER GENERATED ALWAYS AS (
    CAST(strftime('%d', dateTime, 'unixepoch') AS INTEGER)
) STORED,
mes INTEGER GENERATED ALWAYS AS (
    CAST(strftime('%m', dateTime, 'unixepoch') AS INTEGER)
) STORED,
ano INTEGER GENERATED ALWAYS AS (
    CAST(strftime('%Y', dateTime, 'unixepoch') AS INTEGER)
) STORED
```

#### 3. Consultas Optimizadas
```python
# ❌ LENTO (sin índices)
SELECT AVG(tempExt) FROM meteo
WHERE strftime('%Y', dateTime, 'unixepoch') = '2024'

# ✅ RÁPIDO (con índices)
SELECT AVG(tempExt) FROM meteo
WHERE ano = 2024
```

### Consultas Comunes

#### Temperatura media mensual
```sql
SELECT 
    AVG(tempExt) as temp_avg,
    MAX(tempExt) as temp_max,
    MIN(tempExt) as temp_min
FROM meteo
WHERE ano = 2024 AND mes = 1
```

#### Lluvia total anual
```sql
SELECT SUM(lluvia) as lluvia_total
FROM meteo
WHERE ano = 2024
```

#### Récords históricos
```sql
SELECT 
    MAX(tempExt) as temp_record,
    dateTime as cuando
FROM meteo
ORDER BY tempExt DESC
LIMIT 1
```

---

## 🚀 Deployment

### Requisitos del Sistema
```bash
# Sistema Operativo
Ubuntu/Debian/Raspberry Pi OS

# Python
Python 3.12+

# Dependencias del sistema
sudo apt install python3-pip python3-venv sqlite3

# Broker MQTT (opcional)
sudo apt install mosquitto mosquitto-clients
```

### Instalación

#### 1. Clonar y preparar entorno
```bash
cd /opt
sudo git clone <repo> meteo
cd meteo/meteo_service
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

#### 2. Configurar servicio
```bash
# Editar config.json
cp config.example.json config.json
nano config.json

# Crear directorios
sudo mkdir -p /var/lib/meteo
sudo chown pi:pi /var/lib/meteo
```

#### 3. Servicio systemd
```ini
# /etc/systemd/system/meteo.service
[Unit]
Description=MeteoAreal Service
After=network.target mosquitto.service

[Service]
Type=simple
User=pi
WorkingDirectory=/opt/meteo/meteo_service
ExecStart=/opt/meteo/meteo_service/venv/bin/python3 meteo.py
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable meteo
sudo systemctl start meteo
sudo systemctl status meteo
```

### Logs y Monitoreo
```bash
# Ver logs en tiempo real
sudo journalctl -u meteo -f

# Ver últimos 100 logs
sudo journalctl -u meteo -n 100

# Verificar estado del servicio
sudo systemctl status meteo
```

### Scripts de Despliegue
```powershell
# Desde Windows (deploy.ps1)
.\meteo_service\deploy.ps1
```

```bash
# Desde Linux (deploy.sh)
./meteo_service/deploy.sh
```

---

## 🔧 Mantenimiento

### Backup de Base de Datos
```bash
# Manual
sqlite3 /var/lib/meteo/meteo.db ".backup /backup/meteo-$(date +%Y%m%d).db"

# Automático (cron diario)
0 2 * * * sqlite3 /var/lib/meteo/meteo.db ".backup /backup/meteo-$(date +\%Y\%m\%d).db"
```

### Limpieza de Datos Antiguos
```sql
-- Eliminar registros > 5 años
DELETE FROM meteo
WHERE dateTime < strftime('%s', 'now', '-5 years');

-- Vacuum para recuperar espacio
VACUUM;
```

### Verificar Integridad
```bash
sqlite3 /var/lib/meteo/meteo.db "PRAGMA integrity_check;"
```

---

## 📊 Métricas y Rendimiento

### Tiempos de Respuesta Típicos
```
/api/current        → 5-10ms
/api/last24h        → 50-100ms
/api/month-1h       → 100-200ms
/api/year-1d        → 200-500ms
/api/history/annual → 1-2s
```

### Uso de Recursos (Raspberry Pi 4)
```
CPU: ~5-10% (idle), ~30% (procesando)
RAM: ~80-120 MB
Disco: ~450 MB (database), crecimiento ~100 MB/año
```

---

## 🐛 Troubleshooting

### Problema: Servicio no inicia
```bash
# Verificar logs
sudo journalctl -u meteo -n 50

# Verificar permisos
ls -l /var/lib/meteo/meteo.db

# Verificar dependencias
/opt/meteo/meteo_service/venv/bin/pip list
```

### Problema: No llegan datos de la estación
```bash
# Verificar puerto abierto
sudo netstat -tulpn | grep 9002

# Verificar firewall
sudo ufw status

# Test manual
nc localhost 9002
```

### Problema: MQTT no conecta
```bash
# Verificar broker
sudo systemctl status mosquitto

# Test publicación
mosquitto_pub -h localhost -t test -m "hello"

# Test suscripción
mosquitto_sub -h localhost -t "estacion/#"
```

---

## 📝 Próximas Mejoras

- [ ] Soporte para múltiples estaciones
- [ ] Alertas automáticas (umbrales configurables)
- [ ] Exportación de datos (CSV, JSON)
- [ ] Gráficos históricos generados en backend
- [ ] API GraphQL como alternativa a REST
- [ ] Autenticación JWT para endpoints administrativos

---

## 📞 Contacto y Soporte

Para issues y mejoras, revisar:
- `PROJECT_MEMORY.md` - Estado actual del proyecto
- `scripts/` - Scripts de mantenimiento y debug


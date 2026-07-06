# Ecliptic Station - Dashboard Meteorológico

Dashboard web moderno para visualización de datos meteorológicos de una estación WeeWX, con soporte para datos históricos, pronósticos de AEMET y MeteoGalicia, y visualización en tiempo real vía MQTT.

## 🌟 Características Principales

### Datos en Tiempo Real
- **Visualización en vivo** de temperatura, humedad, presión, viento, lluvia y radiación solar
- **Indicador MQTT** con animación de pulso que muestra el estado de conexión y última actualización
- **Actualización automática** mediante WebSocket/MQTT
- **Gráficos interactivos** con Highcharts (Stock) responsive y optimizados

### Pronósticos Meteorológicos
- **AEMET**: Predicción por horas y días para España
- **MeteoGalicia**: Predicción regional para Galicia
- **Iconos dinámicos** basados en códigos oficiales de AEMET
- **Proxy integrado** para evitar problemas de CORS

### Histórico y Estadísticas
- **Vista mensual** con tabla detallada y gráficos de temperatura y lluvia
- **Comparación interanual** por meses
- **Resumen anual** con estadísticas agregadas
- **Selector dinámico de años** basado en datos disponibles
- **Optimizado** usando tablas agregadas de WeeWX

### Visualizaciones Avanzadas
- **SolyLuna**: Posición solar durante el día / Fase lunar durante la noche con SunCalc
- **Rosa de vientos** con Highcharts
- **Gráficos históricos** con múltiples períodos (24h, semana, mes, año, todo)
- **Animaciones suaves** y transiciones

### Diseño Moderno
- **Dark mode** completo con preferencia del sistema
- **Responsive design** optimizado para móvil, tablet y escritorio
- **Iconos lucide-react** y weather icons
- **Tailwind CSS** para estilos consistentes
- **Animaciones CSS personalizadas**

## 🏗️ Arquitectura

```
┌─────────────────┐
│   React SPA     │ ← Frontend (Vite + React)
│   (Puerto 5173) │
└────────┬────────┘
         │
         ├──── HTTP ────→ ┌─────────────────┐
         │                │  Express Server │ ← Backend API
         │                │  (Puerto 3001)  │
         │                └────────┬────────┘
         │                         │
         ├──── MQTT ────→ ┌────────┴────────┐
         │                │  WeeWX Station  │
         │                └─────────────────┘
         │                         │
         └──────────────────────── SQLite DB (weewx.sdb)
```

## 🚀 Tecnologías

### Frontend
- React 18, Vite, Tailwind CSS
- Highcharts, lucide-react, axios
- mqtt, date-fns, SunCalc

### Backend
- Express, sqlite3, cors, dotenv

### DevOps
- systemd, PM2, nginx, rsync

## 📦 Instalación

### 1. Instalar dependencias

```bash
npm install
cd server && npm install
```

### 2. Configurar variables de entorno

Crea `.env.development` y `.env.production` (ver ejemplo en README completo)

### 3. Ejecutar en desarrollo

```bash
# Backend
cd server && node index.js

# Frontend
npm run dev
```

## 🏭 Deployment

```bash
# Compilar y desplegar automáticamente
./deploy.sh

# O manualmente
npm run build -- --mode production
```

Ver guías completas en `/home/kike/.gemini/antigravity/brain/*/production_fix.md` y `systemd_service_guide.md`

## 📁 Estructura

```
src/
├── components/     # Componentes React
├── hooks/         # Custom hooks
├── services/      # API y MQTT
├── utils/         # Utilidades
└── context/       # Context providers

server/
└── index.js       # Express API
```

## 🔧 API Endpoints

- `GET /api/history/:year/:month` - Datos mensuales
- `GET /api/history/annual` - Resumen anual
- `GET /api/proxy/aemet/*` - Proxy AEMET
- `GET /api/proxy/meteogalicia/*` - Proxy MeteoGalicia
- **Gráficos interactivos** con Highcharts (Stock) responsive y optimizados (unificado en `initHighcharts.js`)

## 🐛 Troubleshooting

- **Gráficos no aparecen en producción**:
  1. Ejecuta el script de despliegue `deploy.ps1` (limpia activos antiguos automáticamente).
  2. Limpia la caché del navegador con `Ctrl+F5`.
  3. Verifica que `recharts` haya sido eliminado si existía (ahora usamos Highcharts).
- **MQTT no conecta**: Revisa broker y puerto WebSocket
- **Histórico sin datos**: Comprueba servidor Express y DB_PATH
- **Fechas incorrectas**: Problema de timezone resuelto con UTC

## 📝 Licencia

Proyecto privado. Todos los derechos reservados.

# ⚛️ Documentación del Frontend - MeteoAreal

## 📋 Índice
1. [Visión General](#visión-general)
2. [Arquitectura del Frontend](#arquitectura-del-frontend)
3. [Estructura de Archivos](#estructura-de-archivos)
4. [Páginas Principales](#páginas-principales)
5. [Componentes UI](#componentes-ui)
6. [Hooks Personalizados](#hooks-personalizados)
7. [Servicios y APIs](#servicios-y-apis)
8. [Contextos y Estado Global](#contextos-y-estado-global)
9. [Gráficos con Highcharts](#gráficos-con-highcharts)
10. [Internacionalización](#internacionalización)
11. [Flujo de Datos](#flujo-de-datos)

---

## 🎯 Visión General

El frontend de MeteoAreal es una **Single Page Application (SPA)** construida con React 18 que proporciona:
- ✅ Visualización en tiempo real de datos meteorológicos
- ✅ Gráficos interactivos con Highcharts
- ✅ Histórico mensual y anual
- ✅ Pronósticos de AEMET y MeteoGalicia
- ✅ Chat IA para consultas en lenguaje natural
- ✅ Modo oscuro completo
- ✅ Responsive design (móvil, tablet, escritorio)
- ✅ Soporte multiidioma (ES, EN, GL, IT, PT)

### Stack Tecnológico
```
React 18.3.1
├── Vite 5.4+              # Build tool & dev server
├── React Router 7.12+     # Enrutamiento
├── Tailwind CSS 4.1+      # Estilos utility-first
├── Highcharts 12.4+       # Gráficos interactivos
├── i18next 25.7+          # Internacionalización
├── MQTT.js 5.14+          # Cliente MQTT WebSocket
├── axios 1.13+            # Cliente HTTP
├── date-fns 4.1+          # Manejo de fechas
├── suncalc 1.9+           # Cálculos solares/lunares
└── lucide-react 0.555+    # Iconos SVG
```

---

## 🏗️ Arquitectura del Frontend

```
┌─────────────────────────────────────────────────────────────────┐
│                         CAPA DE APLICACIÓN                      │
│                            (App.jsx)                            │
├─────────────────────────────────────────────────────────────────┤
│  Router + Layout + Contexts                                     │
│  ┌────────────────┐  ┌────────────────┐  ┌─────────────────┐  │
│  │ SettingsContext│  │  ToastContext  │  │  i18n Provider  │  │
│  └────────────────┘  └────────────────┘  └─────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                               │
        ┌──────────────────────┼──────────────────────┐
        │                      │                      │
        ▼                      ▼                      ▼
┌──────────────┐      ┌──────────────┐      ┌──────────────┐
│  Dashboard   │      │  HistoryPage │      │   AiPage     │
│   (Inicio)   │      │  (Histórico) │      │  (Chat IA)   │
└──────────────┘      └──────────────┘      └──────────────┘
        │                      │                      │
        │                      │                      │
        ▼                      ▼                      ▼
┌─────────────────────────────────────────────────────────────────┐
│                      COMPONENTES UI                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐ │
│  │CurrentWeather│  │   Forecast   │  │      Charts          │ │
│  │  (Actual)    │  │ (Pronóstico) │  │    (Gráficos)        │ │
│  └──────────────┘  └──────────────┘  └──────────────────────┘ │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐ │
│  │   Summary    │  │   SolyLuna   │  │      History         │ │
│  │  (Resumen)   │  │  (Sol/Luna)  │  │  (Tabla mensual)     │ │
│  └──────────────┘  └──────────────┘  └──────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
                               │
        ┌──────────────────────┼──────────────────────┐
        │                      │                      │
        ▼                      ▼                      ▼
┌──────────────┐      ┌──────────────┐      ┌──────────────┐
│ Custom Hooks │      │   Services   │      │   Utils      │
│              │      │              │      │              │
│ • useWeewx   │      │ • weewxAPI   │      │ • chartUtils │
│ • useChart   │      │ • Mqtt       │      │ • weatherFmt │
│ • useForecast│      │              │      │ • sunTimes   │
└──────────────┘      └──────────────┘      └──────────────┘
                               │
        ┌──────────────────────┼──────────────────────┐
        │                      │                      │
        ▼                      ▼                      ▼
┌──────────────┐      ┌──────────────┐      ┌──────────────┐
│  Backend API │      │  MQTT Broker │      │ External APIs│
│ (REST + WS)  │      │ (WebSocket)  │      │ AEMET/Meteo  │
└──────────────┘      └──────────────┘      └──────────────┘
```

---

## 📁 Estructura de Archivos Detallada

```
src/
├── main.jsx                    # Entry point, render App
├── App.jsx                     # Router, Layout, Contexts
├── index.css                   # Estilos globales + Tailwind
├── config.js                   # Configuración URLs API
├── i18n.js                     # Configuración i18next
├── initHighcharts.js           # Setup global Highcharts
│
├── pages/                      # Páginas (rutas)
│   ├── Dashboard.jsx           # / - Vista principal
│   ├── HistoryPage.jsx         # /history - Histórico
│   ├── SqlPage.jsx             # /sql - Consultas SQL
│   └── AiPage.jsx              # /ai - Chat IA
│
├── components/                 # Componentes reutilizables
│   ├── Header.jsx              # Navbar + navegación
│   ├── CurrentWeather.jsx      # Condiciones actuales
│   ├── Forecast.jsx            # Pronósticos AEMET/MeteoGalicia
│   ├── Summary.jsx             # Resumen día/semana/mes/año
│   ├── Charts.jsx              # Contenedor de gráficos
│   ├── History.jsx             # Tabla histórico mensual
│   ├── SolyLuna.jsx            # Sol/Luna visualización
│   ├── WindCompass.jsx         # Rosa de vientos simple
│   ├── WeatherIcon.jsx         # Iconos meteorológicos
│   ├── SkeletonLoader.jsx      # Loading placeholders
│   ├── ErrorBoundary.jsx       # Error handling
│   ├── ChartErrorBoundary.jsx  # Error handling gráficos
│   └── SettingsPanel.jsx       # Panel configuración
│   │
│   ├── Charts/                 # Gráficos específicos
│   │   ├── TempChart.jsx       # Temperatura
│   │   ├── RainChart.jsx       # Lluvia
│   │   ├── WindChart.jsx       # Viento
│   │   ├── BarometerChart.jsx  # Presión
│   │   ├── HumChart.jsx        # Humedad
│   │   ├── SolarChart.jsx      # Radiación solar
│   │   ├── ETChart.jsx         # Evapotranspiración
│   │   ├── CloudCoverageChart.jsx # Cobertura nubosa
│   │   ├── SunshineChart.jsx   # Horas de sol
│   │   ├── IndoorOutdoorTempChart.jsx # Temp int/ext
│   │   ├── IndoorHumidityChart.jsx # Humedad interior
│   │   ├── WindRoseChart.jsx   # Rosa de vientos Highcharts
│   │   ├── ChartControls.jsx   # Controles período
│   │   └── ChartGrid.jsx       # Layout grid gráficos
│   │
│   ├── Forecast/               # Componentes pronóstico
│   │   ├── ForecastHeader.jsx  # Selector AEMET/MeteoGalicia
│   │   ├── HourlyForecast.jsx  # Pronóstico por horas
│   │   ├── DailyForecast.jsx   # Pronóstico por días
│   │   └── LoadingForecast.jsx # Skeleton loader
│   │
│   ├── History/                # Componentes histórico
│   │   ├── HistoryControls.jsx # Selector año/mes
│   │   ├── MonthlyView.jsx     # Vista mensual tabla
│   │   ├── AnnualTable.jsx     # Tabla resumen anual
│   │   └── ComparisonTable.jsx # Comparación interanual
│   │
│   ├── Layout/                 # Layout components
│   │   ├── Header.jsx          # Encabezado principal
│   │   └── Footer.jsx          # Pie de página
│   │
│   └── ui/                     # Componentes UI base
│       └── card.jsx            # Tarjeta reutilizable
│
├── hooks/                      # Custom React Hooks
│   ├── useWeewx.js             # Hook principal de datos
│   ├── useCurrentWeather.js    # Datos actuales
│   ├── useChartData.js         # Datos para gráficos
│   ├── useHistory.js           # Datos históricos
│   ├── useHistoryData.js       # Procesamiento histórico
│   ├── useForecast.js          # Pronósticos externos
│   ├── useLiveSummary.js       # Resumen en vivo
│   └── useToast.js             # Notificaciones toast
│
├── services/                   # Servicios externos
│   ├── weewxAPI.js             # Cliente REST API
│   └── Mqtt.jsx                # Cliente MQTT
│
├── context/                    # React Context API
│   ├── SettingsContext.jsx     # Configuración global
│   └── ToastContext.jsx        # Sistema notificaciones
│
├── utils/                      # Utilidades
│   ├── chartHelpers.js         # Helpers para Highcharts
│   ├── chartDataUtils.js       # Procesamiento datos gráficos
│   ├── chartColors.js          # Paleta de colores
│   ├── weatherUtils.js         # Formato valores meteo
│   ├── sunTimes.js             # Cálculos sol/luna
│   ├── aemetUtils.js           # Parser AEMET
│   ├── meteogaliciaUtils.js    # Parser MeteoGalicia
│   └── highchartsSetup.js      # Config Highcharts
│
├── locales/                    # Traducciones i18n
│   ├── es/translation.json     # Español
│   ├── en/translation.json     # English
│   ├── gl/translation.json     # Galego
│   ├── it/translation.json     # Italiano
│   └── pt/translation.json     # Português
│
├── imagenes/                   # Assets imágenes
│   ├── weather icons/          # Iconos meteorológicos
│   ├── moon phases/            # Fases lunares
│   └── station icons/          # Iconos estación
│
├── config/                     # Configuración
│   └── location.js             # Coordenadas estación
│
└── lib/                        # Librerías externas
    └── utils.js/ts             # Utilidades generales
```


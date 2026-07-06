# Meteo Service - Python Weather Station Service

Modern Python service for weather station data collection and API serving.

## Features

- **Data Collection**: Receives data from Ecowitt weather stations
- **REST API**: Complete API compatible with the frontend
- **WebSocket**: Real-time data streaming
- **MQTT**: Publishes data to MQTT broker
- **Database**: Stores data in Meteo SQLite database
- **Proxies**: AEMET and MeteoGalicia API proxies

## Installation

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Create configuration file:
```bash
cp config.example.json config.json
# Edit config.json with your settings
```

3. Set environment variables:
```bash
export VITE_AEMET_API_KEY="your-aemet-api-key"
```

## Running

### Development
```bash
python app.py --config config.json
```

### Production (systemd)
```bash
sudo cp meteo.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable meteo
sudo systemctl start meteo
```

## API Endpoints

### Current Conditions
- `GET /api/current` - Current weather conditions with today's stats

### Period Statistics
- `GET /api/day` - Today's statistics
- `GET /api/week` - This week's statistics
- `GET /api/month` - This month's statistics
- `GET /api/year` - This year's statistics
- `GET /api/alltime` - All-time records

### Timeseries
- `GET /api/last24h` - Last 24 hours of data
- `GET /api/week-1h` - Week data aggregated by hour
- `GET /api/month-1h` - Month data aggregated by hour
- `GET /api/month-1d` - Month data aggregated by day
- `GET /api/year-1d` - Year data aggregated by day
- `GET /api/alltime-1d` - All data aggregated by day

### History
- `GET /api/history/summary/all` - Monthly summary of all history
- `GET /api/history/{year}/{month}` - Data for specific month
- `GET /api/history/{year}/summary` - Annual summary
- `GET /api/history/annual` - List of available years
- `GET /api/historica` - Historical average for today's date

### Proxies
- `GET /api/proxy/aemet/*` - AEMET API proxy
- `GET /api/proxy/meteogalicia/*` - MeteoGalicia API proxy

### WebSocket
- `WS /api/live` - Real-time data stream

## Configuration

See `config.example.json` for all available options.

Key settings:
- `puerto`: HTTP server port (default: 3001)
- `unidades`: Unit system ("internacional" or "imperial")
- `intervalo_minutos`: Archive interval in minutes (default: 5)
- `base_datos.ruta`: Path to Meteo database
- `mqtt.servidor`: MQTT broker host

## Architecture

```
Weather Station → HTTP POST → Meteo Service
                                    ↓
                    ┌───────────────┼───────────────┐
                    ↓               ↓               ↓
                  MQTT          Meteo DB      WebSocket
                                    ↓
                              REST API
                                    ↓
                            React Frontend
```

## Migrating from Express

This service replaces both the old `meteo.py` and the Express `server/` with a single modern Python service.

All Express endpoints are supported with the same response format for frontend compatibility.

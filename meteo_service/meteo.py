#!/usr/bin/env python3
import asyncio
import logging
import signal
import sys
import os
import json
import time
from datetime import datetime
from concurrent.futures import ThreadPoolExecutor

# Local Imports
from config import Config
from database import AsyncDatabase
from mqtt_client import MQTTClient
from api import APIServer
from utils import (
    convert_unit,
    calculate_dewpoint, 
    calculate_cloud_base, 
    calculate_apparent_temp, 
    calculate_et_penman_monteith, 
    calculate_cloud_coverage,
    calculate_sunshine
)

# Logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s [%(levelname)s] %(message)s',
    datefmt='%H:%M:%S'
)
logger = logging.getLogger("meteo.main")

STATE_FILE = "/var/lib/meteo/state.json"

class MeteoService:
    def __init__(self):
        self.config = Config()
        self.executor = ThreadPoolExecutor(max_workers=32)
        self.db = AsyncDatabase(self.config, executor=self.executor)
        self.mqtt = MQTTClient(self.config)
        self.api = APIServer(self.config, self.db, self)
        
        self.current_data = None
        self.raw_records = []
        self.last_daily_rain = 0
        self.load_state()

    def load_state(self):
        try:
            if os.path.exists(STATE_FILE):
                with open(STATE_FILE, 'r') as f:
                    state = json.load(f)
                    self.last_daily_rain = state.get('last_daily_rain', 0)
                    logger.info(f"🔄 State loaded: last_daily_rain={self.last_daily_rain}")
        except Exception as e:
            logger.error(f"Error loading state: {e}")

    def save_state(self):
        try:
            os.makedirs(os.path.dirname(STATE_FILE), exist_ok=True)
            with open(STATE_FILE, 'w') as f:
                json.dump({'last_daily_rain': self.last_daily_rain}, f)
        except Exception as e:
            logger.error(f"Error saving state: {e}")

    async def handle_station_connection(self, reader, writer):
        addr = writer.get_extra_info('peername')
        logger.info(f"Connection from {addr}")
        try:
            while True:
                data = await reader.read(4096)
                if not data: break
                
                raw_str = data.decode('utf-8', errors='ignore').strip()
                if not raw_str: continue
                logger.info(f"Raw data from station: {raw_str[:200]}")
                
                # Extremely robust regex-based parser
                import re
                # Find all patterns of key=value where value is either terminated by & or end of string/line/space
                # Handles both GET and POST bodies
                matches = re.findall(r'([^&?=\s]+)=([^&?=\s]+)', raw_str)
                params = {k: v for k, v in matches if k not in ('GET', 'POST', 'HTTP/1.1', 'HOST')}

                if params:
                    logger.info(f"Parsed {len(params)} parameters from station: {list(params.keys())}")
                    await self.process_raw_data(params)
                else:
                    logger.warning(f"No parameters found in data: {raw_str[:50]}...")
        except Exception as e:
            logger.error(f"Station connection error: {e}")
        finally:
            writer.close()
            await writer.wait_closed()

    async def process_raw_data(self, params):
        timestamp = int(time.time())
        try:
            mapping = {
                'tempinf': 'tempInt', 'tempf': 'tempExt', 'temp1f': 'extraTemp1',
                'humidityin': 'humInt', 'humidity': 'Humedad', 'humidity1': 'extraHumid1',
                'baromrelin': 'barometro', 'windspeedmph': 'velViento', 'windgustmph': 'Rafaga',
                'solarradiation': 'radiacion', 'uv': 'UV', 'dailyrainin': 'cumulative_rain',
                'winddir': 'dirViento', 'rainratein': 'intLluvia'
            }
            
            data = {}
            for old, new in mapping.items():
                if old in params:
                    try:
                        val = float(params[old])
                        if self.config.units == 'internacional':
                            val = convert_unit(new, val)
                        data[new] = val
                    except: pass

            # Rain delta logic
            if 'cumulative_rain' in data:
                current_cum = data['cumulative_rain']
                if self.last_daily_rain == 0: self.last_daily_rain = current_cum
                
                if current_cum < self.last_daily_rain: # Reset
                    data['lluvia'] = current_cum
                else:
                    data['lluvia'] = round(current_cum - self.last_daily_rain, 2)
                
                if current_cum != self.last_daily_rain:
                    self.last_daily_rain = current_cum
                    self.save_state()
            else:
                data['lluvia'] = 0.0

            # Advanced calculations
            temp = data.get('tempExt')
            hum = data.get('Humedad')
            wind = data.get('velViento')
            rad = data.get('radiacion')
            
            wind_ms = (wind / 3.6) if wind is not None else None
            data['ptoRocio'] = calculate_dewpoint(temp, hum)
            data['tempAp'] = calculate_apparent_temp(temp, hum, wind_ms)
            data['cobertura'] = calculate_cloud_coverage(rad, timestamp, latitude=self.config.latitude, longitude=self.config.longitude)
            data['horasSol'] = calculate_sunshine(rad)
            
            # Prepare Live Payload for Frontend
            self.current_data = {
                "type": "live",
                "timestamp": timestamp,
                "data": {
                    "timestamp": datetime.fromtimestamp(timestamp).strftime('%d/%m/%y %H:%M:%S'),
                    "outTemp_C": temp,
                    "inTemp_C": data.get('tempInt'),
                    "extraTemp1_C": data.get('extraTemp1'),
                    "outHumidity": hum,
                    "inHumidity": data.get('humInt'),
                    "extraHumid1": data.get('extraHumid1'),
                    "barometer_mbar": data.get('barometro'),
                    "windSpeed_kph": wind,
                    "windGust_kph": data.get('Rafaga'),
                    "windDir": data.get('dirViento'),
                    "rainRate_mm_per_hr": data.get('intLluvia'),
                    "rain_mm": data['lluvia'],
                    "dailyRain_mm": self.last_daily_rain,
                    "radiation_Wpm2": rad,
                    "uv": data.get('UV'),
                    "dewpoint_C": data['ptoRocio'],
                    "appTemp_C": data['tempAp'],
                    "cloud_coverage": data['cobertura'],
                    "sunshine": data['horasSol']
                }
            }

            # Map to flat Spanish keys for DB and MQTT compatibility
            db_record = {
                'tempExt': temp, 'Humedad': hum, 'velViento': wind,
                'Rafaga': data.get('Rafaga'), 'dirViento': data.get('dirViento'),
                'lluvia': data['lluvia'], 'intLluvia': data.get('intLluvia'),
                'barometro': data.get('barometro'), 'radiacion': rad, 'UV': data.get('UV'),
                'tempInt': data.get('tempInt'), 'humInt': data.get('humInt'),
                'extraTemp1': data.get('extraTemp1'), 'extraHumid1': data.get('extraHumid1'),
                'tempAp': data['tempAp'], 'ptoRocio': data['ptoRocio'],
                'cobertura': data['cobertura'], 'horasSol': data['horasSol']
            }
            
            self.raw_records.append(db_record)
            
            # Broadcast
            self.mqtt.publish(self.config.mqtt_topic, self.current_data)
            logger.info(f"📤 Published live data to MQTT: {self.config.mqtt_topic}")
            await self.api.broadcast(self.current_data)
            
        except Exception as e:
            logger.error(f"Process raw data error: {e}")

    async def interval_loop(self):
        logger.info(f"Interval Loop started: Every {self.config.data['intervalo_minutos']} min")
        while True:
            try:
                now = time.time()
                sleep_time = (self.config.data['intervalo_minutos'] * 60) - (now % (self.config.data['intervalo_minutos'] * 60))
                await asyncio.sleep(sleep_time)
                
                if not self.raw_records:
                    continue
                    
                recs = self.raw_records.copy()
                self.raw_records = []
                
                ts = int(time.time() // 300) * 300
                avg_data = {}
                # Average all valid numeric fields
                # Aggregation logic
                for key in recs[0].keys():
                    vals = [r[key] for r in recs if r.get(key) is not None]
                    if not vals:
                        continue
                        
                    if key == 'lluvia':
                        # Sum for rain
                        avg_data[key] = round(sum(vals), 2)
                    elif key in ('Rafaga', 'intLluvia', 'horasSol'):
                        # MAX for Gust and Rain Rate
                        avg_data[key] = max(vals)
                    else:
                        # AVG for everything else (Temp, Hum, WindSpeed, Pressure, Radiation, UV, etc)
                        avg_data[key] = round(sum(vals) / len(vals), 2)
                
                # Final interval calculations
                avg_wind_ms = (avg_data.get('velViento') / 3.6) if avg_data.get('velViento') is not None else None
                avg_data['ET'] = calculate_et_penman_monteith(
                    avg_data.get('tempExt'), avg_data.get('Humedad'), 
                    avg_wind_ms, avg_data.get('radiacion')
                )
                
                # Prepare record for insertion
                avg_data['usUnits'] = 16 # METRIC
                avg_data['interval'] = self.config.data['intervalo_minutos']
                
                await self.db.insert_archive(ts, avg_data)
                logger.info(f"✅ Interval saved: {len(recs)} samples | Rain: {avg_data.get('lluvia')}mm | Units: {avg_data['usUnits']}")
            except asyncio.CancelledError:
                logger.info("Interval loop cancelled")
                break
            except Exception as e:
                logger.error(f"Error in interval_loop: {e}", exc_info=True)

    async def run(self):
        logger.info("🚀 Starting Modular Meteo Service")
        self.mqtt.start()
        self.api.start()
        server = await asyncio.start_server(self.handle_station_connection, '0.0.0.0', self.config.capture_port)
        logger.info(f"📡 Capture listening on port {self.config.capture_port}")
        loop_task = asyncio.create_task(self.interval_loop())
        def _handle_loop_done(task):
            if not task.cancelled() and task.exception():
                logger.critical(f"interval_loop task died unexpectedly: {task.exception()}", exc_info=task.exception())
        loop_task.add_done_callback(_handle_loop_done)
        async with server:
            await server.serve_forever()

if __name__ == "__main__":
    try:
        service = MeteoService()
        asyncio.run(service.run())
    except KeyboardInterrupt:
        logger.info("Service stopped")

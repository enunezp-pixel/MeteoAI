
import asyncio
import sqlite3
import os
import time
import socket
import logging
from datetime import datetime

# Setup basic logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("debug")

# Mock Config
class Config:
    def __init__(self):
        self.data = {
            "puerto_captura": 9002,
            "puerto_api": 3001,
            "unidades": "internacional",
            "intervalo_minutos": 5,
            "base_datos": {
                "tipo": "sqlite",
                "ruta": "../weewx.sdb",
                "tabla": "archive",
                "habilitado": True
            },
            "mqtt": {"habilitado": False}
        }
    @property
    def db_path(self): return self.data['base_datos']['ruta']
    @property
    def db_table(self): return self.data['base_datos']['tabla']
    @property
    def units(self): return self.data.get('unidades', 'internacional')

# Minimal AsyncDatabase with only necessary methods for current
class AsyncDatabase:
    def __init__(self, config):
        self.config = config

    def _get_connection(self):
        return sqlite3.connect(self.config.db_path, timeout=10)

    async def get_stats(self, start_ts: int, end_ts: int) -> dict:
        loop = asyncio.get_running_loop()
        def _query():
            try:
                conn = self._get_connection()
                conn.row_factory = sqlite3.Row
                cursor = conn.cursor()
                
                fields = {
                    'outTemp': ['min', 'max', 'avg'],
                    'outHumidity': ['min', 'max', 'avg'],
                    'barometer': ['min', 'max', 'avg'],
                    'windSpeed': ['max', 'avg'],
                    'windGust': ['max'],
                    'rainRate': ['max'],
                    'radiation': ['max', 'avg'],
                    'rain': ['sum']
                }
                
                selects = []
                for field, funcs in fields.items():
                    for func in funcs:
                        if func == 'sum':
                            selects.append(f"SUM({field}) as {field}_sum")
                        else:
                            selects.append(f"{func.upper()}({field}) as {field}_{func}")

                sql = f"SELECT {', '.join(selects)} FROM {self.config.db_table} WHERE dateTime >= ? AND dateTime <= ?"
                cursor.execute(sql, (start_ts, end_ts))
                row = cursor.fetchone()
                
                result = {}
                if row:
                    result = dict(row)
                    # We skip the "get_time_of_extreme" logic for this debug script as it might not be the cause, 
                    # OR we should include it if we suspect it.
                    # Let's include a simplified version if needed, but the basic SELECT is the most risky part for schema mismatch.
                
                conn.close()
                return result
            except Exception as e:
                logger.error(f"DB Stats Error: {e}")
                return {}
        return await loop.run_in_executor(None, _query)

async def test_handle_current():
    config = Config()
    if not os.path.exists(config.db_path):
        print(f"ERROR: DB not found at {config.db_path}")
        # Fix path for script execution context
        # Script will be in ecliptic-station, db is in ecliptic-station/weewx.sdb
        # But Config says "../weewx.sdb", which implies script is in meteo_service?
        # Let's align paths.
        pass

    # Adjust db path for where we run this script (root of repo)
    config.data['base_datos']['ruta'] = "weewx.sdb" 
    
    db = AsyncDatabase(config)
    
    print(f"DB Path: {config.db_path}")
    
    try:
        # Mock what handle_current does
        
        # 1. Get Last
        conn = db._get_connection()
        conn.row_factory = sqlite3.Row
        c = conn.cursor()
        c.execute(f"SELECT * FROM {config.db_table} ORDER BY dateTime DESC LIMIT 1")
        r = c.fetchone()
        conn.close()
        current = dict(r) if r else None
        
        if not current:
            print("No current data found in DB")
            return

        print("Current Record Found:", current['dateTime'])
        
        now_ts = int(time.time())
        # Use simple logic for now_ts (virtual now logic not fully replicated but likely not the crash cause unless recursion)
        
        start_of_day = datetime.fromtimestamp(now_ts).replace(hour=0, minute=0, second=0).timestamp()
        
        print(f"Fetching stats from {start_of_day} to {now_ts}")
        today_stats = await db.get_stats(start_of_day, now_ts)
        print("Stats Result Keys:", today_stats.keys())
        
        def val(d, k, default=0): return d.get(k, default) if d.get(k) is not None else default

        response = {
            "current": {
                "pressure": val(current, 'barometer') or val(current, 'pressure'),
                "rain": val(today_stats, 'rain_sum'),
            }
        }
        print("Response constructed successfully")
        print(response)

    except Exception as e:
        print(f"CRITICAL ERROR in Logic: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    asyncio.run(test_handle_current())

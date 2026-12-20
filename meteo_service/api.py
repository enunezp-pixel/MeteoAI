import asyncio
import json
import logging
import time
import weakref
import sqlite3
import aiohttp_cors
from datetime import datetime
from aiohttp import web, ClientSession
from config import Config
from database import AsyncDatabase
from ai_assistant import AIAssistant

logger = logging.getLogger("meteo.api")

class APIServer:
    def __init__(self, config: Config, db: AsyncDatabase, service_ref):
        self.config = config
        self.db = db
        self.service = service_ref
        self.app = web.Application()
        self.ai = AIAssistant(config, db)
        self.websockets = weakref.WeakSet()
        self.cache = {}
        self.setup_routes()
        self.setup_cors()

    def setup_cors(self):
        cors = aiohttp_cors.setup(self.app, defaults={
            "*": aiohttp_cors.ResourceOptions(
                allow_credentials=True,
                expose_headers="*",
                allow_headers="*",
            )
        })
        for route in list(self.app.router.routes()):
            cors.add(route)

    def setup_routes(self):
        self.app.router.add_get('/api/health', self.handle_health)
        self.app.router.add_get('/api/current', self.handle_current)
        self.app.router.add_post('/api/sql', self.handle_sql)
        self.app.router.add_post('/api/ai', self.handle_ai_chat)
        self.app.router.add_get('/api/config', self.handle_config)
        
        # Stats
        self.app.router.add_get('/api/day', self.handle_stats_day)
        self.app.router.add_get('/api/week', self.handle_stats_week)
        self.app.router.add_get('/api/month', self.handle_stats_month)
        self.app.router.add_get('/api/year', self.handle_stats_year)
        self.app.router.add_get('/api/alltime', self.handle_stats_alltime)
        
        # Time Series
        self.app.router.add_get('/api/last24h', self.handle_ts_24h)
        self.app.router.add_get('/api/week-1h', self.handle_ts_week)
        self.app.router.add_get('/api/month-1h', self.handle_ts_month)
        self.app.router.add_get('/api/month-1d', self.handle_ts_month_daily)
        self.app.router.add_get('/api/year-1d', self.handle_ts_year)
        self.app.router.add_get('/api/alltime-1d', self.handle_ts_alltime)
        
        # History
        self.app.router.add_get('/api/history/summary/all', self.handle_history_summary_all)
        self.app.router.add_get('/api/history/annual', self.handle_history_annual)
        self.app.router.add_get('/api/history/{year}/{month}', self.handle_history_month)
        self.app.router.add_get('/api/historica', self.handle_historica)
        
        # WS
        self.app.router.add_get('/ws', self.handle_live_ws)

        # Proxies para pronósticos
        self.app.router.add_get('/api/proxy/aemet/{tail:.*}', self.handle_aemet_proxy)
        self.app.router.add_get('/api/proxy/meteogalicia/{tail:.*}', self.handle_meteogalicia_proxy)

    async def get_virtual_now(self):
        if self.service.current_data:
            return int(time.time())
        # Fallback to last DB entry
        res = await self.db._run_query(f"SELECT MAX(dateTime) as m FROM {self.config.db_table}", fetch='one')
        return res['m'] if res and res['m'] else int(time.time())

    def _format_stats(self, s):
        if not s: return {"data": None}
        return {
            "data": {
                "temperatures": {
                    "max": s.get('tempExt_max'),
                    "maxtime": s.get('maxtime'),
                    "min": s.get('tempExt_min'),
                    "mintime": s.get('mintime'),
                    "avg": s.get('tempExt_avg'),
                    "historical_avg": s.get('historical_avg'),
                    "mean_max": s.get('outTemp_mean_max'),
                    "mean_min": s.get('outTemp_mean_min')
                },
                "wind": {
                    "max_gust": s.get('Rafaga_max'),
                    "wmaxtime": s.get('wmaxtime'),
                    "avg_speed": s.get('velViento_avg')
                },
                "rain": {
                    "total": s.get('lluvia_sum'),
                    "max_rate": s.get('intLluvia_max'),
                    "rmaxtime": s.get('rmaxtime'),
                    "max_day": s.get('lluvia_max_dia'),
                    "max_day_time": s.get('lluvia_max_dia_time'),
                    "diasLluvia": s.get('diasLluvia'),
                    "ultimaLluvia": s.get('ultimaLluvia')
                },
                "pressure": {
                    "max": s.get('barometro_max'),
                    "min": s.get('barometro_min'),
                    "avg": s.get('barometro_avg')
                },
                "radiation": {
                    "max": s.get('radiacion_max'),
                    "avg": s.get('radiacion_avg'),
                    "hours": s.get('horasSol_sum')
                }
            }
        }

    async def handle_health(self, request):
        return web.json_response({"status": "ok", "time": time.time()})

    async def handle_config(self, request):
        return web.json_response({
            "title": self.config.title,
            "units": self.config.units,
            "capture_port": self.config.capture_port,
            "latitude": self.config.latitude,
            "longitude": self.config.longitude
        })

    async def handle_current(self, request):
        if self.service.current_data:
            live = self.service.current_data['data']
            # Map live (MQTT-style) keys to standardized Spanish keys
            current = {
                "timestamp": live.get('timestamp'),
                "tempExt": live.get('outTemp_C'),
                "Humedad": live.get('outHumidity'),
                "barometro": live.get('barometer_mbar'),
                "velViento": live.get('windSpeed_kph', 0) / 3.6 if live.get('windSpeed_kph') is not None else None,
                "velViento_kph": live.get('windSpeed_kph'),
                "Rafaga": live.get('windGust_kph', 0) / 3.6 if live.get('windGust_kph') is not None else None,
                "Rafaga_kph": live.get('windGust_kph'),
                "dirViento": live.get('windDir'),
                "intLluvia": live.get('rainRate_mm_per_hr'),
                "lluvia": live.get('rain_mm'),
                "radiacion": live.get('radiation_Wpm2'),
                "UV": live.get('uv'),
                "ptoRocio": live.get('dewpoint_C'),
                "tempAp": live.get('appTemp_C'),
                "tempInt": live.get('inTemp_C'),
                "humInt": live.get('inHumidity'),
                "extraTemp1": live.get('extraTemp1_C'),
                "extraHumid1": live.get('extraHumid1'),
                "dailyRain_mm": live.get('dailyRain_mm'),
                "cobertura": live.get('cloud_coverage')
            }
            return web.json_response({"current": current})
        
        # Fallback to last recorded record
        last = await self.db._run_query(f"SELECT * FROM {self.config.db_table} ORDER BY dateTime DESC LIMIT 1", fetch='one')
        if not last: return web.json_response({"current": None})
        
        # Standardize fallback keys (most are already correct)
        return web.json_response({
            "current": {
                "timestamp": datetime.fromtimestamp(last['dateTime']).strftime('%d/%m/%y %H:%M:%S'),
                "tempExt": last.get('tempExt'),
                "Humedad": last.get('Humedad'),
                "barometro": last.get('barometro'),
                "velViento": last.get('velViento') / 3.6 if last.get('velViento') is not None else None,
                "velViento_kph": last.get('velViento'),
                "dirViento": last.get('dirViento'),
                "Rafaga": last.get('Rafaga') / 3.6 if last.get('Rafaga') is not None else None,
                "Rafaga_kph": last.get('Rafaga'),
                "intLluvia": last.get('intLluvia'),
                "lluvia": last.get('lluvia'),
                "radiacion": last.get('radiacion'),
                "UV": last.get('UV'),
                "tempInt": last.get('tempInt'),
                "tempAp": last.get('tempAp'),
                "ptoRocio": last.get('ptoRocio'),
                "extraTemp1": last.get('extraTemp1'),
                "extraHumid1": last.get('extraHumid1'),
                "cobertura": last.get('cobertura')
            }
        })

    async def handle_sql(self, request):
        data = await request.json()
        query = data.get('query', '').strip()
        query_lower = query.lower()
        
        if not query_lower.startswith('select') and not query_lower.startswith('pragma'):
            return web.json_response({"error": "Only SELECT/PRAGMA allowed"}, status=403)
            
        # Safety: Apply LIMIT if it's a SELECT and no limit is specified
        if query_lower.startswith('select'):
            if 'limit' not in query_lower:
                query += " LIMIT 1000"
                logger.info("Automatically added LIMIT 1000 to user query")

        try:
            columns, rows = await self.db._run_query_raw(query)
            
            # Additional safety: Cap total rows sent to frontend
            total_rows = len(rows)
            if total_rows > 5000:
                logger.warning(f"Query returned {total_rows} rows, capping at 5000 for safety")
                rows = rows[:5000]
                
            return web.json_response({
                "columns": columns,
                "results": rows,
                "total": total_rows
            })
        except Exception as e:
            return web.json_response({"error": str(e)}, status=500)

    async def handle_ai_chat(self, request):
        data = await request.json()
        res, status = await self.ai.ask(data.get('question'), data.get('history', []))
        return web.json_response(res, status=status)

    # --- Stats Handlers ---
    async def handle_stats_day(self, request):
        now = await self.get_virtual_now()
        start = datetime.fromtimestamp(now).replace(hour=0, minute=0, second=0).timestamp()
        res = await self.db.get_stats(start, now)
        
        # Inject live daily rain from service state (station's total)
        if res and hasattr(self.service, 'last_daily_rain') and self.service.last_daily_rain > 0:
            db_rain = res.get('lluvia_sum') or 0
            if self.service.last_daily_rain > db_rain:
                res['lluvia_sum'] = self.service.last_daily_rain
                
        return web.json_response(self._format_stats(res))

    async def handle_stats_week(self, request):
        now = await self.get_virtual_now()
        start = now - 7*24*3600
        res = await self.db.get_stats(start, now)
        return web.json_response(self._format_stats(res))

    async def handle_stats_month(self, request):
        now_ts = await self.get_virtual_now()
        now_dt = datetime.fromtimestamp(now_ts)
        # Use start of current calendar month
        start_month = now_dt.replace(day=1, hour=0, minute=0, second=0).timestamp()
        start_today = now_dt.replace(hour=0, minute=0, second=0).timestamp()
        
        # Get stats for both to calculate missing rain today
        res_month = await self.db.get_stats(start_month, now_ts)
        res_today = await self.db.get_stats(start_today, now_ts)
        
        # Inject historical average
        res_month['historical_avg'] = await self.db.get_historical_month_avg(now_dt.month)

        # Correct mean max/min using ano/mes columns (avoids UTC+localtime boundary issue)
        mean_maxmin = await self.db.get_mean_maxmin(now_dt.year, now_dt.month)
        res_month.update(mean_maxmin)

        if res_month and res_today and hasattr(self.service, 'last_daily_rain') and self.service.last_daily_rain > 0:
            db_today_rain = res_today.get('lluvia_sum') or 0
            delta = self.service.last_daily_rain - db_today_rain
            if delta > 0:
                res_month['lluvia_sum'] = (res_month.get('lluvia_sum') or 0) + delta
                
                # Update rainy days if today wasn't counted in DB but has live rain > 0.1
                if self.service.last_daily_rain > 0.1 and (res_today.get('diasLluvia') or 0) == 0:
                    res_month['diasLluvia'] = (res_month.get('diasLluvia') or 0) + 1

        return web.json_response(self._format_stats(res_month))

    async def handle_stats_year(self, request):
        now = await self.get_virtual_now()
        now_dt = datetime.fromtimestamp(now)
        # Use start of current calendar year
        start = now_dt.replace(month=1, day=1, hour=0, minute=0, second=0).timestamp()
        res = await self.db.get_stats(start, now)
        # Correct mean max/min using ano column (avoids UTC+localtime boundary issue)
        mean_maxmin = await self.db.get_mean_maxmin(now_dt.year, None)
        res.update(mean_maxmin)
        return web.json_response(self._format_stats(res))

    async def handle_stats_alltime(self, request):
        res = await self.db.get_stats(0, 2147483647)
        return web.json_response(self._format_stats(res))

    # --- Time Series Handlers ---
    async def handle_ts_24h(self, request):
        now = await self.get_virtual_now()
        data = await self.db.get_timeseries(now - 86400, now)
        return web.json_response(data)

    async def handle_ts_week(self, request):
        now = await self.get_virtual_now()
        data = await self.db.get_aggregated_timeseries(now - 7*86400, 'hour')
        return web.json_response(data)

    async def handle_ts_month(self, request):
        now = await self.get_virtual_now()
        start = datetime.fromtimestamp(now).replace(day=1, hour=0, minute=0, second=0).timestamp()
        data = await self.db.get_aggregated_timeseries(start, 'hour')
        return web.json_response(data)

    async def handle_ts_month_daily(self, request):
        now = await self.get_virtual_now()
        start = datetime.fromtimestamp(now).replace(day=1, hour=0, minute=0, second=0).timestamp()
        data = await self.db.get_aggregated_timeseries(start, 'day')
        return web.json_response(data)

    async def handle_ts_year(self, request):
        now = await self.get_virtual_now()
        start = datetime.fromtimestamp(now).replace(month=1, day=1, hour=0, minute=0, second=0).timestamp()
        data = await self.db.get_aggregated_timeseries(start, 'day')
        return web.json_response(data)

    async def handle_ts_alltime(self, request):
        data = await self.db.get_aggregated_timeseries(0, 'week')
        return web.json_response(data)

    # --- History Handlers ---
    async def handle_history_summary_all(self, request):
        data = await self.db.get_history_summary_all()
        return web.json_response(data)

    async def handle_history_annual(self, request):
        data = await self.db.get_history_years_list()
        return web.json_response(data)

    async def handle_history_month(self, request):
        # /api/history/{year}/{month}
        year = int(request.match_info['year'])
        month = int(request.match_info['month'])
        # Filter by ano/mes columns (UTC-based generated columns) instead of
        # timestamp range to avoid UTC+2 boundary mismatch on month edges.
        data = await self.db.get_history_month(year, month)
        return web.json_response(data)

    async def handle_historica(self, request):
        now_ts = await self.get_virtual_now()
        now_dt = datetime.fromtimestamp(now_ts)
        sql = f"SELECT AVG(tempExt) as tempHist FROM {self.config.db_table} WHERE mes = ? AND dia = ?"
        res = await self.db._run_query(sql, (now_dt.month, now_dt.day), fetch='one')
        return web.json_response([res] if res else [])

    # --- Live WS ---
    async def handle_live_ws(self, request):
        ws = web.WebSocketResponse()
        await ws.prepare(request)
        self.websockets.add(ws)
        logger.info("WS Connection opened")
        try:
            async for msg in ws:
                pass # We only broadcast
        finally:
            self.websockets.remove(ws)
            logger.info("WS Connection closed")
        return ws

    async def broadcast(self, message: dict):
        if not self.websockets: return
        data = json.dumps(message)
        await asyncio.gather(*[ws.send_str(data) for ws in self.websockets], return_exceptions=True)

    async def handle_aemet_proxy(self, request):
        tail = request.match_info['tail']
        query_params = request.query
        nocache = 'nocache' in query_params or 'refresh' in query_params
        cache_key = f"aemet:{tail}"
        now = time.time()
        # Las URLs temporales devueltas por AEMET caducan en 5 minutos.
        # Un TTL de 180s (3 min) garantiza que la URL en 'datos' siempre sea válida.
        CACHE_TTL = 180

        cached = self.cache.get(cache_key)
        if cached and not nocache and (now - cached['time'] < CACHE_TTL):
            logger.info(f"⚡ Sirviendo AEMET desde caché backend: {tail}")
            return web.Response(
                body=cached['body'],
                status=cached['status'],
                content_type=cached['content_type']
            )

        import os
        aemet_key = os.environ.get('VITE_AEMET_API_KEY') or self.config.data.get('aemet_api_key')
        if not aemet_key:
            logger.error("AEMET API Key missing in environment")
            return web.json_response({"error": "AEMET API Key missing"}, status=500)
            
        target_url = f"https://opendata.aemet.es/opendata/api/{tail}"
        
        headers = {
            "api_key": aemet_key,
            "Accept": "application/json"
        }
        
        try:
            async with ClientSession() as session:
                async with session.get(target_url, headers=headers, params=query_params) as resp:
                    data = await resp.read()
                    
                    if resp.status == 200:
                        try:
                            json_data = json.loads(data.decode('utf-8'))
                            if json_data.get('estado') == 200:
                                self.cache[cache_key] = {
                                    'body': data,
                                    'status': resp.status,
                                    'content_type': resp.content_type,
                                    'time': now
                                }
                            elif cached:
                                logger.warning(f"AEMET devolvió estado {json_data.get('estado')} ({json_data.get('descripcion')}), usando caché previa")
                                return web.Response(
                                    body=cached['body'],
                                    status=cached['status'],
                                    content_type=cached['content_type']
                                )
                        except Exception:
                            pass
                    elif cached:
                        logger.warning(f"AEMET devolvió HTTP {resp.status}, usando caché previa")
                        return web.Response(
                            body=cached['body'],
                            status=cached['status'],
                            content_type=cached['content_type']
                        )

                    return web.Response(
                        body=data,
                        status=resp.status,
                        content_type=resp.content_type
                    )
        except Exception as e:
            logger.error(f"Error in AEMET proxy: {e}")
            if cached:
                logger.info("Sirviendo datos de AEMET desde caché tras fallo de conexión")
                return web.Response(
                    body=cached['body'],
                    status=cached['status'],
                    content_type=cached['content_type']
                )
            return web.json_response({"error": str(e)}, status=500)

    async def handle_meteogalicia_proxy(self, request):
        tail = request.match_info['tail']
        query_params = request.query
        cache_key = f"meteogalicia:{tail}:{request.query_string}"
        now = time.time()
        CACHE_TTL = 1800  # 30 minutos

        cached = self.cache.get(cache_key)
        if cached and (now - cached['time'] < CACHE_TTL):
            logger.info(f"⚡ Sirviendo MeteoGalicia desde caché backend: {tail}")
            return web.Response(
                body=cached['body'],
                status=cached['status'],
                content_type=cached['content_type']
            )

        target_url = f"https://servizos.meteogalicia.gal/{tail}"
        
        try:
            async with ClientSession() as session:
                async with session.get(target_url, params=query_params) as resp:
                    data = await resp.read()
                    if resp.status == 200:
                        self.cache[cache_key] = {
                            'body': data,
                            'status': resp.status,
                            'content_type': resp.content_type,
                            'time': now
                        }
                    elif cached:
                        return web.Response(
                            body=cached['body'],
                            status=cached['status'],
                            content_type=cached['content_type']
                        )
                    return web.Response(
                        body=data,
                        status=resp.status,
                        content_type=resp.content_type
                    )
        except Exception as e:
            logger.error(f"Error in MeteoGalicia proxy: {e}")
            if cached:
                return web.Response(
                    body=cached['body'],
                    status=cached['status'],
                    content_type=cached['content_type']
                )
            return web.json_response({"error": str(e)}, status=500)

    # --- Static/SPA ---
    async def handle_spa(self, request):
        path = request.match_info.get('tail', '')
        # Simple SPA redirect for production (needs actual static files path)
        return web.json_response({"info": "Static server not fully implemented in mock", "requested": path})

    def start(self):
        runner = web.AppRunner(self.app)
        loop = asyncio.get_event_loop()
        loop.create_task(self._start_runner(runner))

    async def _start_runner(self, runner):
        await runner.setup()
        site = web.TCPSite(runner, '0.0.0.0', self.config.api_port)
        await site.start()
        logger.info(f"🌍 API Server listening on port {self.config.api_port}")

import asyncio
import sqlite3
import logging
import time
from datetime import datetime
from typing import Dict, Any, List, Optional
from config import Config

logger = logging.getLogger("meteo.database")

class AsyncDatabase:
    def __init__(self, config: Config, executor=None):
        self.config = config
        self.executor = executor
        self.ensure_schema()

    def ensure_schema(self):
        try:
            conn = self._get_connection()
            cursor = conn.cursor()
            cursor.execute(f"CREATE TABLE IF NOT EXISTS {self.config.db_table} (dateTime INTEGER PRIMARY KEY)")
            
            # Basic Meteo schema + Custom additions
            columns = [
                ("usUnits", "INTEGER"), ("interval", "INTEGER"),
                ("tempExt", "REAL"), ("barometro", "REAL"),
                ("tempInt", "REAL"), ("humInt", "REAL"),
                ("Humedad", "REAL"), ("velViento", "REAL"),
                ("Rafaga", "REAL"), ("intLluvia", "REAL"),
                ("lluvia", "REAL"), ("ptoRocio", "REAL"),
                ("ET", "REAL"), ("radiacion", "REAL"),
                ("UV", "REAL"), ("extraTemp1", "REAL"),
                ("extraHumid1", "REAL"), ("cobertura", "REAL"),
                ("horasSol", "REAL"), ("tempAp", "REAL"),
                ("baseNubes", "REAL"), ("wh_solar", "REAL"),
                ("dirViento", "REAL")
            ]
            
            cursor.execute(f"PRAGMA table_info({self.config.db_table})")
            existing = [row[1] for row in cursor.fetchall()]
            
            for col_name, col_type in columns:
                if col_name not in existing:
                    logger.info(f"Adding missing column: {col_name}")
                    cursor.execute(f"ALTER TABLE {self.config.db_table} ADD COLUMN {col_name} {col_type}")
            
            conn.commit()
            conn.close()
        except Exception as e:
            logger.error(f"Schema Check Error: {e}")

    def _get_connection(self):
        return sqlite3.connect(self.config.db_path, timeout=10)

    async def _run_query(self, query: str, params: tuple = (), fetch: str = 'all', row_factory=sqlite3.Row):
        loop = asyncio.get_running_loop()
        def _execute():
            try:
                conn = self._get_connection()
                if row_factory:
                    conn.row_factory = row_factory
                cursor = conn.cursor()
                cursor.execute(query, params)
                
                if fetch == 'all':
                    res = cursor.fetchall()
                    return [dict(row) for row in res] if row_factory == sqlite3.Row else res
                elif fetch == 'one':
                    res = cursor.fetchone()
                    return dict(res) if res and row_factory == sqlite3.Row else res
                
                conn.commit()
                return cursor.rowcount
            except Exception as e:
                logger.error(f"DB Query Error: {e} | Query: {query}")
                raise
            finally:
                if 'conn' in locals():
                    conn.close()

        return await loop.run_in_executor(self.executor, _execute)

    async def _run_query_raw(self, query: str, params: tuple = ()):
        """Returns (columns, rows) for maximum performance in SQL console"""
        loop = asyncio.get_running_loop()
        def _execute():
            try:
                conn = self._get_connection()
                cursor = conn.cursor()
                cursor.execute(query, params)
                columns = [description[0] for description in cursor.description] if cursor.description else []
                rows = cursor.fetchall()
                return columns, rows
            except Exception as e:
                logger.error(f"DB Raw Query Error: {e} | Query: {query}")
                raise
            finally:
                if 'conn' in locals():
                    conn.close()

        return await loop.run_in_executor(self.executor, _execute)

    async def get_history(self, start_ts: int, end_ts: int) -> List[dict]:
        sql = f"SELECT * FROM {self.config.db_table} WHERE dateTime >= ? AND dateTime <= ? ORDER BY dateTime ASC"
        return await self._run_query(sql, (start_ts, end_ts))

    async def insert_archive(self, timestamp: int, data: Dict[str, Any]):
        cols = ["dateTime"] + list(data.keys())
        placeholders = ",".join(["?"] * len(cols))
        vals = [timestamp] + list(data.values())
        sql = f"INSERT OR REPLACE INTO {self.config.db_table} ({','.join(cols)}) VALUES ({placeholders})"
        return await self._run_query(sql, tuple(vals), fetch='none')

    async def get_stats(self, start_ts: int, end_ts: int):
        # Determine if we should show dates in maxtime/mintime (range > 24h)
        is_extended = (end_ts - start_ts) > 86400

        # Optimized stats query
        sql = f"""
            SELECT 
                MAX(tempExt) as tempExt_max, MIN(tempExt) as tempExt_min, AVG(tempExt) as tempExt_avg,
                MAX(Humedad) as Humedad_max, MIN(Humedad) as Humedad_min, AVG(Humedad) as Humedad_avg,
                MAX(barometro) as barometro_max, MIN(barometro) as barometro_min, AVG(barometro) as barometro_avg,
                MAX(velViento) as velViento_max, AVG(velViento) as velViento_avg,
                MAX(Rafaga) as Rafaga_max,
                SUM(lluvia) as lluvia_sum,
                MAX(intLluvia) as intLluvia_max,
                MAX(radiacion) as radiacion_max, AVG(radiacion) as radiacion_avg,
                SUM(horasSol) as horasSol_sum,
                (SELECT dateTime FROM {self.config.db_table} WHERE dateTime >= ? AND dateTime <= ? AND tempExt IS NOT NULL ORDER BY tempExt DESC LIMIT 1) as maxtime_raw,
                (SELECT dateTime FROM {self.config.db_table} WHERE dateTime >= ? AND dateTime <= ? AND tempExt IS NOT NULL ORDER BY tempExt ASC LIMIT 1) as mintime_raw,
                (SELECT dateTime FROM {self.config.db_table} WHERE dateTime >= ? AND dateTime <= ? AND velViento IS NOT NULL ORDER BY velViento DESC LIMIT 1) as wmaxtime_raw,
                (SELECT dateTime FROM {self.config.db_table} WHERE dateTime >= ? AND dateTime <= ? AND lluvia > 0 ORDER BY dateTime DESC LIMIT 1) as rmaxtime_raw,
                (SELECT COUNT(DISTINCT dia) FROM {self.config.db_table} WHERE dateTime >= ? AND dateTime <= ? AND lluvia > 0.1) as diasLluvia,
                (SELECT dateTime FROM {self.config.db_table} WHERE dateTime >= ? AND dateTime <= ? AND lluvia > 0 ORDER BY dateTime DESC LIMIT 1) as ultimaLluvia_raw,
                (SELECT SUM(lluvia) FROM {self.config.db_table} WHERE dateTime >= ? AND dateTime <= ? GROUP BY dia ORDER BY SUM(lluvia) DESC LIMIT 1) as lluvia_max_dia,
                (SELECT MIN(dateTime) FROM {self.config.db_table} d2 WHERE dateTime >= ? AND dateTime <= ? AND d2.dia = (SELECT dia FROM {self.config.db_table} WHERE dateTime >= ? AND dateTime <= ? GROUP BY dia ORDER BY SUM(lluvia) DESC LIMIT 1)) as lluvia_max_dia_raw
            FROM {self.config.db_table}
            WHERE dateTime >= ? AND dateTime <= ?
        """
        params = (start_ts, end_ts) * 10
        res = await self._run_query(sql, params, fetch='one')
        
        if res:
            # Format times
            for k in ['maxtime', 'mintime', 'wmaxtime', 'rmaxtime']:
                raw = res.get(f'{k}_raw')
                if raw:
                    dt = datetime.fromtimestamp(raw)
                    if is_extended:
                        res[k] = dt.strftime('%Y-%m-%d %H:%M')
                    else:
                        res[k] = dt.strftime('%H:%M')
                else:
                    res[k] = '--:--'

            # Format max daily rain date
            max_dia_raw = res.get('lluvia_max_dia_raw')
            if max_dia_raw:
                dt = datetime.fromtimestamp(max_dia_raw)
                res['lluvia_max_dia_time'] = dt.strftime('%Y-%m-%d %H:%M') if is_extended else dt.strftime('%d/%m')
            else:
                res['lluvia_max_dia_time'] = '--'
            
            # Format Last Rain Date
            last_rain_raw = res.get('ultimaLluvia_raw')
            if last_rain_raw:
                res['ultimaLluvia'] = datetime.fromtimestamp(last_rain_raw).strftime('%d/%m/%Y %H:%M')
            else:
                res['ultimaLluvia'] = '--'

            # Calculate Daily Mean Max/Min if range > 1 day
            if is_extended:
                mean_sql = f"""
                    SELECT 
                        AVG(max_temp) as outTemp_mean_max,
                        AVG(min_temp) as outTemp_mean_min
                    FROM (
                        SELECT 
                            MAX(tempExt) as max_temp,
                            MIN(tempExt) as min_temp
                        FROM {self.config.db_table}
                        WHERE dateTime >= ? AND dateTime <= ?
                        GROUP BY ano, mes, dia
                    )
                """
                means = await self._run_query(mean_sql, (start_ts, end_ts), fetch='one')
                if means:
                    res.update(means)
            else:
                res['outTemp_mean_max'] = res['tempExt_max']
                res['outTemp_mean_min'] = res['tempExt_min']
            
        return res

    async def get_timeseries(self, start_ts: int, end_ts: int, interval_seconds: int = None):
        sql = f"SELECT * FROM {self.config.db_table} WHERE dateTime >= ? AND dateTime <= ? ORDER BY dateTime ASC"
        return await self._run_query(sql, (start_ts, end_ts))

    async def get_aggregated_timeseries(self, start_ts: int, period: str):
        if period == 'hour':
            # Use computed format for legacy support if needed, but dia is better for days
            group_by = "strftime('%Y-%m-%d %H:00:00', datetime(dateTime, 'unixepoch', 'localtime'))"
        elif period == 'day':
            group_by = group_by = "ano, mes, dia"
        elif period == 'week':
            # SQLite week grouping: strftime('%W', ...)
            group_by = "ano, strftime('%W', datetime(dateTime, 'unixepoch', 'localtime'))"
        else:
            group_by = "dia" # fallback

        sql = f"""
            SELECT 
                MIN(dateTime) as dateTime,
                AVG(tempExt) as tempExt, MAX(tempExt) as tempExt_max, MIN(tempExt) as tempExt_min,
                AVG(tempInt) as tempInt,
                AVG(extraTemp1) as extraTemp1,
                SUM(lluvia) as lluvia,
                AVG(Humedad) as Humedad,
                AVG(humInt) as humInt,
                AVG(extraHumid1) as extraHumid1,
                AVG(barometro) as barometro,
                MAX(Rafaga) as Rafaga,
                AVG(dirViento) as dirViento,
                AVG(radiacion) as radiacion,
                SUM(horasSol) as horasSol
            FROM {self.config.db_table}
            WHERE dateTime >= ?
            GROUP BY {group_by}
            ORDER BY dateTime ASC
        """
        return await self._run_query(sql, (start_ts,))

    async def get_history_summary_all(self):
        sql = f"""
            WITH DailyStats AS (
                SELECT 
                    ano as yr,
                    mes as mo,
                    dia as day,
                    MAX(tempExt) as tmax,
                    MIN(tempExt) as tmin,
                    SUM(lluvia) as drain,
                    MAX(Rafaga) as dgust,
                    AVG(barometro) as dbaro
                FROM {self.config.db_table}
                GROUP BY yr, mo, day
            )
            SELECT 
                yr as year,
                mo as month,
                AVG((tmax + tmin) / 2) as tempExt,
                MAX(tmax) as tempExt_max,
                MIN(tmin) as tempExt_min,
                AVG(tmax) as meanMax,
                AVG(tmin) as meanMin,
                SUM(drain) as lluvia,
                COUNT(CASE WHEN drain > 0.1 THEN 1 END) as diasLluvia,
                MAX(dgust) as Rafaga,
                AVG(dbaro) as barometro,
                COUNT(CASE 
                    WHEN mo IN (6, 7, 8, 9) AND tmax >= 29.5 THEN 1
                    WHEN mo IN (4, 5, 10) AND tmax >= 24.5 THEN 1
                    WHEN mo NOT IN (4, 5, 6, 7, 8, 9, 10) AND tmax >= 19.5 THEN 1
                END) as daysOverThreshold
            FROM DailyStats
            GROUP BY yr, mo
            ORDER BY yr DESC, mo DESC
        """
        return await self._run_query(sql)

    async def get_history_month(self, year: int, month: int):
        sql = f"""
            SELECT 
                MIN(dateTime) as dateTime,
                AVG(tempExt) as tempExt, MAX(tempExt) as tempExt_max, MIN(tempExt) as tempExt_min, 
                SUM(lluvia) as lluvia,
                AVG(Humedad) as Humedad, MAX(Humedad) as Humedad_max, MIN(Humedad) as Humedad_min,
                AVG(barometro) as barometro, MAX(barometro) as barometro_max, MIN(barometro) as barometro_min,
                MAX(Rafaga) as Rafaga_max,
                AVG(dirViento) as dirViento,
                MAX(radiacion) as radiacion_max, AVG(radiacion) as radiacion_avg,
                SUM(horasSol) as horasSol
            FROM {self.config.db_table}
            WHERE ano = ? AND mes = ?
            GROUP BY ano, mes, dia
            ORDER BY MIN(dateTime) ASC
        """
        return await self._run_query(sql, (year, month))

    async def get_history_years_list(self):
        sql = f"""
            WITH DailyStats AS (
                SELECT 
                    ano as yr,
                    mes as mo,
                    dia as day,
                    MAX(tempExt) as tmax,
                    MIN(tempExt) as tmin,
                    SUM(lluvia) as drain,
                    MAX(Rafaga) as dgust,
                    AVG(barometro) as dbaro
                FROM {self.config.db_table}
                GROUP BY yr, mo, day
            )
            SELECT 
                yr as year,
                AVG((tmax + tmin) / 2) as tempExt,
                MAX(tmax) as tempExt_max,
                MIN(tmin) as tempExt_min,
                AVG(tmax) as meanMax,
                AVG(tmin) as meanMin,
                SUM(drain) as lluvia,
                COUNT(CASE WHEN drain > 0.1 THEN 1 END) as diasLluvia,
                MAX(dgust) as Rafaga,
                AVG(dbaro) as barometro,
                COUNT(CASE WHEN tmax >= 19.5 THEN 1 END) as daysOverThreshold
            FROM DailyStats
            GROUP BY yr
            ORDER BY yr DESC
        """
        return await self._run_query(sql)
    async def get_historical_month_avg(self, month: int) -> Optional[float]:
        """Calculates the historical mean temperature for a given month (1-12)"""
        sql = f"SELECT AVG(tempExt) as avg_temp FROM {self.config.db_table} WHERE mes = ?"
        res = await self._run_query(sql, (month,), fetch='one')
        return res['avg_temp'] if res else None

    async def get_mean_maxmin(self, year: int, month: int, day: int = None) -> dict:
        """Calculates mean of daily max/min temperatures for a month (or year if month=None).
        Filters by generated columns (ano, mes, dia) to avoid UTC+localtime boundary issues."""
        if day is not None:
            # Single day: max and min are the same as the period max/min
            where = "ano = ? AND mes = ? AND dia = ?"
            params = (year, month, day)
        elif month is not None:
            where = "ano = ? AND mes = ?"
            params = (year, month)
        else:
            where = "ano = ?"
            params = (year,)

        sql = f"""
            SELECT
                AVG(max_temp) as outTemp_mean_max,
                AVG(min_temp) as outTemp_mean_min
            FROM (
                SELECT
                    MAX(tempExt) as max_temp,
                    MIN(tempExt) as min_temp
                FROM {self.config.db_table}
                WHERE {where}
                GROUP BY ano, mes, dia
            )
        """
        res = await self._run_query(sql, params, fetch='one')
        return res if res else {}

# End of AsyncDatabase class

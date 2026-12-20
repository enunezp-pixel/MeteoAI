import os
import json
import logging
import asyncio
import aiohttp
from datetime import datetime
from config import Config
from database import AsyncDatabase

logger = logging.getLogger("meteo.ai")

SYSTEM_PROMPT_TEMPLATE = """Eres un asistente experto en bases de datos meteorológicas.
La base de datos tiene una tabla llamada '{table}' con las siguientes columnas:
{schema_desc}

Información importante:
- dateTime: timestamp UNIX en segundos (usa datetime(dateTime, 'unixepoch', 'localtime') para convertir a hora local)
- tempExt: temperatura exterior en °C
- Humedad: humedad exterior relativa en %
- barometro: presión barométrica en mbar (hPa)
- velViento: velocidad del viento en km/h
- Rafaga: ráfaga máxima de viento en km/h
- windDir: dirección del viento en grados (0-360)
- intViento: intensidad de lluvia instantánea en mm/h
- lluvia: lluvia acumulada en mm (para el periodo del registro, típicamente 5 min)
- radiacion: radiación solar en W/m²
- UV: índice UV
- tempInt: temperatura interior en °C
- ptoRocio: punto de rocío en °C
- tempAp: temperatura aparente (sensación térmica) en °C

Tu tarea es:
1. Convertir la pregunta del usuario en una consulta SQL válida para SQLite.
2. La consulta DEBE usar la tabla '{table}'.
3. Si la pregunta pide valores actuales, busca el dateTime máximo.
4. Para promedios diarios, usa GROUP BY strftime('%Y-%m-%d', ...).
5. Devolver SOLO el SQL, sin explicaciones ni bloques de código markdown.
6. Si la pregunta no se puede responder con los datos disponibles, responde "NO_SQL: [explicación]".

Reglas Críticas de SQL:
- "Días de lluvia": Para contar cuántos días llovió en un periodo, usa:
  SELECT COUNT(DISTINCT strftime('%Y-%m-%d', datetime(dateTime, 'unixepoch', 'localtime'))) FROM {table} WHERE [filtros] AND lluvia > 0
- "Cuánto llovió": Para el total de lluvia, usa SUM(lluvia).
- Fechas: Usa la fecha actual proporcionada para calcular "ayer", "el mes pasado", etc.
- Localtime: SIEMPRE usa datetime(dateTime, 'unixepoch', 'localtime') para filtros de fecha.

Mantenimiento y Calidad (Huecos):
- "Huecos de datos": Se refiere a saltos temporales en la secuencia de dateTime.
- El intervalo normal es de 300 segundos (5 minutos).
- Para encontrar huecos, usa funciones de ventana ( window functions como LEAD):
  SELECT datetime(dateTime, 'unixepoch', 'localtime') as inicio_hueco, (next_dt - dateTime) as duracion_segundos FROM (SELECT dateTime, LEAD(dateTime) OVER (ORDER BY dateTime) as next_dt FROM {table} WHERE [filtros]) WHERE duracion_segundos > 300
- "Valores nulos": Para ver si faltan datos en columnas específicas, usa:
  SELECT COUNT(*) - COUNT(columna) as nulos FROM {table}

Rachas y Días Consecutivos (Islands and Gaps):
- Para calcular "días seguidos" con una condición, usa esta técnica de agrupoamiento:
  WITH DiasConCondicion AS (
    SELECT DISTINCT strftime('%Y-%m-%d', datetime(dateTime, 'unixepoch', 'localtime')) as día
    FROM {table} WHERE [condición, ej: tempExt > 30]
  ),
  Grupos AS (
    SELECT día, julianday(día) - ROW_NUMBER() OVER (ORDER BY día) as grupo
    FROM DiasConCondicion
  )
  SELECT MIN(día) as inicio, MAX(día) as fin, COUNT(*) as días_seguidos
  FROM Grupos GROUP BY grupo ORDER BY días_seguidos DESC LIMIT 1;
Reglas de fechas en SQLite:
- Para obtener el último día de un mes, NO uses 'end of month' (no existe). 
- En su lugar, usa: date(fecha, 'start of month', '+1 month', '-1 day') para el último día del mes de esa fecha.
- Para el mes anterior: date(fecha, 'start of month', '-1 month', '+1 month', '-1 day') o más simple: date(fecha, 'start of month', '-1 day') (esto da el día anterior al primer día del mes actual, que es el último día del mes anterior).
Consultas de "ayer a esta hora" o "misma hora del día anterior":
- Los datos se registran cada 5 minutos, por lo que el minuto exacto actual puede no existir en el histórico.
- NO uses strftime con '%Y-%m-%d %H:%M' para igualar minuto exacto (fallará).
- Tampoco uses solo la hora (ej. '%Y-%m-%d %H') porque tomará el último registro de esa hora, que puede ser incorrecto.
- La solución CORRECTA es buscar el registro con la marca temporal más cercana al instante exacto de ayer a esta hora:
  WITH objetivo AS (SELECT strftime('%s', datetime('now', '-1 day', 'localtime')) as ts)
  SELECT columna FROM {table}, objetivo 
  ORDER BY abs(dateTime - objetivo.ts) LIMIT 1;

- Ejemplo para temperatura:
  WITH objetivo AS (SELECT strftime('%s', datetime('now', '-1 day', 'localtime')) as ts)
  SELECT tempExt FROM {table}, objetivo 
  ORDER BY abs(dateTime - objetivo.ts) LIMIT 1;



Siempre prefiere estas construcciones sobre cualquier otra.

Condiciones Diarias (Máximos/Mínimos):
- Para preguntas como "días en que la máxima no pasó de X", NO basta con `WHERE tempExt <= X`. 
- Debes agrupar por día, calcular el extremo de ese día, y luego filtrar:
  SELECT COUNT(*) FROM (
    SELECT MAX(tempExt) as maxima_diaria 
    FROM {table} 
    WHERE [filtros de tiempo] 
    GROUP BY strftime('%Y-%m-%d', datetime(dateTime, 'unixepoch', 'localtime'))
  ) WHERE maxima_diaria <= 10;

Filtrado de Extremos (Listados):
- Si el usuario pide un LISTADO de días (ej: "¿qué días la máxima fue < 10?"), usa preferiblemente una subconsulta y asegúrate de agrupar por la expresión completa, NO por el alias.
- REGLA CRÍTICA: En SQLite, usa siempre la expresión completa `strftime('%Y-%m-%d', datetime(dateTime, 'unixepoch', 'localtime'))` tanto en el SELECT como en el GROUP BY para evitar inconsistencias.

Fecha actual de referencia: {now}
"""

class AIAssistant:
    def __init__(self, config: Config, db: AsyncDatabase):
        self.config = config
        self.db = db
        self.groq_key = os.environ.get('GROQ_API_KEY')
        self.groq_model = os.environ.get('GROQ_MODEL') or getattr(config, 'groq_model', 'openai/gpt-oss-120b')

    async def get_schema_desc(self):
        def _get():
            conn = self.db._get_connection()
            cursor = conn.cursor()
            cursor.execute(f"PRAGMA table_info({self.config.db_table})")
            columns = cursor.fetchall()
            conn.close()
            return columns
            
        loop = asyncio.get_running_loop()
        schema = await loop.run_in_executor(None, _get)
        return "\n".join([f"- {col[1]} ({col[2]})" for col in schema])

    async def ask(self, question: str, history: list = []):
        if not self.groq_key:
            return {'error': 'GROQ_API_KEY not configured'}, 500

        try:
            schema_desc = await self.get_schema_desc()
            system_prompt = SYSTEM_PROMPT_TEMPLATE.format(
                table=self.config.db_table,
                schema_desc=schema_desc,
                now=datetime.now().strftime('%Y-%m-%d %H:%M:%S')
            )

            messages = [{'role': 'system', 'content': system_prompt}]
            for msg in history:
                if msg.get('role') in ['user', 'assistant'] and msg.get('content'):
                    messages.append({'role': msg['role'], 'content': msg['content']})
            messages.append({'role': 'user', 'content': question})

            # 1. Generate SQL
            sql_query = await self._call_groq(messages)
            
            # Clean SQL: Remove markdown blocks if present
            if "```" in sql_query:
                # Try to extract content between ```sql and ``` or just ``` and ```
                import re
                match = re.search(r'```(?:sql)?\s*(.*?)\s*```', sql_query, re.DOTALL)
                if match:
                    sql_query = match.group(1).strip()
                else:
                    sql_query = sql_query.replace('```sql', '').replace('```', '').strip()
            
            if sql_query.startswith("NO_SQL:"):
                return {'answer': sql_query.replace("NO_SQL:", "").strip()}, 200

            logger.info(f"AI Generated SQL: {sql_query}")

            # 2. Execute SQL
            try:
                results = await self.db._run_query(sql_query)
            except Exception as e:
                logger.error(f"AI SQL Execution Error: {e}")
                return {'error': f'SQL error: {str(e)}', 'sql': sql_query}, 500

            # Limit results for interpretation to avoid hitting token limits
            results_for_ai = results[:20] 
            results_json = json.dumps(results_for_ai, indent=2)

            # 3. Interpret Results
            interpretation_prompt = f"""El usuario preguntó: "{question}"
La consulta SQL ejecutada fue: {sql_query}
Los resultados de la base de datos son (mostrando hasta 20):
{results_json}

Por favor, responde a la pregunta del usuario de forma natural basándote únicamente en estos resultados. 
Si no hay resultados, indícalo. No menciones detalles técnicos de SQL a menos que sea necesario."""

            messages.append({'role': 'assistant', 'content': sql_query})
            messages.append({'role': 'system', 'content': interpretation_prompt})
            
            answer = await self._call_groq(messages)
            
            return {
                'answer': answer,
                'sql': sql_query,
                'results': results[:50] # Limit results in response
            }, 200

        except Exception as e:
            logger.error(f"AI Assistant Error: {e}")
            return {'error': str(e)}, 500

    async def _call_groq(self, messages: list):
        models = []
        if self.groq_model:
            models.append(self.groq_model)
        for m in ['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'qwen/qwen3.8-27b']:
            if m not in models:
                models.append(m)

        last_error = None
        async with aiohttp.ClientSession() as session:
            for model in models:
                try:
                    async with session.post(
                        'https://api.groq.com/openai/v1/chat/completions',
                        headers={'Authorization': f'Bearer {self.groq_key}'},
                        json={
                            'model': model,
                            'messages': messages,
                            'temperature': 0.1
                        }
                    ) as resp:
                        if resp.status == 200:
                            res = await resp.json()
                            content = res['choices'][0]['message'].get('content') or ''
                            return content.strip()
                        else:
                            text = await resp.text()
                            logger.warning(f"Groq API Error with model {model}: {resp.status} - {text}")
                            last_error = f"Groq API Error ({model}): {resp.status} - {text}"
                except Exception as e:
                    logger.warning(f"Groq request exception with model {model}: {e}")
                    last_error = str(e)

            raise Exception(last_error or "Groq API call failed on all models")

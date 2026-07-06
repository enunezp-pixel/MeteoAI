import sqlite3
from datetime import datetime

DB_PATH = "/var/lib/meteo/meteo.db"
TABLE_NAME = "meteo"

# Test the exact same query that the API uses
year = 2026
month = 1
start_ts = int(datetime(year, month, 1).timestamp())
end_ts = int(datetime(year, month + 1, 1).timestamp())

conn = sqlite3.connect(DB_PATH)
conn.row_factory = sqlite3.Row
cursor = conn.cursor()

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
    FROM {TABLE_NAME}
    WHERE strftime('%Y-%m-%d', datetime(dateTime, 'unixepoch', 'localtime')) >= strftime('%Y-%m-%d', datetime(?, 'unixepoch', 'localtime'))
      AND strftime('%Y-%m-%d', datetime(dateTime, 'unixepoch', 'localtime')) < strftime('%Y-%m-%d', datetime(?, 'unixepoch', 'localtime'))
    GROUP BY strftime('%Y-%m-%d', datetime(dateTime, 'unixepoch', 'localtime'))
    ORDER BY dateTime ASC
"""

cursor.execute(sql, (start_ts, end_ts))
rows = cursor.fetchall()

print(f"Number of rows: {len(rows)}")
if len(rows) > 0:
    first_row = rows[0]
    print(f"\nFirst row keys: {list(first_row.keys())}")
    print(f"horasSol value: {first_row['horasSol']}")

conn.close()

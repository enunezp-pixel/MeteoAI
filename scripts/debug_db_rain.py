import sqlite3
import os

db_path = 'C:/Users/putam/.gemini/antigravity/scratch/meteo/weewx.sdb'
conn = sqlite3.connect(db_path)
conn.row_factory = sqlite3.Row
cursor = conn.cursor()

print("--- Last 10 records from archive table ---")
cursor.execute("SELECT datetime(dateTime, 'unixepoch', 'localtime') as time, rain FROM archive ORDER BY dateTime DESC LIMIT 10")
for row in cursor.fetchall():
    print(f"{row['time']}: {row['rain']}")

print("\n--- Daily Max Rain for last 3 days ---")
cursor.execute("""
    SELECT strftime('%Y-%m-%d', datetime(dateTime, 'unixepoch', 'localtime')) as day, MAX(rain) as max_rain, SUM(rain) as sum_rain
    FROM archive 
    GROUP BY day 
    ORDER BY day DESC 
    LIMIT 3
""")
for row in cursor.fetchall():
    print(f"{row['day']}: MAX={row['max_rain']}, SUM={row['sum_rain']}")

conn.close()

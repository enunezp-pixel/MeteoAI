import sqlite3
import time
from datetime import datetime, timedelta

db_path = 'C:/Users/putam/.gemini/antigravity/scratch/meteo/weewx.sdb'
conn = sqlite3.connect(db_path)
conn.row_factory = sqlite3.Row
cursor = conn.cursor()

now = int(time.time())
days_ago_2 = now - 172800

print(f"--- Records since {datetime.fromtimestamp(days_ago_2)} ---")
cursor.execute("""
    SELECT datetime(dateTime, 'unixepoch', 'localtime') as time, rain 
    FROM archive 
    WHERE dateTime > ?
    ORDER BY dateTime DESC
""", (days_ago_2,))

rows = cursor.fetchall()
if not rows:
    print("No recent data found in archive table.")
else:
    for row in rows[:50]: # Show last 50
        print(f"{row['time']}: {row['rain']}")

conn.close()

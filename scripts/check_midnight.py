import sqlite3
import os

db_path = 'C:/Users/putam/.gemini/antigravity/scratch/meteo/weewx.sdb'
conn = sqlite3.connect(db_path)
conn.row_factory = sqlite3.Row
cursor = conn.cursor()

print("--- Records around midnight 2025-12-16 ---")
# Check from 23:50 on 15th to 00:10 on 16th
# 2025-12-16 00:00:00 UTC is approx 1734307200
# But let's use datetime function to be sure
cursor.execute("""
    SELECT datetime(dateTime, 'unixepoch', 'localtime') as time, rain 
    FROM archive 
    WHERE time >= '2025-12-15 23:50:00' AND time <= '2025-12-16 00:10:00'
    ORDER BY dateTime ASC
""")
for row in cursor.fetchall():
    print(f"{row['time']}: {row['rain']}")

conn.close()

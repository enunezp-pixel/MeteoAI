#!/usr/bin/env python3
import sqlite3

conn = sqlite3.connect('/home/pi/weewx.sdb')
cursor = conn.cursor()

# Check exact values with more precision
query = """
SELECT 
    strftime('%Y-%m-%d', datetime(dateTime, 'unixepoch')) as day,
    MAX(outTemp) as maxTemp,
    ROUND(MAX(outTemp), 10) as maxTempPrecise
FROM archive
WHERE strftime('%Y-%m', datetime(dateTime, 'unixepoch')) = '2024-01'
  AND strftime('%d', datetime(dateTime, 'unixepoch')) IN ('24', '25', '26', '27', '30', '31')
GROUP BY day
ORDER BY day
"""

cursor.execute(query)
rows = cursor.fetchall()

print("Checking precision for days near threshold:")
print("=" * 60)
for day, temp, precise in rows:
    over = "> 19.5" if temp > 19.5 else "≤ 19.5"
    print(f"{day}: {temp:.1f}°C (precise: {precise}) [{over}]")

conn.close()

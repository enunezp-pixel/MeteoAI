#!/usr/bin/env python3
import sqlite3
from datetime import datetime

# Connect to database
conn = sqlite3.connect('/home/pi/weewx.sdb')
cursor = conn.cursor()

# Query for January 2024 daily max temps
query = """
SELECT 
    strftime('%Y-%m-%d', datetime(dateTime, 'unixepoch')) as day,
    MAX(outTemp) as maxTemp
FROM archive
WHERE strftime('%Y-%m', datetime(dateTime, 'unixepoch')) = '2024-01'
GROUP BY day
ORDER BY day
"""

cursor.execute(query)
rows = cursor.fetchall()

print("January 2024 Daily Max Temperatures:")
print("=" * 40)
count_over_20 = 0
for day, temp in rows:
    marker = " ***" if temp > 20 else ""
    if temp > 20:
        count_over_20 += 1
    print(f"{day}: {temp:.1f}°C{marker}")

print("=" * 40)
print(f"Total days over 20°C: {count_over_20}")

conn.close()

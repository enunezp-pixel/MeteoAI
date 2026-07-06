#!/usr/bin/env python3
import sqlite3

# Connect to database
conn = sqlite3.connect('/home/pi/weewx.sdb')
cursor = conn.cursor()

# Query to see which days are being counted
query = """
SELECT 
    strftime('%Y-%m-%d', datetime(dateTime, 'unixepoch')) as day,
    strftime('%m', datetime(dateTime, 'unixepoch')) as month,
    MAX(outTemp) as maxTemp,
    CASE 
        WHEN strftime('%m', datetime(dateTime, 'unixepoch')) IN ('06', '07', '08', '09') AND MAX(outTemp) > 29.5 THEN 1
        WHEN strftime('%m', datetime(dateTime, 'unixepoch')) IN ('04', '05', '10') AND MAX(outTemp) > 24.5 THEN 1
        WHEN strftime('%m', datetime(dateTime, 'unixepoch')) NOT IN ('04', '05', '06', '07', '08', '09', '10') AND MAX(outTemp) > 19.5 THEN 1
        ELSE 0
    END as overThreshold
FROM archive
WHERE strftime('%Y-%m', datetime(dateTime, 'unixepoch')) = '2024-01'
GROUP BY day
ORDER BY day
"""

cursor.execute(query)
rows = cursor.fetchall()

print("January 2024 - Days counted as over threshold:")
print("=" * 60)
count = 0
for day, month, temp, over in rows:
    if over == 1:
        count += 1
        print(f"{day}: {temp:.1f}°C (month={month}, counted={over})")

print("=" * 60)
print(f"Total counted: {count}")
print(f"\nThreshold for January (month NOT IN summer/spring/fall): > 19.5°C")
print(f"Frontend shows: > 20°C")

conn.close()

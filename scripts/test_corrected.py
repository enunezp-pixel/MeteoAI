#!/usr/bin/env python3
import sqlite3

# Connect to database
conn = sqlite3.connect('/home/pi/weewx.sdb')
cursor = conn.cursor()

# Test with corrected thresholds (20, 25, 30)
query = """
SELECT 
    strftime('%Y-%m-%d', datetime(dateTime, 'unixepoch')) as day,
    MAX(outTemp) as maxTemp,
    CASE 
        WHEN strftime('%m', datetime(dateTime, 'unixepoch')) IN ('06', '07', '08', '09') AND MAX(outTemp) > 30 THEN 1
        WHEN strftime('%m', datetime(dateTime, 'unixepoch')) IN ('04', '05', '10') AND MAX(outTemp) > 25 THEN 1
        WHEN strftime('%m', datetime(dateTime, 'unixepoch')) NOT IN ('04', '05', '06', '07', '08', '09', '10') AND MAX(outTemp) > 20 THEN 1
        ELSE 0
    END as overThreshold
FROM archive
WHERE strftime('%Y-%m', datetime(dateTime, 'unixepoch')) = '2024-01'
GROUP BY day
ORDER BY day
"""

cursor.execute(query)
rows = cursor.fetchall()

print("January 2024 - Days over 20°C:")
print("=" * 50)
count = 0
for day, temp, over in rows:
    if over == 1:
        count += 1
        print(f"{day}: {temp:.1f}°C")

print("=" * 50)
print(f"Total: {count} days")
print(f"Expected: 4 days")

if count == 4:
    print("✓ CORRECT!")
else:
    print("✗ Still incorrect")

conn.close()

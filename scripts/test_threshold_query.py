#!/usr/bin/env python3
import sqlite3

# Connect to database
conn = sqlite3.connect('/home/pi/weewx.sdb')
conn.row_factory = sqlite3.Row
cursor = conn.cursor()

# Test the corrected query for January 2024
sql = """
    SELECT 
        year,
        month,
        AVG(avgTemp) as avgTemp,
        MAX(maxTemp) as maxTemp,
        MIN(minTemp) as minTemp,
        AVG(maxTemp) as meanMax,
        AVG(minTemp) as meanMin,
        SUM(dailyRain) as totalRain,
        SUM(CASE WHEN dailyRain > 0 THEN 1 ELSE 0 END) as rainDays,
        MAX(maxGust) as maxGust,
        MAX(maxRadiation) as maxRadiation,
        AVG(avgPressure) as avgPressure,
        SUM(overThreshold) as daysOverThreshold
    FROM (
        SELECT 
            strftime('%Y', datetime(dateTime, 'unixepoch')) as year,
            strftime('%m', datetime(dateTime, 'unixepoch')) as month,
            strftime('%Y-%m-%d', datetime(dateTime, 'unixepoch')) as day,
            AVG(outTemp) as avgTemp,
            MAX(outTemp) as maxTemp,
            MIN(outTemp) as minTemp,
            SUM(rain) as dailyRain,
            MAX(windGust) as maxGust,
            MAX(radiation) as maxRadiation,
            AVG(COALESCE(barometer, pressure)) as avgPressure,
            CASE 
                WHEN strftime('%m', datetime(dateTime, 'unixepoch')) IN ('06', '07', '08', '09') AND MAX(outTemp) > 29.5 THEN 1
                WHEN strftime('%m', datetime(dateTime, 'unixepoch')) IN ('04', '05', '10') AND MAX(outTemp) > 24.5 THEN 1
                WHEN strftime('%m', datetime(dateTime, 'unixepoch')) NOT IN ('04', '05', '06', '07', '08', '09', '10') AND MAX(outTemp) > 19.5 THEN 1
                ELSE 0
            END as overThreshold
        FROM archive
        GROUP BY year, month, day
    )
    WHERE year = '2024' AND month = '01'
    GROUP BY year, month
    ORDER BY year ASC, month ASC
"""

cursor.execute(sql)
row = cursor.fetchone()

if row:
    result = dict(row)
    print("January 2024 Summary:")
    print("=" * 50)
    print(f"Average Temp: {result['avgTemp']:.1f}°C")
    print(f"Max Temp: {result['maxTemp']:.1f}°C")
    print(f"Min Temp: {result['minTemp']:.1f}°C")
    print(f"Mean Max: {result['meanMax']:.1f}°C")
    print(f"Mean Min: {result['meanMin']:.1f}°C")
    print(f"Total Rain: {result['totalRain']:.1f} mm")
    print(f"Rain Days: {result['rainDays']}")
    print(f"Days Over Threshold (19.5°C): {result['daysOverThreshold']}")
    print("=" * 50)
    print(f"\nExpected: 4 days over 20°C")
    print(f"Result: {result['daysOverThreshold']} days over 19.5°C")
    
    if result['daysOverThreshold'] == 4:
        print("✓ CORRECT!")
    else:
        print("✗ INCORRECT - needs fixing")
else:
    print("No data found for January 2024")

conn.close()

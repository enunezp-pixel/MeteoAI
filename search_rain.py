import sqlite3
from datetime import datetime
import os

db_path = r'c:\Users\putam\.gemini\antigravity\scratch\meteo\weewx.sdb'

def search_exact_rain():
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    # Search for the exact value or something very close
    sql = "SELECT dateTime, datetime(dateTime, 'unixepoch', 'localtime'), rain FROM archive WHERE rain > 0.5 AND rain < 0.55"
    cursor.execute(sql)
    print("Records with rain between 0.5 and 0.55:")
    rows = cursor.fetchall()
    for row in rows:
        print(f"TS: {row[0]}, LocalTime: {row[1]}, Rain: {row[2]}")
        
    # Search for the sum per day near those dates
    sql_sum = """
        SELECT 
            strftime('%Y-%m-%d', datetime(dateTime, 'unixepoch', 'localtime')) as day,
            SUM(rain) as rain_total
        FROM archive
        WHERE dateTime >= ? AND dateTime < ?
        GROUP BY day
    """
    # Range Dec 1 to Dec 15
    start = int(datetime(2025, 12, 1).timestamp())
    end = int(datetime(2025, 12, 15).timestamp())
    cursor.execute(sql_sum, (start, end))
    print("\nDaily totals (Dec 1-15):")
    for row in cursor.fetchall():
        print(f"{row[0]}: {row[1]}")

    conn.close()

if __name__ == "__main__":
    search_exact_rain()

import sqlite3

DB_PATH = '/var/lib/meteo/meteo.db'
SUN_THRESHOLD = 120.0
interval_hours = round(5 / 60.0, 4)

print(f"Connecting to {DB_PATH}...")
conn = sqlite3.connect(DB_PATH)
cursor = conn.cursor()

# First, check current state
cursor.execute("SELECT COUNT(*), SUM(horasSol) FROM meteo WHERE horasSol > 0")
before = cursor.fetchone()
print(f"Before: {before[0]} records with sunshine, total sum = {before[1]}")

# Fix all records
cursor.execute(f"""
    UPDATE meteo 
    SET horasSol = CASE 
        WHEN radiacion > {SUN_THRESHOLD} THEN {interval_hours} 
        ELSE 0.0 
    END
""")
print(f"Updated {cursor.rowcount} rows")
conn.commit()

# Verify after
cursor.execute("SELECT COUNT(*), SUM(horasSol) FROM meteo WHERE horasSol > 0")
after = cursor.fetchone()
print(f"After: {after[0]} records with sunshine, total sum = {after[1]:.2f} hours")

# Check today specifically
import time
from datetime import datetime
today_start = datetime.now().replace(hour=0, minute=0, second=0).timestamp()
cursor.execute("SELECT SUM(horasSol) FROM meteo WHERE dateTime >= ?", (int(today_start),))
today = cursor.fetchone()
print(f"Today sunshine: {today[0]:.2f} hours" if today[0] else "Today sunshine: 0.0 hours")

conn.close()
print("Done!")

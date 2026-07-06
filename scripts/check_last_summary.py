import sqlite3
from datetime import datetime
conn = sqlite3.connect('weewx.sdb')
c = conn.cursor()
c.execute('SELECT MAX(dateTime) FROM archive_day_rain')
max_ts = c.fetchone()[0]
if max_ts:
    print(f"Last record in archive_day_rain: {datetime.fromtimestamp(max_ts)}")
else:
    print("No records in archive_day_rain")
conn.close()

import sqlite3
import datetime

DB_PATH = "meteo_service/weewx.sdb"

def get_db_avg(month):
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        month_str = f"{month:02d}"
        query = "SELECT AVG(tempExt) FROM meteo WHERE strftime('%m', datetime(dateTime, 'unixepoch', 'localtime')) = ?"
        cursor.execute(query, (month_str,))
        res = cursor.fetchone()[0]
        conn.close()
        return res
    except Exception as e:
        return f"Error: {e}"

if __name__ == "__main__":
    now = datetime.datetime.now()
    month = now.month
    db_val = get_db_avg(month)
    print(f"Database direct calculation for month {month}: {db_val}")

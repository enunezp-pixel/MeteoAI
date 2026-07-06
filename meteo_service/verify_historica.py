import sqlite3
import datetime
import requests
import json

# DB path from config
DB_PATH = "meteo.db"

def get_db_avg(month):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    month_str = f"{month:02d}"
    query = "SELECT AVG(tempExt) FROM meteo WHERE strftime('%m', datetime(dateTime, 'unixepoch', 'localtime')) = ?"
    cursor.execute(query, (month_str,))
    res = cursor.fetchone()[0]
    conn.close()
    return res

def test_api():
    try:
        response = requests.get("http://localhost:8080/api/month")
        if response.status_code == 200:
            data = response.json()
            hist_avg = data.get('data', {}).get('temperatures', {}).get('historical_avg')
            print(f"API Historical Avg: {hist_avg}")
            return hist_avg
        else:
            print(f"API Error: {response.status_code}")
    except Exception as e:
        print(f"Connection Error: {e}")
    return None

if __name__ == "__main__":
    now = datetime.datetime.now()
    month = now.month
    db_val = get_db_avg(month)
    print(f"Database direct calculation for month {month}: {db_val}")
    
    api_val = test_api()
    
    if api_val is not None and db_val is not None:
        if abs(api_val - db_val) < 0.001:
            print("✅ Verification Successful: API and DB values match!")
        else:
            print(f"❌ Verification Failed: API={api_val}, DB={db_val}")
    else:
        print("⚠️ Could not complete verification (API or DB error)")

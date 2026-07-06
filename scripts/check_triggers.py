import sqlite3
import os

db_path = os.path.abspath('weewx.sdb')
try:
    conn = sqlite3.connect(db_path)
    triggers = conn.execute("SELECT name FROM sqlite_master WHERE type='trigger';").fetchall()
    print(f"Triggers found: {len(triggers)}")
    for t in triggers:
        print(f" - {t[0]}")
    conn.close()
except Exception as e:
    print(f"Error: {e}")

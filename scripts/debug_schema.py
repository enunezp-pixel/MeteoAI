
import sqlite3
import os

db_path = "weewx.sdb"

if not os.path.exists(db_path):
    print(f"Error: {db_path} not found")
    exit(1)

try:
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    # List tables
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
    tables = cursor.fetchall()
    print("Tables:", [t[0] for t in tables])
    
    if ('archive',) in tables or ('archive',) in [t for t in tables]:
        print("\nColumns in 'archive':")
        cursor.execute("PRAGMA table_info(archive)")
        columns = cursor.fetchall()
        col_names = [c[1] for c in columns]
        print(col_names)
        
        # Check for barometer/pressure
        print(f"\n'barometer' in columns: {'barometer' in col_names}")
        print(f"'pressure' in columns: {'pressure' in col_names}")
        print(f"'dewpoint' in columns: {'dewpoint' in col_names}")
        print(f"'extraTemp1' in columns: {'extraTemp1' in col_names}")

    else:
        print("Table 'archive' not found!")
        
    conn.close()
except Exception as e:
    print(f"Error inspecting DB: {e}")

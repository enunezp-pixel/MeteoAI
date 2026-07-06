import sqlite3
import os
import sys
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))  # add project root to path
from config import Config
from meteo_service.database import AsyncDatabase

# Load configuration
config = Config()
# Resolve DB path relative to this script's directory
script_dir = os.path.abspath(os.path.dirname(__file__))
DB_PATH = os.path.abspath(os.path.join(script_dir, config.db_path))  # e.g., meteo.db
TABLE_NAME = config.db_table

# Sunshine threshold (W/m2)
SUN_THRESHOLD = 120.0


def backfill():
    if not os.path.exists(DB_PATH):
        print(f"Database not found at {DB_PATH}")
        sys.exit(1)

    # Ensure schema exists (creates table if missing)
    try:
        AsyncDatabase(config)  # will call ensure_schema internally
    except Exception as e:
        print(f"Schema ensure failed: {e}")
        sys.exit(1)

    print(f"Connecting to {DB_PATH}...")
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    try:
        # Ensure the horasSol column exists
        cursor.execute(f"PRAGMA table_info({TABLE_NAME})")
        cols = [info[1] for info in cursor.fetchall()]
        if 'horasSol' not in cols:
            print("Adding 'horasSol' column...")
            cursor.execute(f"ALTER TABLE {TABLE_NAME} ADD COLUMN horasSol REAL")

        # Update logic based on radiation threshold
        print("Running backfill update...")
        interval_hours = 5 / 60.0  # 0.08333333333
        sql = f"""
            UPDATE {TABLE_NAME}
            SET horasSol = CASE
                WHEN radiacion > {SUN_THRESHOLD} THEN {interval_hours}
                ELSE 0.0
            END
        """
        cursor.execute(sql)
        rows = cursor.rowcount
        print(f"Updated {rows} rows.")
        conn.commit()
        print("Backfill complete.")
    except Exception as e:
        print(f"Error: {e}")
        conn.rollback()
    finally:
        conn.close()


if __name__ == "__main__":
    backfill()

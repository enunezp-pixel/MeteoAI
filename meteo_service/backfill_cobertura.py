#!/usr/bin/env python3
import sqlite3
import math
import time
import logging
from datetime import datetime

# Configuration
DB_PATH = "/var/lib/meteo/meteo.db"
LATITUDE = 42.88
LONGITUDE = -8.54
BATCH_SIZE = 5000

logging.basicConfig(level=logging.INFO, format='%(asctime)s [%(levelname)s] %(message)s')
logger = logging.getLogger("backfill")

def calculate_cloud_coverage(radiation_wm2, timestamp, latitude=42.88, longitude=-8.54):
    try:
        if radiation_wm2 is None or radiation_wm2 < 5: return 0.0
        
        dt = datetime.fromtimestamp(timestamp)
        day_of_year = dt.timetuple().tm_yday
        hour = dt.hour + dt.minute / 60.0
        
        # Theoretical max solar radiation (Simplified)
        phi = math.radians(latitude)
        declination = 0.409 * math.sin(2 * math.pi * day_of_year / 365 - 1.39)
        ha = (hour - 12) * math.pi / 12
        elevation = math.asin(math.sin(phi) * math.sin(declination) + math.cos(phi) * math.cos(declination) * math.cos(ha))
        
        if elevation <= 0: return 100.0
        
        # Max theoretical radiation at surface (simplified)
        max_rad = 1367 * 0.75 * math.sin(elevation)
        if max_rad <= 0: return 100.0
        
        ratio = radiation_wm2 / max_rad
        if ratio >= 0.8: return 0.0
        if ratio <= 0.2: return 100.0
        
        coverage = 100.0 * (1.0 - (ratio - 0.2) / 0.6)
        return round(max(0.0, min(100.0, coverage)), 1)
    except Exception as e:
        return 0.0

def main():
    logger.info(f"Starting backfill on {DB_PATH}")
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    # Count affected rows
    cursor.execute("SELECT COUNT(*) FROM meteo WHERE cobertura IS NULL AND radiacion IS NOT NULL")
    total_to_process = cursor.fetchone()[0]
    logger.info(f"Total rows to process: {total_to_process}")

    if total_to_process == 0:
        logger.info("Nothing to process.")
        conn.close()
        return

    processed = 0
    while True:
        # Fetch a batch
        cursor.execute(
            "SELECT dateTime, radiacion FROM meteo WHERE cobertura IS NULL AND radiacion IS NOT NULL LIMIT ?", 
            (BATCH_SIZE,)
        )
        rows = cursor.fetchall()
        if not rows:
            break

        updates = []
        for row in rows:
            cov = calculate_cloud_coverage(row['radiacion'], row['dateTime'], LATITUDE, LONGITUDE)
            updates.append((cov, row['dateTime']))

        # Apply batch update
        cursor.executemany("UPDATE meteo SET cobertura = ? WHERE dateTime = ?", updates)
        conn.commit()
        
        processed += len(rows)
        logger.info(f"Processed {processed}/{total_to_process} ({processed/total_to_process*100:.2f}%)")

    conn.close()
    logger.info("Backfill complete.")

if __name__ == "__main__":
    main()

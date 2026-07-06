#!/usr/bin/env python3
"""
Script to create optimized indexes on weewx.sdb database
This will significantly improve query performance for historical data
"""
import sqlite3
import sys

DB_PATH = '/home/pi/weewx.sdb'

def create_indexes(db_path):
    """Create optimized indexes for common queries"""
    try:
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        
        print("Creating database indexes...")
        
        # Index for datetime-based queries (most common)
        print("  - Creating idx_datetime...")
        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_datetime 
            ON archive(dateTime DESC)
        """)
        
        # Composite index for temperature queries
        print("  - Creating idx_datetime_temp...")
        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_datetime_temp 
            ON archive(dateTime, outTemp)
        """)
        
        # Composite index for rain queries
        print("  - Creating idx_datetime_rain...")
        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_datetime_rain 
            ON archive(dateTime, rain)
        """)
        
        # Index for wind queries
        print("  - Creating idx_datetime_wind...")
        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_datetime_wind 
            ON archive(dateTime, windGust)
        """)
        
        conn.commit()
        
        # Analyze to update statistics
        print("  - Running ANALYZE...")
        cursor.execute("ANALYZE")
        conn.commit()
        
        # Show index info
        print("\nIndexes created successfully!")
        cursor.execute("SELECT name FROM sqlite_master WHERE type='index' AND tbl_name='archive'")
        indexes = cursor.fetchall()
        print(f"\nTotal indexes on 'archive' table: {len(indexes)}")
        for idx in indexes:
            print(f"  - {idx[0]}")
        
        conn.close()
        return True
        
    except Exception as e:
        print(f"Error creating indexes: {e}")
        return False

if __name__ == "__main__":
    db_path = sys.argv[1] if len(sys.argv) > 1 else DB_PATH
    print(f"Database: {db_path}\n")
    
    success = create_indexes(db_path)
    sys.exit(0 if success else 1)

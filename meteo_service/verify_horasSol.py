import sqlite3

DB_PATH = "/var/lib/meteo/meteo.db"
TABLE_NAME = "meteo"

conn = sqlite3.connect(DB_PATH)
cursor = conn.cursor()

# Check recent month (January 2026)
cursor.execute(f"""
    SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN horasSol > 0 THEN 1 ELSE 0 END) as with_sun,
        SUM(horasSol) as total_hours,
        AVG(radiacion) as avg_rad
    FROM {TABLE_NAME}
    WHERE dateTime >= strftime('%s', '2026-01-01')
      AND dateTime < strftime('%s', '2026-02-01')
""")
result = cursor.fetchone()
print(f"January 2026: {result[0]} records, {result[1]} with sun, {result[2]:.2f} total hours, avg radiation: {result[3]:.1f}")

# Check a sample of records
cursor.execute(f"""
    SELECT dateTime, radiacion, horasSol
    FROM {TABLE_NAME}
    WHERE dateTime >= strftime('%s', '2026-01-15')
      AND dateTime < strftime('%s', '2026-01-16')
    ORDER BY dateTime
    LIMIT 10
""")
print("\nSample records from Jan 15, 2026:")
for row in cursor.fetchall():
    print(f"  Time: {row[0]}, Radiation: {row[1]}, Hours: {row[2]}")

conn.close()

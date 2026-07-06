import sqlite3
conn = sqlite3.connect('weewx.sdb')
cursor = conn.cursor()
cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'archive_day_%'")
tables = cursor.fetchall()
for table in tables:
    if 'outTemp' in table[0] or 'tempExt' in table[0]:
        print(table[0])
conn.close()

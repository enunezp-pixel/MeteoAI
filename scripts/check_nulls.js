const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, '../weewx.sdb');
const db = new sqlite3.Database(dbPath, sqlite3.OPEN_READONLY, (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
        process.exit(1);
    }
});

const query = `
    SELECT dateTime, outTemp 
    FROM archive 
    WHERE outTemp IS NULL
    ORDER BY dateTime DESC
    LIMIT 20;
`;

const countQuery = `
    SELECT COUNT(*) as count
    FROM archive 
    WHERE outTemp IS NULL;
`;

db.serialize(() => {
    db.get(countQuery, (err, row) => {
        if (err) {
            console.error(err.message);
        } else {
            console.log(`Total records with NULL outTemp: ${row.count}`);
        }
    });

    db.all(query, (err, rows) => {
        if (err) {
            console.error(err.message);
        } else {
            console.log("Most recent 20 NULL records:");
            rows.forEach((row) => {
                const date = new Date(row.dateTime * 1000).toISOString();
                console.log(`${date} (${row.dateTime}) - outTemp: ${row.outTemp}`);
            });
        }
        db.close();
    });
});

const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

// Enable CORS for frontend access
app.use(cors());
app.use(express.json());

// Serve static files from the React app
app.use(express.static(path.join(__dirname, '../dist')));

// Database Connection
// Use DB_PATH environment variable if set, otherwise default to project root
const dbPath = process.env.DB_PATH || path.resolve(__dirname, '../weewx.sdb');
const db = new sqlite3.Database(dbPath, sqlite3.OPEN_READONLY, (err) => {
    if (err) {
        console.error('Error connecting to database:', err.message);
    } else {
        console.log('Connected to WeeWX SQLite database at:', dbPath);
    }
});

// Helper to get start/end timestamps for a month
const getMonthRange = (year, month) => {
    const start = new Date(Date.UTC(year, month - 1, 1)).getTime() / 1000;
    const end = new Date(Date.UTC(year, month, 1)).getTime() / 1000;
    return { start, end };
};

// API Endpoint: Get Archive Data for a Specific Month
app.get('/api/history/:year/:month', (req, res) => {
    const { year, month } = req.params;

    if (!year || !month) {
        return res.status(400).json({ error: 'Year and month are required' });
    }

    const { start, end } = getMonthRange(parseInt(year), parseInt(month));

    const query = `
        SELECT 
            dateTime,
            outTemp,
            outHumidity,
            barometer,
            windSpeed,
            windGust,
            windDir,
            rain,
            radiation
        FROM archive 
        WHERE dateTime >= ? AND dateTime < ?
        ORDER BY dateTime ASC
    `;

    db.all(query, [start, end], (err, rows) => {
        if (err) {
            console.error('Database error:', err.message);
            return res.status(500).json({ error: 'Database query failed' });
        }
        res.json(rows);
    });
});

// Health Check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', database: dbPath });
});

// The "catchall" handler: for any request that doesn't
// match one above, send back React's index.html file.
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../dist/index.html'));
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});

require('dotenv').config();

const express = require('express');
const connectDatabase = require('./config/db');

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

let databaseReady = false;
let databasePromise = null;

app.use(async (req, res, next) => {
    try {
        if (!databaseReady) {
            if (!databasePromise) {
                databasePromise = connectDatabase();
            }

            await databasePromise;
            databaseReady = true;
        }

        next();
    } catch (error) {
        console.error('Database initialization failed:', error.message);

        databasePromise = null;

        return res.status(500).json({
            error: 'Database initialization failed',
            hint: 'Set env var POSTGRES_URL (production) atau DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASS (development) di Vercel.'
        });
    }
});

app.use("/api", require("./routes/api"));

// Di Vercel koneksi dilakukan lazily oleh middleware di atas, bukan saat module load.
if (require.main === module && !process.env.VERCEL) {
    databasePromise = connectDatabase();
    databasePromise
        .then(() => {
            databaseReady = true;
            app.listen(port, () => {
                console.log(`Server is running on http://localhost:${port}`);
            });
        })
        .catch((error) => {
            console.error('Database initialization failed:', error.message);
            process.exitCode = 1;
        });
}

module.exports = app;
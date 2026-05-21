const app = require('./app');
const db = require('./config/db');
require('dotenv').config();

const PORT = process.env.PORT || 5000;

// Test DB Connection on startup
const startServer = async () => {
    try {
        console.log('Testing database connection...');
        await db.query('SELECT NOW()');
        console.log('PostgreSQL database is online and reachable.');

        // Start listening
        app.listen(PORT, () => {
            console.log(`==================================================`);
            console.log(`  Team Report Management Server running on port ${PORT}`);
            console.log(`  Environment: ${process.env.NODE_ENV || 'development'}`);
            console.log(`  Healthcheck: http://localhost:${PORT}/health`);
            console.log(`==================================================`);
        });
    } catch (err) {
        console.error('Fatal: Failed to connect to database on startup.', err.message);
        console.error('Server is shutting down...');
        process.exit(1);
    }
};

// Graceful shutdown handling
process.on('SIGTERM', () => {
    console.log('SIGTERM signal received. Closing HTTP server and DB connections...');
    db.pool.end(() => {
        console.log('Database pool closed. Exiting.');
        process.exit(0);
    });
});

process.on('SIGINT', () => {
    console.log('SIGINT signal received. Closing HTTP server and DB connections...');
    db.pool.end(() => {
        console.log('Database pool closed. Exiting.');
        process.exit(0);
    });
});

startServer();

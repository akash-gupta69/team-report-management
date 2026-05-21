const express = require('express');
const cors = require('cors');
require('dotenv').config();

// Import routers
const employeeRoutes = require('./routes/employeeRoutes');
const teamRoutes = require('./routes/teamRoutes');
const mappingRoutes = require('./routes/mappingRoutes');
const reportRoutes = require('./routes/reportRoutes');

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health Check API
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'UP',
        timestamp: new Date(),
        message: 'Team Report Management System API is running'
    });
});

// Root route welcome message
app.get('/', (req, res) => {
    res.status(200).json({
        message: 'Welcome to the Team Report Management System API',
        documentation: '/docs'
    });
});

// Mount Routes
app.use('/employees', employeeRoutes);
app.use('/teams', teamRoutes);
app.use('/', mappingRoutes); // mounts mapping routes (/teams/:teamId/employees/:employeeId, etc.)
app.use('/', reportRoutes);  // mounts report routes (/upload-report, /reports, etc.)

// Catch-all 404 route
app.use((req, res, next) => {
    res.status(404).json({
        error: 'Not Found',
        message: `The requested path ${req.originalUrl} does not exist.`
    });
});

// Global Error Handling Middleware
app.use((err, req, res, next) => {
    console.error('Global Error Handler:', err);

    // Default error status and message
    let statusCode = err.status || 500;
    let message = err.message || 'Internal Server Error';

    // Handle database connection or reference errors specifically if needed
    if (err.code === '23505') { // Postgres UNIQUE_VIOLATION
        statusCode = 409;
        message = 'Database Conflict: Resource already exists.';
    } else if (err.code === '23503') { // Postgres FOREIGN_KEY_VIOLATION
        statusCode = 400;
        message = 'Database Violation: Referenced resource does not exist.';
    }

    res.status(statusCode).json({
        error: err.name || 'ApplicationError',
        message: message,
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
});

module.exports = app;

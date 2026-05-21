const db = require('../config/db');

/**
 * Creates a new employee.
 * POST /employees
 */
const createEmployee = async (req, res, next) => {
    try {
        const { name, email } = req.body;

        // Basic validation
        if (!name || !email) {
            return res.status(400).json({ error: 'Name and email are required fields.' });
        }

        // Email format validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ error: 'Invalid email format.' });
        }

        // Check if email already exists
        const checkQuery = 'SELECT id FROM employees WHERE email = $1';
        const checkRes = await db.query(checkQuery, [email]);
        if (checkRes.rows.length > 0) {
            return res.status(409).json({ error: 'Employee with this email already exists.' });
        }

        // Insert employee
        const insertQuery = `
            INSERT INTO employees (name, email)
            VALUES ($1, $2)
            RETURNING id, name, email;
        `;
        const { rows } = await db.query(insertQuery, [name, email]);

        return res.status(201).json({
            message: 'Employee created successfully.',
            employee: rows[0],
        });
    } catch (error) {
        console.error('Error in createEmployee:', error);
        next(error);
    }
};

/**
 * Retrieves all employees.
 * GET /employees
 */
const getEmployees = async (req, res, next) => {
    try {
        const queryText = 'SELECT id, name, email FROM employees ORDER BY id ASC';
        const { rows } = await db.query(queryText);
        
        return res.status(200).json({
            count: rows.length,
            employees: rows,
        });
    } catch (error) {
        console.error('Error in getEmployees:', error);
        next(error);
    }
};

module.exports = {
    createEmployee,
    getEmployees,
};

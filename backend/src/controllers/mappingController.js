const db = require('../config/db');

/**
 * Maps an employee to a team.
 * POST /teams/:teamId/employees/:employeeId
 */
const mapEmployeeToTeam = async (req, res, next) => {
    try {
        const teamId = parseInt(req.params.teamId, 10);
        const employeeId = parseInt(req.params.employeeId, 10);

        if (isNaN(teamId) || isNaN(employeeId)) {
            return res.status(400).json({ error: 'teamId and employeeId must be valid integers.' });
        }

        // Verify employee exists
        const empCheck = await db.query('SELECT id FROM employees WHERE id = $1', [employeeId]);
        if (empCheck.rows.length === 0) {
            return res.status(404).json({ error: `Employee with ID ${employeeId} not found.` });
        }

        // Verify team exists
        const teamCheck = await db.query('SELECT id FROM teams WHERE id = $1', [teamId]);
        if (teamCheck.rows.length === 0) {
            return res.status(404).json({ error: `Team with ID ${teamId} not found.` });
        }

        // Check if mapping already exists
        const mappingCheck = await db.query(
            'SELECT employee_id, team_id FROM employee_teams WHERE employee_id = $1 AND team_id = $2',
            [employeeId, teamId]
        );
        if (mappingCheck.rows.length > 0) {
            return res.status(409).json({ error: 'Employee is already mapped to this team.' });
        }

        // Insert mapping
        const insertQuery = `
            INSERT INTO employee_teams (employee_id, team_id)
            VALUES ($1, $2)
            RETURNING employee_id, team_id, assigned_at;
        `;
        const { rows } = await db.query(insertQuery, [employeeId, teamId]);

        return res.status(201).json({
            message: 'Employee mapped to team successfully.',
            mapping: rows[0],
        });
    } catch (error) {
        console.error('Error in mapEmployeeToTeam:', error);
        next(error);
    }
};

/**
 * Gets all employees assigned to a specific team (JOIN query).
 * GET /teams/:teamId/employees
 */
const getEmployeesByTeam = async (req, res, next) => {
    try {
        const teamId = parseInt(req.params.teamId, 10);
        if (isNaN(teamId)) {
            return res.status(400).json({ error: 'teamId must be a valid integer.' });
        }

        // Verify team exists
        const teamCheck = await db.query('SELECT team_name FROM teams WHERE id = $1', [teamId]);
        if (teamCheck.rows.length === 0) {
            return res.status(404).json({ error: `Team with ID ${teamId} not found.` });
        }

        const queryText = `
            SELECT 
                e.id AS employee_id,
                e.name AS employee_name,
                e.email AS employee_email,
                et.assigned_at
            FROM employees e
            INNER JOIN employee_teams et ON e.id = et.employee_id
            WHERE et.team_id = $1
            ORDER BY e.name ASC;
        `;
        const { rows } = await db.query(queryText, [teamId]);

        return res.status(200).json({
            team_id: teamId,
            team_name: teamCheck.rows[0].team_name,
            count: rows.length,
            employees: rows,
        });
    } catch (error) {
        console.error('Error in getEmployeesByTeam:', error);
        next(error);
    }
};

/**
 * Gets all teams assigned to a specific employee (JOIN query).
 * GET /employees/:employeeId/teams
 */
const getTeamsByEmployee = async (req, res, next) => {
    try {
        const employeeId = parseInt(req.params.employeeId, 10);
        if (isNaN(employeeId)) {
            return res.status(400).json({ error: 'employeeId must be a valid integer.' });
        }

        // Verify employee exists
        const empCheck = await db.query('SELECT name, email FROM employees WHERE id = $1', [employeeId]);
        if (empCheck.rows.length === 0) {
            return res.status(404).json({ error: `Employee with ID ${employeeId} not found.` });
        }

        const queryText = `
            SELECT 
                t.id AS team_id,
                t.team_name,
                et.assigned_at
            FROM teams t
            INNER JOIN employee_teams et ON t.id = et.team_id
            WHERE et.employee_id = $1
            ORDER BY t.team_name ASC;
        `;
        const { rows } = await db.query(queryText, [employeeId]);

        return res.status(200).json({
            employee_id: employeeId,
            employee_name: empCheck.rows[0].name,
            employee_email: empCheck.rows[0].email,
            count: rows.length,
            teams: rows,
        });
    } catch (error) {
        console.error('Error in getTeamsByEmployee:', error);
        next(error);
    }
};

module.exports = {
    mapEmployeeToTeam,
    getEmployeesByTeam,
    getTeamsByEmployee,
};

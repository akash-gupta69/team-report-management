const db = require('../config/db');

/**
 * Creates a new team.
 * POST /teams
 */
const createTeam = async (req, res, next) => {
    try {
        const { team_name } = req.body;

        // Validation
        if (!team_name || typeof team_name !== 'string' || team_name.trim() === '') {
            return res.status(400).json({ error: 'team_name is required and must be a non-empty string.' });
        }

        // Insert team
        const insertQuery = `
            INSERT INTO teams (team_name)
            VALUES ($1)
            RETURNING id, team_name;
        `;
        const { rows } = await db.query(insertQuery, [team_name.trim()]);

        return res.status(201).json({
            message: 'Team created successfully.',
            team: rows[0],
        });
    } catch (error) {
        console.error('Error in createTeam:', error);
        next(error);
    }
};

/**
 * Retrieves all teams.
 * GET /teams
 */
const getTeams = async (req, res, next) => {
    try {
        const queryText = 'SELECT id, team_name FROM teams ORDER BY id ASC';
        const { rows } = await db.query(queryText);

        return res.status(200).json({
            count: rows.length,
            teams: rows,
        });
    } catch (error) {
        console.error('Error in getTeams:', error);
        next(error);
    }
};

module.exports = {
    createTeam,
    getTeams,
};

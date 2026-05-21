const db = require('../config/db');
const reportService = require('../services/reportService');

/**
 * Handles report upload and metadata persistence.
 * POST /upload-report
 */
const uploadReport = async (req, res, next) => {
    try {
        const { team_id, uploaded_by } = req.body;
        const file = req.file;

        // Validation: file must be present
        if (!file) {
            return res.status(400).json({ error: 'No file uploaded. Please upload a file under the field name "file" or "report".' });
        }

        // Validation: team_id and uploaded_by must be present and valid
        const teamId = parseInt(team_id, 10);
        const uploadedById = parseInt(uploaded_by, 10);

        if (isNaN(teamId) || isNaN(uploadedById)) {
            return res.status(400).json({ error: 'team_id and uploaded_by must be valid integers.' });
        }

        // Verify employee exists
        const empCheck = await db.query('SELECT id FROM employees WHERE id = $1', [uploadedById]);
        if (empCheck.rows.length === 0) {
            return res.status(404).json({ error: `Employee with ID ${uploadedById} not found.` });
        }

        // Verify team exists
        const teamCheck = await db.query('SELECT id FROM teams WHERE id = $1', [teamId]);
        if (teamCheck.rows.length === 0) {
            return res.status(404).json({ error: `Team with ID ${teamId} not found.` });
        }

        // Optional check: verify if the employee is mapped to the team
        const mappingCheck = await db.query(
            'SELECT employee_id FROM employee_teams WHERE employee_id = $1 AND team_id = $2',
            [uploadedById, teamId]
        );
        if (mappingCheck.rows.length === 0) {
            return res.status(403).json({ error: 'Employee is not assigned to this team.' });
        }

        // Orchestrate S3 upload and DB insertion via reportService
        const report = await reportService.uploadAndSaveReport(file, teamId, uploadedById);

        return res.status(201).json({
            message: 'Report uploaded and saved successfully.',
            report: report,
        });
    } catch (error) {
        console.error('Error in uploadReport:', error);
        next(error);
    }
};

/**
 * Retrieves all reports with details of teams and uploading employees.
 * GET /reports
 */
const getReports = async (req, res, next) => {
    try {
        const reports = await reportService.getAllReports();

        return res.status(200).json({
            count: reports.length,
            reports: reports,
        });
    } catch (error) {
        console.error('Error in getReports:', error);
        next(error);
    }
};

/**
 * Retrieves all reports for a specific team.
 * GET /teams/:teamId/reports
 */
const getReportsByTeam = async (req, res, next) => {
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

        const reports = await reportService.getReportsByTeam(teamId);

        return res.status(200).json({
            team_id: teamId,
            team_name: teamCheck.rows[0].team_name,
            count: reports.length,
            reports: reports,
        });
    } catch (error) {
        console.error('Error in getReportsByTeam:', error);
        next(error);
    }
};

module.exports = {
    uploadReport,
    getReports,
    getReportsByTeam,
};

const db = require('../config/db');
const s3Service = require('./s3Service');

/**
 * Handles uploading a report to S3 and storing its metadata in PostgreSQL.
 * @param {Object} file - The file object from multer memoryStorage.
 * @param {number} teamId - The team ID the report is uploaded for.
 * @param {number} uploadedBy - The employee ID who is uploading the report.
 * @returns {Promise<Object>} - The newly created report record from the database.
 */
const uploadAndSaveReport = async (file, teamId, uploadedBy) => {
    // 1. Upload file buffer to S3
    const s3Result = await s3Service.uploadToS3(file.buffer, file.originalname, file.mimetype, teamId);

    // 2. Insert metadata into PostgreSQL database
    const queryText = `
        INSERT INTO reports (team_id, uploaded_by, file_name, s3_key, status, uploaded_at)
        VALUES ($1, $2, $3, $4, $5, NOW())
        RETURNING id, team_id, uploaded_by, file_name, s3_key, status, uploaded_at;
    `;
    const params = [
        teamId,
        uploadedBy,
        file.originalname,
        s3Result.key,
        'pending'
    ];

    const { rows } = await db.query(queryText, params);
    return rows[0];
};

/**
 * Retrieves all reports with details of teams and uploading employees using JOIN.
 * @returns {Promise<Array>}
 */
const getAllReports = async () => {
    const queryText = `
        SELECT 
            r.id AS report_id,
            r.file_name,
            r.s3_key,
            r.status,
            r.uploaded_at,
            r.processed_at,
            t.id AS team_id,
            t.team_name,
            e.id AS uploader_id,
            e.name AS uploader_name,
            e.email AS uploader_email
        FROM reports r
        LEFT JOIN teams t ON r.team_id = t.id
        LEFT JOIN employees e ON r.uploaded_by = e.id
        ORDER BY r.uploaded_at DESC;
    `;
    const { rows } = await db.query(queryText);
    return rows;
};

/**
 * Retrieves all reports uploaded for a specific team using JOIN.
 * @param {number} teamId
 * @returns {Promise<Array>}
 */
const getReportsByTeam = async (teamId) => {
    const queryText = `
        SELECT 
            r.id AS report_id,
            r.file_name,
            r.s3_key,
            r.status,
            r.uploaded_at,
            r.processed_at,
            e.id AS uploader_id,
            e.name AS uploader_name,
            e.email AS uploader_email
        FROM reports r
        LEFT JOIN employees e ON r.uploaded_by = e.id
        WHERE r.team_id = $1
        ORDER BY r.uploaded_at DESC;
    `;
    const { rows } = await db.query(queryText, [teamId]);
    return rows;
};

module.exports = {
    uploadAndSaveReport,
    getAllReports,
    getReportsByTeam,
};

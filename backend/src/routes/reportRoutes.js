const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const upload = require('../middleware/uploadMiddleware');

// Define Report routes
// POST /upload-report - handles upload using multer (expecting field name "file" or "report")
router.post('/upload-report', upload.single('file'), reportController.uploadReport);

// GET /reports - gets all reports
router.get('/reports', reportController.getReports);

// GET /teams/:teamId/reports - gets reports by team id
router.get('/teams/:teamId/reports', reportController.getReportsByTeam);

module.exports = router;

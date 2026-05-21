const express = require('express');
const router = express.Router();
const mappingController = require('../controllers/mappingController');

// Define Employee-Team Mapping routes
router.post('/teams/:teamId/employees/:employeeId', mappingController.mapEmployeeToTeam);
router.get('/teams/:teamId/employees', mappingController.getEmployeesByTeam);
router.get('/employees/:employeeId/teams', mappingController.getTeamsByEmployee);

module.exports = router;

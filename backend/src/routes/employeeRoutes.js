const express = require('express');
const router = express.Router();
const employeeController = require('../controllers/employeeController');

// Define Employee routes
router.post('/', employeeController.createEmployee);
router.get('/', employeeController.getEmployees);

module.exports = router;

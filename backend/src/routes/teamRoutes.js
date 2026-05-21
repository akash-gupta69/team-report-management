const express = require('express');
const router = express.Router();
const teamController = require('../controllers/teamController');

// Define Team routes
router.post('/', teamController.createTeam);
router.get('/', teamController.getTeams);

module.exports = router;

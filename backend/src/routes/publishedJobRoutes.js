const express = require('express');
const jobController = require('../controllers/jobController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', authenticateToken, authorizeRoles('student', 'admin'), jobController.getPublishedJobs);

module.exports = router;

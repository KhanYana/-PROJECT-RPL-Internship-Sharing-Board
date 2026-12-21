const express = require('express');
const jobController = require('../controllers/jobController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateToken, authorizeRoles('company'));
router.get('/mine', jobController.getMyJobs);
router.post('/', jobController.createJob);

module.exports = router;

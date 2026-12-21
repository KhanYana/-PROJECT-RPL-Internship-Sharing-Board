const express = require('express');
const jobController = require('../controllers/jobController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateToken, authorizeRoles('admin'));
router.get('/pending', jobController.getAdminPendingJobs);
router.get('/approved', jobController.getAdminApprovedJobs);
router.get('/decided', jobController.getAdminDecidedJobs);
router.get('/closed', jobController.getAdminClosedJobs);
router.post('/public', jobController.createPublicJob);
router.delete('/public/:jobId', jobController.deleteAdminPendingPublicJob);
router.post('/:jobId/verification', jobController.verifyJob);
router.post('/:jobId/verification/cancel', jobController.cancelJobDecision);
router.post('/:jobId/publish', jobController.publishApprovedJob);
router.post('/:jobId/publish-public', jobController.publishAdminPendingJob);

module.exports = router;

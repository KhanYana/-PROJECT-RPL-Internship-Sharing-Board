const express = require('express');
const bookmarkController = require('../controllers/bookmarkController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateToken, authorizeRoles('student'));
router.get('/', bookmarkController.getBookmarks);
router.post('/:jobId', bookmarkController.saveBookmark);
router.delete('/:jobId', bookmarkController.deleteBookmark);

module.exports = router;

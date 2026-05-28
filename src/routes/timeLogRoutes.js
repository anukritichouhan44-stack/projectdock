const express = require('express');
const router = express.Router({ mergeParams: true }); // Allows accessing params from parent routers if needed
const timeLogController = require('../controllers/timeLogController');
const { verifyToken } = require('../middleware/authMiddleware');

// Protect all routes with authentication middleware
router.use(verifyToken);

// Routes for /api/issues/:issueId/time-logs
router.post('/:issueId/time-logs', timeLogController.addTimeLog);
router.get('/:issueId/time-logs', timeLogController.getIssueTimeLogs);

module.exports = router;
const express = require('express');
const router = express.Router({ mergeParams: true }); 
const timeLogController = require('../controllers/timeLogController');
const { verifyToken } = require('../middleware/authMiddleware');

// Protect all routes with authentication middleware
router.use(verifyToken);

// The base path is now /api/time-logs (set in server.js)

// POST: /api/time-logs/:issueId
router.post('/:issueId', timeLogController.addTimeLog);

// GET: /api/time-logs/:issueId
router.get('/:issueId', timeLogController.getIssueTimeLogs);

module.exports = router;
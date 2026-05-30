const express = require('express');
// mergeParams: true allows this router to read :projectId from the parent router (projectRoutes)
const router = express.Router({ mergeParams: true }); 
const issueController = require('../controllers/issueController');
const { verifyToken, isProjectMember } = require('../middleware/authMiddleware');

// All issue routes require authentication
router.use(verifyToken);

// --- Routes attached to a specific Project ---
// (These will be mounted at /api/projects/:projectId/issues)
router.post('/', isProjectMember, issueController.createIssue);

// THE FIX: Removed isProjectMember from this GET route so anyone can view issues
router.get('/', issueController.getProjectIssues);

// --- Standalone Issue Routes ---
// (These will be mounted at /api/issues/:id)
// We don't use isProjectMember here because the controller manually checks access via the Issue ID
router.put('/:id', issueController.updateIssue);
router.delete('/:id', issueController.deleteIssue);

module.exports = router;
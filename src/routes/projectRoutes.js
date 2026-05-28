const express = require('express');
const router = express.Router();
const projectController = require('../controllers/projectController');
const { verifyToken, isProjectMember } = require('../middleware/authMiddleware');

// All project routes require the user to be logged in
router.use(verifyToken);

// Create a new project
router.post('/', projectController.createProject);

// Get all projects for the logged-in user
router.get('/', projectController.getUserProjects);

// Add a member to a project
// Notice we chain BOTH middlewares: they must be logged in AND an existing member to add someone else
router.post('/:projectId/members', isProjectMember, projectController.addMemberToProject);

module.exports = router;
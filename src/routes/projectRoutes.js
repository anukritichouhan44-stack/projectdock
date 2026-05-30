const db = require('../config/db');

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


router.delete('/:projectId/members/:userId', isProjectMember, projectController.removeMemberFromProject);


// Import issueRoutes

const issueRoutes = require('./issueRoutes');



// Forward requests for project-specific issues to the issueRoutes router

router.use('/:projectId/issues', issueRoutes);





// GET: Fetch all members for a specific project

router.get('/:id/members', async (req, res) => {

    try {

        const [members] = await db.execute(`

            SELECT u.id, u.username, u.email, pm.role

            FROM Project_Members pm

            JOIN Users u ON pm.user_id = u.id

            WHERE pm.project_id = ?

        `, [req.params.id]);

       

        res.status(200).json({ members });

    } catch (error) {

        // This console.error is critical so you can see if it crashes in the terminal

        console.error('CRASH IN MEMBERS ROUTE:', error);

        res.status(500).json({ message: 'Error fetching members' });

    }

});



module.exports = router; 



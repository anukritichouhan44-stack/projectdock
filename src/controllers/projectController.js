const db = require('../config/db');

// @route   POST /api/projects
// @desc    Create a new project and add creator as a member
exports.createProject = async (req, res) => {
    // Get a dedicated connection from the pool to handle the transaction
    const connection = await db.getConnection();
    
    try {
        const { name, description, due_date } = req.body;
        const userId = req.user.id; // Attached by verifyToken middleware

        // 1. Start the transaction
        await connection.beginTransaction();

        // 2. Insert the new project
        const [projectResult] = await connection.execute(
            'INSERT INTO Projects (name, description, due_date) VALUES (?, ?, ?)',
            [name, description || null, due_date || null]
        );
        const projectId = projectResult.insertId;

        // 3. Immediately add the creator to Project_Members
       await connection.execute(
    'INSERT INTO project_members (user_id, project_id, role) VALUES (?, ?, ?)',
    [userId, projectId, 'Admin']
);

        // 4. Commit the transaction if both succeeded
        await connection.commit();

        res.status(201).json({ 
            message: 'Project created successfully', 
            project: { id: projectId, name, description } 
        });

    } catch (error) {
        // If anything fails, rollback all changes
        await connection.rollback();
        console.error('Error creating project:', error);
        res.status(500).json({ message: 'Server error while creating project' });
    } finally {
        // Always release the connection back to the pool
        connection.release();
    }
};

// @route   GET /api/projects
// @desc    Fetch all projects in the system
exports.getUserProjects = async (req, res) => {
    try {
        // Fetch all projects ordered by creation date
        const query = `
            SELECT p.id, p.name, p.description, p.created_on, p.due_date 
            FROM Projects p
            ORDER BY p.created_on DESC
        `;
        
        const [projects] = await db.execute(query);
        
        res.status(200).json({ projects });

    } catch (error) {
        console.error('Error fetching projects:', error);
        res.status(500).json({ message: 'Server error while fetching projects' });
    }
};

// @route   POST /api/projects/:projectId/members
// @desc    Add a new user to an existing project
// @route   POST /api/projects/:projectId/members
// @desc    Add a new user to an existing project
exports.addMemberToProject = async (req, res) => {
    try {
        const { projectId } = req.params;
        const { email } = req.body; // We use email to find the user to add
        const requesterId = req.user.id; // The user making the API request

        // 1. SECURITY FIX: Check if the requester is actually a member of this project
        const [requesterCheck] = await db.execute(
            'SELECT * FROM Project_Members WHERE user_id = ? AND project_id = ?',
            [requesterId, projectId]
        );
        
        if (requesterCheck.length === 0) {
            return res.status(403).json({ 
                message: 'Forbidden: You do not have permission to add members to this project' 
            });
        }

        // 2. Find the user by email
        const [users] = await db.execute('SELECT id FROM Users WHERE email = ?', [email]);
        if (users.length === 0) {
            return res.status(404).json({ message: 'User with this email not found' });
        }
        const userToAddId = users[0].id;

        // 3. Check if they are already a member
        const [existingMembers] = await db.execute(
            'SELECT * FROM Project_Members WHERE user_id = ? AND project_id = ?',
            [userToAddId, projectId]
        );
        if (existingMembers.length > 0) {
            return res.status(400).json({ message: 'User is already a member of this project' });
        }

        // 4. Add them to the project
        await db.execute(
            'INSERT INTO Project_Members (user_id, project_id) VALUES (?, ?)',
            [userToAddId, projectId]
        );

        res.status(200).json({ message: 'User added to project successfully' });

    } catch (error) {
        console.error('Error adding member:', error);
        res.status(500).json({ message: 'Server error while adding member' });
    }
};
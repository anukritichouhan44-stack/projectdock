const jwt = require('jsonwebtoken');
const db = require('../config/db');

// 1. Authentication Middleware: Verify the JWT
const verifyToken = (req, res, next) => {
    // Standard format is "Bearer <token>"
    const authHeader = req.header('Authorization');
    const token = authHeader && authHeader.split(' ')[1]; 

    if (!token) {
        return res.status(401).json({ message: 'Access denied. No token provided.' });
    }

    try {
        // Verify token against the secret key in .env
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // Attach the decoded payload (user id and username) to the request object
        req.user = decoded; 
        
        next(); // Move to the next middleware or controller
    } catch (error) {
        res.status(401).json({ message: 'Invalid or expired token.' });
    }
};

// 2. Authorization Middleware: Check Project_Members table

// ... (keep your existing verifyToken function up here) ...

const isProjectMember = async (req, res, next) => {
    try {
        const userId = req.user.id;
        
        // Routes sometimes use /:projectId and sometimes /:id. This safely catches both.
        const projectId = req.params.projectId || req.params.id;

        if (!projectId) {
            return res.status(400).json({ message: 'Project ID is required' });
        }

        // We specifically SELECT the role column now
        const [members] = await db.execute(
            'SELECT role FROM project_members WHERE user_id = ? AND project_id = ?',
            [userId, projectId]
        );

        if (members.length === 0) {
            return res.status(403).json({ message: 'Access denied: You are not a member of this project workspace.' });
        }

        // THE UPGRADE: Attach the user's specific role to the request object
        req.userRole = members[0].role;
        
        next();
    } catch (error) {
        console.error('Middleware error checking project membership:', error);
        res.status(500).json({ message: 'Server error verifying project membership' });
    }
};



module.exports = { 
    verifyToken, 
    isProjectMember 
};
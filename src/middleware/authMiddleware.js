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
const isProjectMember = async (req, res, next) => {
    try {
        // The project ID might come from the URL (e.g., /api/projects/5/issues) 
        // or the JSON body (e.g., creating an issue with project_id: 5)
        const projectId = req.params.projectId || req.body.project_id;
        const userId = req.user.id; // This was attached by the verifyToken middleware

        if (!projectId) {
            return res.status(400).json({ message: 'Project ID is required to verify permissions.' });
        }

        // Query the junction table to see if a row exists for this user + project combo
        const [members] = await db.execute(
            'SELECT * FROM Project_Members WHERE user_id = ? AND project_id = ?',
            [userId, projectId]
        );

        if (members.length === 0) {
            return res.status(403).json({ 
                message: 'Forbidden. You are not authorized to interact with this project.' 
            });
        }

        next(); // User is a verified member, proceed to the controller
    } catch (error) {
        console.error('Authorization check error:', error);
        res.status(500).json({ message: 'Server error during authorization check.' });
    }
};

module.exports = { 
    verifyToken, 
    isProjectMember 
};
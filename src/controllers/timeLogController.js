const db = require('../config/db');

// Helper function to verify if user has access to the issue's project
const verifyIssueAccess = async (issueId, userId) => {
    const [issues] = await db.execute('SELECT project_id FROM Issues WHERE id = ?', [issueId]);
    
    if (issues.length === 0) return { error: 'Issue not found', status: 404 };
    
    const projectId = issues[0].project_id;
    
    const [members] = await db.execute(
        'SELECT * FROM Project_Members WHERE user_id = ? AND project_id = ?',
        [userId, projectId]
    );
    
    if (members.length === 0) return { error: 'Forbidden. You are not a member of this project.', status: 403 };
    
    return { success: true };
};

// @route   POST /api/issues/:issueId/time-logs
// @desc    Add a time log to a specific issue
exports.addTimeLog = async (req, res) => {
    try {
        const { issueId } = req.params;
        const { hours, comments } = req.body;
        const userId = req.user.id;

        // 1. Verify access
        const access = await verifyIssueAccess(issueId, userId);
        if (access.error) return res.status(access.status).json({ message: access.error });

        // 2. Insert Time Log
        const [result] = await db.execute(
            'INSERT INTO Time_Logs (issue_id, user_id, hours, comments) VALUES (?, ?, ?, ?)',
            [issueId, userId, hours, comments || null]
        );

        res.status(201).json({ 
            message: 'Time log added successfully',
            timeLogId: result.insertId
        });

    } catch (error) {
        console.error('Error adding time log:', error);
        res.status(500).json({ message: 'Server error while adding time log' });
    }
};

// @route   GET /api/issues/:issueId/time-logs
// @desc    Get all time logs for a specific issue
exports.getIssueTimeLogs = async (req, res) => {
    try {
        const { issueId } = req.params;
        const userId = req.user.id;

        // 1. Verify access
        const access = await verifyIssueAccess(issueId, userId);
        if (access.error) return res.status(access.status).json({ message: access.error });

        // 2. Fetch Time Logs (Joined with Users table to get the username)
        const query = `
            SELECT tl.id, tl.hours, tl.comments, tl.created_on, u.username 
            FROM Time_Logs tl
            JOIN Users u ON tl.user_id = u.id
            WHERE tl.issue_id = ?
            ORDER BY tl.created_on DESC
        `;
        
        const [timeLogs] = await db.execute(query, [issueId]);

        res.status(200).json({ timeLogs });

    } catch (error) {
        console.error('Error fetching time logs:', error);
        res.status(500).json({ message: 'Server error while fetching time logs' });
    }
};
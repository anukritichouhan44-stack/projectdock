const db = require('../config/db');

// --- Helper Functions ---
const validateIssueFields = (priority, dueDate, estimatedTime) => {
  const validPriorities = ['Low', 'Normal', 'High', 'Urgent'];
  if (priority && !validPriorities.includes(priority)) return 'Invalid priority. Must be Low, Normal, High, or Urgent.';
  if (dueDate && isNaN(Date.parse(dueDate))) return 'Invalid due date format. Use YYYY-MM-DD.';
  if (estimatedTime && (isNaN(estimatedTime) || estimatedTime < 0)) return 'Estimated time must be a positive number.';
  return null;
};

const verifyIssueAccess = async (issueId, userId) => {
  const [issues] = await db.execute('SELECT project_id FROM Issues WHERE id = ?', [issueId]);
  if (issues.length === 0) return { error: 'Issue not found', status: 404 };
  const projectId = issues[0].project_id;
  const [members] = await db.execute('SELECT * FROM Project_Members WHERE user_id = ? AND project_id = ?', [userId, projectId]);
  if (members.length === 0) return { error: 'Forbidden. Not a project member.', status: 403 };
  return { success: true, projectId };
};

// --- CRUD Operations ---

// @desc    Create a new issue for a project

// @route   POST /api/projects/:projectId/issues
exports.createIssue = async (req, res) => {
    try {
        // ENFORCE RBAC: Viewers cannot create issues
        if (req.userRole === 'Viewer') {
            return res.status(403).json({ message: 'Access denied: Viewers cannot create issues.' });
        }

        const { projectId } = req.params;
        const userId = req.user.id;
        const { 
            subject, description, status_id, tracker_id, priority, 
            parent_task_id, estimated_time, due_date, assignee_id 
        } = req.body;

        const validParentId = parent_task_id ? parent_task_id : null;
        const validAssigneeId = assignee_id ? assignee_id : null;
        const validEstTime = estimated_time ? estimated_time : null;
        const validDueDate = due_date ? due_date : null;

        const [result] = await db.execute(
            `INSERT INTO issues 
            (project_id, creator_id, subject, description, status_id, tracker_id, priority, parent_task_id, estimated_time, due_date, assignee_id) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [projectId, userId, subject, description || null, status_id, tracker_id, priority || 'Normal', validParentId, validEstTime, validDueDate, validAssigneeId]
        );

        res.status(201).json({ message: 'Issue created successfully', issueId: result.insertId });
    } catch (error) {
        console.error('Error creating issue:', error);
        res.status(500).json({ message: 'Server error while creating issue' });
    }
};


exports.getProjectIssues = async (req, res) => {
  try {
    const { projectId } = req.params;

    const query = `
      SELECT 
          i.*, 
          s.name AS status, t.name AS tracker, u.username AS creator,
          COALESCE(SUM(tl.hours), 0) AS total_logged_hours
      FROM Issues i
      JOIN Statuses s ON i.status_id = s.id
      JOIN Trackers t ON i.tracker_id = t.id
      JOIN Users u ON i.creator_id = u.id
      LEFT JOIN time_logs tl ON i.id = tl.issue_id
      WHERE i.project_id = ?
      GROUP BY i.id, s.name, t.name, u.username
      ORDER BY i.created_on DESC
    `;
    
    const [issues] = await db.execute(query, [projectId]);
    res.status(200).json({ issues });
  } catch (error) {
    console.error('Error fetching issues:', error);
    res.status(500).json({ message: 'Server error while fetching issues' });
  }
};


// @route   PUT /api/issues/:id
exports.updateIssue = async (req, res) => {
    try {
        const issueId = req.params.id;
        const userId = req.user.id;

        // 1. Find out which project this issue belongs to
        const [issues] = await db.execute('SELECT project_id FROM issues WHERE id = ?', [issueId]);
        if (issues.length === 0) return res.status(404).json({ message: 'Issue not found' });
        const projectId = issues[0].project_id;

        // 2. Check the user's role in that specific project
        const [members] = await db.execute('SELECT role FROM project_members WHERE user_id = ? AND project_id = ?', [userId, projectId]);
        if (members.length === 0 || members[0].role === 'Viewer') {
            return res.status(403).json({ message: 'Access denied: Viewers cannot edit issues.' });
        }

        // 3. If they pass the check, execute the update
        const { subject, description, status_id, tracker_id, priority, estimated_time, due_date, assignee_id } = req.body;
        
        await db.execute(
            `UPDATE issues SET 
            subject = ?, description = ?, status_id = ?, tracker_id = ?, priority = ?, estimated_time = ?, due_date = ?, assignee_id = ? 
            WHERE id = ?`,
            [subject, description || null, status_id, tracker_id, priority, estimated_time || null, due_date || null, assignee_id || null, issueId]
        );

        res.status(200).json({ message: 'Issue updated successfully' });
    } catch (error) {
        console.error('Error updating issue:', error);
        res.status(500).json({ message: 'Server error while updating issue' });
    }
};

// @route   DELETE /api/issues/:id
exports.deleteIssue = async (req, res) => {
    try {
        const issueId = req.params.id;
        const userId = req.user.id;

        // 1. Find out which project this issue belongs to
        const [issues] = await db.execute('SELECT project_id FROM issues WHERE id = ?', [issueId]);
        if (issues.length === 0) return res.status(404).json({ message: 'Issue not found' });
        const projectId = issues[0].project_id;

        // 2. Check the user's role in that specific project
        const [members] = await db.execute('SELECT role FROM project_members WHERE user_id = ? AND project_id = ?', [userId, projectId]);
        if (members.length === 0 || members[0].role === 'Viewer') {
            return res.status(403).json({ message: 'Access denied: Viewers cannot delete issues.' });
        }

        // 3. If they pass the check, execute the delete
        await db.execute('DELETE FROM issues WHERE id = ?', [issueId]);
        res.status(200).json({ message: 'Issue deleted successfully' });
    } catch (error) {
        console.error('Error deleting issue:', error);
        res.status(500).json({ message: 'Server error while deleting issue' });
    }
};
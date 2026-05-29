const db = require('../config/db');

// --- Helper Functions ---

// 1. Validation Helper
const validateIssueFields = (priority, dueDate, estimatedTime) => {
  const validPriorities = ['Low', 'Normal', 'High', 'Urgent'];
  
  if (priority && !validPriorities.includes(priority)) {
    return 'Invalid priority. Must be Low, Normal, High, or Urgent.';
  }
  
  if (dueDate && isNaN(Date.parse(dueDate))) {
    return 'Invalid due date format. Use YYYY-MM-DD.';
  }

  if (estimatedTime && (isNaN(estimatedTime) || estimatedTime < 0)) {
    return 'Estimated time must be a positive number.';
  }

  return null;
};

// 2. Access Check Helper
const verifyIssueAccess = async (issueId, userId) => {
  const [issues] = await db.execute('SELECT project_id FROM Issues WHERE id = ?', [issueId]);
  if (issues.length === 0) return { error: 'Issue not found', status: 404 };
  
  const projectId = issues[0].project_id;
  
  const [members] = await db.execute(
    'SELECT * FROM Project_Members WHERE user_id = ? AND project_id = ?', 
    [userId, projectId]
  );
  
  if (members.length === 0) return { error: 'Forbidden. Not a project member.', status: 403 };
  
  return { success: true, projectId };
};

// --- CRUD Operations ---

// @route   POST /api/projects/:projectId/issues
// @desc    Create a new issue
exports.createIssue = async (req, res) => {
  try {
    const { projectId } = req.params;
    const userId = req.user.id;
    
    // 1. Grab the raw data from the React frontend
    let { 
      subject, description, status_id, tracker_id, 
      priority, parent_task_id, estimated_time, due_date 
    } = req.body;

    // 2. DATA SANITIZER: Convert empty React strings to database-friendly 'null'
    description = description || null;
    estimated_time = estimated_time || null;
    due_date = due_date || null;
    parent_task_id = parent_task_id || null;
    priority = priority || 'Normal';

    // 3. Validation Check
    const validationError = validateIssueFields(priority, due_date, estimated_time);
    if (validationError) return res.status(400).json({ message: validationError });

    // 4. Execute Query 
    const [result] = await db.execute(
      `INSERT INTO Issues (project_id, creator_id, subject, description, status_id, tracker_id, priority, parent_task_id, estimated_time, due_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [projectId, userId, subject, description, status_id, tracker_id, priority, parent_task_id, estimated_time, due_date]
    );

    res.status(201).json({ message: 'Issue created successfully', issueId: result.insertId });
  } catch (error) {
    console.error('Error creating issue:', error); 
    res.status(500).json({ message: 'Server error while creating issue' });
  }
};

// @route   GET /api/projects/:projectId/issues
// @desc    Get all issues for a specific project
exports.getProjectIssues = async (req, res) => {
  try {
    const { projectId } = req.params;

    const query = `
      SELECT 
          i.id, i.subject, i.description, i.priority, i.due_date, i.estimated_time, 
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
// @desc    Update a specific issue
exports.updateIssue = async (req, res) => {
  try {
    const issueId = req.params.id;
    const userId = req.user.id;
    const { 
      subject, description, status_id, tracker_id, 
      priority, parent_task_id, estimated_time, due_date 
    } = req.body;

    const access = await verifyIssueAccess(issueId, userId);
    if (access.error) return res.status(access.status).json({ message: access.error });

    const validationError = validateIssueFields(priority, due_date, estimated_time);
    if (validationError) return res.status(400).json({ message: validationError });
    
    const updates = [];
    const values = [];

    if (subject) { updates.push('subject = ?'); values.push(subject); }
    if (description !== undefined) { updates.push('description = ?'); values.push(description); }
    if (status_id) { updates.push('status_id = ?'); values.push(status_id); }
    if (tracker_id) { updates.push('tracker_id = ?'); values.push(tracker_id); }
    if (priority) { updates.push('priority = ?'); values.push(priority); }
    if (parent_task_id !== undefined) { updates.push('parent_task_id = ?'); values.push(parent_task_id); }
    if (estimated_time !== undefined) { updates.push('estimated_time = ?'); values.push(estimated_time); }
    if (due_date !== undefined) { updates.push('due_date = ?'); values.push(due_date); }

    if (updates.length === 0) return res.status(400).json({ message: 'No fields provided to update' });
    values.push(issueId); 
    
    await db.execute(`UPDATE Issues SET ${updates.join(', ')} WHERE id = ?`, values);
    res.status(200).json({ message: 'Issue updated successfully' });
  } catch (error) {
    console.error('Error updating issue:', error);
    res.status(500).json({ message: 'Server error while updating issue' });
  }
};

// @route   DELETE /api/issues/:id
// @desc    Delete a specific issue
exports.deleteIssue = async (req, res) => {
  try {
    const issueId = req.params.id;
    const userId = req.user.id;
    
    const access = await verifyIssueAccess(issueId, userId);
    if (access.error) return res.status(access.status).json({ message: access.error });

    await db.execute('DELETE FROM Issues WHERE id = ?', [issueId]);
    res.status(200).json({ message: 'Issue deleted successfully' });
  } catch (error) {
    console.error('Error deleting issue:', error);
    res.status(500).json({ message: 'Server error while deleting issue' });
  }
};
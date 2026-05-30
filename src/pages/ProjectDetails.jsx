// src/pages/ProjectDetails.jsx
import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/axios';

const ProjectDetails = () => {
  const { id } = useParams();
  const [project, setProject] = useState(null); 
  const [issues, setIssues] = useState([]);
  const [members, setMembers] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // RBAC State
  const [userRole, setUserRole] = useState('Viewer');
  
  // Create Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    subject: '', description: '', tracker_id: '', status_id: '', priority: '', estimated_time: '', parent_task_id: '', due_date: '', assignee_id: ''
  });

  // Edit Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingIssueId, setEditingIssueId] = useState(null);
  const [editFormData, setEditFormData] = useState({
    subject: '', description: '', tracker_id: '', status_id: '', priority: '', estimated_time: '', parent_task_id: '', due_date: '', assignee_id: ''
  });

  // Time Log & Member State
  const [isTimeModalOpen, setIsTimeModalOpen] = useState(false);
  const [activeIssueId, setActiveIssueId] = useState(null);
  const [timeData, setTimeData] = useState({ hours: '', comments: '' });

  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);
  const [memberData, setMemberData] = useState({ email: '', role: 'Member' });
  const [memberMsg, setMemberMsg] = useState({ type: '', text: '' });

  const fetchData = async () => {
    try {
      const [issuesRes, membersRes, projectRes] = await Promise.all([
        api.get(`/projects/${id}/issues`),
        api.get(`/projects/${id}/members`),
        api.get(`/projects/${id}`).catch(() => ({ data: {} })) 
      ]);
      
      const fetchedIssues = issuesRes.data.issues || [];
      const fetchedMembers = membersRes.data.members || [];
      
      setIssues(fetchedIssues);
      setMembers(fetchedMembers);
      
      if (projectRes.data.project) setProject(projectRes.data.project);
      else if (projectRes.data.id) setProject(projectRes.data);
      
      // --- RBAC LOGIC: DETERMINE USER ROLE ---
      const storedUserString = localStorage.getItem('user');
      if (storedUserString) {
          const storedUser = JSON.parse(storedUserString);
          const currentUserId = storedUser.id;
          
          // Find if the logged-in user is in the project members list
          const currentUserMember = fetchedMembers.find(m => m.id === Number(currentUserId));
          
          if (currentUserMember) {
              setUserRole(currentUserMember.role);
          } else {
              setUserRole('Viewer');
          }
      } else {
          setUserRole('Viewer');
      }
      
      setLoading(false);
    } catch (err) {
      setError('Failed to load project data.');
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    if (isNaN(date)) return 'N/A';
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const formatForDateInput = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    if (isNaN(date)) return '';
    return date.toISOString().split('T')[0];
  };

  const getAssigneeName = (assigneeId) => {
    if (!assigneeId) return 'Unassigned';
    const member = members.find(m => m.id === assigneeId);
    return member ? member.username : `User #${assigneeId}`;
  };

  const getStatusId = (statusName) => {
    switch(statusName) {
      case 'New': return '1';
      case 'In Progress': return '2';
      case 'In Review': return '3';
      case 'Completed': return '4';
      default: return '1';
    }
  };

  const getTrackerId = (trackerName) => {
    switch(trackerName) {
      case 'Epic': return '1';
      case 'Story': return '2';
      case 'Task': return '3';
      default: return '3';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/projects/${id}/issues`, formData);
      setIsModalOpen(false);
      setFormData({ subject: '', description: '', tracker_id: '', status_id: '', priority: '', estimated_time: '', parent_task_id: '', due_date: '', assignee_id: '' });
      fetchData(); 
    } catch (err) {
      alert(err.response?.data?.message || 'Error creating issue');
    }
  };

  const openEditModal = (issue) => {
    setEditingIssueId(issue.id);
    setEditFormData({
      subject: issue.subject || '',
      description: issue.description || '',
      tracker_id: issue.tracker_id || getTrackerId(issue.tracker),
      status_id: issue.status_id || getStatusId(issue.status),
      priority: issue.priority || 'Normal',
      estimated_time: issue.estimated_time || '',
      parent_task_id: issue.parent_task_id || '',
      due_date: formatForDateInput(issue.due_date),
      assignee_id: issue.assignee_id || ''
    });
    setIsEditModalOpen(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/issues/${editingIssueId}`, editFormData);
      setIsEditModalOpen(false);
      setEditingIssueId(null);
      fetchData(); 
    } catch (err) {
      alert(err.response?.data?.message || 'Error updating issue');
    }
  };

  const handleStatusChange = async (issueId, newStatusId) => {
    try {
      await api.put(`/issues/${issueId}`, { status_id: newStatusId });
      fetchData(); 
    } catch (err) {
      alert(err.response?.data?.message || 'Error updating status');
    }
  };

  const handleDeleteIssue = async (issueId) => {
    if (!window.confirm("Are you sure you want to permanently delete this issue?")) return;
    try {
      await api.delete(`/issues/${issueId}`);
      fetchData(); 
    } catch (err) {
      alert(err.response?.data?.message || 'Error deleting issue');
    }
  };

  const openTimeModal = (issueId) => {
    setActiveIssueId(issueId);
    setIsTimeModalOpen(true);
  };

  const handleTimeSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/time-logs/${activeIssueId}`, timeData);
      setIsTimeModalOpen(false);
      setTimeData({ hours: '', comments: '' });
      setActiveIssueId(null);
      fetchData(); 
    } catch (err) {
      alert(err.response?.data?.message || 'Error logging time.');
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    setMemberMsg({ type: '', text: '' });
    try {
      const response = await api.post(`/projects/${id}/members`, memberData);
      setMemberMsg({ type: 'success', text: response.data.message });
      setTimeout(() => {
        setIsMemberModalOpen(false);
        setMemberData({ email: '', role: 'Member' });
        setMemberMsg({ type: '', text: '' });
        fetchData(); 
      }, 1500);
    } catch (err) {
      setMemberMsg({ type: 'error', text: err.response?.data?.message || 'Error adding member.' });
    }
  };

  // NEW: Handle Removing a Member
  const handleRemoveMember = async (userId) => {
      if (!window.confirm("Are you sure you want to remove this user from the project?")) return;
      try {
          await api.delete(`/projects/${id}/members/${userId}`);
          fetchData();
      } catch (err) {
          alert(err.response?.data?.message || 'Error removing member');
      }
  };

  // Helper arrays for cleaner JSX conditionals
  const canEditIssues = ['Admin', 'Member'].includes(userRole);
  const isAdmin = userRole === 'Admin';

  return (
    <div className="app-layout">
      <nav className="top-nav">
        <div className="nav-brand">
          <Link to="/dashboard" style={{ color: '#ffffff', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>←</span> Back to Projects
          </Link>
        </div>
      </nav>

      <div className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">ProjectDock Workspace</h1>
            <p className="page-subtitle" style={{ marginBottom: '8px' }}>Manage tasks, bugs, and stories for this project.</p>
            
            <div style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '12px' }}>
              <strong>Project ID: #{id}</strong> | Created: {project ? formatDate(project.created_at || project.created_on) : '...'} | Updated: {project ? formatDate(project.updated_at || project.updated_on || project.created_at || project.created_on) : '...'}
            </div>
            
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{ color: '#94a3b8', fontSize: '0.85rem', fontWeight: '600', textTransform: 'uppercase' }}>Team:</span>
              {members.length === 0 ? (
                <span style={{ color: '#64748b', fontSize: '0.9rem' }}>No members yet.</span>
              ) : (
                members.map(member => (
                  <div key={member.id} style={{ background: 'rgba(15, 23, 42, 0.6)', border: '1px solid rgba(255, 255, 255, 0.1)', padding: '4px 10px', borderRadius: '20px', color: '#e2e8f0', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <div style={{ width: '16px', height: '16px', borderRadius: '50%', background: '#0ea5e9', display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '10px', fontWeight: 'bold', color: '#fff' }}>
                      {member.username.charAt(0).toUpperCase()}
                    </div>
                    {member.username} <span style={{ color: '#94a3b8', fontSize: '0.75rem' }}>({member.role})</span>
                    
                    {/* Admins can see the remove button */}
                    {isAdmin && (
                        <button 
                            onClick={() => handleRemoveMember(member.id)}
                            style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', marginLeft: '4px', fontSize: '12px', padding: 0 }}
                            title={`Remove ${member.username}`}
                        >
                            ❌
                        </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
          
          <div style={{ display: 'flex', gap: '12px', height: 'fit-content' }}>
            {/* Only Admins can Add Members */}
            {isAdmin && (
                <button className="glass-button header-btn" style={{ background: 'transparent', border: '1px solid #0ea5e9', color: '#0ea5e9' }} onClick={() => setIsMemberModalOpen(true)}>
                + Add Member
                </button>
            )}
            
            {/* Admins and Members can Create Issues */}
            {canEditIssues && (
                <button className="glass-button header-btn" onClick={() => setIsModalOpen(true)}>
                + Create Issue
                </button>
            )}
          </div>
        </div>

        {error && <div className="error-msg">{error}</div>}

        {loading ? (
          <div className="loading-text">Loading workspace...</div>
        ) : (
          <div className="card-grid">
            {issues.length === 0 && <p className="loading-text">No issues found on this board. Create one to get started!</p>}
            
            {issues.map((issue) => (
              <div key={issue.id} className="enterprise-card" style={{ display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                   
                   <h3 style={{ marginBottom: '8px', color: '#0f172a' }}>
                     <span style={{ color: '#94a3b8', marginRight: '6px', fontSize: '0.9em' }}>#{issue.id}</span>
                     {issue.subject}
                   </h3>
                   
                   <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                     <span style={{ fontSize: '0.8rem', color: '#64748b', background: '#f1f5f9', padding: '2px 8px', borderRadius: '12px', fontWeight: '600', whiteSpace: 'nowrap' }}>
                       ⏱️ {issue.total_logged_hours || 0}h
                     </span>
                     
                     {/* Edit & Delete Buttons hidden from Viewers */}
                     {canEditIssues && (
                         <>
                             <button 
                                onClick={() => openEditModal(issue)}
                                style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '1.1rem', padding: '0' }}
                                title="Edit Issue"
                             >
                               ✏️
                             </button>
                             <button 
                                onClick={() => handleDeleteIssue(issue.id)}
                                style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '1.1rem', padding: '0' }}
                                title="Delete Issue"
                             >
                               🗑️
                             </button>
                         </>
                     )}
                   </div>
                </div>
                
                <p style={{ marginBottom: '12px', color: '#64748b', fontSize: '0.95rem' }}>
                  {issue.description || 'No description provided.'}
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', background: '#f8fafc', padding: '10px', borderRadius: '8px', marginBottom: '16px', fontSize: '0.8rem', color: '#64748b' }}>
                  <div><strong style={{ color: '#475569' }}>Creator:</strong> {issue.creator}</div>
                  <div><strong style={{ color: '#475569' }}>Assignee:</strong> {getAssigneeName(issue.assignee_id)}</div>
                  <div><strong style={{ color: '#475569' }}>Parent Task:</strong> {issue.parent_task_id ? `#${issue.parent_task_id}` : 'None'}</div>
                  <div><strong style={{ color: '#475569' }}>Due Date:</strong> {formatDate(issue.due_date)}</div>
                  <div><strong style={{ color: '#475569' }}>Created:</strong> {formatDate(issue.created_on)}</div>
                  <div><strong style={{ color: '#475569' }}>Updated:</strong> {formatDate(issue.updated_on || issue.created_on)}</div>
                </div>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderTop: '1px solid #e2e8f0', paddingTop: '12px', marginTop: 'auto', gap: '8px' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                    <span className="issue-badge tracker-badge" style={{ margin: 0 }}>{issue.tracker}</span>
                    
                    {/* Interactive Dropdown for Members/Admins, Plain Text for Viewers */}
                    {canEditIssues ? (
                        <select 
                          className="issue-badge status-badge"
                          style={{ cursor: 'pointer', outline: 'none', appearance: 'auto', margin: 0, paddingRight: '16px', border: 'none' }}
                          value={getStatusId(issue.status)}
                          onChange={(e) => handleStatusChange(issue.id, e.target.value)}
                        >
                          <option value="1">New</option>
                          <option value="2">In Progress</option>
                          <option value="3">In Review</option>
                          <option value="4">Completed</option>
                        </select>
                    ) : (
                        <span className="issue-badge status-badge" style={{ margin: 0 }}>
                            {issue.status}
                        </span>
                    )}

                    <span className={`issue-badge priority-${issue.priority.toLowerCase()}`} style={{ margin: 0 }}>
                      {issue.priority}
                    </span>
                  </div>
                  
                  {/* Viewers cannot log time */}
                  {canEditIssues && (
                      <button 
                        onClick={() => openTimeModal(issue.id)}
                        style={{ background: 'none', border: 'none', color: '#0ea5e9', fontSize: '0.9rem', fontWeight: '600', cursor: 'pointer', whiteSpace: 'nowrap', paddingBottom: '2px' }}
                        onMouseOver={(e) => e.target.style.textDecoration = 'underline'}
                        onMouseOut={(e) => e.target.style.textDecoration = 'none'}
                      >
                        + Log Time
                      </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* --- CREATE MODAL --- */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="glass-container modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ color: '#0369a1', textAlign: 'left', marginBottom: '1.5rem' }}>Log New Issue</h2>
            <form onSubmit={handleSubmit}>
              <input type="text" className="glass-input" placeholder="Issue Subject" required value={formData.subject} onChange={(e) => setFormData({ ...formData, subject: e.target.value })} />
              <textarea className="glass-input" placeholder="Description (Optional)" rows="3" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
              
              <div className="form-grid">
                <select className="glass-input" value={formData.tracker_id} onChange={(e) => setFormData({ ...formData, tracker_id: e.target.value })} required>
                  <option value="" disabled>Tracker Type</option>
                  <option value="1">Epic</option>
                  <option value="2">Story</option>
                  <option value="3">Task</option>
                </select>
                <select className="glass-input" value={formData.status_id} onChange={(e) => setFormData({ ...formData, status_id: e.target.value })} required>
                  <option value="" disabled>Issue Status</option>
                  <option value="1">New</option>
                  <option value="2">In Progress</option>
                  <option value="3">In Review</option>
                  <option value="4">Completed</option>
                </select>
                <select className="glass-input" value={formData.priority} onChange={(e) => setFormData({ ...formData, priority: e.target.value })} required>
                  <option value="" disabled>Priority Level</option>
                  <option value="Low">Low Priority</option>
                  <option value="Normal">Medium Priority</option>
                  <option value="High">High Priority</option>
                  <option value="Urgent">Urgent Priority</option>
                </select>
                <input type="number" className="glass-input" placeholder="Est. Hours (e.g. 4.5)" step="0.1" min="0" value={formData.estimated_time} onChange={(e) => setFormData({ ...formData, estimated_time: e.target.value })} />
                
                <input type="number" className="glass-input" placeholder="Parent Task ID (Optional)" min="1" value={formData.parent_task_id} onChange={(e) => setFormData({ ...formData, parent_task_id: e.target.value })} />
                <input type="date" className="glass-input" value={formData.due_date} onChange={(e) => setFormData({ ...formData, due_date: e.target.value })} style={{ color: formData.due_date ? 'inherit' : '#94a3b8' }} title="Due Date (Optional)" />
                
                <select className="glass-input" value={formData.assignee_id} onChange={(e) => setFormData({ ...formData, assignee_id: e.target.value })} style={{ gridColumn: 'span 2' }}>
                  <option value="">Assign To (Unassigned)</option>
                  {members.map((member) => (
                    <option key={member.id} value={member.id}>{member.username} ({member.role})</option>
                  ))}
                </select>
              </div>
              
              <div className="modal-actions">
                <button type="button" className="cancel-btn" onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className="glass-button" style={{ marginTop: 0, width: 'auto', padding: '12px 24px' }}>Create Issue</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- EDIT MODAL --- */}
      {isEditModalOpen && (
        <div className="modal-overlay" onClick={() => setIsEditModalOpen(false)}>
          <div className="glass-container modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ color: '#0369a1', textAlign: 'left', marginBottom: '1.5rem' }}>Edit Issue #{editingIssueId}</h2>
            <form onSubmit={handleEditSubmit}>
              <input type="text" className="glass-input" placeholder="Issue Subject" required value={editFormData.subject} onChange={(e) => setEditFormData({ ...editFormData, subject: e.target.value })} />
              <textarea className="glass-input" placeholder="Description (Optional)" rows="3" value={editFormData.description} onChange={(e) => setEditFormData({ ...editFormData, description: e.target.value })} />
              
              <div className="form-grid">
                <select className="glass-input" value={editFormData.tracker_id} onChange={(e) => setEditFormData({ ...editFormData, tracker_id: e.target.value })} required>
                  <option value="" disabled>Tracker Type</option>
                  <option value="1">Epic</option>
                  <option value="2">Story</option>
                  <option value="3">Task</option>
                </select>
                <select className="glass-input" value={editFormData.status_id} onChange={(e) => setEditFormData({ ...editFormData, status_id: e.target.value })} required>
                  <option value="" disabled>Issue Status</option>
                  <option value="1">New</option>
                  <option value="2">In Progress</option>
                  <option value="3">In Review</option>
                  <option value="4">Completed</option>
                </select>
                <select className="glass-input" value={editFormData.priority} onChange={(e) => setEditFormData({ ...editFormData, priority: e.target.value })} required>
                  <option value="" disabled>Priority Level</option>
                  <option value="Low">Low Priority</option>
                  <option value="Normal">Medium Priority</option>
                  <option value="High">High Priority</option>
                  <option value="Urgent">Urgent Priority</option>
                </select>
                <input type="number" className="glass-input" placeholder="Est. Hours (e.g. 4.5)" step="0.1" min="0" value={editFormData.estimated_time} onChange={(e) => setEditFormData({ ...editFormData, estimated_time: e.target.value })} />
                
                <input type="number" className="glass-input" placeholder="Parent Task ID (Optional)" min="1" value={editFormData.parent_task_id} onChange={(e) => setEditFormData({ ...editFormData, parent_task_id: e.target.value })} />
                <input type="date" className="glass-input" value={editFormData.due_date} onChange={(e) => setEditFormData({ ...editFormData, due_date: e.target.value })} style={{ color: editFormData.due_date ? 'inherit' : '#94a3b8' }} title="Due Date (Optional)" />
                
                <select className="glass-input" value={editFormData.assignee_id} onChange={(e) => setEditFormData({ ...editFormData, assignee_id: e.target.value })} style={{ gridColumn: 'span 2' }}>
                  <option value="">Assign To (Unassigned)</option>
                  {members.map((member) => (
                    <option key={member.id} value={member.id}>{member.username} ({member.role})</option>
                  ))}
                </select>
              </div>
              
              <div className="modal-actions">
                <button type="button" className="cancel-btn" onClick={() => setIsEditModalOpen(false)}>Cancel</button>
                <button type="submit" className="glass-button" style={{ marginTop: 0, width: 'auto', padding: '12px 24px' }}>Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- TIME & MEMBER MODALS --- */}
      {isTimeModalOpen && (
        <div className="modal-overlay" onClick={() => setIsTimeModalOpen(false)}>
          <div className="glass-container modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <h2 style={{ color: '#0369a1', textAlign: 'left', marginBottom: '1.5rem' }}>Log Work Time</h2>
            <form onSubmit={handleTimeSubmit}>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: '#64748b', fontWeight: '600' }}>Hours Spent</label>
              <input type="number" className="glass-input" placeholder="e.g. 2.5" step="0.1" min="0.1" required value={timeData.hours} onChange={(e) => setTimeData({ ...timeData, hours: e.target.value })} />
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: '#64748b', fontWeight: '600' }}>Work Comments</label>
              <textarea className="glass-input" placeholder="What did you accomplish during this time?" rows="4" required value={timeData.comments} onChange={(e) => setTimeData({ ...timeData, comments: e.target.value })} />
              <div className="modal-actions">
                <button type="button" className="cancel-btn" onClick={() => setIsTimeModalOpen(false)}>Cancel</button>
                <button type="submit" className="glass-button" style={{ marginTop: 0, width: 'auto', padding: '12px 24px' }}>Save Time</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isMemberModalOpen && (
        <div className="modal-overlay" onClick={() => setIsMemberModalOpen(false)}>
          <div className="glass-container modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <h2 style={{ color: '#0369a1', textAlign: 'left', marginBottom: '1.5rem' }}>Add Team Member</h2>
            {memberMsg.text && (
              <div className="error-msg" style={{ background: memberMsg.type === 'success' ? '#dcfce7' : '#fee2e2', color: memberMsg.type === 'success' ? '#166534' : '#b91c1c', borderLeftColor: memberMsg.type === 'success' ? '#22c55e' : '#ef4444' }}>
                {memberMsg.text}
              </div>
            )}
            <form onSubmit={handleAddMember}>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: '#64748b', fontWeight: '600' }}>User Email Address</label>
              <input type="email" className="glass-input" placeholder="name@enterprise.com" required value={memberData.email} onChange={(e) => setMemberData({ ...memberData, email: e.target.value })} />
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: '#64748b', fontWeight: '600' }}>Project Role</label>
              <select className="glass-input" value={memberData.role} onChange={(e) => setMemberData({ ...memberData, role: e.target.value })}>
                <option value="Member">Member</option>
                <option value="Admin">Admin</option>
                <option value="Viewer">Viewer</option>
              </select>
              <div className="modal-actions">
                <button type="button" className="cancel-btn" onClick={() => setIsMemberModalOpen(false)}>Cancel</button>
                <button type="submit" className="glass-button" style={{ marginTop: 0, width: 'auto', padding: '12px 24px' }}>Invite User</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectDetails;
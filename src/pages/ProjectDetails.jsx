// src/pages/ProjectDetails.jsx
import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/axios';

const ProjectDetails = () => {
  const { id } = useParams();
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // New Issue Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    subject: '', 
    description: '', 
    tracker_id: '', 
    status_id: '', 
    priority: '', 
    estimated_time: ''
  });

  // Time Logging Modal State
  const [isTimeModalOpen, setIsTimeModalOpen] = useState(false);
  const [activeIssueId, setActiveIssueId] = useState(null);
  const [timeData, setTimeData] = useState({
    hours: '',
    comments: ''
  });

  // MISSING COMPONENT ADDED: Add Member Modal State
  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);
  const [memberData, setMemberData] = useState({ email: '', role: 'Member' });
  const [memberMsg, setMemberMsg] = useState({ type: '', text: '' });

  // Fetch all issues for this project
  const fetchIssues = async () => {
    try {
      const response = await api.get(`/projects/${id}/issues`);
      setIssues(response.data.issues);
      setLoading(false);
    } catch (err) {
      setError('Failed to load issues. Are you a member of this project?');
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIssues();
  }, [id]);

  // Handle Creating a New Issue
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/projects/${id}/issues`, formData);
      setIsModalOpen(false);
      setFormData({ subject: '', description: '', tracker_id: '', status_id: '', priority: '', estimated_time: '' });
      fetchIssues();
    } catch (err) {
      alert(err.response?.data?.message || 'Error creating issue');
    }
  };

  // Handle Opening the Time Log Modal
  const openTimeModal = (issueId) => {
    setActiveIssueId(issueId);
    setIsTimeModalOpen(true);
  };

  // Handle Submitting a Time Log
  const handleTimeSubmit = async (e) => {
    e.preventDefault();
    try {
      // Updated to hit the new dedicated time logs route
      await api.post(`/time-logs/${activeIssueId}`, timeData);
      
      setIsTimeModalOpen(false);
      setTimeData({ hours: '', comments: '' });
      setActiveIssueId(null);
      
      // Optional: Show a success alert (or you can rely on a toast notification later)
      alert('Time logged successfully!');
    } catch (err) {
      alert(err.response?.data?.message || 'Error logging time. Check your connection.');
    }
  };

  // MISSING COMPONENT ADDED: Handle Adding a Member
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
      }, 1500);
    } catch (err) {
      setMemberMsg({ type: 'error', text: err.response?.data?.message || 'Error adding member.' });
    }
  };

  return (
    <div className="app-layout">
      {/* Top Navigation */}
      <nav className="top-nav">
        <div className="nav-brand">
          <Link to="/dashboard" style={{ color: '#ffffff', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>←</span> Back to Projects
          </Link>
        </div>
      </nav>

      {/* Main Board Content */}
      <div className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Issue Tracker</h1>
            <p className="page-subtitle">Manage tasks, bugs, and stories for this project.</p>
          </div>
          
          {/* MISSING COMPONENT ADDED: Button Layout */}
          <div style={{ display: 'flex', gap: '12px' }}>
            <button 
              className="glass-button header-btn" 
              style={{ background: 'transparent', border: '1px solid #0ea5e9', color: '#0ea5e9' }} 
              onClick={() => setIsMemberModalOpen(true)}
            >
              + Add Member
            </button>
            <button className="glass-button header-btn" onClick={() => setIsModalOpen(true)}>
              + Create Issue
            </button>
          </div>
        </div>

        {error && <div className="error-msg">{error}</div>}

        {loading ? (
          <div className="loading-text">Loading issues...</div>
        ) : (
          <div className="card-grid">
            {issues.length === 0 && <p className="loading-text">No issues found on this board. Create one to get started!</p>}
            
            {issues.map((issue) => (
              <div key={issue.id} className="enterprise-card" style={{ display: 'flex', flexDirection: 'column' }}>
                <h3 style={{ marginBottom: '8px', color: '#0f172a' }}>{issue.subject}</h3>
                <p style={{ marginBottom: '16px', color: '#64748b', fontSize: '0.95rem', flexGrow: 1 }}>
                  {issue.description || 'No description provided.'}
                </p>
                
                {/* Card Footer: Badges & Actions */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #e2e8f0', paddingTop: '12px', marginTop: 'auto' }}>
                  <div className="badge-row" style={{ borderTop: 'none', padding: 0 }}>
                    <span className="issue-badge tracker-badge">{issue.tracker}</span>
                    <span className="issue-badge status-badge">{issue.status}</span>
                    <span className={`issue-badge priority-${issue.priority.toLowerCase()}`}>
                      {issue.priority}
                    </span>
                  </div>
                  
                  <button 
                    onClick={() => openTimeModal(issue.id)}
                    style={{ background: 'none', border: 'none', color: '#0ea5e9', fontSize: '0.9rem', fontWeight: '600', cursor: 'pointer' }}
                    onMouseOver={(e) => e.target.style.textDecoration = 'underline'}
                    onMouseOut={(e) => e.target.style.textDecoration = 'none'}
                  >
                    + Log Time
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* NEW ISSUE MODAL */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="glass-container modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ color: '#0369a1', textAlign: 'left', marginBottom: '1.5rem' }}>Log New Issue</h2>
            <form onSubmit={handleSubmit}>
              
              <input 
                type="text" name="subject" className="glass-input" placeholder="Issue Subject" required 
                value={formData.subject} onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
              />
              
              <textarea 
                name="description" className="glass-input" placeholder="Description (Optional)" rows="3"
                value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
              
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
                </select>

                <select className="glass-input" value={formData.priority} onChange={(e) => setFormData({ ...formData, priority: e.target.value })} required>
                  <option value="" disabled>Priority Level</option>
                  <option value="Low">Low Priority</option>
                  <option value="Normal">Medium Priority</option>
                  <option value="High">High Priority</option>
                  <option value="Urgent">Urgent Priority</option>
                </select>

                <input 
                  type="number" className="glass-input" placeholder="Est. Hours (e.g. 4.5)" step="0.1" min="0"
                  value={formData.estimated_time} onChange={(e) => setFormData({ ...formData, estimated_time: e.target.value })}
                />
              </div>
              
              <div className="modal-actions">
                <button type="button" className="cancel-btn" onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className="glass-button" style={{ marginTop: 0, width: 'auto', padding: '12px 24px' }}>Create Issue</button>
              </div>
              
            </form>
          </div>
        </div>
      )}

      {/* TIME LOGGING MODAL */}
      {isTimeModalOpen && (
        <div className="modal-overlay" onClick={() => setIsTimeModalOpen(false)}>
          <div className="glass-container modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <h2 style={{ color: '#0369a1', textAlign: 'left', marginBottom: '1.5rem' }}>Log Work Time</h2>
            <form onSubmit={handleTimeSubmit}>
              
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: '#64748b', fontWeight: '600' }}>
                Hours Spent
              </label>
              <input 
                type="number" 
                className="glass-input" 
                placeholder="e.g. 2.5" 
                step="0.1" 
                min="0.1" 
                required 
                value={timeData.hours} 
                onChange={(e) => setTimeData({ ...timeData, hours: e.target.value })}
              />
              
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: '#64748b', fontWeight: '600' }}>
                Work Comments
              </label>
              <textarea 
                className="glass-input" 
                placeholder="What did you accomplish during this time?" 
                rows="4"
                required
                value={timeData.comments} 
                onChange={(e) => setTimeData({ ...timeData, comments: e.target.value })}
              />
              
              <div className="modal-actions">
                <button type="button" className="cancel-btn" onClick={() => setIsTimeModalOpen(false)}>Cancel</button>
                <button type="submit" className="glass-button" style={{ marginTop: 0, width: 'auto', padding: '12px 24px' }}>Save Time</button>
              </div>
              
            </form>
          </div>
        </div>
      )}

      {/* MISSING COMPONENT ADDED: ADD MEMBER MODAL */}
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
              <input 
                type="email" 
                className="glass-input" 
                placeholder="name@enterprise.com" 
                required 
                value={memberData.email} 
                onChange={(e) => setMemberData({ ...memberData, email: e.target.value })} 
              />
              
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: '#64748b', fontWeight: '600' }}>Project Role</label>
              <select 
                className="glass-input" 
                value={memberData.role} 
                onChange={(e) => setMemberData({ ...memberData, role: e.target.value })}
              >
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
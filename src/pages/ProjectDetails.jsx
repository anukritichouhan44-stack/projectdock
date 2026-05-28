// src/pages/ProjectDetails.jsx
import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/axios';

const ProjectDetails = () => {
  const { id } = useParams();
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    subject: '', description: '', tracker_id: '2', status_id: '1', 
    priority: 'Normal', estimated_time: ''
  });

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/projects/${id}/issues`, formData);
      setIsModalOpen(false);
      setFormData({ ...formData, subject: '', description: '', estimated_time: '' });
      fetchIssues();
    } catch (err) {
      alert(err.response?.data?.message || 'Error creating issue');
    }
  };

  return (
    <div className="app-layout">
      {/* Top Navigation */}
      <nav className="top-nav">
        <div className="nav-brand">
          <Link to="/dashboard" style={{ color: 'white', textDecoration: 'none' }}>← Back to Projects</Link>
        </div>
      </nav>

      <div className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Issue Tracker</h1>
            <p className="page-subtitle">Manage tasks, bugs, and stories for this project.</p>
          </div>
          <button className="glass-button header-btn" onClick={() => setIsModalOpen(true)}>
            + Create Issue
          </button>
        </div>

        {error && <div className="error-msg">{error}</div>}

        {loading ? (
          <div className="loading-text">Loading issues...</div>
        ) : (
          <div className="card-grid">
            {issues.length === 0 && <p className="loading-text">No issues found on this board.</p>}
            
            {issues.map((issue) => (
              <div key={issue.id} className="enterprise-card">
                <h3 style={{ marginBottom: '8px' }}>{issue.subject}</h3>
                <p style={{ marginBottom: '16px' }}>{issue.description || 'No description provided.'}</p>
                <div className="badge-row">
                  <span className="issue-badge tracker-badge">{issue.tracker}</span>
                  <span className="issue-badge status-badge">{issue.status}</span>
                  <span className={`issue-badge priority-${issue.priority.toLowerCase()}`}>
                    {issue.priority}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* New Issue Modal */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="glass-container modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>Log New Issue</h2>
            <form onSubmit={handleSubmit}>
              <input 
                type="text" name="subject" className="glass-input" placeholder="Issue Subject" required 
                value={formData.subject} onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
              />
              <textarea 
                name="description" className="glass-input" placeholder="Description" rows="3"
                value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
              <div className="form-grid">
                <select className="glass-input" value={formData.tracker_id} onChange={(e) => setFormData({ ...formData, tracker_id: e.target.value })}>
                  <option value="1">Epic</option>
                  <option value="2">Story</option>
                  <option value="3">Task</option>
                </select>
                <select className="glass-input" value={formData.status_id} onChange={(e) => setFormData({ ...formData, status_id: e.target.value })}>
                  <option value="1">New</option>
                  <option value="2">In Progress</option>
                  <option value="3">In Review</option>
                </select>
                <select className="glass-input" value={formData.priority} onChange={(e) => setFormData({ ...formData, priority: e.target.value })}>
                  <option value="Low">Low</option>
                  <option value="Normal">Normal</option>
                  <option value="High">High</option>
                  <option value="Urgent">Urgent</option>
                </select>
                <input 
                  type="number" className="glass-input" placeholder="Est. Hours" step="0.1"
                  value={formData.estimated_time} onChange={(e) => setFormData({ ...formData, estimated_time: e.target.value })}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="cancel-btn" onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className="glass-button" style={{ marginTop: 0 }}>Create Issue</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectDetails;

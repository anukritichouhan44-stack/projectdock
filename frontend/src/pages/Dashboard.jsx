// src/pages/Dashboard.jsx
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const Dashboard = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', description: '' });
  
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const fetchProjects = async () => {
    try {
      const response = await api.get('/projects');
      setProjects(response.data.projects);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching projects', error);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    try {
      await api.post('/projects', formData);
      setIsModalOpen(false);
      setFormData({ name: '', description: '' });
      fetchProjects(); // Refresh the list
    } catch (error) {
      alert(error.response?.data?.message || 'Error creating project');
    }
  };

  return (
    <div className="app-layout">
      {/* Top Navigation Bar */}
      <nav className="top-nav">
        <div className="nav-brand">Enterprise Portal</div>
        <div className="nav-user">
          <span>Welcome, {user?.username}</span>
          <button className="logout-btn" onClick={handleLogout}>Sign Out</button>
        </div>
      </nav>

      {/* Main Content Area */}
      <div className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Project Directory</h1>
            <p className="page-subtitle">Manage and monitor all your assigned workspaces.</p>
          </div>
          <button className="glass-button header-btn" onClick={() => setIsModalOpen(true)}>
            + New Project
          </button>
        </div>

        {loading ? (
          <div className="loading-text">Loading projects...</div>
        ) : (
          <div className="card-grid">
            {projects.length === 0 && <p className="loading-text">No projects found. Create one to get started.</p>}
            
            {projects.map((project) => (
              <div key={project.id} className="enterprise-card">
                <h3>{project.name}</h3>
                <p>{project.description || 'No description provided.'}</p>
                <div className="card-footer">
                  <span className="role-badge">Member</span>
                  <Link to={`/projects/${project.id}`} className="view-link">View Dashboard →</Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Project Modal */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="glass-container modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>Create New Project</h2>
            <form onSubmit={handleCreateProject}>
              <input 
                type="text" className="glass-input" placeholder="Project Name" 
                value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required 
              />
              <textarea 
                className="glass-input" placeholder="Project Description (Optional)" rows="4"
                value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
              <div className="modal-actions">
                <button type="button" className="cancel-btn" onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className="glass-button" style={{ marginTop: 0 }}>Create Project</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;

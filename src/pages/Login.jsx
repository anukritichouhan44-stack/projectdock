// src/pages/Login.jsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  
  const navigate = useNavigate();
  const { login } = useAuth(); 

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const response = await api.post('/auth/login', { email, password });
      login(response.data.user, response.data.token);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to login to server.');
    }
  };

  return (
    <div className="login-layout">
      
      {/* --- NEW: The Redmine-style Information Section --- */}
      <div className="login-hero ">
      <pre>  <h1>Enterprise Issue<br />Tracking Portal</h1></pre>
        <p className="hero-subtitle">
          Streamlining team collaboration, bug tracking, and seamless project management.
        </p>
        
        <div className="stats-grid">
          <div className="stat-box">
            <span className="stat-number">12</span>
            <span className="stat-label">ACTIVE PROJECTS</span>
          </div>
          <div className="stat-box">
            <span className="stat-number">148</span>
            <span className="stat-label">OPEN ISSUES</span>
          </div>
          <div className="stat-box">
            <span className="stat-number">24</span>
            <span className="stat-label">TEAM MEMBERS</span>
          </div>
          <div className="stat-box">
            <span className="stat-number">99%</span>
            <span className="stat-label">RESOLUTION RATE</span>
          </div>
        </div>
      </div>
      {/* ------------------------------------------------ */}

      {/* Your Existing Form Card */}
      <div className="glass-container">
        <h2>Sign In</h2>
        
        {error && <div className="error-msg">{error}</div>}
        
        <form onSubmit={handleSubmit}>
          <input 
            type="email" 
            className="glass-input" 
            placeholder="Username / Email" 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required 
          />
          <input 
            type="password" 
            className="glass-input" 
            placeholder="Password" 
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required 
          />
          <button type="submit" className="glass-button">Sign In</button>
        </form>

        <div className="form-footer">
          Don't have an account? 
          <Link to="/register" className="glass-link">Register as User</Link>
        </div>
      </div>
      
    </div>
  );
};

export default Login;
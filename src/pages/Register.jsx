// src/pages/Register.jsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';

const Register = () => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      // Hit the Node.js register API
      await api.post('/auth/register', { username, email, password });
      
      // On success, send them to login
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to register account.');
    }
  };

  return (
    /* This wrapper locks the card in the center of the screen */
    <div style={{ width: '100%', display: 'flex', justifyContent: 'center', padding: '2rem' }}>
      <div className="glass-container">
        <h2>Create Account</h2>
        
        {error && <div className="error-msg">{error}</div>}
        
        <form onSubmit={handleSubmit}>
          <input 
            type="text" 
            className="glass-input" 
            placeholder="Username" 
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required 
          />
          <input 
            type="email" 
            className="glass-input" 
            placeholder="Email Address" 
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
          <button type="submit" className="glass-button">Sign Up</button>
        </form>

        <div className="form-footer">
          Already have an account? 
          <Link to="/login" className="glass-link">Sign In</Link>
        </div>
      </div>
    </div>
  );
};

export default Register;

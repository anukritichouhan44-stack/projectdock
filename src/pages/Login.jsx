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
  const { login } = useAuth(); // Pull the login function from our global state

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); // Clear previous errors

    try {
      // 1. Hit the Node.js login API
      const response = await api.post('/auth/login', { email, password });
      
      // 2. Save the user and token to global state & localStorage
      login(response.data.user, response.data.token);
      
      // 3. Redirect to the protected dashboard
      navigate('/dashboard');
    } catch (err) {
      // Safely extract the error message from our backend
      setError(err.response?.data?.message || 'Failed to login to server.');
    }
  };

  return (
    <div className="glass-container">
      <h2>Welcome Back</h2>
      
      {error && <div className="error-msg">{error}</div>}
      
      <form onSubmit={handleSubmit}>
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
        <button type="submit" className="glass-button">Sign In</button>
      </form>

      <div className="form-footer">
        Don't have an account? 
        <Link to="/register" className="glass-link">Sign Up</Link>
      </div>
    </div>
  );
};

export default Login;
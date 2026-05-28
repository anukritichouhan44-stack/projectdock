require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./src/config/db'); 

// Import Routes
const authRoutes = require('./src/routes/authRoutes');
const projectRoutes = require('./src/routes/projectRoutes');
const timeLogRoutes = require('./src/routes/timeLogRoutes'); // <-- New import
const issueRoutes = require('./src/routes/issueRoutes');
const app = express();

app.use(cors()); 
app.use(express.json()); 

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/issues', timeLogRoutes); // <-- Mount time log routes under /api/issues
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);

app.use('/api/issues', issueRoutes);
app.get('/api/health', (req, res) => {
    res.status(200).json({ message: 'Issue Tracker API is running successfully!' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
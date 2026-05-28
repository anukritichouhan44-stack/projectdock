// src/config/db.js
const mysql = require('mysql2/promise');
require('dotenv').config();

// Create a connection pool using the environment variables
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT, // Points to 3300
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Test the connection on startup
pool.getConnection()
    .then(connection => {
        console.log(`Successfully connected to MySQL database on port ${process.env.DB_PORT}`);
        connection.release(); // Always release the connection back to the pool
    })
    .catch(err => {
        console.error('Error connecting to the database:', err.message);
    });

module.exports = pool;
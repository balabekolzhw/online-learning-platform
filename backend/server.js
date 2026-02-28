const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
require('dotenv').config();
const connectDB = require('./config/database');
const logger = require('./config/logger');

const app = express();

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors({
  origin: "http://localhost:3000",
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// HTTP request logging (morgan -> winston)
app.use(morgan(':method :url :status :response-time ms', {
  stream: { write: (message) => logger.info(message.trim(), { type: 'http' }) }
}));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/courses', require('./routes/courses'));
app.use('/api/lessons', require('./routes/lessons'));
app.use('/api/enrollments', require('./routes/enrollments'));
app.use('/api/tests', require('./routes/tests'));
app.use('/api/users', require('./routes/users'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Online Learning Platform API is running', db: 'MongoDB' });
});

// Error handling
app.use((err, req, res, next) => {
  logger.error('Unhandled error', { error: err.message, stack: err.stack, url: req.originalUrl });
  res.status(500).json({ error: 'Something went wrong!' });
});

// 404
app.use((req, res) => {
  logger.warn('Route not found', { method: req.method, url: req.originalUrl });
  res.status(404).json({ error: 'Route not found' });
});

const PORT = process.env.PORT || 8080;

app.listen(PORT, () => {
  logger.info(`Server started on port ${PORT}`, { env: process.env.NODE_ENV || 'development' });
  console.log(`
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   🎓 Online Learning Platform API (MongoDB)              ║
║                                                           ║
║   Server running on: http://localhost:${PORT}              ║
║   Database: MongoDB                                       ║
║   Environment: ${process.env.NODE_ENV || 'development'}                    ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
  `);
});

module.exports = app;

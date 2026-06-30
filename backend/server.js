const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();
const userRoutes = require('./routes/userRoutes');
const path = require('path');
const assessmentRoutes = require('./routes/assessmentRoutes');
const subjectRoutes = require('./routes/subjectRoutes');
const submissionRoutes = require('./routes/submissionRoutes');
const performanceRoutes = require('./routes/performanceRoutes');
const feedbackRoutes = require('./routes/feedbackRoutes');
const reportRoutes = require('./routes/reportRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const { loadSettings } = require('./utils/settings');

const app = express();

// Middleware
app.use(cors());
app.use(express.json()); // Allows the server to accept JSON data

app.use('/uploads', express.static(path.join(__dirname, 'uploads'))); //accessible via URL

// Database Connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('Successfully connected to MongoDB'))
  .catch((err) => console.error('MongoDB connection error:', err));

// Database Connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('Successfully connected to MongoDB');
    // Load admin-configurable settings into the in-memory cache (UC009)
    loadSettings()
      .then(() => console.log('System settings loaded'))
      .catch((err) => console.error('Failed to load settings:', err.message));
  })
  .catch((err) => console.error('MongoDB connection error:', err));

// API Routes
app.use('/api/users', userRoutes); // redirects to user
app.use('/api/assessments', assessmentRoutes); // redirects to assessment
app.use('/api/subjects', subjectRoutes); // redirects to subject
app.use('/api/submissions', submissionRoutes); // redirects to submission
app.use('/api/performance', performanceRoutes); // redirects to performance
app.use('/api/feedback', feedbackRoutes); // redirects to feedback
app.use('/api/reports', reportRoutes); // redirects to reports
app.use('/api/settings', settingsRoutes); // redirects to settings

// Basic Test Route
app.get('/', (req, res) => {
  res.send('ASPMFS Backend is running!');
});

// Basic Test Route
app.get('/', (req, res) => {
  res.send('ASPMFS Backend is running!');
});

// Start the Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
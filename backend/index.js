require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files for uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/university')
.then(() => console.log('MongoDB connected'))
.catch(err => console.error('MongoDB connection error:', err));

// Routes
const authRoutes = require('./src/routes/auth');
const userRoutes = require('./src/routes/users');
const documentRoutes = require('./src/routes/documents');
const placementRoutes = require('./src/routes/placements');
const announcementRoutes = require('./src/routes/announcements');
const messageRoutes = require('./src/routes/messages');
const ragRoutes = require('./src/routes/rag');
const chatRoutes = require('./src/routes/chat');
const syllabusRoutes = require('./src/routes/syllabus');
const interviewExperienceRoutes = require('./src/routes/interviewExperiences');
const notificationRoutes = require('./src/routes/notifications');
const ingestedListsRoutes = require('./src/routes/ingestedLists');

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/placements', placementRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/rag', ragRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/syllabus', syllabusRoutes);
app.use('/api/interview-experiences', interviewExperienceRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/ingested-lists', ingestedListsRoutes);

// MCP Tools endpoint (for AI to call)
const mcpRoutes = require('./src/routes/mcp');
app.use('/api/mcp', mcpRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
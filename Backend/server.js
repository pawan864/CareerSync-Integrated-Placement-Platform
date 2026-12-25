/**
 * CareerSync Capstone Project
 * 
 * @module Backend/Server
 * @description Main entry point for the CareerSync backend API.
 * Handles database connections, middleware configuration, and route registration.
 */
const express = require('express');
const compression = require('compression');
const dotenv = require('dotenv');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const profileRoutes = require('./routes/profileRoutes');
const skillRoutes = require('./routes/skillRoutes');
const adminRoutes = require('./routes/adminRoutes');

// Load env vars
dotenv.config();

// Connect to database
connectDB();

const app = express();

// Compress HTTP responses (gzip/deflate)
app.use(compression());

// Body parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Cookie parser
app.use(cookieParser());

// Enable CORS
app.use(cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173', // Dynamic client URL
    credentials: true,
}));

// Mount routers
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/skills', skillRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/opportunities', require('./routes/opportunityRoutes'));
app.use('/api/analytics', require('./routes/analyticsRoutes'));
app.use('/api/chat', require('./routes/chatRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/events', require('./routes/eventRoutes'));
app.use('/api/companies', require('./routes/companyRoutes'));
app.use('/api/community', require('./routes/communityRoutes'));
app.use('/api/igrs', require('./routes/igrsRoutes'));
app.use('/api/tpo', require('./routes/tpoRoutes'));
app.use('/api/student/ops', require('./routes/studentOpsRoutes'));
app.use('/api/faculty/ops', require('./routes/facultyOpsRoutes'));
app.use('/api/recruiter', require('./routes/recruiterRoutes'));
app.use('/api/navbar-config', require('./routes/navbarConfigRoutes'));
app.use('/api/flash-offers', require('./routes/flashOfferRoutes'));
app.use('/api/placement-showcase', require('./routes/placementShowcaseRoutes'));
app.use('/api/engagement', require('./routes/engagementRoutes'));

app.get('/', (req, res) => {
    res.send('API is running...');
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        success: false,
        error: err.message || 'Server Error',
    });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});


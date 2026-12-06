/**
 * CareerSync Capstone Project
 * 
 * @module Backend/Models/Application
 * @description Mongoose schema for Application functionality in the MERN stack.
 */
const mongoose = require('mongoose');

const ApplicationSchema = new mongoose.Schema({
    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'StudentProfile',
        required: true
    },
    opportunity: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Opportunity',
        required: true
    },
    status: {
        type: String,
        enum: ['Applied', 'Shortlisted', 'Interview', 'Selected', 'Not Selected'],
        default: 'Applied'
    },
    currentStage: {
        type: String,
        default: ''
    },
    resumeUrl: String,
    matchScore: Number, // Pre-calculated skill match percentage
    interviewRound: {
        type: String,
        default: 'Technical Interview'
    },
    interviewDate: String,
    interviewTime: String,
    interviewVenue: String,
    interviewPanel: String,
    interviewAttendance: {
        type: String,
        enum: ['Scheduled', 'Present', 'Absent'],
        default: 'Scheduled'
    },
    offerVerified: {
        type: Boolean,
        default: false
    },
    offerVerifiedAt: Date,
    offerVerifiedBy: String,
    offerLetterRef: String,
    joiningDate: String
}, { timestamps: true });

module.exports = mongoose.model('Application', ApplicationSchema);

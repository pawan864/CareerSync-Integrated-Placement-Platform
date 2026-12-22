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
        enum: ['Applied', 'Shortlisted', 'Interview', 'Selected', 'Not Selected', 'Waitlisted', 'Offer Declined'],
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
    joiningDate: String,
    ppoStatus: {
        type: String,
        enum: ['Internship Active', 'PPO Offered', 'PPO Accepted / Placed', 'Declined', ''],
        default: ''
    },
    ppoPackage: {
        type: String,
        default: ''
    },
    ppoRemarks: {
        type: String,
        default: ''
    },
    ppoUpdatedAt: Date,
    onboardingStatus: {
        type: String,
        enum: ['Pending Docs', 'Background Check', 'Offer Accepted', 'Joined', 'Deferred', ''],
        default: ''
    },
    onboardingNotes: {
        type: String,
        default: ''
    }
}, { timestamps: true });

ApplicationSchema.index({ student: 1, opportunity: 1 });
ApplicationSchema.index({ opportunity: 1, status: 1 });
ApplicationSchema.index({ student: 1, createdAt: -1 });
ApplicationSchema.index({ status: 1, updatedAt: -1 });

module.exports = mongoose.model('Application', ApplicationSchema);

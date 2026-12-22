const mongoose = require('mongoose');

const TpoMockInterviewSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Interview title is required'],
        trim: true
    },
    companyFocus: {
        type: String,
        default: 'General Technical',
        trim: true
    },
    interviewerName: {
        type: String,
        required: [true, 'Interviewer / Panel name is required'],
        trim: true
    },
    interviewerRole: {
        type: String,
        default: 'Industry Mentor / Faculty Panel',
        trim: true
    },
    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    studentName: {
        type: String,
        default: '',
        trim: true
    },
    studentEmail: {
        type: String,
        default: '',
        trim: true,
        lowercase: true
    },
    branch: {
        type: String,
        default: '',
        trim: true
    },
    scheduledDate: {
        type: String,
        required: true
    },
    scheduledTime: {
        type: String,
        default: '10:30 AM'
    },
    mode: {
        type: String,
        enum: ['Online', 'In-Person'],
        default: 'Online'
    },
    meetingLinkOrVenue: {
        type: String,
        default: '',
        trim: true
    },
    status: {
        type: String,
        enum: ['Scheduled', 'Completed', 'Cancelled', 'No Show'],
        default: 'Scheduled'
    },
    score: {
        type: Number,
        min: 0,
        max: 100,
        default: null
    },
    strengths: {
        type: String,
        default: ''
    },
    improvements: {
        type: String,
        default: ''
    },
    feedback: {
        type: String,
        default: ''
    },
    institutionCode: {
        type: String,
        default: '',
        trim: true
    },
    college: {
        type: String,
        default: '',
        trim: true
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
}, { timestamps: true });

TpoMockInterviewSchema.index({ createdAt: -1 });
TpoMockInterviewSchema.index({ institutionCode: 1, createdAt: -1 });
TpoMockInterviewSchema.index({ studentEmail: 1, createdAt: -1 });

module.exports = mongoose.model('TpoMockInterview', TpoMockInterviewSchema);

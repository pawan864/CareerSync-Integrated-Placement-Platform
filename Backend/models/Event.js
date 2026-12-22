/**
 * CareerSync Capstone Project
 * 
 * @module Backend/Models/Event
 * @description Mongoose schema for campus events, hackathons, and webinars.
 */
const mongoose = require('mongoose');

const EventSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Please add an event title'],
        trim: true
    },
    organizer: {
        type: String,
        required: [true, 'Please add an organizer name'],
        trim: true
    },
    type: {
        type: String,
        enum: ['Hackathon', 'Webinar', 'Campus Drive', 'Workshop', 'Conference'],
        default: 'Hackathon'
    },
    format: {
        type: String,
        enum: ['Online', 'Hybrid', 'In-Person'],
        default: 'Online'
    },
    eventDate: {
        type: String,
        required: [true, 'Please specify event date']
    },
    location: {
        type: String,
        default: 'Online'
    },
    description: {
        type: String,
        default: ''
    },
    attendees: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    registrations: [{
        student: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        registeredAt: {
            type: Date,
            default: Date.now
        },
        round: {
            type: String,
            default: 'Registration'
        },
        shortlistStatus: {
            type: String,
            enum: ['Registered', 'Shortlisted', 'Selected', 'Rejected', 'On Hold'],
            default: 'Registered'
        },
        attendance: {
            type: String,
            enum: ['Scheduled', 'Present', 'Absent'],
            default: 'Scheduled'
        },
        attendanceMarkedAt: {
            type: Date
        },
        notes: {
            type: String,
            default: ''
        },
        updatedAt: {
            type: Date,
            default: Date.now
        }
    }],
    currentRound: {
        type: String,
        default: 'Registration'
    },
    customRounds: {
        type: [String],
        default: []
    },
    removedRounds: {
        type: [String],
        default: []
    },
    nextProcess: {
        roundName: { type: String, default: '' },
        scheduledDate: { type: String, default: '' },
        scheduledDay: { type: String, default: '' },
        scheduledTime: { type: String, default: '' },
        venue: { type: String, default: '' },
        instructions: { type: String, default: '' },
        notifyShortlistedOnly: { type: Boolean, default: true },
        updatedAt: { type: Date }
    },
    processHistory: [{
        roundName: { type: String, default: '' },
        scheduledDate: { type: String, default: '' },
        scheduledDay: { type: String, default: '' },
        scheduledTime: { type: String, default: '' },
        venue: { type: String, default: '' },
        instructions: { type: String, default: '' },
        createdAt: { type: Date, default: Date.now }
    }],
    externalLink: {
        type: String,
        default: ''
    },
    package: {
        type: String,
        default: ''
    },
    employmentType: {
        type: String,
        enum: ['Full Time', 'Internship', 'Part Time'],
        default: 'Full Time'
    },
    stipend: {
        type: String,
        default: ''
    },
    ctc: {
        type: String,
        default: ''
    },
    companyLocation: {
        type: String,
        default: ''
    },
    eligibility: {
        tenthPercent: { type: String, default: '' },
        twelfthPercent: { type: String, default: '' },
        graduationMetric: { type: String, enum: ['CGPA', 'Percentage'], default: 'CGPA' },
        graduationScore: { type: String, default: '' },
        maxBacklogs: { type: String, default: '0' }
    },
    registrationDeadline: {
        type: String,
        default: ''
    },
    assignedTpoName: {
        type: String,
        default: ''
    },
    assignedTpoContact: {
        type: String,
        default: ''
    },
    bondDetails: {
        type: String,
        default: ''
    },
    jdFileName: {
        type: String,
        default: ''
    },
    jdFileData: {
        type: String,
        default: ''
    },
    jdFileType: {
        type: String,
        default: ''
    },
    eligibleBranches: {
        type: [String],
        default: []
    },
    visibilityMode: {
        type: String,
        enum: ['all', 'filtered'],
        default: 'all'
    },
    visibleStudentIds: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    visibilityStatusFilter: {
        type: String,
        default: 'all'
    },
    visibilityBranchFilter: {
        type: String,
        default: 'all'
    },
    status: {
        type: String,
        trim: true,
        maxlength: [80, 'Drive status cannot exceed 80 characters'],
        default: 'Upcoming'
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

EventSchema.index({ createdAt: -1 });
EventSchema.index({ eventDate: 1 });
EventSchema.index({ institutionCode: 1, createdAt: -1 });
EventSchema.index({ status: 1 });

module.exports = mongoose.model('Event', EventSchema);

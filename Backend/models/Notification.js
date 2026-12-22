const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Please add a notification title'],
        trim: true,
        maxlength: [180, 'Title cannot be more than 180 characters']
    },
    description: {
        type: String,
        required: [true, 'Please add a description'],
        trim: true
    },
    category: {
        type: String,
        enum: ['drives', 'notices', 'events', 'academic', 'igrs', 'message'],
        default: 'notices'
    },
    sender: {
        type: String,
        default: 'Training & Placement Office',
        trim: true
    },
    senderRole: {
        type: String,
        default: 'Official Circular',
        trim: true
    },
    priority: {
        type: String,
        enum: ['high', 'normal', 'low'],
        default: 'normal'
    },
    actionText: {
        type: String,
        default: '',
        trim: true
    },
    actionUrl: {
        type: String,
        default: '',
        trim: true
    },
    isManual: {
        type: Boolean,
        default: false
    },
    isActive: {
        type: Boolean,
        default: true
    },
    isTicker: {
        type: Boolean,
        default: true
    },
    visibleTo: {
        type: [String],
        default: ['faculty', 'student', 'recruiter', 'tpo', 'home', 'admin']
    },
    recipientEmail: {
        type: String,
        default: '',
        trim: true
    },
    recipientEmails: {
        type: [String],
        default: []
    },
    targetStudentEmails: {
        type: [String],
        default: []
    },
    studentTargetMode: {
        type: String,
        default: 'all',
        trim: true
    },
    targetColleges: {
        type: [String],
        default: []
    },
    regardingLabel: {
        type: String,
        default: '',
        trim: true
    },
    targetAudienceLabel: {
        type: String,
        default: '',
        trim: true
    },
    targetTab: {
        type: String,
        default: '',
        trim: true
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
    },
    readBy: {
        type: [String],
        default: []
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

NotificationSchema.index({ isActive: 1, createdAt: -1 });
NotificationSchema.index({ visibleTo: 1, isActive: 1, createdAt: -1 });
NotificationSchema.index({ createdBy: 1, createdAt: -1 });
NotificationSchema.index({ recipientEmail: 1 });
NotificationSchema.index({ recipientEmails: 1 });
NotificationSchema.index({ targetStudentEmails: 1 });
NotificationSchema.index({ institutionCode: 1 });

module.exports = mongoose.model('Notification', NotificationSchema);

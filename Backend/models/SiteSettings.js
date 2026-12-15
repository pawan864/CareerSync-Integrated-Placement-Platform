const mongoose = require('mongoose');

const SiteSettingsSchema = new mongoose.Schema({
    key: {
        type: String,
        default: 'global',
        unique: true,
        trim: true
    },
    isSiteClosed: {
        type: Boolean,
        default: false
    },
    closedPortals: {
        student: { type: Boolean, default: false },
        faculty: { type: Boolean, default: false },
        tpo: { type: Boolean, default: false },
        recruiter: { type: Boolean, default: false }
    },
    closureSubtitle: {
        type: String,
        default: 'This website is currently closed by the administrator. Please try again later.',
        trim: true
    },
    closureReason: {
        type: String,
        default: '',
        trim: true
    },
    emergencyOtp: {
        type: String,
        default: '12345',
        trim: true
    },
    updatedBy: {
        type: String,
        default: ''
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('SiteSettings', SiteSettingsSchema);

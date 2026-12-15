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

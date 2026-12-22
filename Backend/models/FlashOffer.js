const mongoose = require('mongoose');

const FlashOfferSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Please add offer title'],
        trim: true
    },
    description: {
        type: String,
        required: [true, 'Please add offer description'],
        trim: true
    },
    badge: {
        type: String,
        default: 'SPECIAL OFFER',
        trim: true
    },
    actionText: {
        type: String,
        default: 'View Details',
        trim: true
    },
    actionUrl: {
        type: String,
        default: '/jobs',
        trim: true
    },
    targetAudience: {
        type: [String],
        enum: ['all', 'student', 'recruiter', 'tpo', 'faculty', 'admin', 'public'],
        default: ['all']
    },
    isMandatory: {
        type: Boolean,
        default: false
    },
    completedByUsers: {
        type: [String],
        default: []
    },
    discountTag: {
        type: String,
        default: ''
    },
    themeColor: {
        type: String,
        enum: ['blue', 'indigo', 'emerald', 'purple', 'rose', 'amber', 'orange'],
        default: 'blue'
    },
    isActive: {
        type: Boolean,
        default: true
    },
    priority: {
        type: Number,
        default: 1
    },
    createdBy: {
        type: String,
        default: 'Super Admin'
    },
    expiresAt: {
        type: Date
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

FlashOfferSchema.index({ isActive: 1, targetAudience: 1, priority: -1, createdAt: -1 });

module.exports = mongoose.model('FlashOffer', FlashOfferSchema);

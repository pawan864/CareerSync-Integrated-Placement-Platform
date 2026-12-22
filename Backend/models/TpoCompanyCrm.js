const mongoose = require('mongoose');

const TpoCompanyCrmSchema = new mongoose.Schema({
    companyName: {
        type: String,
        required: [true, 'Company name is required'],
        trim: true
    },
    hrName: {
        type: String,
        default: '',
        trim: true
    },
    hrEmail: {
        type: String,
        default: '',
        trim: true,
        lowercase: true
    },
    hrPhone: {
        type: String,
        default: '',
        trim: true
    },
    industry: {
        type: String,
        default: 'IT / Software',
        trim: true
    },
    stage: {
        type: String,
        enum: ['Lead', 'Contacted', 'MOU Signed', 'Drive Scheduled', 'Active Partner', 'On Hold'],
        default: 'Lead'
    },
    priority: {
        type: String,
        enum: ['Low', 'Medium', 'High'],
        default: 'Medium'
    },
    packageOffered: {
        type: String,
        default: '',
        trim: true
    },
    nextFollowUpDate: {
        type: String,
        default: ''
    },
    notes: {
        type: String,
        default: ''
    },
    interactions: [{
        channel: { type: String, default: 'Email' },
        note: { type: String, required: true },
        loggedBy: { type: String, default: 'TPO Coordinator' },
        loggedAt: { type: Date, default: Date.now }
    }],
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

TpoCompanyCrmSchema.index({ createdAt: -1 });
TpoCompanyCrmSchema.index({ institutionCode: 1, createdAt: -1 });
TpoCompanyCrmSchema.index({ college: 1, createdAt: -1 });

module.exports = mongoose.model('TpoCompanyCrm', TpoCompanyCrmSchema);

/**
 * CareerSync Capstone Project
 * 
 * @module Backend/Models/TpoSettings
 * @description Mongoose schema for institutional TPO placement policies and desk config.
 */
const mongoose = require('mongoose');

const TpoSettingsSchema = new mongoose.Schema({
    institutionCode: {
        type: String,
        default: 'DEFAULT',
        unique: true,
        trim: true
    },
    college: {
        type: String,
        default: '',
        trim: true
    },
    minCgpaCutoff: {
        type: Number,
        default: 6.5
    },
    maxActiveBacklogs: {
        type: Number,
        default: 0
    },
    maxOffersPerStudent: {
        type: Number,
        default: 2
    },
    dreamOfferThreshold: {
        type: Number,
        default: 12.0
    },
    enforceCorporateEmail: {
        type: Boolean,
        default: true
    },
    autoApproveVerifiedRecruiters: {
        type: Boolean,
        default: false
    },
    allowStudentDirectOptOut: {
        type: Boolean,
        default: true
    },
    academicYear: {
        type: String,
        default: () => {
            const yr = new Date().getFullYear();
            return `${yr}-${yr + 1}`;
        }
    },
    placementSeasonStatus: {
        type: String,
        default: 'Active - Open Campus'
    },
    emailAlerts: {
        type: Boolean,
        default: true
    },
    dailyDigest: {
        type: Boolean,
        default: true
    },
    helplinePhone: {
        type: String,
        default: ''
    },
    supportEmail: {
        type: String,
        default: ''
    },
    officeHours: {
        type: String,
        default: ''
    },
    officeLocation: {
        type: String,
        default: ''
    },
    driveRounds: {
        type: [String],
        default: [
            'Registration',
            'Pre-Placement Talk',
            'Round 1: Online Assessment',
            'Round 2: Coding / Technical Test',
            'Round 3: Group Discussion',
            'Round 4: Technical Interview',
            'Round 5: HR Interview',
            'Final Selection'
        ]
    }
}, { timestamps: true });

module.exports = mongoose.model('TpoSettings', TpoSettingsSchema);

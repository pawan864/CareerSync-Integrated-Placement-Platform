/**
 * CareerSync Capstone Project
 * 
 * @module Backend/Models/Opportunity
 * @description Mongoose schema for Opportunity functionality in the MERN stack.
 */
const mongoose = require('mongoose');

const OpportunitySchema = new mongoose.Schema({
    company: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'CompanyProfile',
        required: true
    },
    title: {
        type: String,
        required: true
    },
    type: {
        type: String,
        enum: ['Internship', 'Placement', 'Project'],
        required: true
    },
    description: String,
    location: String,
    workMode: {
        type: String,
        enum: ['On-site', 'Hybrid', 'Remote'],
        default: 'On-site'
    },
    stipendOrSalary: String,
    duration: String, // e.g., "6 months"
    requiredSkills: [{
        name: String,
        level: {
            type: String,
            enum: ['Beginner', 'Intermediate', 'Advanced', 'Expert']
        }
    }],
    eligibilityCriteria: {
        minCgpa: Number,
        branches: [String],
        gradYear: [Number]
    },
    status: {
        type: String,
        enum: ['Open', 'Closed'],
        default: 'Open'
    },
    moderationStatus: {
        type: String,
        enum: ['approved', 'pending', 'flagged', 'rejected', 'revoked', 'blacklisted', 'blocked'],
        default: 'approved'
    },
    moderationReason: {
        type: String,
        default: ''
    },
    flaggedCount: {
        type: Number,
        default: 0
    },
    moderatedBy: {
        type: String,
        default: 'Administrator'
    },
    moderatedAt: {
        type: Date,
        default: Date.now
    },
    college: {
        type: String,
        default: '',
        trim: true
    },
    institutionCode: {
        type: String,
        default: '',
        trim: true
    }
}, { timestamps: true });

OpportunitySchema.index({ company: 1, status: 1 });
OpportunitySchema.index({ status: 1, moderationStatus: 1, createdAt: -1 });
OpportunitySchema.index({ moderationStatus: 1, createdAt: -1 });
OpportunitySchema.index({ institutionCode: 1 });

module.exports = mongoose.model('Opportunity', OpportunitySchema);

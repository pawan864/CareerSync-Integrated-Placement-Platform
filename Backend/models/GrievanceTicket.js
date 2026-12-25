/**
 * CareerSync Capstone Project
 * 
 * @module Backend/Models/GrievanceTicket
 * @description Mongoose schema for the Integrated Grievance Redressal System (IGRS).
 * Tracks issues logged by students, faculty, and recruiters with serial ticket numbers.
 */
const mongoose = require('mongoose');

const GrievanceTicketSchema = new mongoose.Schema({
    ticketNumber: {
        type: Number,
        unique: true,
        required: true,
        index: true
    },
    ticketCode: {
        type: String,
        unique: true,
        required: true,
        index: true
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    userName: {
        type: String,
        required: [true, 'Please provide user name'],
        trim: true
    },
    userEmail: {
        type: String,
        required: [true, 'Please provide user email'],
        trim: true,
        lowercase: true
    },
    userRole: {
        type: String,
        enum: ['student', 'faculty', 'recruiter', 'tpo', 'admin', 'other'],
        default: 'student'
    },
    userPhone: {
        type: String,
        default: ''
    },
    college: {
        type: String,
        default: ''
    },
    institutionCode: {
        type: String,
        default: '',
        trim: true
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    department: {
        type: String,
        default: ''
    },
    category: {
        type: String,
        required: [true, 'Please select grievance category'],
        default: 'Technical Bug'
    },
    source: {
        type: String,
        enum: ['igrs', 'support', 'feedback'],
        default: 'igrs',
        index: true
    },
    rating: {
        type: Number,
        min: 0,
        max: 5,
        default: 0
    },
    feedbackCategory: {
        type: String,
        default: '',
        trim: true
    },
    subject: {
        type: String,
        required: [true, 'Please specify grievance subject'],
        trim: true,
        maxlength: [200, 'Subject cannot exceed 200 characters']
    },
    description: {
        type: String,
        required: [true, 'Please describe your grievance in detail'],
        trim: true
    },
    priority: {
        type: String,
        enum: ['Low', 'Medium', 'High', 'Urgent'],
        default: 'Medium'
    },
    status: {
        type: String,
        enum: ['Pending', 'Under Review', 'Hearing Scheduled', 'Forwarded', 'Resolved', 'Closed'],
        default: 'Pending',
        index: true
    },
    forwardedTo: {
        personName: { type: String, default: '' },
        personEmail: { type: String, default: '' },
        personRole: { type: String, default: '' },
        department: { type: String, default: '' },
        forwardedAt: { type: Date },
        notes: { type: String, default: '' }
    },
    resolution: {
        resolvedBy: { type: String, default: '' },
        resolvedAt: { type: Date },
        notes: { type: String, default: '' },
        actionTaken: { type: String, default: '' }
    },
    timeline: [{
        action: { type: String, required: true },
        updatedBy: { type: String, default: 'System' },
        notes: { type: String, default: '' },
        timestamp: { type: Date, default: Date.now }
    }]
}, { timestamps: true });

// Static helper to allocate the next serial ticket number starting from 1
GrievanceTicketSchema.statics.getNextTicketNumber = async function () {
    const lastTicket = await this.findOne().sort({ ticketNumber: -1 }).select('ticketNumber');
    const nextNumber = lastTicket && lastTicket.ticketNumber ? lastTicket.ticketNumber + 1 : 1;
    const ticketCode = `IGRS-${String(nextNumber).padStart(4, '0')}`;
    return { ticketNumber: nextNumber, ticketCode };
};

GrievanceTicketSchema.index({ user: 1, ticketNumber: -1 });
GrievanceTicketSchema.index({ userEmail: 1, ticketNumber: -1 });
GrievanceTicketSchema.index({ institutionCode: 1, createdAt: -1 });

module.exports = mongoose.model('GrievanceTicket', GrievanceTicketSchema);

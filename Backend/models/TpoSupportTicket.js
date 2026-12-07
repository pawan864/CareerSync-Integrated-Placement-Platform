/**
 * CareerSync Capstone Project
 * 
 * @module Backend/Models/TpoSupportTicket
 * @description Mongoose schema for TPO Help & Support Desk tickets.
 */
const mongoose = require('mongoose');

const TpoSupportTicketSchema = new mongoose.Schema({
    ticketId: {
        type: String,
        required: true,
        unique: true
    },
    subject: {
        type: String,
        required: [true, 'Subject is required'],
        trim: true
    },
    category: {
        type: String,
        default: 'General Operations'
    },
    priority: {
        type: String,
        enum: ['Low', 'Medium', 'High'],
        default: 'Medium'
    },
    description: {
        type: String,
        required: [true, 'Description is required'],
        trim: true
    },
    status: {
        type: String,
        enum: ['Open', 'In Progress', 'Resolved'],
        default: 'Open'
    },
    response: {
        type: String,
        default: 'Ticket logged with TPO Technical Desk. Awaiting coordinator response.'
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

module.exports = mongoose.model('TpoSupportTicket', TpoSupportTicketSchema);

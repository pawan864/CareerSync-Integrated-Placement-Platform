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
    externalLink: {
        type: String,
        default: ''
    },
    package: {
        type: String,
        default: ''
    },
    eligibleBranches: {
        type: [String],
        default: []
    },
    status: {
        type: String,
        enum: ['Upcoming', 'Scheduled', 'Registration Open', 'Shortlisting Open', 'Ongoing', 'Completed'],
        default: 'Upcoming'
    }
}, { timestamps: true });

module.exports = mongoose.model('Event', EventSchema);

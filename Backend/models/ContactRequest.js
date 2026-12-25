const mongoose = require('mongoose');

const ContactRequestSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Please provide your name'],
        trim: true
    },
    email: {
        type: String,
        required: [true, 'Please provide your email'],
        trim: true,
        lowercase: true
    },
    phone: {
        type: String,
        required: [true, 'Please provide your contact number'],
        trim: true
    },
    status: {
        type: String,
        enum: ['New', 'Contacted', 'Closed'],
        default: 'New',
        index: true
    }
}, { timestamps: true });

module.exports = mongoose.model('ContactRequest', ContactRequestSchema);

const mongoose = require('mongoose');

const StudentDocumentSchema = new mongoose.Schema({
    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    title: {
        type: String,
        required: [true, 'Document title is required'],
        trim: true
    },
    docType: {
        type: String,
        enum: ['Resume', '10th Marksheet', '12th Marksheet', 'Semester Transcript', 'ID Proof', 'Certificate', 'Offer Letter', 'Other'],
        default: 'Resume'
    },
    fileName: {
        type: String,
        default: '',
        trim: true
    },
    mimeType: {
        type: String,
        default: ''
    },
    fileSizeKb: {
        type: Number,
        default: 0
    },
    fileUrl: {
        type: String,
        default: '',
        trim: true
    },
    dataUri: {
        type: String,
        default: ''
    },
    notes: {
        type: String,
        default: '',
        trim: true
    },
    isVerified: {
        type: Boolean,
        default: false
    }
}, { timestamps: true });

module.exports = mongoose.model('StudentDocument', StudentDocumentSchema);

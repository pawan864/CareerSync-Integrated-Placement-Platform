const mongoose = require('mongoose');

const FacultyPublicationSchema = new mongoose.Schema({
    faculty: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    pubType: { type: String, enum: ['Journal', 'Conference', 'Patent', 'Book Chapter', 'Funded Grant'], default: 'Journal' },
    venue: { type: String, default: '', trim: true },
    year: { type: Number, default: () => new Date().getFullYear() },
    coAuthors: { type: String, default: '', trim: true },
    doiOrUrl: { type: String, default: '', trim: true },
    citations: { type: Number, default: 0 },
    status: { type: String, enum: ['Submitted', 'Under Review', 'Accepted', 'Published'], default: 'Published' },
    abstract: { type: String, default: '', trim: true }
}, { timestamps: true });

module.exports = mongoose.model('FacultyPublication', FacultyPublicationSchema);

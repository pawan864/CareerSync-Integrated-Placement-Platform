const mongoose = require('mongoose');

const FacultyProjectSchema = new mongoose.Schema({
    faculty: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    domain: { type: String, default: 'Full-Stack / AI', trim: true },
    semester: { type: String, default: 'Final Year', trim: true },
    studentName: { type: String, default: '', trim: true },
    studentEmail: { type: String, default: '', trim: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    milestone: { type: String, default: 'Synopsis Approved', trim: true },
    progressPercent: { type: Number, min: 0, max: 100, default: 25 },
    status: { type: String, enum: ['Proposal', 'In Progress', 'Review Due', 'Completed'], default: 'In Progress' },
    repoUrl: { type: String, default: '', trim: true },
    remarks: { type: String, default: '', trim: true },
    institutionCode: { type: String, default: '', trim: true },
    college: { type: String, default: '', trim: true }
}, { timestamps: true });

module.exports = mongoose.model('FacultyProject', FacultyProjectSchema);

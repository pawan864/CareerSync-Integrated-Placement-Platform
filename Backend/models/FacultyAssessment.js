const mongoose = require('mongoose');

const FacultyAssessmentSchema = new mongoose.Schema({
    faculty: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true },
    assessmentType: { type: String, enum: ['Quiz', 'Mid-Term', 'Coding Test', 'Assignment'], default: 'Quiz' },
    scheduledDate: { type: String, required: true },
    durationMinutes: { type: Number, default: 45 },
    totalMarks: { type: Number, default: 100 },
    status: { type: String, enum: ['Draft', 'Published', 'Closed'], default: 'Published' },
    questionIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'FacultyQuestionBank' }],
    submissions: [{
        student: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        studentName: { type: String, required: true },
        studentEmail: { type: String, default: '' },
        score: { type: Number, min: 0, max: 100, required: true },
        feedback: { type: String, default: '' },
        gradedAt: { type: Date, default: Date.now }
    }],
    institutionCode: { type: String, default: '', trim: true },
    college: { type: String, default: '', trim: true }
}, { timestamps: true });

module.exports = mongoose.model('FacultyAssessment', FacultyAssessmentSchema);

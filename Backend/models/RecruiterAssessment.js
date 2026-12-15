const mongoose = require('mongoose');

const RecruiterAssessmentSchema = new mongoose.Schema({
    recruiter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    category: { type: String, enum: ['Aptitude', 'Coding', 'Technical', 'System Design'], default: 'Coding' },
    durationMinutes: { type: Number, default: 60 },
    passingScore: { type: Number, default: 65 },
    scheduledDate: { type: String, default: '' },
    status: { type: String, enum: ['Active', 'Closed'], default: 'Active' },
    results: [{
        candidateName: { type: String, required: true },
        candidateEmail: { type: String, default: '' },
        score: { type: Number, min: 0, max: 100, required: true },
        passed: { type: Boolean, default: true },
        submittedAt: { type: Date, default: Date.now }
    }]
}, { timestamps: true });

module.exports = mongoose.model('RecruiterAssessment', RecruiterAssessmentSchema);

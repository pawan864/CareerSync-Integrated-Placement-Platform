const mongoose = require('mongoose');

const RecruiterEvaluationSchema = new mongoose.Schema({
    recruiter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    candidateName: { type: String, required: true, trim: true },
    candidateEmail: { type: String, default: '', trim: true, lowercase: true },
    candidate: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    opportunityTitle: { type: String, default: '', trim: true },
    roundName: { type: String, default: 'Technical Interview', trim: true },
    technicalScore: { type: Number, min: 1, max: 10, default: 8 },
    problemSolvingScore: { type: Number, min: 1, max: 10, default: 8 },
    communicationScore: { type: Number, min: 1, max: 10, default: 8 },
    overallScore: { type: Number, min: 0, max: 100, default: 80 },
    recommendation: { type: String, enum: ['Strong Hire', 'Hire', 'Hold', 'No Hire'], default: 'Hire' },
    strengths: { type: String, default: '', trim: true },
    notes: { type: String, default: '', trim: true }
}, { timestamps: true });

module.exports = mongoose.model('RecruiterEvaluation', RecruiterEvaluationSchema);

const mongoose = require('mongoose');

const TpoSurveySchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Survey title is required'],
        trim: true
    },
    category: {
        type: String,
        enum: ['Placement Drive', 'Pre-Placement Training', 'Mock Interview', 'Portal Experience', 'General'],
        default: 'Placement Drive'
    },
    targetAudience: {
        type: String,
        default: 'All Students',
        trim: true
    },
    description: {
        type: String,
        default: '',
        trim: true
    },
    questions: [{
        type: String,
        trim: true
    }],
    status: {
        type: String,
        enum: ['Active', 'Closed'],
        default: 'Active'
    },
    responses: [{
        student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
        studentName: { type: String, required: true, trim: true },
        studentEmail: { type: String, default: '', trim: true },
        rating: { type: Number, min: 1, max: 5, required: true },
        feedback: { type: String, required: true, trim: true },
        submittedAt: { type: Date, default: Date.now }
    }],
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

TpoSurveySchema.index({ createdAt: -1 });
TpoSurveySchema.index({ institutionCode: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('TpoSurvey', TpoSurveySchema);

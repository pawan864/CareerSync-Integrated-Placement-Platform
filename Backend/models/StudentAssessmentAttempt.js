const mongoose = require('mongoose');

const StudentAssessmentAttemptSchema = new mongoose.Schema({
    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    assessmentKey: {
        type: String,
        required: true,
        trim: true
    },
    title: {
        type: String,
        required: true,
        trim: true
    },
    category: {
        type: String,
        enum: ['DSA & Coding', 'Aptitude & Reasoning', 'Core CS Fundamentals', 'Web & Full-Stack', 'Communication & HR'],
        default: 'DSA & Coding'
    },
    scorePercent: {
        type: Number,
        required: true,
        min: 0,
        max: 100
    },
    correctAnswers: {
        type: Number,
        default: 0
    },
    totalQuestions: {
        type: Number,
        default: 5
    },
    durationSeconds: {
        type: Number,
        default: 0
    },
    status: {
        type: String,
        enum: ['Passed', 'Needs Practice'],
        default: 'Passed'
    }
}, { timestamps: true });

module.exports = mongoose.model('StudentAssessmentAttempt', StudentAssessmentAttemptSchema);

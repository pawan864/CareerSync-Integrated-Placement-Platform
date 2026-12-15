const mongoose = require('mongoose');

const FacultyQuestionBankSchema = new mongoose.Schema({
    faculty: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    subject: { type: String, required: true, trim: true },
    topic: { type: String, default: 'Core Concepts', trim: true },
    difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Medium' },
    questionType: { type: String, enum: ['MCQ', 'Short Answer', 'Coding'], default: 'MCQ' },
    questionText: { type: String, required: true, trim: true },
    options: [{ type: String, trim: true }],
    correctAnswer: { type: String, default: '', trim: true },
    marks: { type: Number, default: 2 },
    institutionCode: { type: String, default: '', trim: true },
    college: { type: String, default: '', trim: true }
}, { timestamps: true });

module.exports = mongoose.model('FacultyQuestionBank', FacultyQuestionBankSchema);

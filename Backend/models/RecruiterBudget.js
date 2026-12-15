const mongoose = require('mongoose');

const RecruiterBudgetSchema = new mongoose.Schema({
    recruiter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    category: { type: String, enum: ['Campus Travel', 'Assessment Platform', 'Sponsorship & Talks', 'Branding & Swags', 'Sign-On Bonus', 'Other'], default: 'Campus Travel' },
    collegeName: { type: String, default: '', trim: true },
    allocatedAmount: { type: Number, default: 0 },
    spentAmount: { type: Number, default: 0 },
    driveDate: { type: String, default: '' },
    status: { type: String, enum: ['Planned', 'Approved', 'Settled'], default: 'Approved' },
    notes: { type: String, default: '', trim: true }
}, { timestamps: true });

module.exports = mongoose.model('RecruiterBudget', RecruiterBudgetSchema);

const mongoose = require('mongoose');

const RecruiterTeamMemberSchema = new mongoose.Schema({
    recruiter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    roleTitle: { type: String, enum: ['Hiring Manager', 'Technical Panelist', 'HR Recruiter', 'Campus Lead'], default: 'Technical Panelist' },
    permissions: {
        canShortlist: { type: Boolean, default: true },
        canInterview: { type: Boolean, default: true },
        canMakeOffer: { type: Boolean, default: false },
        canViewBudget: { type: Boolean, default: false }
    },
    isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('RecruiterTeamMember', RecruiterTeamMemberSchema);

const mongoose = require('mongoose');

const RecruiterAuditLogSchema = new mongoose.Schema({
    recruiter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    actorEmail: { type: String, default: '' },
    module: { type: String, required: true },
    action: { type: String, required: true },
    target: { type: String, default: '' },
    details: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('RecruiterAuditLog', RecruiterAuditLogSchema);

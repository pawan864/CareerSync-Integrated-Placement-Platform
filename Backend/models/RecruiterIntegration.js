const mongoose = require('mongoose');

const RecruiterIntegrationSchema = new mongoose.Schema({
    recruiter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    providerName: { type: String, required: true, trim: true },
    category: { type: String, enum: ['HRMS', 'ATS', 'Assessment Platform', 'Calendar & Video'], default: 'ATS' },
    endpointUrl: { type: String, default: '', trim: true },
    apiKeyMasked: { type: String, default: '••••••••••••', trim: true },
    status: { type: String, enum: ['Connected', 'Disconnected'], default: 'Connected' },
    lastSyncedAt: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('RecruiterIntegration', RecruiterIntegrationSchema);

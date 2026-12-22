const mongoose = require('mongoose');

const AdminActivityLogSchema = new mongoose.Schema({
    actorName: {
        type: String,
        default: 'Administrator'
    },
    actorEmail: {
        type: String,
        default: 'admin@careersync.com'
    },
    actorRole: {
        type: String,
        default: 'admin'
    },
    module: {
        type: String,
        required: true,
        trim: true
    },
    action: {
        type: String,
        required: true,
        trim: true
    },
    target: {
        type: String,
        default: ''
    },
    details: {
        type: String,
        default: ''
    },
    status: {
        type: String,
        enum: ['success', 'warning', 'error', 'info'],
        default: 'success'
    },
    metadata: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    }
}, { timestamps: true });

AdminActivityLogSchema.index({ createdAt: -1 });
AdminActivityLogSchema.index({ module: 1, createdAt: -1 });

module.exports = mongoose.model('AdminActivityLog', AdminActivityLogSchema);

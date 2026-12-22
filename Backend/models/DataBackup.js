const mongoose = require('mongoose');

const DataBackupSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        default: '',
        trim: true
    },
    backupType: {
        type: String,
        enum: ['full', 'selected'],
        default: 'full'
    },
    collectionsIncluded: [{
        type: String
    }],
    recordCounts: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    totalRecords: {
        type: Number,
        default: 0
    },
    sizeBytes: {
        type: Number,
        default: 0
    },
    snapshotData: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    status: {
        type: String,
        enum: ['completed', 'restored', 'failed'],
        default: 'completed'
    },
    createdBy: {
        type: String,
        default: 'Administrator'
    },
    lastRestoredAt: {
        type: Date,
        default: null
    },
    lastRestoredBy: {
        type: String,
        default: ''
    },
    restoreCount: {
        type: Number,
        default: 0
    }
}, { timestamps: true });

DataBackupSchema.index({ createdAt: -1 });

module.exports = mongoose.model('DataBackup', DataBackupSchema);

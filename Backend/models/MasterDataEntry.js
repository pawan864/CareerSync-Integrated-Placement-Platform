const mongoose = require('mongoose');

const MasterDataEntrySchema = new mongoose.Schema({
    category: {
        type: String,
        required: true,
        enum: ['skills', 'branches', 'courses', 'industries', 'job_types', 'locations'],
        index: true
    },
    name: {
        type: String,
        required: [true, 'Entry name is required'],
        trim: true
    },
    code: {
        type: String,
        default: '',
        trim: true,
        uppercase: true
    },
    description: {
        type: String,
        default: '',
        trim: true
    },
    metadata: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    sortOrder: {
        type: Number,
        default: 0
    },
    isActive: {
        type: Boolean,
        default: true
    },
    updatedBy: {
        type: String,
        default: 'Administrator'
    }
}, { timestamps: true });

MasterDataEntrySchema.index({ category: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('MasterDataEntry', MasterDataEntrySchema);

/**
 * CareerSync Capstone Project
 * 
 * @module Backend/Models/TrainingBootcamp
 * @description Mongoose schema for TPO Pre-Placement Bootcamps & Drills.
 */
const mongoose = require('mongoose');

const TrainingBootcampSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Bootcamp title is required'],
        trim: true
    },
    trainer: {
        type: String,
        required: [true, 'Trainer name is required'],
        trim: true
    },
    topicFocus: {
        type: String,
        default: '',
        trim: true
    },
    enrolledStudents: {
        type: Number,
        default: 0
    },
    startDate: {
        type: String,
        required: true
    },
    endDate: {
        type: String,
        required: true
    },
    status: {
        type: String,
        enum: ['Scheduled', 'Ongoing', 'Active Drills', 'Completed'],
        default: 'Scheduled'
    },
    targetBatch: {
        type: String,
        default: 'All Batches'
    },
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

TrainingBootcampSchema.index({ createdAt: -1 });
TrainingBootcampSchema.index({ institutionCode: 1, startDate: 1 });

module.exports = mongoose.model('TrainingBootcamp', TrainingBootcampSchema);

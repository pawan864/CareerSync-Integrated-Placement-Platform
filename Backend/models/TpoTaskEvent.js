const mongoose = require('mongoose');

const TpoTaskEventSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Title is required'],
        trim: true
    },
    itemType: {
        type: String,
        enum: ['Task', 'Drive', 'Pre-Placement Talk', 'Assessment', 'Meeting', 'Deadline'],
        default: 'Task'
    },
    eventDate: {
        type: String,
        required: true
    },
    eventTime: {
        type: String,
        default: '10:00 AM'
    },
    venue: {
        type: String,
        default: '',
        trim: true
    },
    priority: {
        type: String,
        enum: ['Low', 'Medium', 'High'],
        default: 'Medium'
    },
    status: {
        type: String,
        enum: ['Pending', 'In Progress', 'Completed', 'Cancelled'],
        default: 'Pending'
    },
    assignedTo: {
        type: String,
        default: 'Placement Cell',
        trim: true
    },
    description: {
        type: String,
        default: '',
        trim: true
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

TpoTaskEventSchema.index({ createdAt: -1 });
TpoTaskEventSchema.index({ institutionCode: 1, eventDate: 1 });

module.exports = mongoose.model('TpoTaskEvent', TpoTaskEventSchema);

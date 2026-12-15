const mongoose = require('mongoose');

const StudentAchievementSchema = new mongoose.Schema({
    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    title: {
        type: String,
        required: [true, 'Achievement title is required'],
        trim: true
    },
    category: {
        type: String,
        enum: ['Hackathon', 'Award', 'Competition', 'Publication', 'Scholarship', 'Leadership'],
        default: 'Hackathon'
    },
    issuer: {
        type: String,
        default: '',
        trim: true
    },
    level: {
        type: String,
        enum: ['Campus', 'State', 'National', 'International'],
        default: 'Campus'
    },
    achievedDate: {
        type: String,
        default: ''
    },
    description: {
        type: String,
        default: '',
        trim: true
    },
    proofUrl: {
        type: String,
        default: '',
        trim: true
    }
}, { timestamps: true });

module.exports = mongoose.model('StudentAchievement', StudentAchievementSchema);

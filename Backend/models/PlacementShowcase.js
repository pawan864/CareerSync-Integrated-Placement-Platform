const mongoose = require('mongoose');

const SelectedStudentSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        batch: { type: String, default: '2026', trim: true },
        degree: { type: String, default: '', trim: true },
        college: { type: String, default: '', trim: true },
        company: { type: String, default: '', trim: true },
        role: { type: String, default: '', trim: true },
        ctc: { type: String, default: '', trim: true },
        photo: { type: String, default: '', trim: true },
        isVisible: { type: Boolean, default: true }
    },
    { _id: true }
);

const LiveUpdateSchema = new mongoose.Schema(
    {
        text: { type: String, required: true, trim: true },
        badge: { type: String, default: '', trim: true },
        isActive: { type: Boolean, default: true }
    },
    { _id: true }
);

const PlacementShowcaseSchema = new mongoose.Schema(
    {
        key: { type: String, default: 'global', unique: true, index: true },
        // Top Student Selections section header
        eyebrow: { type: String, default: 'Placement Highlights · Class of 2026', trim: true },
        heading: { type: String, default: 'Notable Campus Placements', trim: true },
        subtitle: {
            type: String,
            default: 'Graduates securing full-time roles across engineering, product, analytics, and consulting.',
            trim: true
        },
        ctaLabel: { type: String, default: 'View placement drives', trim: true },
        ctaLink: { type: String, default: '/jobs', trim: true },

        // Left editorial news text block
        newsEyebrow: { type: String, default: 'Campus Noticeboard', trim: true },
        newsHeading: { type: String, default: 'Placement News and Updates', trim: true },
        newsDescription: {
            type: String,
            default:
                'Stay informed with real-time selection announcements, upcoming recruitment drive schedules, pre-placement talk circulars, and final offer clearances published directly from the placement cell.',
            trim: true
        },
        newsLinkLabel: { type: String, default: 'View all notices', trim: true },
        newsLinkHref: { type: String, default: '/support', trim: true },

        // Right upward-scrolling card settings
        liveCardTitle: { type: String, default: 'Placements', trim: true },
        liveStatusLabel: { type: String, default: 'Live Updates', trim: true },
        scrollDurationSeconds: { type: Number, default: 20, min: 8, max: 90 },

        // Dynamic lists
        students: { type: [SelectedStudentSchema], default: [] },
        updates: { type: [LiveUpdateSchema], default: [] },
        updatedBy: { type: String, default: 'System' }
    },
    { timestamps: true }
);

module.exports = mongoose.model('PlacementShowcase', PlacementShowcaseSchema);

const mongoose = require('mongoose');

const FacultyLessonPlanSchema = new mongoose.Schema({
    faculty: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    courseName: { type: String, required: true, trim: true },
    subjectCode: { type: String, default: '', trim: true, uppercase: true },
    semester: { type: String, default: 'Sem 6', trim: true },
    unitNumber: { type: String, default: 'Unit 1', trim: true },
    topicTitle: { type: String, required: true, trim: true },
    objectives: { type: String, default: '', trim: true },
    scheduledDate: { type: String, required: true },
    durationMinutes: { type: Number, default: 60 },
    resourcesUrl: { type: String, default: '', trim: true },
    status: { type: String, enum: ['Planned', 'In Progress', 'Completed'], default: 'Planned' },
    institutionCode: { type: String, default: '', trim: true },
    college: { type: String, default: '', trim: true }
}, { timestamps: true });

module.exports = mongoose.model('FacultyLessonPlan', FacultyLessonPlanSchema);

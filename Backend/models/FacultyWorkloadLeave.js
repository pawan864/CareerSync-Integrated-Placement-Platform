const mongoose = require('mongoose');

const FacultyWorkloadLeaveSchema = new mongoose.Schema({
    faculty: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    entryKind: { type: String, enum: ['workload', 'leave'], required: true },
    // Workload fields
    courseName: { type: String, default: '', trim: true },
    subjectCode: { type: String, default: '', trim: true, uppercase: true },
    section: { type: String, default: 'Section A', trim: true },
    semester: { type: String, default: 'Sem 6', trim: true },
    weeklyHours: { type: Number, default: 4 },
    labHours: { type: Number, default: 2 },
    // Leave fields
    leaveType: { type: String, enum: ['Casual Leave', 'Academic / FDP', 'Medical Leave', 'Earned Leave'], default: 'Casual Leave' },
    startDate: { type: String, default: '' },
    endDate: { type: String, default: '' },
    substituteFaculty: { type: String, default: '', trim: true },
    reason: { type: String, default: '', trim: true },
    status: { type: String, enum: ['Active', 'Completed', 'Pending', 'Approved', 'Rejected'], default: 'Active' },
    institutionCode: { type: String, default: '', trim: true },
    college: { type: String, default: '', trim: true }
}, { timestamps: true });

module.exports = mongoose.model('FacultyWorkloadLeave', FacultyWorkloadLeaveSchema);

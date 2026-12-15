const mongoose = require('mongoose');

const FacultyAttendanceSchema = new mongoose.Schema({
    faculty: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    courseName: { type: String, required: true, trim: true },
    subjectCode: { type: String, default: '', trim: true, uppercase: true },
    sessionDate: { type: String, required: true },
    topicCovered: { type: String, default: '', trim: true },
    records: [{
        student: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        studentName: { type: String, required: true },
        studentEmail: { type: String, default: '' },
        studentId: { type: String, default: '' },
        status: { type: String, enum: ['Present', 'Absent', 'Late'], default: 'Present' },
        remarks: { type: String, default: '' }
    }],
    institutionCode: { type: String, default: '', trim: true },
    college: { type: String, default: '', trim: true }
}, { timestamps: true });

module.exports = mongoose.model('FacultyAttendance', FacultyAttendanceSchema);

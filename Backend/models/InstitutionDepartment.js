const mongoose = require('mongoose');

const DepartmentSubSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    code: {
        type: String,
        default: '',
        trim: true,
        uppercase: true
    },
    hodName: {
        type: String,
        default: '',
        trim: true
    },
    hodEmail: {
        type: String,
        default: '',
        trim: true,
        lowercase: true
    },
    intakeCapacity: {
        type: Number,
        default: 60
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, { timestamps: true });

const InstitutionDepartmentSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Institution name is required'],
        trim: true
    },
    institutionCode: {
        type: String,
        required: [true, 'Institution code is required'],
        unique: true,
        trim: true,
        uppercase: true
    },
    type: {
        type: String,
        enum: ['University', 'Engineering College', 'Autonomous Institute', 'Polytechnic', 'Business School', 'Other'],
        default: 'Engineering College'
    },
    city: {
        type: String,
        default: '',
        trim: true
    },
    state: {
        type: String,
        default: '',
        trim: true
    },
    accreditation: {
        type: String,
        default: 'NAAC Accredited',
        trim: true
    },
    tpoName: {
        type: String,
        default: '',
        trim: true
    },
    contactEmail: {
        type: String,
        default: '',
        trim: true,
        lowercase: true
    },
    contactPhone: {
        type: String,
        default: '',
        trim: true
    },
    isActive: {
        type: Boolean,
        default: true
    },
    departments: [DepartmentSubSchema],
    createdBy: {
        type: String,
        default: 'Administrator'
    }
}, { timestamps: true });

module.exports = mongoose.model('InstitutionDepartment', InstitutionDepartmentSchema);

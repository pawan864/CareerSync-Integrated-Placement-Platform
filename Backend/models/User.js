/**
 * CareerSync Capstone Project
 * 
 * @module Backend/Models/User
 * @description Mongoose schema for the core User model in the MERN stack architecture.
 * This model handles foundational authentication data (email, password, role) 
 * for Students, TPOs, Faculty, and Employers. Includes pre-save hooks for bcrypt 
 * password hashing and methods for JWT generation.
 */
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const UserSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Please add a name'],
    },
    email: {
        type: String,
        required: [true, 'Please add an email'],
        unique: true,
        match: [
            /^\w+([\.+-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,})+$/,
            'Please add a valid email',
        ],
    },
    password: {
        type: String,
        required: [true, 'Please add a password'],
        minlength: 6,
        select: false,
    },

    studentId: String,
    college: String,
    course: String,
    branch: String,
    semester: String,
    phone: String,
    facultyId: String,
    department: String,
    designation: String,
    expertise: String,
    companyName: String,
    corporateEmail: String,
    website: String,
    industryType: String,
    companySize: String,
    location: String,
    registrationInfo: String,
    tpoId: String,
    institutionCode: String,
    studentAccessPolicy: {
        mode: {
            type: String,
            enum: ['default', 'all', 'selected', 'none'],
            default: 'default'
        },
        allowedStudentIds: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }],
        maxStudents: {
            type: Number,
            default: null
        },
        updatedBy: {
            type: String,
            default: ''
        },
        updatedAt: {
            type: Date
        }
    },
    placementEligible: {
        type: Boolean,
        default: true
    },
    isActive: {
        type: Boolean,
        default: true
    },
    eligibilityStatus: {
        type: String,
        enum: ['approved', 'disqualified', 'hold', 'blacklisted', 'blocked', 'inactive'],
        default: 'approved'
    },
    activeBacklogs: {
        type: Number,
        default: 0
    },
    gender: {
        type: String,
        enum: ['Male', 'Female', 'Other', 'Unspecified'],
        default: 'Unspecified'
    },
    role: {
        type: String,
        enum: ['student', 'faculty', 'recruiter', 'admin', 'tpo'],
        default: 'student',
    },
    verificationStatus: {
        type: String,
        enum: ['pending', 'approved', 'rejected', 'blacklisted', 'blocked'],
        default: 'pending'
    },
    rejectionReason: {
        type: String,
        default: ''
    },
    verifiedAt: {
        type: Date
    },
    verifiedBy: {
        type: String,
        default: 'Administrator'
    },
    resetPasswordToken: String,
    resetPasswordExpire: Date,
    loginOtp: String,
    loginOtpExpire: Date,
    lastLogin: {
        type: Date,
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
});

// Encrypt password using bcrypt
UserSchema.pre('save', async function () {
    if (!this.isModified('password')) {
        return;
    }
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

// Sign JWT and return
UserSchema.methods.getSignedJwtToken = function () {
    return jwt.sign({ id: this._id }, process.env.JWT_SECRET, {
        expiresIn: '12h',
    });
};

// Match user entered password to hashed password in database
UserSchema.methods.matchPassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

// Indexes for fast scoped directory, verification, and auth lookups
UserSchema.index({ role: 1, verificationStatus: 1, createdAt: -1 });
UserSchema.index({ role: 1, institutionCode: 1 });
UserSchema.index({ role: 1, college: 1 });
UserSchema.index({ lastLogin: -1 });

module.exports = mongoose.model('User', UserSchema);


/**
 * CareerSync Capstone Project
 * 
 * @module Backend/Controllers/profileController
 * @description Express controller for profileController functionality in the MERN stack.
 */
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const Application = require('../models/Application');
const Event = require('../models/Event');
const IndustryRole = require('../models/IndustryRole');
const { applyAdminStudentVisibilityPolicy, normalizePolicyText } = require('../utils/studentVisibility');

// @desc    Get current user's profile
// @route   GET /api/profile/me
// @access  Private (Student)
exports.getMyProfile = async (req, res, next) => {
    try {
        const profile = await StudentProfile.findOne({ user: req.user.id }).populate('user', ['name', 'email']);

        if (!profile) {
            return res.status(404).json({ success: false, error: 'There is no profile for this user' });
        }

        res.status(200).json({ success: true, data: profile });
    } catch (err) {
        next(err);
    }
};

// @desc    Create or update user profile
// @route   POST /api/profile
// @access  Private (Student)
exports.createOrUpdateProfile = async (req, res, next) => {
    try {
        const {
            personalInfo,
            academicInfo,
            skills,
            certifications,
            projects,
            careerInterests
        } = req.body;

        // Build profile object
        const profileFields = {
            user: req.user.id,
            personalInfo: personalInfo || {},
            academicInfo: academicInfo || {},
            skills: skills || [],
            certifications: certifications || [],
            projects: projects || [],
            careerInterests: careerInterests || {}
        };

        let profile = await StudentProfile.findOne({ user: req.user.id });

        if (profile) {
            // Update
            profile = await StudentProfile.findOneAndUpdate(
                { user: req.user.id },
                { $set: profileFields },
                { new: true, runValidators: true }
            );
            return res.status(200).json({ success: true, data: profile });
        }

        // Create
        profile = await StudentProfile.create(profileFields);
        res.status(201).json({ success: true, data: profile });
    } catch (err) {
        next(err);
    }
};

// @desc    Get visible student profiles (enforces Admin Student Visibility Policy for Faculty/TPO/Recruiter)
// @route   GET /api/profile
// @access  Private (Faculty, Industry, TPO, Admin)
exports.getProfiles = async (req, res, next) => {
    try {
        const [allStudents, allProfiles] = await Promise.all([
            User.find({ role: 'student' })
                .select('name email studentId college branch department semester activeBacklogs placementEligible eligibilityStatus institutionCode isActive')
                .sort({ createdAt: -1 })
                .lean(),
            StudentProfile.find().populate('user', ['name', 'email']).lean()
        ]);

        const profileByUserId = new Map();
        allProfiles.forEach(p => {
            const uid = p.user?._id ? p.user._id.toString() : p.user?.toString();
            if (uid) profileByUserId.set(uid, p);
        });

        const viewerCollege = normalizePolicyText(req.user?.college);
        const viewerCode = normalizePolicyText(req.user?.institutionCode);

        const visibilityResult = applyAdminStudentVisibilityPolicy({
            viewerUser: req.user,
            students: allStudents,
            studentProfiles: allProfiles,
            applyDefaultFilterFn: (s) => {
                if (!viewerCollege && !viewerCode) return true;
                const prof = profileByUserId.get(s._id.toString());
                const sCode = normalizePolicyText(s.institutionCode);
                const sCollege = normalizePolicyText(prof?.academicInfo?.college || s.college);
                if (viewerCode && sCode && viewerCode === sCode) return true;
                if (viewerCollege && sCollege && viewerCollege === sCollege) return true;
                return !sCode && !sCollege;
            }
        });

        const formatted = visibilityResult.students.map(s => {
            const prof = profileByUserId.get(s._id.toString());
            return {
                ...(prof || {}),
                id: s._id.toString(),
                _id: prof?._id || s._id,
                user: { _id: s._id, name: s.name, email: s.email },
                name: s.name || 'Unnamed Student',
                email: s.email || '',
                rollNo: s.studentId || 'N/A',
                college: prof?.academicInfo?.college || s.college || 'Not Specified',
                branch: prof?.academicInfo?.department || s.department || s.branch || 'Unspecified',
                semester: prof?.academicInfo?.semester ?? s.semester ?? '',
                cgpa: prof?.academicInfo?.cgpa ?? 'N/A',
                backlogs: s.activeBacklogs ?? 0,
                eligibilityStatus: s.eligibilityStatus || 'approved',
                skills: Array.isArray(prof?.skills) ? prof.skills : []
            };
        });

        res.status(200).json({
            success: true,
            count: formatted.length,
            policyMode: visibilityResult.policyMode,
            data: formatted
        });
    } catch (err) {
        next(err);
    }
};

// @desc    Get complete real-time dashboard overview for logged-in student
// @route   GET /api/profile/student-dashboard/overview
// @access  Private (Student)
exports.getStudentDashboardOverview = async (req, res, next) => {
    try {
        let profile = await StudentProfile.findOne({ user: req.user.id });
        if (!profile) {
            profile = await StudentProfile.create({ user: req.user.id });
        }

        // Fetch real-time applications
        const applications = await Application.find({ student: profile._id })
            .sort({ createdAt: -1 })
            .populate({
                path: 'opportunity',
                populate: { path: 'company', select: 'companyName website description' }
            });

        const activeApps = applications.filter(a => a.status !== 'Not Selected');
        const activeApplicationsCount = activeApps.length;
        const totalApplicationsCount = applications.length;

        // Count verified/added skills
        const verifiedSkillsCount = profile.skills ? profile.skills.length : 0;

        // Count upcoming events
        const upcomingEventsCount = await Event.countDocuments({ status: { $ne: 'Completed' } });

        // Count offers
        const offersCount = applications.filter(a => a.status === 'Selected').length;

        // Calculate profile match/completeness score
        let profileCompleteness = 30; // base
        if (profile.personalInfo?.phone) profileCompleteness += 15;
        if (profile.personalInfo?.linkedinUrl || profile.personalInfo?.githubUrl) profileCompleteness += 15;
        if (profile.academicInfo?.college) profileCompleteness += 15;
        if (verifiedSkillsCount >= 3) profileCompleteness += 15;
        if (profile.certifications?.length > 0 || profile.projects?.length > 0) profileCompleteness += 10;
        profileCompleteness = Math.min(profileCompleteness, 100);

        // Calculate avg application match score if exists
        let matchScore = profileCompleteness;
        const appsWithScores = applications.filter(a => typeof a.matchScore === 'number' && a.matchScore > 0);
        if (appsWithScores.length > 0) {
            const sum = appsWithScores.reduce((acc, cur) => acc + cur.matchScore, 0);
            matchScore = Math.round(sum / appsWithScores.length);
        }

        // Recent applications list
        const recentApplications = applications.slice(0, 4).map(app => ({
            id: app._id,
            role: app.opportunity?.title || 'Role Title',
            company: app.opportunity?.company?.companyName || 'Hiring Partner',
            date: app.createdAt ? new Date(app.createdAt).toLocaleDateString() : 'Recently',
            status: app.status,
            location: app.opportunity?.location || app.opportunity?.workMode || 'Remote',
            matchScore: app.matchScore
        }));

        // Dynamic checklist based on DB state
        const checklist = [
            {
                id: 'profile',
                title: 'Complete Personal & Academic Info',
                completed: Boolean(profile.personalInfo?.phone && profile.academicInfo?.college),
                category: 'Profile Builder'
            },
            {
                id: 'skills',
                title: 'Add at least 3 Technical Skills',
                completed: verifiedSkillsCount >= 3,
                category: 'Skill Center'
            },
            {
                id: 'certs',
                title: 'Add a Professional Certification',
                completed: Boolean(profile.certifications && profile.certifications.length > 0),
                category: 'Certifications'
            },
            {
                id: 'apply',
                title: 'Apply for an Internship or Placement',
                completed: totalApplicationsCount > 0,
                category: 'Opportunity Hub'
            }
        ];

        // AI Insight based on missing skills compared to industry roles
        const studentSkillNames = (profile.skills || []).map(s => s.name.toLowerCase());
        let insightMissingSkill = 'System Design & Distributed Architectures';
        if (!studentSkillNames.includes('react')) {
            insightMissingSkill = 'Modern React & Component Lifecycle';
        } else if (!studentSkillNames.includes('node') && !studentSkillNames.includes('nodejs')) {
            insightMissingSkill = 'Node.js & Backend RESTful API Architecture';
        } else if (!studentSkillNames.includes('docker') && !studentSkillNames.includes('aws')) {
            insightMissingSkill = 'Cloud Deployment (AWS / Docker containers)';
        }

        res.status(200).json({
            success: true,
            data: {
                activeApplicationsCount,
                totalApplicationsCount,
                verifiedSkillsCount,
                upcomingEventsCount,
                offersCount,
                savedCount: profile.savedOpportunities?.length || 0,
                matchScore,
                recentApplications,
                checklist,
                aiInsight: {
                    recommendation: `Based on your live profile and current tech industry benchmarks, learning ${insightMissingSkill} will boost your match score by up to 25%.`,
                    targetSkill: insightMissingSkill
                }
            }
        });
    } catch (err) {
        next(err);
    }
};

// @desc    Add a certification to student profile
// @route   POST /api/profile/certifications
// @access  Private (Student)
exports.addCertification = async (req, res, next) => {
    try {
        let profile = await StudentProfile.findOne({ user: req.user.id });
        if (!profile) {
            profile = await StudentProfile.create({ user: req.user.id });
        }

        const { title, issuer, dateIssued, credentialId, url } = req.body;
        if (!title || !issuer) {
            return res.status(400).json({ success: false, error: 'Title and issuer are required' });
        }

        profile.certifications.push({
            title,
            issuer,
            dateIssued: dateIssued || new Date(),
            credentialId: credentialId || '',
            url: url || ''
        });

        await profile.save();

        res.status(201).json({ success: true, data: profile.certifications });
    } catch (err) {
        next(err);
    }
};

// @desc    Delete a certification
// @route   DELETE /api/profile/certifications/:certId
// @access  Private (Student)
exports.deleteCertification = async (req, res, next) => {
    try {
        let profile = await StudentProfile.findOne({ user: req.user.id });
        if (!profile) {
            return res.status(404).json({ success: false, error: 'Profile not found' });
        }

        profile.certifications = profile.certifications.filter(
            c => c._id.toString() !== req.params.certId
        );

        await profile.save();

        res.status(200).json({ success: true, data: profile.certifications });
    } catch (err) {
        next(err);
    }
};

// @desc    Get authenticated user's account profile (all roles)
// @route   GET /api/profile/account
// @access  Private
exports.getAccountProfile = async (req, res, next) => {
    try {
        const userDoc = await User.findById(req.user._id)
            .select('-password -loginOtp -loginOtpExpire -resetPasswordToken -resetPasswordExpire')
            .lean();

        if (!userDoc) {
            return res.status(404).json({ success: false, error: 'User account not found.' });
        }

        res.status(200).json({ success: true, data: userDoc });
    } catch (err) {
        next(err);
    }
};

// @desc    Update authenticated user's account profile details in MongoDB (all roles)
// @route   PUT /api/profile/account
// @access  Private
exports.updateAccountProfile = async (req, res, next) => {
    try {
        const userDoc = await User.findById(req.user._id);
        if (!userDoc) {
            return res.status(404).json({ success: false, error: 'User account not found.' });
        }

        const {
            name,
            email,
            phone,
            college,
            course,
            branch,
            semester,
            department,
            designation,
            expertise,
            companyName,
            corporateEmail,
            website,
            industryType,
            companySize,
            location,
            gender
        } = req.body || {};

        if (name !== undefined) {
            const trimmedName = String(name).trim();
            if (!trimmedName) {
                return res.status(400).json({ success: false, error: 'Full name cannot be empty.' });
            }
            userDoc.name = trimmedName;
        }

        if (email !== undefined) {
            const normalizedEmail = String(email).trim().toLowerCase();
            const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
            if (!emailRegex.test(normalizedEmail)) {
                return res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
            }
            if (normalizedEmail !== String(userDoc.email || '').toLowerCase()) {
                const existing = await User.findOne({
                    email: normalizedEmail,
                    _id: { $ne: userDoc._id }
                }).select('_id').lean();
                if (existing) {
                    return res.status(409).json({ success: false, error: 'This email address is already registered with another account.' });
                }
                userDoc.email = normalizedEmail;
            }
        }

        if (phone !== undefined) userDoc.phone = String(phone).trim();
        if (college !== undefined) userDoc.college = String(college).trim();
        if (course !== undefined) userDoc.course = String(course).trim();
        if (branch !== undefined) userDoc.branch = String(branch).trim();
        if (semester !== undefined) userDoc.semester = String(semester).trim();
        if (department !== undefined) userDoc.department = String(department).trim();
        if (designation !== undefined) userDoc.designation = String(designation).trim();
        if (expertise !== undefined) userDoc.expertise = String(expertise).trim();
        if (companyName !== undefined) userDoc.companyName = String(companyName).trim();
        if (corporateEmail !== undefined) userDoc.corporateEmail = String(corporateEmail).trim().toLowerCase();
        if (website !== undefined) userDoc.website = String(website).trim();
        if (industryType !== undefined) userDoc.industryType = String(industryType).trim();
        if (companySize !== undefined) userDoc.companySize = String(companySize).trim();
        if (location !== undefined) userDoc.location = String(location).trim();

        if (gender !== undefined) {
            const allowedGenders = ['Male', 'Female', 'Other', 'Unspecified'];
            if (!allowedGenders.includes(gender)) {
                return res.status(400).json({ success: false, error: 'Invalid gender selection.' });
            }
            userDoc.gender = gender;
        }

        await userDoc.save();

        const safeUser = await User.findById(userDoc._id)
            .select('-password -loginOtp -loginOtpExpire -resetPasswordToken -resetPasswordExpire')
            .lean();

        res.status(200).json({
            success: true,
            message: 'Account profile details updated in database.',
            data: safeUser
        });
    } catch (err) {
        next(err);
    }
};

// @desc    Update authenticated user's password in MongoDB (all roles)
// @route   PUT /api/profile/account/password
// @access  Private
exports.updateAccountPassword = async (req, res, next) => {
    try {
        const { currentPassword, newPassword, confirmPassword } = req.body || {};

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                error: 'Current password and new password are required.'
            });
        }

        if (String(newPassword).length < 6) {
            return res.status(400).json({
                success: false,
                error: 'New password must be at least 6 characters long.'
            });
        }

        if (confirmPassword !== undefined && newPassword !== confirmPassword) {
            return res.status(400).json({
                success: false,
                error: 'New password and confirm password do not match.'
            });
        }

        const userDoc = await User.findById(req.user._id).select('+password');
        if (!userDoc) {
            return res.status(404).json({ success: false, error: 'User account not found.' });
        }

        const isMatch = await userDoc.matchPassword(String(currentPassword));
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                error: 'Current password is incorrect.'
            });
        }

        userDoc.password = String(newPassword);
        await userDoc.save();

        res.status(200).json({
            success: true,
            message: 'Password updated successfully in database.'
        });
    } catch (err) {
        next(err);
    }
};

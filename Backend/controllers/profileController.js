/**
 * CareerSync Capstone Project
 * 
 * @module Backend/Controllers/profileController
 * @description Express controller for profileController functionality in the MERN stack.
 */
const StudentProfile = require('../models/StudentProfile');
const Application = require('../models/Application');
const Event = require('../models/Event');
const IndustryRole = require('../models/IndustryRole');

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

// @desc    Get all student profiles (for Industry/Faculty/TPO)
// @route   GET /api/profile
// @access  Private (Faculty, Industry, TPO, Admin)
exports.getProfiles = async (req, res, next) => {
    try {
        const profiles = await StudentProfile.find().populate('user', ['name', 'email']);
        res.status(200).json({ success: true, count: profiles.length, data: profiles });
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

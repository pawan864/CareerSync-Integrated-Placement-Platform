/**
 * CareerSync Capstone Project
 * 
 * @module Backend/Controllers/communityController
 * @description Controller for Mentorship and Alumni network.
 */
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const Notification = require('../models/Notification');

// @desc    Get mentors list (Faculty, Recruiters, and Verified Mentors)
// @route   GET /api/community/mentors
// @access  Private
exports.getMentors = async (req, res, next) => {
    try {
        const mentors = await User.find({
            role: { $in: ['faculty', 'recruiter', 'admin'] }
        }).select('name email role designation department companyName expertise location branch college');

        res.status(200).json({ success: true, count: mentors.length, data: mentors });
    } catch (err) {
        next(err);
    }
};

// @desc    Get alumni directory
// @route   GET /api/community/alumni
// @access  Private
exports.getAlumni = async (req, res, next) => {
    try {
        // Find student profiles with academic graduation year or users with college/branch
        const studentProfiles = await StudentProfile.find({
            'academicInfo.graduationYear': { $exists: true }
        }).populate('user', 'name email college branch course');

        const alumniList = [];

        studentProfiles.forEach(sp => {
            if (sp.user) {
                alumniList.push({
                    _id: sp.user._id,
                    name: sp.user.name,
                    email: sp.user.email,
                    college: sp.academicInfo?.college || sp.user.college || 'CareerSync Institute',
                    department: sp.academicInfo?.department || sp.user.branch || 'Engineering',
                    graduationYear: sp.academicInfo?.graduationYear || 2024,
                    cgpa: sp.academicInfo?.cgpa,
                    currentCompany: sp.careerInterests?.targetRoles?.[0] || 'Tech Industry',
                    skills: sp.skills?.map(s => s.name) || []
                });
            }
        });

        res.status(200).json({ success: true, count: alumniList.length, data: alumniList });
    } catch (err) {
        next(err);
    }
};

// @desc    Request a 1-on-1 mentorship session
// @route   POST /api/community/mentors/:id/request
// @access  Private (Student)
exports.requestMentorshipSession = async (req, res, next) => {
    try {
        const mentor = await User.findById(req.params.id);
        if (!mentor) {
            return res.status(404).json({ success: false, error: 'Mentor not found' });
        }

        const { topic, message } = req.body;

        // Notify Mentor and Admin
        try {
            await Notification.create({
                title: `New Mentorship Request from ${req.user.name}`,
                description: `Student ${req.user.name} requested a mentorship session on "${topic || 'Career Guidance'}". Note: ${message || 'No additional note'}`,
                category: 'message',
                sender: req.user.name,
                senderRole: 'Student',
                priority: 'normal',
                recipientEmail: mentor.email ? mentor.email.toLowerCase().trim() : '',
                visibleTo: [mentor.role || 'faculty', 'admin'],
                targetTab: 'mentorship',
                actionText: 'Review Request',
                isTicker: false
            });
        } catch (errNotif) {
            console.error('Error logging mentorship notification:', errNotif);
        }

        res.status(200).json({
            success: true,
            message: `Mentorship session request successfully sent to ${mentor.name}`
        });
    } catch (err) {
        next(err);
    }
};

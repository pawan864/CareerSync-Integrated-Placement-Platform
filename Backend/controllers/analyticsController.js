/**
 * CareerSync Capstone Project
 * 
 * @module Backend/Controllers/analyticsController
 * @description Express controller for analyticsController functionality in the MERN stack.
 */
const StudentProfile = require('../models/StudentProfile');
const Opportunity = require('../models/Opportunity');
const Application = require('../models/Application');
const CompanyProfile = require('../models/CompanyProfile');

// @desc    Get dashboard analytics for Faculty / TPO / Admin
// @route   GET /api/analytics
// @access  Private (Faculty, TPO, Admin)
exports.getAnalytics = async (req, res, next) => {
    try {
        // Basic Stats + Aggregations in parallel
        const [totalStudents, totalCompanies, totalOpportunities, totalApplications, statusAgg, skillAgg] = await Promise.all([
            StudentProfile.countDocuments(),
            CompanyProfile.countDocuments(),
            Opportunity.countDocuments(),
            Application.countDocuments(),
            Application.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
            Opportunity.aggregate([
                { $unwind: '$requiredSkills' },
                { $match: { 'requiredSkills.name': { $type: 'string', $ne: '' } } },
                { $group: { _id: { $toLower: '$requiredSkills.name' }, count: { $sum: 1 } } },
                { $sort: { count: -1 } },
                { $limit: 5 }
            ])
        ]);

        const appStatus = {
            Applied: 0,
            Shortlisted: 0,
            Interview: 0,
            Selected: 0,
            'Not Selected': 0
        };
        statusAgg.forEach((row) => {
            if (row?._id && appStatus[row._id] !== undefined) {
                appStatus[row._id] = row.count;
            }
        });

        const topRequiredSkills = skillAgg.map((item) => ({ name: item._id, count: item.count }));

        res.status(200).json({
            success: true,
            data: {
                overview: {
                    totalStudents,
                    totalCompanies,
                    totalOpportunities,
                    totalApplications,
                    placements: appStatus.Selected
                },
                applicationStatus: appStatus,
                topRequiredSkills
            }
        });
    } catch (err) {
        next(err);
    }
};

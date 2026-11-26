/**
 * CareerSync Capstone Project
 * 
 * @module Backend/Controllers/companyController
 * @description Controller for company profiles, insights, and active recruiting opportunities.
 */
const CompanyProfile = require('../models/CompanyProfile');
const Opportunity = require('../models/Opportunity');

// @desc    Get all companies with active job counts
// @route   GET /api/companies
// @access  Private
exports.getCompanies = async (req, res, next) => {
    try {
        const companies = await CompanyProfile.find().populate('user', 'name email');
        
        const results = await Promise.all(companies.map(async (company) => {
            const compObj = company.toObject();
            const openRolesCount = await Opportunity.countDocuments({
                company: company._id,
                status: 'Open'
            });
            compObj.openRolesCount = openRolesCount;
            return compObj;
        }));

        res.status(200).json({ success: true, count: results.length, data: results });
    } catch (err) {
        next(err);
    }
};

// @desc    Get single company details with all open opportunities
// @route   GET /api/companies/:id
// @access  Private
exports.getCompanyById = async (req, res, next) => {
    try {
        const company = await CompanyProfile.findById(req.params.id).populate('user', 'name email');
        if (!company) {
            return res.status(404).json({ success: false, error: 'Company not found' });
        }

        const opportunities = await Opportunity.find({
            company: company._id,
            status: 'Open'
        });

        res.status(200).json({
            success: true,
            data: {
                ...company.toObject(),
                opportunities
            }
        });
    } catch (err) {
        next(err);
    }
};

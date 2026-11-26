/**
 * CareerSync Capstone Project
 * 
 * @module Backend/Routes/recruiterRoutes
 * @description Express routes for Recruiter & Industry Use Cases (UC-15 to UC-24)
 */
const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const {
    getRecruiterOverview,
    getCompanyProfile,
    updateCompanyProfile,
    getSkillMappings,
    saveSkillMapping,
    getOpportunities,
    createOpportunity,
    searchTalentPool,
    updateCandidateShortlist,
    getPartnerships,
    requestPartnership,
    getMentorshipPrograms,
    submitMentorshipFeedback,
    getCurriculumFeedback,
    submitCurriculumFeedback,
    getProblemStatements,
    createProblemStatement
} = require('../controllers/recruiterController');

// All recruiter routes protected (allow recruiter, industry, and admin roles)
const recruiterAuth = [protect, authorize('recruiter', 'industry', 'admin')];

// Overview
router.get('/overview', ...recruiterAuth, getRecruiterOverview);

// UC-15: Industry Registration & Profile
router.get('/profile', ...recruiterAuth, getCompanyProfile);
router.put('/profile', ...recruiterAuth, updateCompanyProfile);

// UC-16: Industry Skill Requirement Mapping
router.get('/skill-mapping', ...recruiterAuth, getSkillMappings);
router.post('/skill-mapping', ...recruiterAuth, saveSkillMapping);

// UC-17 & UC-18: Opportunity Postings (Jobs & Internships)
router.get('/opportunities', ...recruiterAuth, getOpportunities);
router.post('/opportunities', ...recruiterAuth, createOpportunity);

// UC-19 & UC-20: Candidate Discovery & Shortlisting Pipeline
router.get('/talent-pool', ...recruiterAuth, searchTalentPool);
router.post('/shortlist', ...recruiterAuth, updateCandidateShortlist);

// UC-21: Industry–College Partnership
router.get('/partnerships', ...recruiterAuth, getPartnerships);
router.post('/partnerships/request', ...recruiterAuth, requestPartnership);

// UC-22: Industry Mentorship
router.get('/mentorship', ...recruiterAuth, getMentorshipPrograms);
router.post('/mentorship/feedback', ...recruiterAuth, submitMentorshipFeedback);

// UC-23: Industry-Defined Curriculum Feedback
router.get('/curriculum-feedback', ...recruiterAuth, getCurriculumFeedback);
router.post('/curriculum-feedback', ...recruiterAuth, submitCurriculumFeedback);

// UC-24: Real-World Problem Statements & Capstone Pipeline
router.get('/problem-statements', ...recruiterAuth, getProblemStatements);
router.post('/problem-statements', ...recruiterAuth, createProblemStatement);

module.exports = router;

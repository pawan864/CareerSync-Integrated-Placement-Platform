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
const {
    getApplicantsWorkspace,
    updateApplicantLifecycle,
    smartShortlistCandidates,
    getAssessments,
    createAssessment,
    addAssessmentResult,
    deleteAssessment,
    getEvaluations,
    createEvaluation,
    deleteEvaluation,
    getAiIntelligence,
    getCampusCrm,
    createCampusCrmEntry,
    getTeamMembers,
    addTeamMember,
    updateTeamMember,
    deleteTeamMember,
    getRecruitmentCalendar,
    getCommunications,
    sendCommunication,
    getHiringFeedback,
    submitHiringFeedback,
    getEnterpriseAnalytics,
    getBudgets,
    createBudget,
    deleteBudget,
    getCandidateDocuments,
    verifyCandidateDocument,
    getAuditTrail,
    getIntegrations,
    createIntegration,
    toggleIntegration,
    deleteIntegration
} = require('../controllers/recruiterOpsController');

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

// Extended Realtime Recruiter Modules (Operations, AI, Relationship & Enterprise)
router.get('/ops/applicants', ...recruiterAuth, getApplicantsWorkspace);
router.patch('/ops/applicants/:id', ...recruiterAuth, updateApplicantLifecycle);
router.post('/ops/smart-shortlist', ...recruiterAuth, smartShortlistCandidates);

router.get('/ops/assessments', ...recruiterAuth, getAssessments);
router.post('/ops/assessments', ...recruiterAuth, createAssessment);
router.post('/ops/assessments/:id/results', ...recruiterAuth, addAssessmentResult);
router.delete('/ops/assessments/:id', ...recruiterAuth, deleteAssessment);

router.get('/ops/evaluations', ...recruiterAuth, getEvaluations);
router.post('/ops/evaluations', ...recruiterAuth, createEvaluation);
router.delete('/ops/evaluations/:id', ...recruiterAuth, deleteEvaluation);

router.get('/ops/ai-intelligence', ...recruiterAuth, getAiIntelligence);

router.get('/ops/colleges-crm', ...recruiterAuth, getCampusCrm);
router.post('/ops/colleges-crm', ...recruiterAuth, createCampusCrmEntry);

router.get('/ops/team', ...recruiterAuth, getTeamMembers);
router.post('/ops/team', ...recruiterAuth, addTeamMember);
router.patch('/ops/team/:id', ...recruiterAuth, updateTeamMember);
router.delete('/ops/team/:id', ...recruiterAuth, deleteTeamMember);

router.get('/ops/calendar', ...recruiterAuth, getRecruitmentCalendar);

router.get('/ops/communications', ...recruiterAuth, getCommunications);
router.post('/ops/communications', ...recruiterAuth, sendCommunication);

router.get('/ops/feedback', ...recruiterAuth, getHiringFeedback);
router.post('/ops/feedback', ...recruiterAuth, submitHiringFeedback);

router.get('/ops/enterprise-analytics', ...recruiterAuth, getEnterpriseAnalytics);

router.get('/ops/budgets', ...recruiterAuth, getBudgets);
router.post('/ops/budgets', ...recruiterAuth, createBudget);
router.delete('/ops/budgets/:id', ...recruiterAuth, deleteBudget);

router.get('/ops/documents', ...recruiterAuth, getCandidateDocuments);
router.patch('/ops/documents/:id/verify', ...recruiterAuth, verifyCandidateDocument);

router.get('/ops/audit-trail', ...recruiterAuth, getAuditTrail);

router.get('/ops/integrations', ...recruiterAuth, getIntegrations);
router.post('/ops/integrations', ...recruiterAuth, createIntegration);
router.patch('/ops/integrations/:id/toggle', ...recruiterAuth, toggleIntegration);
router.delete('/ops/integrations/:id', ...recruiterAuth, deleteIntegration);

module.exports = router;

/**
 * CareerSync Capstone Project
 * 
 * @module Backend/Routes/tpoRoutes
 * @description Express routing for TPO & College Administration (14 Real-Time Modules).
 */
const express = require('express');
const {
    getDashboardOverview,
    getCompanyManagement,
    verifyCompany,
    moderateOpportunity,
    scheduleDrive,
    communicateRecruiter,
    getPlacementAnalytics,
    getSkillReadinessIndex,
    getStudentDirectory,
    toggleStudentEligibility,
    getDrivesManagement,
    updateDrive,
    updateDriveStatus,
    updateDriveRound,
    removeDriveRound,
    removeGlobalDriveRound,
    shortlistDriveCandidates,
    scheduleDriveNextProcess,
    attachDriveJd,
    deleteDrive,
    getOpportunityApprovals,
    getApplicationsTracker,
    updateApplicationStage,
    getOffersHub,
    verifyOffer,
    getInterviewSlots,
    markInterviewAttendance,
    bulkMarkInterviewAttendance,
    getTrainingBootcamps,
    createBootcamp,
    updateBootcampStatus,
    getAlumniDirectory,
    connectAlumni,
    getInstitutionalAuditReports,
    getBroadcastCirculars,
    publishCircular,
    updateCircular,
    deleteCircular,
    getInstitutionalSettings,
    updateInstitutionalSettings,
    getSupportDesk,
    createSupportTicket,
    getGrievances,
    updateGrievanceStatus,
    fileGrievance,
    getTpoProfile,
    updateTpoProfile,
    updateTpoPassword
} = require('../controllers/tpoController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

// All TPO endpoints are protected and accessible to 'tpo' and 'admin'
router.get('/overview', protect, authorize('tpo', 'admin'), getDashboardOverview);
router.get('/companies', protect, authorize('tpo', 'admin'), getCompanyManagement);
router.put('/companies/:id/verify', protect, authorize('tpo', 'admin'), verifyCompany);
router.put('/opportunities/:id/moderate', protect, authorize('tpo', 'admin'), moderateOpportunity);
router.post('/drives', protect, authorize('tpo', 'admin'), scheduleDrive);
router.post('/communicate', protect, authorize('tpo', 'admin'), communicateRecruiter);
router.get('/analytics', protect, authorize('tpo', 'admin'), getPlacementAnalytics);
router.get('/skill-readiness', protect, authorize('tpo', 'admin'), getSkillReadinessIndex);

// 10 New Real-Time Modules
router.get('/students', protect, authorize('tpo', 'admin'), getStudentDirectory);
router.patch('/students/:id/eligibility', protect, authorize('tpo', 'admin'), toggleStudentEligibility);

router.get('/drives/list', protect, authorize('tpo', 'admin'), getDrivesManagement);
router.delete('/drives/rounds', protect, authorize('tpo', 'admin'), removeGlobalDriveRound);
router.put('/drives/:id', protect, authorize('tpo', 'admin'), updateDrive);
router.patch('/drives/:id/status', protect, authorize('tpo', 'admin'), updateDriveStatus);
router.patch('/drives/:id/round', protect, authorize('tpo', 'admin'), updateDriveRound);
router.delete('/drives/:id/rounds', protect, authorize('tpo', 'admin'), removeDriveRound);
router.post('/drives/:id/shortlist', protect, authorize('tpo', 'admin'), shortlistDriveCandidates);
router.post('/drives/:id/next-process', protect, authorize('tpo', 'admin'), scheduleDriveNextProcess);
router.patch('/drives/:id/jd', protect, authorize('tpo', 'admin'), attachDriveJd);
router.delete('/drives/:id', protect, authorize('tpo', 'admin'), deleteDrive);

router.get('/approvals', protect, authorize('tpo', 'admin'), getOpportunityApprovals);

router.get('/applications', protect, authorize('tpo', 'admin'), getApplicationsTracker);
router.patch('/applications/:id/stage', protect, authorize('tpo', 'admin'), updateApplicationStage);

router.get('/offers', protect, authorize('tpo', 'admin'), getOffersHub);
router.patch('/offers/:id/verify', protect, authorize('tpo', 'admin'), verifyOffer);

router.get('/interviews', protect, authorize('tpo', 'admin'), getInterviewSlots);
router.patch('/interviews/bulk/attendance', protect, authorize('tpo', 'admin'), bulkMarkInterviewAttendance);
router.patch('/interviews/:id/attendance', protect, authorize('tpo', 'admin'), markInterviewAttendance);

router.get('/training', protect, authorize('tpo', 'admin'), getTrainingBootcamps);
router.post('/training', protect, authorize('tpo', 'admin'), createBootcamp);
router.patch('/training/:id/status', protect, authorize('tpo', 'admin'), updateBootcampStatus);

router.get('/alumni', protect, authorize('tpo', 'admin'), getAlumniDirectory);
router.post('/alumni/:id/connect', protect, authorize('tpo', 'admin'), connectAlumni);

router.get('/reports', protect, authorize('tpo', 'admin'), getInstitutionalAuditReports);

router.get('/broadcasts', protect, authorize('tpo', 'admin'), getBroadcastCirculars);
router.post('/broadcasts', protect, authorize('tpo', 'admin'), publishCircular);
router.put('/broadcasts/:id', protect, authorize('tpo', 'admin'), updateCircular);
router.delete('/broadcasts/:id', protect, authorize('tpo', 'admin'), deleteCircular);


// 11. Settings & Placement Policies
router.get('/settings', protect, authorize('tpo', 'admin'), getInstitutionalSettings);
router.post('/settings', protect, authorize('tpo', 'admin'), updateInstitutionalSettings);

// 12. Help & Support Desk
router.get('/support', protect, authorize('tpo', 'admin'), getSupportDesk);
router.post('/support/tickets', protect, authorize('tpo', 'admin'), createSupportTicket);

// 13. IGRS Grievance Redressal
router.get('/igrs', protect, authorize('tpo', 'admin'), getGrievances);
router.patch('/igrs/:id/status', protect, authorize('tpo', 'admin'), updateGrievanceStatus);
router.post('/igrs', protect, authorize('tpo', 'admin'), fileGrievance);

// 14. TPO Profile & Password Management
router.get('/profile', protect, authorize('tpo', 'admin'), getTpoProfile);
router.put('/profile', protect, authorize('tpo', 'admin'), updateTpoProfile);
router.put('/profile/password', protect, authorize('tpo', 'admin'), updateTpoPassword);

module.exports = router;

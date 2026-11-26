/**
 * CareerSync Capstone Project
 * 
 * @module Backend/Routes/tpoRoutes
 * @description Express routing for TPO & College Administration (UC-25 to UC-28).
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
    getSkillReadinessIndex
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

module.exports = router;

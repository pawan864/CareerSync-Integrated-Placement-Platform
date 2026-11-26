const express = require('express');
const { 
    getOpportunities, 
    createOpportunity, 
    applyForOpportunity, 
    getCompanyApplications,
    getMyApplications,
    toggleSaveOpportunity,
    getSavedOpportunities,
    getMyOffers
} = require('../controllers/opportunityController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.route('/')
    .get(protect, getOpportunities)
    .post(protect, authorize('industry', 'admin', 'tpo'), createOpportunity);

router.get('/saved', protect, authorize('student'), getSavedOpportunities);
router.get('/my-offers', protect, authorize('student'), getMyOffers);
router.get('/company/applications', protect, authorize('industry'), getCompanyApplications);
router.get('/my-applications', protect, authorize('student'), getMyApplications);

router.post('/:id/apply', protect, authorize('student'), applyForOpportunity);
router.post('/:id/save', protect, authorize('student'), toggleSaveOpportunity);

module.exports = router;

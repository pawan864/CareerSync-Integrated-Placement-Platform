const express = require('express');
const { 
    getMyProfile, 
    createOrUpdateProfile, 
    getProfiles,
    getStudentDashboardOverview,
    addCertification,
    deleteCertification,
    getAccountProfile,
    updateAccountProfile,
    updateAccountPassword
} = require('../controllers/profileController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

// Universal authenticated user account profile & password endpoints (all portals)
router.get('/account', protect, getAccountProfile);
router.put('/account', protect, updateAccountProfile);
router.put('/account/password', protect, updateAccountPassword);

router.get('/student-dashboard/overview', protect, authorize('student'), getStudentDashboardOverview);
router.post('/certifications', protect, authorize('student'), addCertification);
router.delete('/certifications/:certId', protect, authorize('student'), deleteCertification);

// Routes for student to manage their own profile
router.route('/me')
    .get(protect, authorize('student'), getMyProfile);

router.route('/')
    .post(protect, authorize('student'), createOrUpdateProfile)
    .get(protect, authorize('faculty', 'industry', 'tpo', 'admin'), getProfiles);

module.exports = router;

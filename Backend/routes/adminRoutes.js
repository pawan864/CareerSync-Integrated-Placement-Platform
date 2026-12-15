const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const { 
    getVerifications, 
    getPendingVerifications, 
    verifyUser, 
    batchVerifyUsers,
    deleteUser,
    getSystemStats,
    getModerationOverview,
    getModeratedOpportunities,
    moderateOpportunity,
    deleteOpportunityAdmin,
    getModerationReports,
    createModerationReport,
    updateModerationReport,
    deleteModerationReport,
    getDatabaseOverview,
    getCollectionDocuments,
    exportCollectionData,
    runDatabaseDiagnostic,
    pruneAuditLogs,
    getAccessControlList,
    getRoleAccessControl,
    updateRoleAccessControl,
    toggleSidebarItem,
    updateSidebarItem,
    addSidebarItem,
    deleteSidebarItem,
    resetRoleDefaults,
    simulatePortalSession,
    getPublicRoleNav,
    getStudentVisibilityMatrix,
    updateStudentVisibilityPolicy,
    getSiteStatus,
    updateSiteStatus,
    emergencyAdminLogin,
    resendEmergencyAdminOtp,
    verifyEmergencyAdminOtp,
    getEmergencyOtp,
    updateEmergencyOtp
} = require('../controllers/adminController');

router.get('/verifications', getVerifications);
router.get('/verifications/pending', getPendingVerifications);
router.put('/verifications/:id', verifyUser);
router.post('/verifications/batch', batchVerifyUsers);
router.delete('/verifications/:id', deleteUser);
router.get('/stats', getSystemStats);

// Content & Opportunity Moderation Routes
router.get('/moderation/overview', getModerationOverview);
router.get('/moderation/opportunities', getModeratedOpportunities);
router.put('/moderation/opportunities/:id', moderateOpportunity);
router.delete('/moderation/opportunities/:id', deleteOpportunityAdmin);
router.get('/moderation/reports', getModerationReports);
router.post('/moderation/reports', createModerationReport);
router.put('/moderation/reports/:id', updateModerationReport);
router.delete('/moderation/reports/:id', deleteModerationReport);

// Database Management & Telemetry Routes
router.get('/database/overview', getDatabaseOverview);
router.get('/database/collection/:name', getCollectionDocuments);
router.get('/database/export/:name', exportCollectionData);
router.post('/database/maintenance/diagnostic', runDatabaseDiagnostic);
router.post('/database/maintenance/prune-logs', pruneAuditLogs);

// Access Control & Multi-Dashboard Navigation Matrix Routes
router.get('/access-control', getAccessControlList);
router.get('/access-control/role/:role', getRoleAccessControl);
router.put('/access-control/role/:role', updateRoleAccessControl);
router.patch('/access-control/sidebar-toggle', toggleSidebarItem);
router.patch('/access-control/sidebar-item', updateSidebarItem);
router.post('/access-control/sidebar-item', addSidebarItem);
router.delete('/access-control/sidebar-item', deleteSidebarItem);
router.post('/access-control/reset-defaults', resetRoleDefaults);
router.post('/access-control/switch-portal', simulatePortalSession);
router.get('/access-control/public/:role', getPublicRoleNav);

// Student Visibility Governance (TPO / Faculty / Recruiter)
router.get('/student-visibility', getStudentVisibilityMatrix);
router.put('/student-visibility/:id', updateStudentVisibilityPolicy);

// Global Website Shutdown / Maintenance Control
router.get('/site-status', getSiteStatus);
router.put('/site-status', protect, authorize('admin'), updateSiteStatus);
router.post('/emergency-login', emergencyAdminLogin);
router.post('/emergency-login/resend-otp', resendEmergencyAdminOtp);
router.post('/emergency-login/verify-otp', verifyEmergencyAdminOtp);
router.get('/emergency-otp', protect, authorize('admin'), getEmergencyOtp);
router.put('/emergency-otp', protect, authorize('admin'), updateEmergencyOtp);

module.exports = router;


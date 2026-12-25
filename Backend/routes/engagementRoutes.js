const express = require('express');
const {
    createFeedback,
    getFeedbackList,
    updateFeedbackStatus,
    createContactRequest,
    getContactRequests,
    updateContactStatus
} = require('../controllers/engagementController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

// Public submissions (NO IGRS number generated)
router.post('/feedback', createFeedback);
router.post('/contact', createContactRequest);

// Admin real-time management
router.get('/feedback', protect, authorize('admin'), getFeedbackList);
router.patch('/feedback/:id/status', protect, authorize('admin'), updateFeedbackStatus);
router.get('/contact', protect, authorize('admin'), getContactRequests);
router.patch('/contact/:id/status', protect, authorize('admin'), updateContactStatus);

module.exports = router;

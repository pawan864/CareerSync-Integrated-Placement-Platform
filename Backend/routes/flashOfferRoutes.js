const express = require('express');
const router = express.Router();
const {
    getActiveFlashOffers,
    getAllFlashOffersAdmin,
    createFlashOffer,
    updateFlashOffer,
    toggleFlashOffer,
    deleteFlashOffer,
    markActionTaken
} = require('../controllers/flashOfferController');

// Public/Dashboard endpoint for active offers (filters by role)
router.get('/active', getActiveFlashOffers);
router.post('/:id/action-taken', markActionTaken);

// Admin endpoints
router.get('/admin', getAllFlashOffersAdmin);
router.post('/admin', createFlashOffer);
router.put('/admin/:id', updateFlashOffer);
router.patch('/admin/:id/toggle', toggleFlashOffer);
router.delete('/admin/:id', deleteFlashOffer);

module.exports = router;

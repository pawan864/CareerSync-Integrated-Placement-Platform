const express = require('express');
const router = express.Router();
const {
    getPlacementShowcase,
    updatePlacementShowcase,
    resetPlacementShowcase
} = require('../controllers/placementShowcaseController');
const { protect, authorize } = require('../middleware/authMiddleware');

// Public read for homepage
router.get('/', getPlacementShowcase);

// Protected admin management
router.put('/', protect, authorize('admin'), updatePlacementShowcase);
router.post('/reset', protect, authorize('admin'), resetPlacementShowcase);

module.exports = router;

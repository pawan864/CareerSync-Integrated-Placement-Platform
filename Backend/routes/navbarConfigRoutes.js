const express = require('express');
const router = express.Router();
const {
    getNavbarConfig,
    updateNavbarConfig,
    updateNavbarLink,
    resetNavbarConfig
} = require('../controllers/navbarConfigController');

// Public route to get navbar config
router.get('/', getNavbarConfig);

// Admin modification routes
router.put('/', updateNavbarConfig);
router.patch('/link', updateNavbarLink);
router.post('/reset', resetNavbarConfig);

module.exports = router;

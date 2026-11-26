const express = require('express');
const { getCompanies, getCompanyById } = require('../controllers/companyController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', protect, getCompanies);
router.get('/:id', protect, getCompanyById);

module.exports = router;

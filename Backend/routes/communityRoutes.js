const express = require('express');
const { getMentors, getAlumni, requestMentorshipSession } = require('../controllers/communityController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/mentors', protect, getMentors);
router.post('/mentors/:id/request', protect, requestMentorshipSession);
router.get('/alumni', protect, getAlumni);

module.exports = router;

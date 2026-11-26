const express = require('express');
const { getEvents, rsvpEvent, createEvent } = require('../controllers/eventController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.route('/')
    .get(protect, getEvents)
    .post(protect, authorize('admin', 'tpo', 'faculty'), createEvent);

router.post('/:id/rsvp', protect, rsvpEvent);

module.exports = router;

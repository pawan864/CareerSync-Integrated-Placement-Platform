/**
 * CareerSync Capstone Project
 * 
 * @module Backend/Controllers/eventController
 * @description Controller for campus events, hackathons, and RSVPs.
 */
const Event = require('../models/Event');

// @desc    Get all events
// @route   GET /api/events
// @access  Private
exports.getEvents = async (req, res, next) => {
    try {
        const events = await Event.find().sort({ createdAt: -1 });
        const userId = req.user ? req.user.id : null;

        const formatted = events.map(ev => {
            const evObj = ev.toObject();
            evObj.attendeesCount = ev.attendees ? ev.attendees.length : 0;
            evObj.isRsvp = userId && ev.attendees ? ev.attendees.some(id => id.toString() === userId) : false;
            return evObj;
        });

        res.status(200).json({ success: true, count: formatted.length, data: formatted });
    } catch (err) {
        next(err);
    }
};

// @desc    Toggle RSVP for an event
// @route   POST /api/events/:id/rsvp
// @access  Private
exports.rsvpEvent = async (req, res, next) => {
    try {
        const event = await Event.findById(req.params.id);
        if (!event) {
            return res.status(404).json({ success: false, error: 'Event not found' });
        }

        const userId = req.user.id;
        const alreadyRsvpd = event.attendees.some(id => id.toString() === userId);

        if (alreadyRsvpd) {
            event.attendees = event.attendees.filter(id => id.toString() !== userId);
        } else {
            event.attendees.push(userId);
        }

        await event.save();

        res.status(200).json({
            success: true,
            isRsvp: !alreadyRsvpd,
            attendeesCount: event.attendees.length,
            message: !alreadyRsvpd ? 'RSVP confirmed' : 'RSVP cancelled'
        });
    } catch (err) {
        next(err);
    }
};

// @desc    Create an event
// @route   POST /api/events
// @access  Private (Admin, TPO, Faculty)
exports.createEvent = async (req, res, next) => {
    try {
        const event = await Event.create(req.body);
        res.status(201).json({ success: true, data: event });
    } catch (err) {
        next(err);
    }
};

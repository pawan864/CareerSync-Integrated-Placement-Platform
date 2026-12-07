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
        const userId = req.user ? String(req.user.id || req.user._id || '') : null;
        const userRole = req.user?.role;

        const visibleEvents = userRole === 'student' && userId
            ? events.filter(ev => {
                if (ev.visibilityMode !== 'filtered') return true;
                const allowedIds = Array.isArray(ev.visibleStudentIds)
                    ? ev.visibleStudentIds.map(id => id.toString())
                    : [];
                return allowedIds.includes(userId);
            })
            : events;

        const formatted = visibleEvents.map(ev => {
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

        const userId = String(req.user.id || req.user._id);
        const alreadyRsvpd = event.attendees.some(id => id.toString() === userId) ||
            (Array.isArray(event.registrations) && event.registrations.some(r => r.student && r.student.toString() === userId));

        if (!Array.isArray(event.registrations)) {
            event.registrations = [];
        }

        if (alreadyRsvpd) {
            event.attendees = event.attendees.filter(id => id.toString() !== userId);
            event.registrations = event.registrations.filter(r => r.student && r.student.toString() !== userId);
        } else {
            event.attendees.push(userId);
            event.registrations.push({
                student: userId,
                registeredAt: new Date(),
                round: event.currentRound || 'Registration',
                shortlistStatus: 'Registered',
                updatedAt: new Date()
            });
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

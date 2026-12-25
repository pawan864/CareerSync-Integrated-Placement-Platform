const Feedback = require('../models/Feedback');
const ContactRequest = require('../models/ContactRequest');
const Notification = require('../models/Notification');

// ---------------------------------------------------------------------------
// PUBLIC: Submit User Feedback (NO IGRS number generated)
// POST /api/engagement/feedback
// ---------------------------------------------------------------------------
exports.createFeedback = async (req, res, next) => {
    try {
        const { name, email, category, rating, message } = req.body || {};

        if (!name || !String(name).trim() || !email || !String(email).trim() || !message || !String(message).trim()) {
            return res.status(400).json({
                success: false,
                error: 'Name, email, and feedback message are required.'
            });
        }

        const numericRating = Math.max(0, Math.min(5, Number(rating) || 0));

        const doc = await Feedback.create({
            name: String(name).trim(),
            email: String(email).trim().toLowerCase(),
            category: typeof category === 'string' && category.trim() ? category.trim() : 'General Feedback',
            rating: numericRating,
            message: String(message).trim(),
            status: 'Pending'
        });

        try {
            await Notification.create({
                title: `New Feedback from ${doc.name}${numericRating > 0 ? ` (${numericRating}/5★)` : ''}`,
                description: `[${doc.category}] ${doc.message.slice(0, 120)}`,
                category: 'notices',
                sender: doc.name,
                senderRole: 'Visitor',
                priority: 'normal',
                visibleTo: ['admin'],
                targetTab: 'Feedback & Growth',
                actionText: 'View Feedback',
                isTicker: false
            });
        } catch (errNotif) {
            console.error('Error creating feedback notification:', errNotif);
        }

        return res.status(201).json({
            success: true,
            data: doc,
            message: 'Feedback submitted successfully.'
        });
    } catch (err) {
        next(err);
    }
};

// ---------------------------------------------------------------------------
// ADMIN: List User Feedback
// GET /api/engagement/feedback
// ---------------------------------------------------------------------------
exports.getFeedbackList = async (req, res, next) => {
    try {
        const { status, search } = req.query;
        const filter = {};

        if (status && status !== 'All') {
            filter.status = status;
        }

        if (search && search.trim()) {
            const safe = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const rx = new RegExp(safe, 'i');
            filter.$or = [{ name: rx }, { email: rx }, { category: rx }, { message: rx }];
        }

        const items = await Feedback.find(filter).sort({ createdAt: -1 }).lean();
        const all = await Feedback.find().select('status rating').lean();
        const rated = all.filter((i) => Number(i.rating) > 0);
        const avgRating = rated.length > 0
            ? Number((rated.reduce((s, i) => s + Number(i.rating), 0) / rated.length).toFixed(1))
            : 0;

        return res.status(200).json({
            success: true,
            stats: {
                total: all.length,
                pending: all.filter((i) => i.status === 'Pending').length,
                reviewed: all.filter((i) => i.status === 'Reviewed').length,
                resolved: all.filter((i) => i.status === 'Resolved').length,
                avgRating
            },
            data: items
        });
    } catch (err) {
        next(err);
    }
};

// ---------------------------------------------------------------------------
// ADMIN: Update Feedback Status
// PATCH /api/engagement/feedback/:id/status
// ---------------------------------------------------------------------------
exports.updateFeedbackStatus = async (req, res, next) => {
    try {
        const { status } = req.body || {};
        if (!['Pending', 'Reviewed', 'Resolved'].includes(status)) {
            return res.status(400).json({ success: false, error: 'Invalid feedback status.' });
        }

        const doc = await Feedback.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true }
        );
        if (!doc) {
            return res.status(404).json({ success: false, error: 'Feedback entry not found.' });
        }

        return res.status(200).json({ success: true, data: doc });
    } catch (err) {
        next(err);
    }
};

// ---------------------------------------------------------------------------
// PUBLIC: Submit Contact Us Request (NO IGRS number generated)
// POST /api/engagement/contact
// ---------------------------------------------------------------------------
exports.createContactRequest = async (req, res, next) => {
    try {
        const { name, email, phone } = req.body || {};

        if (!name || !String(name).trim() || !email || !String(email).trim() || !phone || !String(phone).trim()) {
            return res.status(400).json({
                success: false,
                error: 'Name, email, and contact number are required.'
            });
        }

        const doc = await ContactRequest.create({
            name: String(name).trim(),
            email: String(email).trim().toLowerCase(),
            phone: String(phone).trim(),
            status: 'New'
        });

        try {
            await Notification.create({
                title: `New Contact Request from ${doc.name}`,
                description: `Email: ${doc.email} | Phone: ${doc.phone}`,
                category: 'notices',
                sender: doc.name,
                senderRole: 'Visitor',
                priority: 'normal',
                visibleTo: ['admin'],
                targetTab: 'Contact Requests',
                actionText: 'View Contacts',
                isTicker: false
            });
        } catch (errNotif) {
            console.error('Error creating contact request notification:', errNotif);
        }

        return res.status(201).json({
            success: true,
            data: doc,
            message: 'Contact request submitted successfully.'
        });
    } catch (err) {
        next(err);
    }
};

// ---------------------------------------------------------------------------
// ADMIN: List Contact Us Requests
// GET /api/engagement/contact
// ---------------------------------------------------------------------------
exports.getContactRequests = async (req, res, next) => {
    try {
        const { status, search } = req.query;
        const filter = {};

        if (status && status !== 'All') {
            filter.status = status;
        }

        if (search && search.trim()) {
            const safe = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const rx = new RegExp(safe, 'i');
            filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
        }

        const items = await ContactRequest.find(filter).sort({ createdAt: -1 }).lean();
        const all = await ContactRequest.find().select('status').lean();

        return res.status(200).json({
            success: true,
            stats: {
                total: all.length,
                newCount: all.filter((i) => i.status === 'New').length,
                contacted: all.filter((i) => i.status === 'Contacted').length,
                closed: all.filter((i) => i.status === 'Closed').length
            },
            data: items
        });
    } catch (err) {
        next(err);
    }
};

// ---------------------------------------------------------------------------
// ADMIN: Update Contact Us Request Status
// PATCH /api/engagement/contact/:id/status
// ---------------------------------------------------------------------------
exports.updateContactStatus = async (req, res, next) => {
    try {
        const { status } = req.body || {};
        if (!['New', 'Contacted', 'Closed'].includes(status)) {
            return res.status(400).json({ success: false, error: 'Invalid contact request status.' });
        }

        const doc = await ContactRequest.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true }
        );
        if (!doc) {
            return res.status(404).json({ success: false, error: 'Contact request not found.' });
        }

        return res.status(200).json({ success: true, data: doc });
    } catch (err) {
        next(err);
    }
};

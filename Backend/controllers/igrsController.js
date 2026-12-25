/**
 * CareerSync Capstone Project
 * 
 * @module Backend/Controllers/igrsController
 * @description Controller for the Integrated Grievance Redressal System (IGRS).
 * Handles serial ticket allocation, user tracking, admin forwarding, and status updates.
 */
const GrievanceTicket = require('../models/GrievanceTicket');
const Notification = require('../models/Notification');
const User = require('../models/User');

// @desc    Submit a new grievance ticket
// @route   POST /api/igrs/tickets
// @access  Public / Private
exports.createTicket = async (req, res, next) => {
    try {
        const {
            category,
            source,
            rating,
            feedbackCategory,
            subject,
            description,
            priority,
            userName,
            userEmail,
            userRole,
            userPhone,
            college,
            department
        } = req.body;

        if (!subject || !description) {
            return res.status(400).json({ success: false, error: 'Subject and detailed message are required.' });
        }

        const VALID_ROLES = ['student', 'faculty', 'recruiter', 'tpo', 'admin', 'other'];
        const VALID_SOURCES = ['igrs', 'support', 'feedback'];

        // Determine user identity
        const userId = req.user ? req.user.id : null;
        const name = (req.user ? req.user.name : (userName || 'Anonymous User')).trim();
        const email = (req.user ? req.user.email : (userEmail || 'support-guest@careersync.edu')).trim().toLowerCase();
        const rawRole = String(req.user ? req.user.role : (userRole || 'other')).toLowerCase();
        const role = VALID_ROLES.includes(rawRole) ? rawRole : 'other';
        const userCol = req.user ? (req.user.college || '') : (college || '');
        const userDept = req.user ? (req.user.branch || req.user.department || '') : (department || '');
        const userPh = req.user ? (req.user.phone || '') : (userPhone || '');

        const normalizedSource = VALID_SOURCES.includes(String(source || '').toLowerCase())
            ? String(source).toLowerCase()
            : (String(category || '').toLowerCase() === 'feedback' ? 'feedback' : 'igrs');
        const numericRating = Math.max(0, Math.min(5, Number(rating) || 0));

        // Fetch serial ticket number starting from 1
        const { ticketNumber, ticketCode } = await GrievanceTicket.getNextTicketNumber();

        const sourceLabel = normalizedSource === 'feedback'
            ? 'Feedback'
            : normalizedSource === 'support'
                ? 'Support Request'
                : 'Grievance';

        const ticket = await GrievanceTicket.create({
            ticketNumber,
            ticketCode,
            user: userId,
            userName: name,
            userEmail: email,
            userRole: role,
            userPhone: userPh,
            college: userCol,
            department: userDept,
            category: category || (normalizedSource === 'feedback' ? 'feedback' : 'General Inquiry'),
            source: normalizedSource,
            rating: numericRating,
            feedbackCategory: typeof feedbackCategory === 'string' ? feedbackCategory.trim() : '',
            subject: subject.trim(),
            description: description.trim(),
            priority: priority || 'Medium',
            status: 'Pending',
            timeline: [{
                action: normalizedSource === 'feedback' ? 'Feedback Submitted' : 'Ticket Logged',
                updatedBy: name,
                notes: `${sourceLabel} registered in database with tracking number ${ticketCode}.`,
                timestamp: new Date()
            }]
        });

        // Notify Admins in real-time
        try {
            const notifTitle = normalizedSource === 'feedback'
                ? `[Feedback #${ticket.ticketNumber}] ${name}${numericRating > 0 ? ` (${numericRating}/5★)` : ''}`
                : normalizedSource === 'support'
                    ? `[Support #${ticket.ticketNumber}] ${subject.slice(0, 45)}`
                    : `[IGRS #${ticket.ticketNumber}] New Grievance: ${subject.slice(0, 45)}`;

            await Notification.create({
                title: notifTitle,
                description: `${name} (${role.toUpperCase()}) submitted a ${sourceLabel.toLowerCase()}. Tracking: ${ticketCode}. ${description.slice(0, 90)}`,
                category: 'igrs',
                sender: name,
                senderRole: role.charAt(0).toUpperCase() + role.slice(1),
                priority: priority === 'Urgent' || priority === 'High' ? 'high' : 'normal',
                visibleTo: ['admin'],
                targetTab: normalizedSource === 'feedback' ? 'Feedback & Growth' : 'IGRS Grievance Redressal',
                actionText: normalizedSource === 'feedback' ? 'View Feedback' : 'View in IGRS',
                isTicker: false
            });
        } catch (errNotif) {
            console.error('Error creating admin IGRS notification:', errNotif);
        }

        // Notify Student / Submitter
        try {
            await Notification.create({
                title: `[IGRS #${ticket.ticketNumber}] Grievance Registered (#${ticket.ticketNumber})`,
                description: `Your query regarding "${subject}" is registered under tracking ${ticketCode}. Status: Pending review.`,
                category: 'igrs',
                sender: 'IGRS Redressal Cell',
                senderRole: 'Support Desk',
                priority: 'normal',
                recipientEmail: email ? email.toLowerCase().trim() : '',
                visibleTo: ['student'],
                targetTab: 'support',
                actionText: 'Track Status',
                isTicker: false
            });
        } catch (errNotif) {
            console.error('Error creating student IGRS notification:', errNotif);
        }

        res.status(201).json({
            success: true,
            data: ticket,
            message: `Grievance ticket logged successfully with serial number #${ticketNumber} (${ticketCode})`
        });
    } catch (err) {
        next(err);
    }
};

// @desc    Get grievance tickets submitted by current logged-in user
// @route   GET /api/igrs/my-tickets
// @access  Private
exports.getMyTickets = async (req, res, next) => {
    try {
        const query = {
            $or: [
                { user: req.user.id },
                { userEmail: req.user.email.toLowerCase() }
            ]
        };

        const tickets = await GrievanceTicket.find(query).sort({ ticketNumber: -1 });

        const totalIgrs = tickets.length;
        const resolved = tickets.filter(t => t.status === 'Resolved' || t.status === 'Closed').length;
        const pending = tickets.filter(t => t.status === 'Pending' || t.status === 'Under Review' || t.status === 'Forwarded').length;

        res.status(200).json({
            success: true,
            stats: {
                totalIgrs,
                resolved,
                pending
            },
            data: tickets
        });
    } catch (err) {
        next(err);
    }
};

// @desc    Get all grievance tickets for Admin IGRS dashboard
// @route   GET /api/igrs/admin/tickets
// @access  Private (Admin)
exports.getAdminTickets = async (req, res, next) => {
    try {
        const { status, role, category, source, search } = req.query;
        // IGRS is strictly for Support & Grievance tickets (never Feedback or Contact Us)
        let filter = {
            source: { $ne: 'feedback' },
            category: { $nin: ['feedback', 'contact-us'] }
        };

        if (status && status !== 'All') {
            filter.status = status;
        }

        if (role && role !== 'All') {
            filter.userRole = role.toLowerCase();
        }

        if (category && category !== 'All') {
            filter.category = category;
        }

        if (source && source !== 'All') {
            filter.source = source.toLowerCase();
        }

        if (search && search.trim() !== '') {
            const safeSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const regex = new RegExp(safeSearch, 'i');
            const searchNum = parseInt(search.trim().replace(/^#|^igrs-?/i, ''), 10);

            const searchConditions = [
                { ticketCode: regex },
                { subject: regex },
                { userName: regex },
                { userEmail: regex },
                { category: regex }
            ];

            if (!isNaN(searchNum)) {
                searchConditions.push({ ticketNumber: searchNum });
            }

            filter.$or = searchConditions;
        }

        const tickets = await GrievanceTicket.find(filter)
            .sort({ ticketNumber: -1 })
            .populate('user', 'name email role department branch college');

        // Overall statistics across Support & Grievance tickets only
        const allTickets = await GrievanceTicket.find({
            source: { $ne: 'feedback' },
            category: { $nin: ['feedback', 'contact-us'] }
        }).select('status userRole priority source category rating');
        const totalCount = allTickets.length;
        const pendingCount = allTickets.filter(t => t.status === 'Pending').length;
        const underReviewCount = allTickets.filter(t => t.status === 'Under Review').length;
        const forwardedCount = allTickets.filter(t => t.status === 'Forwarded').length;
        const resolvedCount = allTickets.filter(t => t.status === 'Resolved' || t.status === 'Closed').length;
        const feedbackTickets = allTickets.filter(t => t.source === 'feedback' || t.category === 'feedback');
        const supportCount = allTickets.filter(t => t.source === 'support').length;
        const feedbackCount = feedbackTickets.length;

        // Role breakdown
        const studentCount = allTickets.filter(t => t.userRole === 'student').length;
        const facultyCount = allTickets.filter(t => t.userRole === 'faculty').length;
        const recruiterCount = allTickets.filter(t => t.userRole === 'recruiter').length;

        res.status(200).json({
            success: true,
            stats: {
                totalCount,
                pendingCount,
                underReviewCount,
                forwardedCount,
                resolvedCount,
                feedbackCount,
                supportCount,
                breakdown: {
                    studentCount,
                    facultyCount,
                    recruiterCount
                }
            },
            data: tickets
        });
    } catch (err) {
        next(err);
    }
};

// @desc    Forward ticket to a specific person/department
// @route   PATCH /api/igrs/admin/tickets/:id/forward
// @access  Private (Admin)
exports.forwardTicket = async (req, res, next) => {
    try {
        const ticket = await GrievanceTicket.findById(req.params.id);
        if (!ticket) {
            return res.status(404).json({ success: false, error: 'Grievance ticket not found' });
        }

        const { personName, personEmail, personRole, department, notes } = req.body;
        if (!personName) {
            return res.status(400).json({ success: false, error: 'Please specify assignee or specialist name' });
        }

        ticket.status = 'Forwarded';
        ticket.forwardedTo = {
            personName: personName.trim(),
            personEmail: personEmail ? personEmail.trim() : '',
            personRole: personRole ? personRole.trim() : 'Specialist',
            department: department ? department.trim() : '',
            forwardedAt: new Date(),
            notes: notes ? notes.trim() : ''
        };

        ticket.timeline.push({
            action: 'Forwarded to Specialist',
            updatedBy: req.user ? req.user.name : 'Administrator',
            notes: `Forwarded to ${personName} (${personRole || department || 'Grievance Officer'}) for resolution. Notes: ${notes || 'No extra notes'}`,
            timestamp: new Date()
        });

        await ticket.save();

        // Notify Student when ticket is forwarded
        try {
            await Notification.create({
                title: `[IGRS #${ticket.ticketNumber}] Grievance Forwarded to Specialist`,
                description: `Your grievance (${ticket.ticketCode}) has been forwarded to ${personName} (${personRole || department || 'Specialist'}) for resolution.${notes ? ' Note: ' + notes : ''}`,
                category: 'igrs',
                sender: 'IGRS Grievance Cell',
                senderRole: 'Administration',
                priority: 'high',
                recipientEmail: (ticket.userEmail || ticket.email || '').toLowerCase().trim(),
                visibleTo: ['student'],
                targetTab: 'support',
                actionText: 'View Details',
                isTicker: false
            });
        } catch (errNotif) {
            console.error('Error sending forward notification:', errNotif);
        }

        res.status(200).json({
            success: true,
            message: `Ticket ${ticket.ticketCode} forwarded to ${personName} successfully`,
            data: ticket
        });
    } catch (err) {
        next(err);
    }
};

// @desc    Update grievance ticket status / resolution notes
// @route   PATCH /api/igrs/admin/tickets/:id/status
// @access  Private (Admin)
exports.updateTicketStatus = async (req, res, next) => {
    try {
        const ticket = await GrievanceTicket.findById(req.params.id);
        if (!ticket) {
            return res.status(404).json({ success: false, error: 'Grievance ticket not found' });
        }

        const { status, resolutionNotes, actionTaken } = req.body;
        if (!status) {
            return res.status(400).json({ success: false, error: 'Please provide valid status' });
        }

        ticket.status = status;

        if (status === 'Resolved' || status === 'Closed') {
            ticket.resolution = {
                resolvedBy: req.user ? req.user.name : 'Administrator',
                resolvedAt: new Date(),
                notes: resolutionNotes ? resolutionNotes.trim() : 'Grievance addressed and marked resolved.',
                actionTaken: actionTaken ? actionTaken.trim() : 'Appropriate corrective action taken.'
            };
        }

        ticket.timeline.push({
            action: `Status Updated to ${status}`,
            updatedBy: req.user ? req.user.name : 'Administrator',
            notes: resolutionNotes || `Grievance status changed to ${status}.`,
            timestamp: new Date()
        });

        await ticket.save();

        // Notify Student when ticket status is updated or resolved
        try {
            await Notification.create({
                title: `[IGRS #${ticket.ticketNumber}] Status: ${status}`,
                description: resolutionNotes 
                    ? `Your grievance ${ticket.ticketCode} is marked "${status}". Note: ${resolutionNotes}`
                    : `Grievance ticket ${ticket.ticketCode} has been updated to "${status}".`,
                category: 'igrs',
                sender: 'IGRS Grievance Cell',
                senderRole: 'Administration',
                priority: status === 'Resolved' || status === 'Closed' ? 'high' : 'normal',
                recipientEmail: (ticket.userEmail || ticket.email || '').toLowerCase().trim(),
                visibleTo: ['student'],
                targetTab: 'support',
                actionText: 'View Details',
                isTicker: false
            });
        } catch (errNotif) {
            console.error('Error sending status notification:', errNotif);
        }

        res.status(200).json({
            success: true,
            message: `Ticket ${ticket.ticketCode} updated to ${status}`,
            data: ticket
        });
    } catch (err) {
        next(err);
    }
};

const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { 
    createTicket, 
    getMyTickets, 
    getAdminTickets, 
    forwardTicket, 
    updateTicketStatus 
} = require('../controllers/igrsController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

const optionalProtect = async (req, res, next) => {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.token) {
        token = req.cookies.token;
    }

    if (token) {
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            req.user = await User.findById(decoded.id);
        } catch (err) {
            // Token error ignored for public / guest submissions
        }
    }
    next();
};

// User routes
router.post('/tickets', optionalProtect, createTicket);
router.get('/my-tickets', protect, getMyTickets);

// Admin IGRS management routes
router.get('/admin/tickets', protect, authorize('admin'), getAdminTickets);
router.patch('/admin/tickets/:id/forward', protect, authorize('admin'), forwardTicket);
router.patch('/admin/tickets/:id/status', protect, authorize('admin'), updateTicketStatus);

module.exports = router;

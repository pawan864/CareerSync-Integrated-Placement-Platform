/**
 * CareerSync Capstone Project
 * 
 * @module Backend/Middleware/Auth
 * @description Authentication middleware for securing API endpoints.
 * Validates JSON Web Tokens (JWT) from Authorization headers or cookies,
 * and attaches the authenticated user object to the request.
 */
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Protect routes
exports.protect = async (req, res, next) => {
    let token;

    if (
        req.headers.authorization &&
        req.headers.authorization.startsWith('Bearer')
    ) {
        // Set token from Bearer token in header
        token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies?.token) {
        // Set token from cookie
        token = req.cookies.token;
    }

    // Make sure token exists
    if (!token || token === 'none') {
        return res.status(401).json({ success: false, error: 'Not authorized to access this route' });
    }

    try {
        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const userDoc = await User.findById(decoded.id)
            .select('-password -otp -otpExpires -resetPasswordToken -resetPasswordExpires')
            .lean();
        if (!userDoc || userDoc.isActive === false) {
            return res.status(401).json({ success: false, error: 'User account unavailable or deactivated' });
        }
        userDoc.id = userDoc._id.toString();
        req.user = userDoc;
        next();
    } catch (err) {
        return res.status(401).json({ success: false, error: 'Not authorized to access this route' });
    }
};

// Grant access to specific roles
exports.authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(req.user ? 403 : 401).json({ 
                success: false, 
                error: req.user ? `User role ${req.user.role} is not authorized to access this route` : 'Not authorized to access this route'
            });
        }
        next();
    };
};


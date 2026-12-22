const FlashOffer = require('../models/FlashOffer');
const jwt = require('jsonwebtoken');

// @desc    Get Active Flash Offers for Current User Role
// @route   GET /api/flash-offers/active
// @access  Public / Authenticated
exports.getActiveFlashOffers = async (req, res) => {
    try {
        const { role, userId } = req.query; // 'student' | 'recruiter' | 'tpo' | 'faculty' | 'all'
        
        const filter = { isActive: true };
        
        // If role specified, match role OR 'all'
        if (role && role !== 'all') {
            filter.$or = [
                { targetAudience: 'all' },
                { targetAudience: role.toLowerCase() }
            ];
        }

        // Determine user identifier to exclude offers where user already took action
        let userIdentifier = userId;
        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer') && process.env.JWT_SECRET) {
            try {
                const token = req.headers.authorization.split(' ')[1];
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                if (decoded?.id) userIdentifier = decoded.id.toString();
            } catch (_) {}
        }

        if (userIdentifier) {
            filter.completedByUsers = { $ne: userIdentifier.toString() };
        }

        const offers = await FlashOffer.find(filter)
            .sort({ priority: -1, createdAt: -1 })
            .limit(5)
            .lean();

        if (!userIdentifier) {
            res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
        }

        res.status(200).json({
            success: true,
            count: offers.length,
            data: offers
        });
    } catch (error) {
        console.error('Error fetching active flash offers:', error);
        res.status(500).json({
            success: false,
            message: 'Server Error fetching active flash offers',
            data: []
        });
    }
};

// @desc    Get All Flash Offers (Admin)
// @route   GET /api/admin/flash-offers
// @access  Admin
exports.getAllFlashOffersAdmin = async (req, res) => {
    try {
        const offers = await FlashOffer.find().sort({ createdAt: -1 });
        res.status(200).json({
            success: true,
            count: offers.length,
            data: offers
        });
    } catch (error) {
        console.error('Error fetching flash offers for admin:', error);
        res.status(500).json({
            success: false,
            message: 'Server Error fetching flash offers'
        });
    }
};

// @desc    Create New Flash Offer
// @route   POST /api/admin/flash-offers
// @access  Admin
exports.createFlashOffer = async (req, res) => {
    try {
        const {
            title,
            description,
            badge,
            actionText,
            actionUrl,
            targetAudience,
            discountTag,
            themeColor,
            priority,
            expiresAt,
            isMandatory
        } = req.body;

        if (!title || !description) {
            return res.status(400).json({
                success: false,
                message: 'Title and description are required for flash offer'
            });
        }

        const offer = await FlashOffer.create({
            title,
            description,
            badge: badge || 'EXCLUSIVE OFFER',
            actionText: actionText || 'Explore Now',
            actionUrl: actionUrl || '/jobs',
            targetAudience: Array.isArray(targetAudience) && targetAudience.length > 0 ? targetAudience : ['all'],
            discountTag: discountTag || '',
            themeColor: themeColor || 'blue',
            priority: priority ? Number(priority) : 1,
            isActive: true,
            isMandatory: Boolean(isMandatory),
            createdBy: req.user?.email || 'Super Admin',
            expiresAt: expiresAt ? new Date(expiresAt) : null
        });

        res.status(201).json({
            success: true,
            message: 'Flash offer created successfully',
            data: offer
        });
    } catch (error) {
        console.error('Error creating flash offer:', error);
        res.status(500).json({
            success: false,
            message: 'Server Error creating flash offer'
        });
    }
};

// @desc    Update Flash Offer
// @route   PUT /api/admin/flash-offers/:id
// @access  Admin
exports.updateFlashOffer = async (req, res) => {
    try {
        const offer = await FlashOffer.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!offer) {
            return res.status(404).json({
                success: false,
                message: 'Flash offer not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Flash offer updated successfully',
            data: offer
        });
    } catch (error) {
        console.error('Error updating flash offer:', error);
        res.status(500).json({
            success: false,
            message: 'Server Error updating flash offer'
        });
    }
};

// @desc    Toggle Flash Offer Status (Active/Inactive)
// @route   PATCH /api/admin/flash-offers/:id/toggle
// @access  Admin
exports.toggleFlashOffer = async (req, res) => {
    try {
        const offer = await FlashOffer.findById(req.params.id);
        if (!offer) {
            return res.status(404).json({
                success: false,
                message: 'Flash offer not found'
            });
        }

        offer.isActive = !offer.isActive;
        await offer.save();

        res.status(200).json({
            success: true,
            message: `Flash offer ${offer.isActive ? 'activated' : 'paused'} successfully`,
            data: offer
        });
    } catch (error) {
        console.error('Error toggling flash offer:', error);
        res.status(500).json({
            success: false,
            message: 'Server Error toggling flash offer'
        });
    }
};

// @desc    Delete Flash Offer
// @route   DELETE /api/admin/flash-offers/:id
// @access  Admin
exports.deleteFlashOffer = async (req, res) => {
    try {
        const offer = await FlashOffer.findByIdAndDelete(req.params.id);
        if (!offer) {
            return res.status(404).json({
                success: false,
                message: 'Flash offer not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Flash offer deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting flash offer:', error);
        res.status(500).json({
            success: false,
            message: 'Server Error deleting flash offer'
        });
    }
};

// @desc    Mark flash card action taken by user (so card is never shown to them again)
// @route   POST /api/flash-offers/:id/action-taken
// @access  Public / Authenticated
exports.markActionTaken = async (req, res) => {
    try {
        const { userId } = req.body;
        const offer = await FlashOffer.findById(req.params.id);
        if (!offer) {
            return res.status(404).json({
                success: false,
                message: 'Flash offer not found'
            });
        }

        let userIdentifier = req.user?._id?.toString() || req.user?.email || userId;
        if (!userIdentifier && req.headers.authorization && req.headers.authorization.startsWith('Bearer') && process.env.JWT_SECRET) {
            try {
                const token = req.headers.authorization.split(' ')[1];
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                if (decoded?.id) userIdentifier = decoded.id.toString();
            } catch (_) {}
        }

        if (userIdentifier) {
            const idStr = userIdentifier.toString();
            if (!offer.completedByUsers) {
                offer.completedByUsers = [];
            }
            if (!offer.completedByUsers.includes(idStr)) {
                offer.completedByUsers.push(idStr);
                await offer.save();
            }
        }

        res.status(200).json({
            success: true,
            message: 'Action recorded successfully. Offer will not be displayed again for this user.'
        });
    } catch (error) {
        console.error('Error recording flash offer action:', error);
        res.status(500).json({
            success: false,
            message: 'Server Error recording action'
        });
    }
};

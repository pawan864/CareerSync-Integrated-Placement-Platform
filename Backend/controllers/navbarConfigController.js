const NavbarConfig = require('../models/NavbarConfig');
const defaultNavItems = require('../data/defaultNavbarData');

const NAVBAR_CACHE_TTL_MS = 60000;
let cachedNavbarPayload = null;
let cachedNavbarAt = 0;

const invalidateNavbarCache = () => {
    cachedNavbarPayload = null;
    cachedNavbarAt = 0;
};

// @desc    Get Navbar Configuration (public/authenticated)
// @route   GET /api/navbar-config
// @access  Public
exports.getNavbarConfig = async (req, res) => {
    try {
        res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
        if (cachedNavbarPayload && (Date.now() - cachedNavbarAt) < NAVBAR_CACHE_TTL_MS) {
            return res.status(200).json(cachedNavbarPayload);
        }

        let config = await NavbarConfig.findOne({ configKey: 'main_navbar' });
        
        if (!config || !config.items || config.items.length === 0) {
            config = await NavbarConfig.findOneAndUpdate(
                { configKey: 'main_navbar' },
                { 
                    configKey: 'main_navbar', 
                    schemaVersion: 2,
                    items: defaultNavItems,
                    lastUpdatedBy: 'System Seed',
                    updatedAt: new Date()
                },
                { upsert: true, new: true }
            ).lean();
        } else if (!config.schemaVersion || config.schemaVersion < 2) {
            // One-time sync to ensure newly introduced 'Product' nav item & card exist in seeded configs
            const hasProduct = config.items.some(i => i.name === 'Product');
            const defaultProduct = defaultNavItems.find(i => i.name === 'Product');
            if (!hasProduct && defaultProduct) {
                const aboutIdx = config.items.findIndex(i => i.name === 'About');
                const insertIdx = aboutIdx >= 0 ? aboutIdx + 1 : 1;
                config.items.splice(insertIdx, 0, defaultProduct);
                config.markModified('items');
            }
            config.schemaVersion = 2;
            await config.save();
        }

        cachedNavbarPayload = {
            success: true,
            data: config.items,
            updatedAt: config.updatedAt,
            lastUpdatedBy: config.lastUpdatedBy
        };
        cachedNavbarAt = Date.now();

        res.status(200).json(cachedNavbarPayload);
    } catch (error) {
        console.error('Error in getNavbarConfig:', error);
        res.status(500).json({
            success: false,
            message: 'Server Error fetching navbar configuration',
            data: defaultNavItems
        });
    }
};

// @desc    Update Full Navbar Configuration
// @route   PUT /api/admin/navbar-config
// @access  Admin
exports.updateNavbarConfig = async (req, res) => {
    try {
        const { items } = req.body;
        if (!items || !Array.isArray(items)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid items array provided'
            });
        }

        const config = await NavbarConfig.findOneAndUpdate(
            { configKey: 'main_navbar' },
            { 
                schemaVersion: 2,
                items,
                lastUpdatedBy: req.user?.email || 'Admin',
                updatedAt: new Date()
            },
            { upsert: true, new: true }
        );
        invalidateNavbarCache();

        res.status(200).json({
            success: true,
            message: 'Navbar configuration updated successfully',
            data: config.items
        });
    } catch (error) {
        console.error('Error in updateNavbarConfig:', error);
        res.status(500).json({
            success: false,
            message: 'Server Error updating navbar configuration'
        });
    }
};

// @desc    Update Specific Link inside Navbar Card
// @route   PATCH /api/admin/navbar-config/link
// @access  Admin
exports.updateNavbarLink = async (req, res) => {
    try {
        const { itemName, colIndex, secIndex, linkIndex, title, link, description, cardId, requiresAuth } = req.body;

        let config = await NavbarConfig.findOne({ configKey: 'main_navbar' });
        if (!config || !config.items) {
            config = await NavbarConfig.create({
                configKey: 'main_navbar',
                items: defaultNavItems,
                lastUpdatedBy: 'System Seed'
            });
        }

        const item = config.items.find(i => i.name === itemName);
        if (!item) {
            return res.status(404).json({ success: false, message: `Navbar item '${itemName}' not found` });
        }

        if (!item.columns[colIndex]?.sections[secIndex]?.links[linkIndex]) {
            return res.status(404).json({ success: false, message: 'Link target coordinates not found' });
        }

        const targetLink = item.columns[colIndex].sections[secIndex].links[linkIndex];
        if (title !== undefined) targetLink.title = title;
        if (link !== undefined) targetLink.link = link;
        if (description !== undefined) targetLink.description = description;
        if (cardId !== undefined) targetLink.cardId = cardId;
        if (requiresAuth !== undefined) targetLink.requiresAuth = requiresAuth;

        config.lastUpdatedBy = req.user?.email || 'Admin';
        config.updatedAt = new Date();
        config.markModified('items');
        await config.save();
        invalidateNavbarCache();

        res.status(200).json({
            success: true,
            message: 'Link updated successfully',
            data: config.items
        });
    } catch (error) {
        console.error('Error in updateNavbarLink:', error);
        res.status(500).json({ success: false, message: 'Server Error updating navbar link' });
    }
};

// @desc    Reset Navbar Configuration to Default
// @route   POST /api/admin/navbar-config/reset
// @access  Admin
exports.resetNavbarConfig = async (req, res) => {
    try {
        const config = await NavbarConfig.findOneAndUpdate(
            { configKey: 'main_navbar' },
            { 
                items: defaultNavItems,
                lastUpdatedBy: 'Reset by Admin',
                updatedAt: new Date()
            },
            { upsert: true, new: true }
        );
        invalidateNavbarCache();

        res.status(200).json({
            success: true,
            message: 'Navbar configuration reset to default successfully',
            data: config.items
        });
    } catch (error) {
        console.error('Error in resetNavbarConfig:', error);
        res.status(500).json({ success: false, message: 'Server Error resetting navbar config' });
    }
};

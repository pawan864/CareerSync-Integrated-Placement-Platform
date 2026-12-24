const PlacementShowcase = require('../models/PlacementShowcase');
const AdminActivityLog = require('../models/AdminActivityLog');

const DEFAULT_PLACEMENT_SHOWCASE = {
    key: 'global',
    eyebrow: 'Placement Highlights · Class of 2026',
    heading: 'Notable Campus Placements',
    subtitle: 'Graduates securing full-time roles across engineering, product, analytics, and consulting.',
    ctaLabel: 'View placement drives',
    ctaLink: '/jobs',
    newsEyebrow: 'Campus Noticeboard',
    newsHeading: 'Placement News and Updates',
    newsDescription:
        'Stay informed with real-time selection announcements, upcoming recruitment drive schedules, pre-placement talk circulars, and final offer clearances published directly from the placement cell.',
    newsLinkLabel: 'View all notices',
    newsLinkHref: '/support',
    liveCardTitle: 'Placements',
    liveStatusLabel: 'Live Updates',
    scrollDurationSeconds: 20,
    students: [
        {
            name: 'Rishabh Nair',
            batch: '2026',
            degree: 'B.Tech CSE',
            college: 'DTU Delhi',
            company: 'Microsoft',
            role: 'Software Engineer',
            ctc: '₹24 LPA',
            photo: '/selection-rishabh.jpg',
            isVisible: true
        },
        {
            name: 'Ananya Kulkarni',
            batch: '2026',
            degree: 'B.Tech IT',
            college: 'VIT Vellore',
            company: 'Atlassian',
            role: 'Product Analyst',
            ctc: '₹19.5 LPA',
            photo: '/selection-ananya.jpg',
            isVisible: true
        },
        {
            name: 'Karthik Subramanian',
            batch: '2026',
            degree: 'M.Tech ECE',
            college: 'NIT Surathkal',
            company: 'Qualcomm',
            role: 'Embedded Engineer',
            ctc: '₹16.8 LPA',
            photo: '/selection-karthik.jpg',
            isVisible: true
        },
        {
            name: 'Megha Deshmukh',
            batch: '2026',
            degree: 'MCA',
            college: 'Pune University',
            company: 'Deloitte',
            role: 'Tech Analyst',
            ctc: '₹11.5 LPA',
            photo: '/selection-megha.jpg',
            isVisible: true
        },
        {
            name: 'Vikramaditya Joshi',
            batch: '2026',
            degree: 'B.Tech CSE',
            college: 'IIIT Hyderabad',
            company: 'Google',
            role: 'Software Engineer',
            ctc: '₹28 LPA',
            photo: '/selection-vikramaditya.jpg',
            isVisible: true
        },
        {
            name: 'Neha Sharma',
            batch: '2026',
            degree: 'B.Tech ECE',
            college: 'BITS Pilani',
            company: 'Adobe',
            role: 'UI Engineer',
            ctc: '₹21 LPA',
            photo: '/selection-neha.jpg',
            isVisible: true
        },
        {
            name: 'Siddharth Rao',
            batch: '2026',
            degree: 'MBA Analytics',
            college: 'IIM Indore',
            company: 'Amazon',
            role: 'Business Analyst',
            ctc: '₹22 LPA',
            photo: '/selection-siddharth.jpg',
            isVisible: true
        },
        {
            name: 'Pooja Iyer',
            batch: '2026',
            degree: 'B.Tech Data Sci.',
            college: 'IIT Madras',
            company: 'Uber',
            role: 'Data Engineer',
            ctc: '₹26 LPA',
            photo: '/selection-pooja.jpg',
            isVisible: true
        }
    ],
    updates: [
        {
            text: 'Vikramaditya Joshi (B.Tech CSE, IIIT Hyderabad) selected at Google as Software Engineer — ₹28 LPA.',
            badge: 'NEW',
            isActive: true
        },
        {
            text: 'Pooja Iyer (B.Tech Data Sci., IIT Madras) secured Data Engineer offer at Uber — ₹26 LPA.',
            badge: 'NEW',
            isActive: true
        },
        {
            text: 'Rishabh Nair (B.Tech CSE, DTU Delhi) placed at Microsoft — Software Engineer (₹24 LPA).',
            badge: 'FLASH',
            isActive: true
        },
        {
            text: 'Siddharth Rao (MBA Analytics, IIM Indore) selected as Business Analyst at Amazon — ₹22 LPA.',
            badge: '',
            isActive: true
        },
        {
            text: 'Neha Sharma (B.Tech ECE, BITS Pilani) offered UI Engineer role at Adobe — ₹21 LPA.',
            badge: '',
            isActive: true
        },
        {
            text: 'Ananya Kulkarni (B.Tech IT, VIT Vellore) selected at Atlassian — Product Analyst (₹19.5 LPA).',
            badge: 'FLASH',
            isActive: true
        },
        {
            text: 'Karthik Subramanian (M.Tech ECE, NIT Surathkal) joined Qualcomm as Embedded Engineer — ₹16.8 LPA.',
            badge: '',
            isActive: true
        },
        {
            text: 'Megha Deshmukh (MCA, Pune University) offered Tech Analyst position at Deloitte — ₹11.5 LPA.',
            badge: '',
            isActive: true
        }
    ]
};

// GET /api/placement-showcase (Public)
exports.getPlacementShowcase = async (req, res) => {
    try {
        let doc = await PlacementShowcase.findOne({ key: 'global' }).lean();
        if (!doc) {
            const created = await PlacementShowcase.create(DEFAULT_PLACEMENT_SHOWCASE);
            doc = created.toObject();
        }
        return res.status(200).json({ success: true, data: doc });
    } catch (error) {
        console.error('Error fetching placement showcase:', error);
        return res.status(500).json({
            success: false,
            error: 'Failed to load placement showcase data.'
        });
    }
};

// PUT /api/placement-showcase (Admin only)
exports.updatePlacementShowcase = async (req, res) => {
    try {
        const body = req.body || {};

        const sanitizeString = (val, fallback = '') =>
            typeof val === 'string' ? val.trim() : fallback;

        const cleanStudents = Array.isArray(body.students)
            ? body.students
                .filter((s) => s && typeof s.name === 'string' && s.name.trim())
                .map((s) => ({
                    name: sanitizeString(s.name),
                    batch: sanitizeString(s.batch, '2026'),
                    degree: sanitizeString(s.degree),
                    college: sanitizeString(s.college),
                    company: sanitizeString(s.company),
                    role: sanitizeString(s.role),
                    ctc: sanitizeString(s.ctc),
                    photo: sanitizeString(s.photo),
                    isVisible: s.isVisible !== false
                }))
            : undefined;

        const cleanUpdates = Array.isArray(body.updates)
            ? body.updates
                .filter((u) => u && typeof u.text === 'string' && u.text.trim())
                .map((u) => ({
                    text: sanitizeString(u.text),
                    badge: sanitizeString(u.badge).toUpperCase().slice(0, 14),
                    isActive: u.isActive !== false
                }))
            : undefined;

        const rawDuration = Number(body.scrollDurationSeconds);
        const scrollDurationSeconds = Number.isFinite(rawDuration)
            ? Math.min(90, Math.max(8, Math.round(rawDuration)))
            : DEFAULT_PLACEMENT_SHOWCASE.scrollDurationSeconds;

        const updatePayload = {
            eyebrow: sanitizeString(body.eyebrow, DEFAULT_PLACEMENT_SHOWCASE.eyebrow),
            heading: sanitizeString(body.heading, DEFAULT_PLACEMENT_SHOWCASE.heading),
            subtitle: sanitizeString(body.subtitle, DEFAULT_PLACEMENT_SHOWCASE.subtitle),
            ctaLabel: sanitizeString(body.ctaLabel, DEFAULT_PLACEMENT_SHOWCASE.ctaLabel),
            ctaLink: sanitizeString(body.ctaLink, DEFAULT_PLACEMENT_SHOWCASE.ctaLink),
            newsEyebrow: sanitizeString(body.newsEyebrow, DEFAULT_PLACEMENT_SHOWCASE.newsEyebrow),
            newsHeading: sanitizeString(body.newsHeading, DEFAULT_PLACEMENT_SHOWCASE.newsHeading),
            newsDescription: sanitizeString(body.newsDescription, DEFAULT_PLACEMENT_SHOWCASE.newsDescription),
            newsLinkLabel: sanitizeString(body.newsLinkLabel, DEFAULT_PLACEMENT_SHOWCASE.newsLinkLabel),
            newsLinkHref: sanitizeString(body.newsLinkHref, DEFAULT_PLACEMENT_SHOWCASE.newsLinkHref),
            liveCardTitle: sanitizeString(body.liveCardTitle, DEFAULT_PLACEMENT_SHOWCASE.liveCardTitle),
            liveStatusLabel: sanitizeString(body.liveStatusLabel, DEFAULT_PLACEMENT_SHOWCASE.liveStatusLabel),
            scrollDurationSeconds,
            updatedBy: req.user?.name || req.user?.email || 'Admin'
        };

        if (cleanStudents !== undefined) updatePayload.students = cleanStudents;
        if (cleanUpdates !== undefined) updatePayload.updates = cleanUpdates;

        const doc = await PlacementShowcase.findOneAndUpdate(
            { key: 'global' },
            { $set: updatePayload, $setOnInsert: { key: 'global' } },
            { new: true, upsert: true, runValidators: true }
        ).lean();

        try {
            await AdminActivityLog.create({
                actorName: req.user?.name || 'Administrator',
                actorEmail: req.user?.email || '',
                actorRole: req.user?.role || 'admin',
                module: 'Placement Showcase',
                action: 'UPDATE_PLACEMENT_SHOWCASE',
                details: `Updated placement showcase (${doc.students?.length || 0} students, ${doc.updates?.length || 0} updates).`
            });
        } catch {}

        return res.status(200).json({
            success: true,
            message: 'Placement showcase updated successfully.',
            data: doc
        });
    } catch (error) {
        console.error('Error updating placement showcase:', error);
        return res.status(500).json({
            success: false,
            error: error.message || 'Failed to update placement showcase.'
        });
    }
};

// POST /api/placement-showcase/reset (Admin only)
exports.resetPlacementShowcase = async (req, res) => {
    try {
        const doc = await PlacementShowcase.findOneAndUpdate(
            { key: 'global' },
            {
                $set: {
                    ...DEFAULT_PLACEMENT_SHOWCASE,
                    updatedBy: req.user?.name || req.user?.email || 'Admin'
                }
            },
            { new: true, upsert: true }
        ).lean();

        return res.status(200).json({
            success: true,
            message: 'Placement showcase reset to default content.',
            data: doc
        });
    } catch (error) {
        console.error('Error resetting placement showcase:', error);
        return res.status(500).json({
            success: false,
            error: 'Failed to reset placement showcase.'
        });
    }
};

exports.DEFAULT_PLACEMENT_SHOWCASE = DEFAULT_PLACEMENT_SHOWCASE;

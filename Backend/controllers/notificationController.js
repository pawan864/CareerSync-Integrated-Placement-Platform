const mongoose = require('mongoose');
const Notification = require('../models/Notification');

const VALID_AUDIENCES = ['faculty', 'student', 'recruiter', 'tpo', 'home', 'admin'];

const normalizeAudience = (visibleTo) => {
    if (!visibleTo) return [...VALID_AUDIENCES];
    if (Array.isArray(visibleTo)) {
        if (visibleTo.includes('all')) return [...VALID_AUDIENCES];
        const filtered = visibleTo
            .map(v => String(v).toLowerCase().trim())
            .filter(v => VALID_AUDIENCES.includes(v));
        return filtered.length > 0 ? filtered : [...VALID_AUDIENCES];
    }
    if (typeof visibleTo === 'string') {
        if (visibleTo === 'all') return [...VALID_AUDIENCES];
        const parts = visibleTo
            .split(',')
            .map(v => v.toLowerCase().trim())
            .filter(v => VALID_AUDIENCES.includes(v));
        return parts.length > 0 ? parts : [...VALID_AUDIENCES];
    }
    return [...VALID_AUDIENCES];
};

// Default initial circulars to seed if DB is empty
const defaultSeedNotices = [
    {
        category: 'drives',
        sender: 'Training & Placement Office',
        senderRole: 'Official Circular',
        title: 'TCS & Wipro On-Campus Recruitment Drive 2026',
        description: 'Registration window closes tonight at 11:59 PM. Ensure your latest semester CGPA is updated in your profile before submitting.',
        priority: 'high',
        actionText: 'View Eligibility',
        actionUrl: '/login',
        isActive: true,
        isTicker: true,
        visibleTo: ['student', 'tpo', 'home']
    },
    {
        category: 'events',
        sender: 'Career Advisory Cell',
        senderRole: 'Event Bulletin',
        title: 'Virtual Campus Placement Fair 2026',
        description: 'Interactive booth slots for 40+ national recruiters are now open. Reserve your 1-on-1 mock interview sessions.',
        priority: 'normal',
        actionText: 'Reserve Slot',
        actionUrl: '/register',
        isActive: true,
        isTicker: true,
        visibleTo: ['faculty', 'student', 'recruiter', 'tpo', 'home']
    },
    {
        category: 'notices',
        sender: 'CareerSync Assessment Team',
        senderRole: 'Evaluation',
        title: 'Skill-Gap Benchmark Matrix Ready',
        description: 'Your personalized branch assessment is processed. 3 in-demand industry competencies identified for your profile.',
        priority: 'normal',
        actionText: 'Open Assessment',
        actionUrl: '/skill-gap',
        isActive: true,
        isTicker: true,
        visibleTo: ['faculty', 'student', 'home']
    },
    {
        category: 'drives',
        sender: 'Institutional Verification',
        senderRole: 'Student Registry',
        title: 'Resume & Academic Record Verified',
        description: 'Your master credentials have been approved by the institution coordinator. You are now eligible for tier-1 corporate drives.',
        priority: 'normal',
        actionText: 'Review Profile',
        actionUrl: '/login',
        isActive: true,
        isTicker: false,
        visibleTo: ['student', 'tpo']
    },
    {
        category: 'academic',
        sender: 'Portal Administration',
        senderRole: 'Documentation',
        title: 'CareerSync Platform Guidelines & User Manual',
        description: 'Official student code of conduct, interview attendance rules, and step-by-step portal usage guide.',
        priority: 'normal',
        actionText: 'Open Manual (PDF)',
        isManual: true,
        actionUrl: '',
        isActive: true,
        isTicker: false,
        visibleTo: ['faculty', 'student', 'recruiter', 'tpo', 'home']
    }
];

let notificationsSeeded = false;

// @desc    Get all notifications (Public for active, admin query for all)
// @route   GET /api/notifications
// @access  Public / Admin
exports.getNotifications = async (req, res) => {
    try {
        if (!notificationsSeeded) {
            const existing = await Notification.exists({});
            if (!existing) {
                await Notification.insertMany(defaultSeedNotices);
            }
            notificationsSeeded = true;
        }

        const filter = req.query.all === 'true' ? {} : { isActive: true };

        // Support audience filtering (e.g. ?audience=student or ?audience=admin)
        if (req.query.sentBy && mongoose.Types.ObjectId.isValid(String(req.query.sentBy))) {
            filter.createdBy = req.query.sentBy;
        } else if (req.query.audience) {
            const aud = String(req.query.audience).toLowerCase().trim();
            if (aud === 'admin') {
                filter.$or = [
                    { visibleTo: 'admin' },
                    { visibleTo: 'home' },
                    { visibleTo: { $exists: false } },
                    { visibleTo: { $size: 0 } }
                ];
            } else if (aud === 'student') {
                const studentOrConditions = [
                    { visibleTo: 'student' },
                    { visibleTo: 'home' },
                    { visibleTo: { $exists: false } },
                    { visibleTo: { $size: 0 } }
                ];

                if (req.query.email || req.query.college) {
                    const cleanEmail = req.query.email ? String(req.query.email).toLowerCase().trim() : '';
                    const cleanCollege = req.query.college ? String(req.query.college).trim() : '';
                    const andList = [{ $or: studentOrConditions }];
                    if (cleanEmail) {
                        andList.push({
                            $or: [
                                {
                                    $and: [
                                        { $or: [{ recipientEmail: '' }, { recipientEmail: { $exists: false } }] },
                                        { $or: [{ recipientEmails: { $exists: false } }, { recipientEmails: { $size: 0 } }] },
                                        { $or: [{ targetStudentEmails: { $exists: false } }, { targetStudentEmails: { $size: 0 } }] }
                                    ]
                                },
                                { recipientEmail: cleanEmail },
                                { recipientEmails: cleanEmail },
                                { targetStudentEmails: cleanEmail }
                            ]
                        });
                    }
                    if (cleanCollege) {
                        andList.push({
                            $or: [
                                { targetColleges: { $exists: false } },
                                { targetColleges: { $size: 0 } },
                                { targetColleges: { $regex: `^${cleanCollege.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' } }
                            ]
                        });
                    }
                    filter.$and = andList;
                } else {
                    filter.$or = studentOrConditions;
                }
            } else if (aud === 'home') {
                filter.$or = [
                    { visibleTo: 'home' },
                    { visibleTo: { $exists: false } },
                    { visibleTo: { $size: 0 } }
                ];
            } else if (VALID_AUDIENCES.includes(aud)) {
                const audOrConditions = [
                    { visibleTo: aud },
                    { visibleTo: 'home' },
                    { visibleTo: { $exists: false } },
                    { visibleTo: { $size: 0 } }
                ];

                const andClauses = [{ $or: audOrConditions }];

                if (req.query.email) {
                    const cleanEmail = String(req.query.email).toLowerCase().trim();
                    andClauses.push({
                        $or: [
                            {
                                $and: [
                                    { $or: [{ recipientEmail: '' }, { recipientEmail: { $exists: false } }] },
                                    { $or: [{ recipientEmails: { $exists: false } }, { recipientEmails: { $size: 0 } }] }
                                ]
                            },
                            { recipientEmail: cleanEmail },
                            { recipientEmails: cleanEmail }
                        ]
                    });
                }

                // Multi-tenant isolation for TPO notifications (global system notices OR matching college/institutionCode)
                if (aud === 'tpo' && (req.query.institutionCode || req.query.college)) {
                    const instCode = String(req.query.institutionCode || '').trim();
                    const collegeName = String(req.query.college || '').trim();
                    const tenantOrConditions = [
                        {
                            $and: [
                                { $or: [{ institutionCode: '' }, { institutionCode: { $exists: false } }] },
                                { $or: [{ college: '' }, { college: { $exists: false } }] }
                            ]
                        }
                    ];
                    if (instCode) {
                        tenantOrConditions.push({ institutionCode: { $regex: `^${instCode.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' } });
                    }
                    if (collegeName) {
                        tenantOrConditions.push({ college: { $regex: `^${collegeName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' } });
                    }
                    andClauses.push({ $or: tenantOrConditions });
                }

                const incomingQuery = andClauses.length === 1 ? { $or: audOrConditions } : { $and: andClauses };
                if (req.query.includeSentBy && mongoose.Types.ObjectId.isValid(String(req.query.includeSentBy))) {
                    filter.$or = [incomingQuery, { createdBy: req.query.includeSentBy }];
                } else {
                    Object.assign(filter, incomingQuery);
                }
            }
        }

        const notifications = await Notification.find(filter)
            .populate('createdBy', 'name email tpoId studentId facultyId corporateEmail role')
            .sort({ createdAt: -1 })
            .limit(req.query.all === 'true' ? 200 : 100)
            .lean();

        // Ensure visibleTo array is populated with defaults for older records and attach sender info
        const sanitized = notifications.map(doc => {
            const obj = { ...doc };
            if (!obj.visibleTo || !Array.isArray(obj.visibleTo) || obj.visibleTo.length === 0) {
                obj.visibleTo = [...VALID_AUDIENCES];
            }
            const creator = obj.createdBy && typeof obj.createdBy === 'object' ? obj.createdBy : null;
            obj.senderName = creator?.name || obj.sender || 'System Admin';
            obj.senderId =
                creator?.tpoId ||
                creator?.studentId ||
                creator?.facultyId ||
                creator?.email ||
                creator?.corporateEmail ||
                (creator?._id ? creator._id.toString().slice(-6).toUpperCase() : '') ||
                `NTF-${doc._id.toString().slice(-6).toUpperCase()}`;
            return obj;
        });

        res.status(200).json({
            success: true,
            count: sanitized.length,
            data: sanitized
        });
    } catch (error) {
        console.error('Error fetching notifications:', error);
        res.status(500).json({ success: false, error: 'Server Error fetching notifications' });
    }
};

// @desc    Create a new notification
// @route   POST /api/notifications
// @access  Admin
exports.createNotification = async (req, res) => {
    try {
        const {
            title,
            description,
            category,
            sender,
            senderRole,
            priority,
            actionText,
            actionUrl,
            isManual,
            isActive,
            isTicker,
            visibleTo,
            createdBy,
            college,
            institutionCode,
            regardingLabel,
            targetAudienceLabel,
            targetTab,
            targetColleges,
            recipientEmail,
            recipientEmails,
            targetStudentEmails,
            studentTargetMode,
            createdAt
        } = req.body;

        if (!title || !description) {
            return res.status(400).json({ success: false, error: 'Title and description are required' });
        }

        const notificationData = {
            title,
            description,
            category: category || 'notices',
            sender: sender || 'Training & Placement Office',
            senderRole: senderRole || 'Official Circular',
            priority: priority || 'normal',
            actionText: actionText !== undefined ? actionText : '',
            actionUrl: actionUrl !== undefined ? actionUrl : '',
            isManual: Boolean(isManual),
            isActive: isActive !== undefined ? isActive : true,
            isTicker: isTicker !== undefined ? isTicker : true,
            visibleTo: normalizeAudience(visibleTo),
            college: college || '',
            institutionCode: institutionCode || '',
            regardingLabel: regardingLabel || '',
            targetAudienceLabel: targetAudienceLabel || '',
            targetTab: targetTab || '',
            targetColleges: Array.isArray(targetColleges) ? targetColleges : [],
            recipientEmail: recipientEmail || '',
            recipientEmails: Array.isArray(recipientEmails) ? recipientEmails : [],
            targetStudentEmails: Array.isArray(targetStudentEmails) ? targetStudentEmails : [],
            studentTargetMode: studentTargetMode || 'all'
        };

        if (createdBy && mongoose.Types.ObjectId.isValid(String(createdBy))) {
            notificationData.createdBy = createdBy;
        } else if (req.user?._id) {
            notificationData.createdBy = req.user._id;
        }

        if (createdAt) {
            notificationData.createdAt = new Date(createdAt);
        }

        const notification = await Notification.create(notificationData);

        res.status(201).json({
            success: true,
            data: notification
        });
    } catch (error) {
        console.error('Error creating notification:', error);
        res.status(500).json({ success: false, error: error.message || 'Server Error' });
    }
};

// @desc    Update a notification
// @route   PUT /api/notifications/:id
// @access  Admin
exports.updateNotification = async (req, res) => {
    try {
        const updateData = { ...req.body };
        delete updateData._id;
        delete updateData.__v;

        if (req.body.visibleTo !== undefined) {
            updateData.visibleTo = normalizeAudience(req.body.visibleTo);
        }

        // Allow message time update from Admin Dashboard
        if (req.body.createdAt) {
            updateData.createdAt = new Date(req.body.createdAt);
        } else if (req.body.updateMessageTime) {
            updateData.createdAt = new Date();
        }

        const notification = await Notification.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true, runValidators: true }
        );

        if (!notification) {
            return res.status(404).json({ success: false, error: 'Notification not found' });
        }

        res.status(200).json({
            success: true,
            data: notification
        });
    } catch (error) {
        console.error('Error updating notification:', error);
        res.status(500).json({ success: false, error: error.message || 'Server Error' });
    }
};

// @desc    Delete a notification
// @route   DELETE /api/notifications/:id
// @access  Admin
exports.deleteNotification = async (req, res) => {
    try {
        const notification = await Notification.findByIdAndDelete(req.params.id);

        if (!notification) {
            return res.status(404).json({ success: false, error: 'Notification not found' });
        }

        res.status(200).json({
            success: true,
            message: 'Notification removed successfully'
        });
    } catch (error) {
        console.error('Error deleting notification:', error);
        res.status(500).json({ success: false, error: 'Server Error' });
    }
};

// @desc    Mark a notification as read
// @route   PATCH /api/notifications/:id/read
// @access  Public / User
exports.markAsRead = async (req, res) => {
    try {
        const { reader } = req.body;
        const readerId = String(reader || 'read').trim();
        const notification = await Notification.findByIdAndUpdate(
            req.params.id,
            { $addToSet: { readBy: readerId } },
            { new: true }
        );
        res.status(200).json({ success: true, data: notification });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Server Error marking read' });
    }
};

// @desc    Mark multiple notifications as read for a user
// @route   PATCH /api/notifications/read-all
// @access  Public / User
exports.markAllAsRead = async (req, res) => {
    try {
        const { reader, ids } = req.body;
        const readerId = String(reader || '').trim();
        if (!readerId) {
            return res.status(400).json({ success: false, error: 'Reader identifier is required' });
        }

        const query = Array.isArray(ids) && ids.length > 0 ? { _id: { $in: ids } } : { isActive: true };
        await Notification.updateMany(query, { $addToSet: { readBy: readerId } });

        res.status(200).json({ success: true });
    } catch (error) {
        console.error('Error marking all notifications read:', error);
        res.status(500).json({ success: false, error: 'Server Error marking all read' });
    }
};

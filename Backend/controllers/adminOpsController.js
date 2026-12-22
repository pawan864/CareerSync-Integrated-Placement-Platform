const os = require('os');
const mongoose = require('mongoose');
const AccessControl = require('../models/AccessControl');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const AdminActivityLog = require('../models/AdminActivityLog');
const InstitutionDepartment = require('../models/InstitutionDepartment');
const DataBackup = require('../models/DataBackup');
const MasterDataEntry = require('../models/MasterDataEntry');
const Opportunity = require('../models/Opportunity');
const Application = require('../models/Application');
const CompanyProfile = require('../models/CompanyProfile');
const StudentProfile = require('../models/StudentProfile');
const Notification = require('../models/Notification');
const Event = require('../models/Event');
const IndustryRole = require('../models/IndustryRole');
const ModerationReport = require('../models/ModerationReport');
const GrievanceTicket = require('../models/GrievanceTicket');
const TpoSupportTicket = require('../models/TpoSupportTicket');
const SiteSettings = require('../models/SiteSettings');

const logAdminActivity = async (req, module, action, target = '', details = '', status = 'success', metadata = {}) => {
    try {
        await AdminActivityLog.create({
            actorName: req?.user?.name || 'Administrator',
            actorEmail: req?.user?.email || 'admin@careersync.com',
            actorRole: req?.user?.role || 'admin',
            module,
            action,
            target,
            details,
            status,
            metadata
        });
    } catch {
        // Non-blocking audit log
    }
};

const COLLECTION_MODEL_MAP = {
    users: { label: 'Users', model: User, sensitiveFields: ['password', 'loginOtp', 'loginOtpExpire', 'resetPasswordToken', 'resetPasswordExpire'] },
    institutiondepartments: { label: 'Institutions & Departments', model: InstitutionDepartment },
    masterdataentries: { label: 'Master Data Entries', model: MasterDataEntry },
    accesscontrols: { label: 'Role & Permission Matrix', model: AccessControl },
    opportunities: { label: 'Placement Drives & Jobs', model: Opportunity },
    applications: { label: 'Student Applications', model: Application },
    companyprofiles: { label: 'Company Profiles', model: CompanyProfile },
    studentprofiles: { label: 'Student Profiles', model: StudentProfile },
    notifications: { label: 'Circulars & Notifications', model: Notification },
    events: { label: 'Events & Workshops', model: Event },
    industryroles: { label: 'Industry Roles', model: IndustryRole },
    moderationreports: { label: 'Moderation Reports', model: ModerationReport },
    grievancetickets: { label: 'IGRS Grievance Tickets', model: GrievanceTicket },
    tposupporttickets: { label: 'TPO Support Tickets', model: TpoSupportTicket },
    sitesettings: { label: 'Site Governance Settings', model: SiteSettings },
    auditlogs: { label: 'Auth Session Logs', model: AuditLog },
    adminactivitylogs: { label: 'Admin Activity Logs', model: AdminActivityLog }
};

const stripSensitiveFields = (doc, sensitiveFields = []) => {
    if (!doc || typeof doc !== 'object') return doc;
    const copy = { ...doc };
    for (const field of sensitiveFields) {
        delete copy[field];
    }
    return copy;
};

const toPlainObject = (val) => {
    if (!val) return {};
    if (val instanceof Map) return Object.fromEntries(val.entries());
    if (typeof val.toObject === 'function') return val.toObject();
    return { ...val };
};

/* =======================================================
   1. ROLE & PERMISSION MANAGEMENT
   ======================================================= */
const DEFAULT_ROLE_MATRIX = [
    {
        role: 'student',
        displayName: 'Student Portal',
        portalRoute: '/student-dashboard',
        description: 'Undergraduate & Postgraduate candidates exploring jobs, skill gap analysis, and placements.',
        isEnabled: true,
        permissions: {
            canApplyJobs: true,
            canUploadResume: true,
            canTakeSkillQuiz: true,
            canAccessAiMocks: true,
            canDirectMessageMentors: true,
            canDownloadOfferLetter: true,
            canExportData: true,
            canViewPeerStats: false
        },
        settings: { sessionTimeoutMinutes: 60, mfaRequired: false, allowRegistration: true, allowPasswordReset: true, maxFileUploadMb: 15 }
    },
    {
        role: 'faculty',
        displayName: 'Faculty Portal',
        portalRoute: '/faculty-dashboard',
        description: 'Academic faculty console for curriculum mapping, grading, mentorship, and student analytics.',
        isEnabled: true,
        permissions: {
            canGradeAssignments: true,
            canVerifyCertificates: true,
            canPostCourseMaterials: true,
            canExportStudentReports: true,
            canScheduleSessions: true,
            canEndorseSkills: true,
            canViewDepartmentAnalytics: true,
            canBroadcastToBatch: true
        },
        settings: { sessionTimeoutMinutes: 90, mfaRequired: false, allowRegistration: true, allowPasswordReset: true, maxFileUploadMb: 25 }
    },
    {
        role: 'tpo',
        displayName: 'TPO / Institution Portal',
        portalRoute: '/tpo-dashboard',
        description: 'Training and Placement Officer console for managing drives, corporate approvals, and student cohorts.',
        isEnabled: true,
        permissions: {
            canApproveRecruiters: true,
            canScheduleCampusDrives: true,
            canPublishCirculars: true,
            canExportInstituteAnalytics: true,
            canOverrideEligibility: true,
            canIssueNoObjectionCert: true,
            canAccessFullRoster: true,
            canBulkEmailStudents: true
        },
        settings: { sessionTimeoutMinutes: 180, mfaRequired: true, allowRegistration: true, allowPasswordReset: true, maxFileUploadMb: 50 }
    },
    {
        role: 'recruiter',
        displayName: 'Recruiter / Employer Portal',
        portalRoute: '/recruiter-dashboard',
        description: 'Corporate hiring portal for posting drives, reviewing candidates, and issuing offer letters.',
        isEnabled: true,
        permissions: {
            canPostJobs: true,
            canViewApplicantResumes: true,
            canShortlistCandidates: true,
            canSendOfferLetters: true,
            canDirectMessageCandidates: true,
            canAccessTalentPool: true,
            canExportCandidateData: true,
            canRequestCampusDrives: true
        },
        settings: { sessionTimeoutMinutes: 120, mfaRequired: true, allowRegistration: true, allowPasswordReset: true, maxFileUploadMb: 20 }
    },
    {
        role: 'admin',
        displayName: 'Super Admin Console',
        portalRoute: '/admin-dashboard',
        description: 'Platform-wide governance, security, system telemetry, backups, and institutional controls.',
        isEnabled: true,
        permissions: {
            canManageUsers: true,
            canManageRoles: true,
            canManageDatabase: true,
            canModerateContent: true,
            canBroadcastNotifications: true,
            canViewSystemAudit: true,
            canConfigureAi: true,
            canSwitchPortals: true
        },
        settings: { sessionTimeoutMinutes: 240, mfaRequired: true, allowRegistration: false, allowPasswordReset: true, maxFileUploadMb: 100 }
    }
];

exports.getRolesPermissions = async (req, res) => {
    try {
        for (const def of DEFAULT_ROLE_MATRIX) {
            const exists = await AccessControl.findOne({ role: def.role }).select('_id').lean();
            if (!exists) {
                await AccessControl.create({ ...def, sidebarItems: [] });
            }
        }

        const [roles, userAgg, recentLogs] = await Promise.all([
            AccessControl.find().lean(),
            User.aggregate([
                { $group: { _id: '$role', total: { $sum: 1 }, active: { $sum: { $cond: [{ $ne: ['$isActive', false] }, 1, 0] } } } }
            ]),
            AdminActivityLog.find({ module: 'Role & Permission Management' }).sort({ createdAt: -1 }).limit(12).lean()
        ]);

        const countMap = {};
        for (const row of userAgg) {
            countMap[String(row._id || '').toLowerCase()] = { total: row.total, active: row.active };
        }

        const order = ['student', 'faculty', 'tpo', 'recruiter', 'admin'];
        roles.sort((a, b) => order.indexOf(a.role) - order.indexOf(b.role));

        const formatted = roles.map((r) => ({
            ...r,
            permissions: toPlainObject(r.permissions),
            userCount: countMap[r.role]?.total || 0,
            activeUserCount: countMap[r.role]?.active || 0
        }));

        res.status(200).json({
            success: true,
            data: formatted,
            recentLogs,
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error fetching roles & permissions:', error);
        res.status(500).json({ success: false, error: 'Failed to load roles & permissions' });
    }
};

exports.updateRolePermissions = async (req, res) => {
    try {
        const roleKey = String(req.params.role || '').trim().toLowerCase();
        const roleDoc = await AccessControl.findOne({ role: roleKey });
        if (!roleDoc) {
            return res.status(404).json({ success: false, error: `Role '${roleKey}' not found.` });
        }

        const { permissions, isEnabled, isMaintenance, description, settings } = req.body || {};

        if (permissions && typeof permissions === 'object') {
            const nextMap = new Map();
            for (const [k, v] of Object.entries(permissions)) {
                const cleanKey = String(k || '').trim();
                if (cleanKey) nextMap.set(cleanKey, Boolean(v));
            }
            roleDoc.permissions = nextMap;
        }
        if (typeof isEnabled === 'boolean') roleDoc.isEnabled = isEnabled;
        if (typeof isMaintenance === 'boolean') roleDoc.isMaintenance = isMaintenance;
        if (description !== undefined) roleDoc.description = String(description).trim();
        if (settings && typeof settings === 'object') {
            roleDoc.settings = { ...(toPlainObject(roleDoc.settings)), ...settings };
        }
        roleDoc.lastUpdatedBy = req.user?.email || 'Administrator';
        await roleDoc.save();

        await logAdminActivity(
            req,
            'Role & Permission Management',
            'UPDATED_ROLE_PERMISSIONS',
            roleDoc.displayName,
            `Updated RBAC permission matrix for role '${roleKey}'.`
        );

        res.status(200).json({
            success: true,
            message: `Permissions updated for ${roleDoc.displayName}.`,
            data: {
                ...roleDoc.toObject(),
                permissions: toPlainObject(roleDoc.permissions)
            }
        });
    } catch (error) {
        console.error('Error updating role permissions:', error);
        res.status(500).json({ success: false, error: 'Failed to update role permissions' });
    }
};

exports.addRolePermissionKey = async (req, res) => {
    try {
        const roleKey = String(req.params.role || '').trim().toLowerCase();
        const rawKey = String(req.body?.permissionKey || '').trim();
        const initialValue = req.body?.enabled !== undefined ? Boolean(req.body.enabled) : true;

        if (!rawKey || !/^[a-zA-Z0-9_.-]{3,60}$/.test(rawKey)) {
            return res.status(400).json({ success: false, error: 'Valid permission key (3-60 alphanumeric chars) is required.' });
        }

        const roleDoc = await AccessControl.findOne({ role: roleKey });
        if (!roleDoc) {
            return res.status(404).json({ success: false, error: `Role '${roleKey}' not found.` });
        }

        roleDoc.permissions.set(rawKey, initialValue);
        roleDoc.lastUpdatedBy = req.user?.email || 'Administrator';
        await roleDoc.save();

        await logAdminActivity(
            req,
            'Role & Permission Management',
            'ADDED_PERMISSION_KEY',
            `${roleKey}:${rawKey}`,
            `Added permission '${rawKey}' (${initialValue ? 'Enabled' : 'Disabled'}) to ${roleDoc.displayName}.`
        );

        res.status(200).json({
            success: true,
            message: `Permission '${rawKey}' added to ${roleDoc.displayName}.`,
            data: {
                ...roleDoc.toObject(),
                permissions: toPlainObject(roleDoc.permissions)
            }
        });
    } catch (error) {
        console.error('Error adding permission key:', error);
        res.status(500).json({ success: false, error: 'Failed to add permission key' });
    }
};

/* =======================================================
   2. DEPARTMENT & INSTITUTION MANAGEMENT
   ======================================================= */
exports.getInstitutions = async (req, res) => {
    try {
        const [savedInstitutions, users] = await Promise.all([
            InstitutionDepartment.find().sort({ createdAt: -1 }).lean(),
            User.find({ role: { $in: ['student', 'faculty', 'tpo'] } })
                .select('role college institutionCode department branch isActive')
                .lean()
        ]);

        // Discover unregistered colleges from live User registrations and sync cleanly if missing
        const codeSet = new Set(savedInstitutions.map((i) => String(i.institutionCode || '').trim().toUpperCase()));
        const discoveredMap = new Map();

        for (const u of users) {
            const collegeName = String(u.college || '').trim();
            const rawCode = String(u.institutionCode || '').trim().toUpperCase();
            if (!collegeName && !rawCode) continue;
            const code = rawCode || collegeName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8).toUpperCase() || 'INST01';
            if (codeSet.has(code)) continue;

            if (!discoveredMap.has(code)) {
                discoveredMap.set(code, {
                    name: collegeName || `Institution (${code})`,
                    institutionCode: code,
                    departmentsMap: new Map()
                });
            }
            const deptName = String(u.department || u.branch || '').trim();
            if (deptName) {
                discoveredMap.get(code).departmentsMap.set(deptName.toLowerCase(), {
                    name: deptName,
                    code: deptName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase(),
                    isActive: true
                });
            }
        }

        for (const [code, info] of discoveredMap.entries()) {
            try {
                await InstitutionDepartment.create({
                    name: info.name,
                    institutionCode: code,
                    departments: Array.from(info.departmentsMap.values()),
                    createdBy: 'Auto-Synced from Registered Users'
                });
            } catch {
                // Ignore race condition duplicate key
            }
        }

        const finalInstitutions = await InstitutionDepartment.find().sort({ createdAt: -1 }).lean();

        const enriched = finalInstitutions.map((inst) => {
            const instCode = String(inst.institutionCode || '').trim().toUpperCase();
            const instName = String(inst.name || '').trim().toLowerCase();
            const matchingUsers = users.filter((u) => {
                const uCode = String(u.institutionCode || '').trim().toUpperCase();
                const uCollege = String(u.college || '').trim().toLowerCase();
                return (instCode && uCode === instCode) || (instName && uCollege === instName);
            });

            const studentsCount = matchingUsers.filter((u) => u.role === 'student').length;
            const facultyCount = matchingUsers.filter((u) => u.role === 'faculty').length;
            const tpoCount = matchingUsers.filter((u) => u.role === 'tpo').length;

            const departments = (inst.departments || []).map((d) => {
                const dName = String(d.name || '').trim().toLowerCase();
                const dCode = String(d.code || '').trim().toLowerCase();
                const deptMembers = matchingUsers.filter((u) => {
                    const ud = String(u.department || u.branch || '').trim().toLowerCase();
                    return ud && (ud === dName || (dCode && ud === dCode));
                }).length;
                return { ...d, memberCount: deptMembers };
            });

            return {
                ...inst,
                departments,
                stats: {
                    students: studentsCount,
                    faculty: facultyCount,
                    tpo: tpoCount,
                    totalUsers: matchingUsers.length,
                    totalDepartments: departments.length
                }
            };
        });

        res.status(200).json({
            success: true,
            data: enriched,
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error fetching institutions:', error);
        res.status(500).json({ success: false, error: 'Failed to load institutions and departments' });
    }
};

exports.createInstitution = async (req, res) => {
    try {
        const { name, institutionCode, type, city, state, accreditation, tpoName, contactEmail, contactPhone, departments } = req.body || {};
        if (!name || !institutionCode) {
            return res.status(400).json({ success: false, error: 'Institution name and code are required.' });
        }

        const cleanCode = String(institutionCode).trim().toUpperCase();
        const exists = await InstitutionDepartment.findOne({ institutionCode: cleanCode }).lean();
        if (exists) {
            return res.status(409).json({ success: false, error: `Institution code '${cleanCode}' already exists.` });
        }

        const created = await InstitutionDepartment.create({
            name: String(name).trim(),
            institutionCode: cleanCode,
            type: type || 'Engineering College',
            city: String(city || '').trim(),
            state: String(state || '').trim(),
            accreditation: String(accreditation || 'NAAC Accredited').trim(),
            tpoName: String(tpoName || '').trim(),
            contactEmail: String(contactEmail || '').trim().toLowerCase(),
            contactPhone: String(contactPhone || '').trim(),
            departments: Array.isArray(departments) ? departments : [],
            createdBy: req.user?.email || 'Administrator'
        });

        await logAdminActivity(req, 'Department & Institution Management', 'CREATED_INSTITUTION', created.institutionCode, `Added institution '${created.name}'.`);

        res.status(201).json({ success: true, message: 'Institution created in database.', data: created });
    } catch (error) {
        console.error('Error creating institution:', error);
        res.status(500).json({ success: false, error: error.message || 'Failed to create institution' });
    }
};

exports.updateInstitution = async (req, res) => {
    try {
        const { id } = req.params;
        const inst = await InstitutionDepartment.findById(id);
        if (!inst) {
            return res.status(404).json({ success: false, error: 'Institution not found.' });
        }

        const fields = ['name', 'type', 'city', 'state', 'accreditation', 'tpoName', 'contactEmail', 'contactPhone'];
        for (const f of fields) {
            if (req.body?.[f] !== undefined) inst[f] = String(req.body[f]).trim();
        }
        if (req.body?.institutionCode !== undefined) {
            inst.institutionCode = String(req.body.institutionCode).trim().toUpperCase();
        }
        if (typeof req.body?.isActive === 'boolean') inst.isActive = req.body.isActive;
        if (Array.isArray(req.body?.departments)) inst.departments = req.body.departments;

        await inst.save();
        await logAdminActivity(req, 'Department & Institution Management', 'UPDATED_INSTITUTION', inst.institutionCode, `Updated institution '${inst.name}'.`);

        res.status(200).json({ success: true, message: 'Institution updated in database.', data: inst });
    } catch (error) {
        console.error('Error updating institution:', error);
        res.status(500).json({ success: false, error: error.message || 'Failed to update institution' });
    }
};

exports.deleteInstitution = async (req, res) => {
    try {
        const deleted = await InstitutionDepartment.findByIdAndDelete(req.params.id);
        if (!deleted) {
            return res.status(404).json({ success: false, error: 'Institution not found.' });
        }
        await logAdminActivity(req, 'Department & Institution Management', 'DELETED_INSTITUTION', deleted.institutionCode, `Deleted institution '${deleted.name}'.`, 'warning');
        res.status(200).json({ success: true, message: 'Institution deleted from database.' });
    } catch (error) {
        console.error('Error deleting institution:', error);
        res.status(500).json({ success: false, error: 'Failed to delete institution' });
    }
};

/* =======================================================
   3. USER ACTIVITY MONITORING
   ======================================================= */
exports.getUserActivity = async (req, res) => {
    try {
        const { role = 'all', action = 'all', search = '', limit = 80 } = req.query;
        const limitNum = Math.min(200, Math.max(10, parseInt(limit, 10) || 80));

        const now = Date.now();
        const fifteenMinAgo = new Date(now - 15 * 60 * 1000);
        const twentyFourHoursAgo = new Date(now - 24 * 60 * 60 * 1000);

        const [auditLogs, adminLogs, users, logins24h, activeUsersCount] = await Promise.all([
            AuditLog.find().sort({ timestamp: -1 }).limit(limitNum).lean(),
            AdminActivityLog.find().sort({ createdAt: -1 }).limit(limitNum).lean(),
            User.find()
                .select('name email role isActive lastLogin college department companyName verificationStatus createdAt')
                .sort({ lastLogin: -1, createdAt: -1 })
                .limit(120)
                .lean(),
            AuditLog.countDocuments({ action: 'LOGIN', timestamp: { $gte: twentyFourHoursAgo } }),
            User.countDocuments({ lastLogin: { $gte: fifteenMinAgo } })
        ]);

        // Combine auth session logs and admin operational logs into a single chronological live stream
        const authFeed = auditLogs.map((l) => ({
            _id: `auth_${l._id}`,
            source: 'session',
            email: l.email,
            role: String(l.role || '').toLowerCase(),
            action: l.action,
            module: 'Authentication',
            details: `User ${l.action === 'LOGIN' ? 'signed in to portal' : 'signed out of portal'} (${l.localTime || 'IST'})`,
            timestamp: l.timestamp
        }));

        const opsFeed = adminLogs.map((l) => ({
            _id: `ops_${l._id}`,
            source: 'operations',
            email: l.actorEmail,
            actorName: l.actorName,
            role: String(l.actorRole || 'admin').toLowerCase(),
            action: l.action,
            module: l.module,
            details: l.details || `${l.action} on ${l.target || l.module}`,
            timestamp: l.createdAt
        }));

        let combinedFeed = [...authFeed, ...opsFeed].sort(
            (a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime()
        );

        const q = String(search || '').trim().toLowerCase();
        if (role && role !== 'all') {
            combinedFeed = combinedFeed.filter((item) => item.role === role.toLowerCase());
        }
        if (action && action !== 'all') {
            combinedFeed = combinedFeed.filter((item) => String(item.action || '').toUpperCase().includes(action.toUpperCase()));
        }
        if (q) {
            combinedFeed = combinedFeed.filter((item) =>
                String(item.email || '').toLowerCase().includes(q) ||
                String(item.details || '').toLowerCase().includes(q) ||
                String(item.module || '').toLowerCase().includes(q) ||
                String(item.action || '').toLowerCase().includes(q)
            );
        }

        const filteredUsers = users.filter((u) => {
            if (role && role !== 'all' && u.role !== role.toLowerCase()) return false;
            if (q) {
                return (
                    String(u.name || '').toLowerCase().includes(q) ||
                    String(u.email || '').toLowerCase().includes(q) ||
                    String(u.college || '').toLowerCase().includes(q)
                );
            }
            return true;
        });

        const totalAccounts = users.length;
        const suspendedAccounts = users.filter((u) => u.isActive === false).length;

        res.status(200).json({
            success: true,
            summary: {
                onlineRecentlyCount: activeUsersCount,
                loginsLast24h: logins24h,
                totalAccounts,
                suspendedAccounts,
                eventsTracked: combinedFeed.length
            },
            feed: combinedFeed.slice(0, limitNum),
            recentUsers: filteredUsers.slice(0, 50),
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error fetching user activity:', error);
        res.status(500).json({ success: false, error: 'Failed to load user activity feed' });
    }
};

exports.toggleUserAccountStatus = async (req, res) => {
    try {
        const { userId } = req.params;
        const target = await User.findById(userId).select('-password');
        if (!target) {
            return res.status(404).json({ success: false, error: 'User not found.' });
        }
        if (target.role === 'admin' && String(target._id) === String(req.user?._id)) {
            return res.status(400).json({ success: false, error: 'Cannot suspend your active Administrator account.' });
        }

        target.isActive = target.isActive === false ? true : false;
        await target.save();

        await logAdminActivity(
            req,
            'User Activity Monitoring',
            target.isActive ? 'USER_ACTIVATED' : 'USER_SUSPENDED',
            target.email,
            `Account for ${target.name} (${target.role}) marked ${target.isActive ? 'Active' : 'Suspended'}.`,
            target.isActive ? 'success' : 'warning'
        );

        res.status(200).json({
            success: true,
            message: `User ${target.email} is now ${target.isActive ? 'Active' : 'Suspended'}.`,
            data: target
        });
    } catch (error) {
        console.error('Error toggling user status:', error);
        res.status(500).json({ success: false, error: 'Failed to toggle user account status' });
    }
};

/* =======================================================
   4. DATA BACKUP & RECOVERY
   ======================================================= */
exports.listBackups = async (req, res) => {
    try {
        const [backups, collectionSummary] = await Promise.all([
            DataBackup.find().select('-snapshotData').sort({ createdAt: -1 }).limit(40).lean(),
            Promise.all(
                Object.entries(COLLECTION_MODEL_MAP).map(async ([key, cfg]) => ({
                    key,
                    label: cfg.label,
                    count: await cfg.model.countDocuments()
                }))
            )
        ]);

        res.status(200).json({
            success: true,
            backups,
            collections: collectionSummary,
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error listing backups:', error);
        res.status(500).json({ success: false, error: 'Failed to load backup snapshots' });
    }
};

exports.createBackup = async (req, res) => {
    try {
        const { name, description, collections } = req.body || {};
        const selectedKeys = Array.isArray(collections) && collections.length > 0
            ? collections.filter((c) => COLLECTION_MODEL_MAP[c])
            : Object.keys(COLLECTION_MODEL_MAP);

        if (selectedKeys.length === 0) {
            return res.status(400).json({ success: false, error: 'Select at least one valid collection to back up.' });
        }

        const snapshotData = {};
        const recordCounts = {};
        let totalRecords = 0;

        for (const key of selectedKeys) {
            const cfg = COLLECTION_MODEL_MAP[key];
            const docs = await cfg.model.find().lean();
            const cleanDocs = cfg.sensitiveFields?.length
                ? docs.map((d) => stripSensitiveFields(d, cfg.sensitiveFields))
                : docs;
            snapshotData[key] = cleanDocs;
            recordCounts[key] = cleanDocs.length;
            totalRecords += cleanDocs.length;
        }

        const serialized = JSON.stringify(snapshotData);
        const sizeBytes = Buffer.byteLength(serialized, 'utf8');
        const backupName = String(name || '').trim() || `CareerSync_Backup_${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}`;

        const created = await DataBackup.create({
            name: backupName,
            description: String(description || '').trim(),
            backupType: selectedKeys.length === Object.keys(COLLECTION_MODEL_MAP).length ? 'full' : 'selected',
            collectionsIncluded: selectedKeys,
            recordCounts,
            totalRecords,
            sizeBytes,
            snapshotData,
            status: 'completed',
            createdBy: req.user?.email || 'Administrator'
        });

        await logAdminActivity(
            req,
            'Data Backup & Recovery',
            'BACKUP_CREATED',
            created.name,
            `Captured ${totalRecords} records across ${selectedKeys.length} collections (${(sizeBytes / 1024).toFixed(1)} KB).`
        );

        const safeCreated = created.toObject();
        delete safeCreated.snapshotData;

        res.status(201).json({
            success: true,
            message: `Backup '${created.name}' saved with ${totalRecords} records.`,
            data: safeCreated
        });
    } catch (error) {
        console.error('Error creating backup:', error);
        res.status(500).json({ success: false, error: 'Failed to create database backup' });
    }
};

exports.downloadBackup = async (req, res) => {
    try {
        const backup = await DataBackup.findById(req.params.id).lean();
        if (!backup) {
            return res.status(404).json({ success: false, error: 'Backup snapshot not found.' });
        }
        res.status(200).json({
            success: true,
            data: {
                name: backup.name,
                createdAt: backup.createdAt,
                createdBy: backup.createdBy,
                collectionsIncluded: backup.collectionsIncluded,
                recordCounts: backup.recordCounts,
                snapshotData: backup.snapshotData
            }
        });
    } catch (error) {
        console.error('Error downloading backup:', error);
        res.status(500).json({ success: false, error: 'Failed to download backup snapshot' });
    }
};

exports.restoreBackup = async (req, res) => {
    try {
        const backup = await DataBackup.findById(req.params.id);
        if (!backup) {
            return res.status(404).json({ success: false, error: 'Backup snapshot not found.' });
        }

        const requestedCollections = Array.isArray(req.body?.collections) && req.body.collections.length > 0
            ? req.body.collections
            : backup.collectionsIncluded || [];

        const restoredSummary = {};
        let totalUpserted = 0;

        for (const key of requestedCollections) {
            const cfg = COLLECTION_MODEL_MAP[key];
            const docs = backup.snapshotData?.[key];
            if (!cfg || !Array.isArray(docs) || docs.length === 0) {
                restoredSummary[key] = 0;
                continue;
            }

            // Safely upsert non-password fields so existing auth hashes stay intact on User records
            const ops = docs
                .filter((doc) => doc && doc._id)
                .map((doc) => {
                    const cleanDoc = stripSensitiveFields(doc, cfg.sensitiveFields || []);
                    if (key === 'users' && String(doc._id) === String(req.user?._id)) {
                        return null; // Do not overwrite active Admin session user during restore
                    }
                    return {
                        updateOne: {
                            filter: { _id: new mongoose.Types.ObjectId(String(doc._id)) },
                            update: { $set: cleanDoc },
                            upsert: key !== 'users' // Avoid creating passwordless User documents
                        }
                    };
                })
                .filter(Boolean);

            if (ops.length > 0) {
                await cfg.model.bulkWrite(ops, { ordered: false });
            }
            restoredSummary[key] = ops.length;
            totalUpserted += ops.length;
        }

        backup.status = 'restored';
        backup.lastRestoredAt = new Date();
        backup.lastRestoredBy = req.user?.email || 'Administrator';
        backup.restoreCount = (backup.restoreCount || 0) + 1;
        await backup.save();

        await logAdminActivity(
            req,
            'Data Backup & Recovery',
            'BACKUP_RESTORED',
            backup.name,
            `Restored ${totalUpserted} records across ${Object.keys(restoredSummary).length} collections.`,
            'warning'
        );

        res.status(200).json({
            success: true,
            message: `Restored ${totalUpserted} records from '${backup.name}'.`,
            restoredSummary
        });
    } catch (error) {
        console.error('Error restoring backup:', error);
        res.status(500).json({ success: false, error: error.message || 'Failed to restore backup snapshot' });
    }
};

exports.deleteBackup = async (req, res) => {
    try {
        const deleted = await DataBackup.findByIdAndDelete(req.params.id);
        if (!deleted) {
            return res.status(404).json({ success: false, error: 'Backup snapshot not found.' });
        }
        await logAdminActivity(req, 'Data Backup & Recovery', 'BACKUP_DELETED', deleted.name, 'Deleted backup snapshot.', 'warning');
        res.status(200).json({ success: true, message: `Backup '${deleted.name}' deleted.` });
    } catch (error) {
        console.error('Error deleting backup:', error);
        res.status(500).json({ success: false, error: 'Failed to delete backup snapshot' });
    }
};

/* =======================================================
   5. WORKFLOW & APPROVAL MANAGEMENT
   ======================================================= */
exports.getWorkflows = async (req, res) => {
    try {
        const { kind = 'all', stage = 'pending', search = '' } = req.query;

        const [users, opportunities, tpoTickets, grievances] = await Promise.all([
            User.find({ role: { $ne: 'admin' } })
                .select('name email role college companyName verificationStatus rejectionReason createdAt')
                .sort({ createdAt: -1 })
                .limit(100)
                .lean(),
            Opportunity.find()
                .populate('company', 'companyName')
                .select('title type company moderationStatus moderationReason college createdAt')
                .sort({ createdAt: -1 })
                .limit(100)
                .lean(),
            TpoSupportTicket.find()
                .select('ticketId subject category priority status college response createdAt')
                .sort({ createdAt: -1 })
                .limit(100)
                .lean(),
            GrievanceTicket.find()
                .select('ticketCode subject category priority status userName userEmail userRole createdAt')
                .sort({ createdAt: -1 })
                .limit(100)
                .lean()
        ]);

        const items = [
            ...users.map((u) => ({
                id: u._id,
                kind: 'user',
                kindLabel: 'Account Verification',
                title: `${u.name} (${String(u.role || '').toUpperCase()})`,
                subtitle: `${u.email}${u.college ? ` • ${u.college}` : ''}${u.companyName ? ` • ${u.companyName}` : ''}`,
                status: u.verificationStatus || 'pending',
                isPending: (u.verificationStatus || 'pending') === 'pending',
                priority: u.role === 'tpo' || u.role === 'recruiter' ? 'High' : 'Normal',
                notes: u.rejectionReason || '',
                createdAt: u.createdAt
            })),
            ...opportunities.map((o) => ({
                id: o._id,
                kind: 'opportunity',
                kindLabel: 'Drive / Opportunity',
                title: `${o.title} (${o.type})`,
                subtitle: `${o.company?.companyName || 'Corporate Partner'}${o.college ? ` • ${o.college}` : ''}`,
                status: o.moderationStatus || 'approved',
                isPending: ['pending', 'flagged'].includes(o.moderationStatus),
                priority: o.moderationStatus === 'flagged' ? 'High' : 'Medium',
                notes: o.moderationReason || '',
                createdAt: o.createdAt
            })),
            ...tpoTickets.map((t) => ({
                id: t._id,
                kind: 'tpo_ticket',
                kindLabel: 'TPO Escalation Ticket',
                title: `[${t.ticketId}] ${t.subject}`,
                subtitle: `${t.category}${t.college ? ` • ${t.college}` : ''}`,
                status: t.status || 'Open',
                isPending: t.status !== 'Resolved',
                priority: t.priority || 'Medium',
                notes: t.response || '',
                createdAt: t.createdAt
            })),
            ...grievances.map((g) => ({
                id: g._id,
                kind: 'grievance',
                kindLabel: 'IGRS Grievance',
                title: `[${g.ticketCode}] ${g.subject}`,
                subtitle: `${g.userName} (${g.userEmail}) • ${g.category}`,
                status: g.status || 'Pending',
                isPending: !['Resolved', 'Closed', 'Rejected'].includes(g.status),
                priority: g.priority || 'Medium',
                notes: '',
                createdAt: g.createdAt
            }))
        ].sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());

        const q = String(search || '').trim().toLowerCase();
        const filtered = items.filter((item) => {
            if (kind !== 'all' && item.kind !== kind) return false;
            if (stage === 'pending' && !item.isPending) return false;
            if (stage === 'completed' && item.isPending) return false;
            if (q) {
                return (
                    String(item.title || '').toLowerCase().includes(q) ||
                    String(item.subtitle || '').toLowerCase().includes(q) ||
                    String(item.status || '').toLowerCase().includes(q)
                );
            }
            return true;
        });

        const summary = {
            total: items.length,
            pendingCount: items.filter((i) => i.isPending).length,
            completedCount: items.filter((i) => !i.isPending).length,
            pendingUsers: items.filter((i) => i.kind === 'user' && i.isPending).length,
            pendingDrives: items.filter((i) => i.kind === 'opportunity' && i.isPending).length,
            pendingTickets: items.filter((i) => (i.kind === 'tpo_ticket' || i.kind === 'grievance') && i.isPending).length
        };

        res.status(200).json({
            success: true,
            summary,
            items: filtered,
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error loading workflows:', error);
        res.status(500).json({ success: false, error: 'Failed to load workflow queue' });
    }
};

exports.decideWorkflow = async (req, res) => {
    try {
        const { kind, id } = req.params;
        const { decision, reason = '' } = req.body || {};
        const cleanDecision = String(decision || '').trim().toLowerCase();

        if (!['approve', 'reject', 'escalate'].includes(cleanDecision)) {
            return res.status(400).json({ success: false, error: 'Invalid workflow decision.' });
        }

        const actor = req.user?.email || 'Administrator';
        let updatedTitle = id;

        if (kind === 'user') {
            const nextStatus = cleanDecision === 'approve' ? 'approved' : cleanDecision === 'reject' ? 'rejected' : 'pending';
            const doc = await User.findByIdAndUpdate(
                id,
                {
                    verificationStatus: nextStatus,
                    rejectionReason: cleanDecision === 'reject' ? (reason || 'Rejected in Workflow Console') : '',
                    verifiedAt: new Date(),
                    verifiedBy: actor
                },
                { new: true }
            ).select('name email verificationStatus');
            if (!doc) return res.status(404).json({ success: false, error: 'User record not found.' });
            updatedTitle = `${doc.name} (${doc.email})`;
        } else if (kind === 'opportunity') {
            const nextStatus = cleanDecision === 'approve' ? 'approved' : cleanDecision === 'reject' ? 'rejected' : 'flagged';
            const doc = await Opportunity.findByIdAndUpdate(
                id,
                {
                    moderationStatus: nextStatus,
                    moderationReason: reason || '',
                    moderatedBy: actor,
                    moderatedAt: new Date()
                },
                { new: true }
            ).select('title moderationStatus');
            if (!doc) return res.status(404).json({ success: false, error: 'Opportunity not found.' });
            updatedTitle = doc.title;
        } else if (kind === 'tpo_ticket') {
            const nextStatus = cleanDecision === 'approve' ? 'Resolved' : cleanDecision === 'reject' ? 'Resolved' : 'In Progress';
            const doc = await TpoSupportTicket.findByIdAndUpdate(
                id,
                {
                    status: nextStatus,
                    response: reason || (cleanDecision === 'approve' ? 'Approved & resolved by Administrator.' : 'Updated by Administrator.')
                },
                { new: true }
            ).select('ticketId subject');
            if (!doc) return res.status(404).json({ success: false, error: 'TPO support ticket not found.' });
            updatedTitle = doc.ticketId;
        } else if (kind === 'grievance') {
            const nextStatus = cleanDecision === 'approve' ? 'Resolved' : cleanDecision === 'reject' ? 'Rejected' : 'In Progress';
            const doc = await GrievanceTicket.findByIdAndUpdate(
                id,
                {
                    status: nextStatus,
                    resolutionSummary: reason || `Workflow ${cleanDecision}d by Administrator.`
                },
                { new: true }
            ).select('ticketCode subject');
            if (!doc) return res.status(404).json({ success: false, error: 'Grievance ticket not found.' });
            updatedTitle = doc.ticketCode;
        } else {
            return res.status(400).json({ success: false, error: 'Unsupported workflow type.' });
        }

        await logAdminActivity(
            req,
            'Workflow & Approval Management',
            `WORKFLOW_${cleanDecision.toUpperCase()}`,
            updatedTitle,
            `${kind} workflow marked ${cleanDecision}${reason ? `: ${reason}` : ''}.`
        );

        res.status(200).json({
            success: true,
            message: `Workflow item '${updatedTitle}' updated (${cleanDecision}).`
        });
    } catch (error) {
        console.error('Error deciding workflow:', error);
        res.status(500).json({ success: false, error: 'Failed to process workflow decision' });
    }
};

/* =======================================================
   6. MASTER DATA MANAGEMENT
   ======================================================= */
const DEFAULT_MASTER_DATA = [
    { category: 'skills', name: 'React.js', code: 'SK-REACT', description: 'Modern component-based frontend UI library' },
    { category: 'skills', name: 'Node.js', code: 'SK-NODE', description: 'Server-side JavaScript runtime environment' },
    { category: 'skills', name: 'Python', code: 'SK-PY', description: 'General-purpose, AI & data engineering language' },
    { category: 'skills', name: 'SQL & MongoDB', code: 'SK-DB', description: 'Relational and NoSQL database querying' },
    { category: 'branches', name: 'Computer Science & Engineering', code: 'CSE', description: 'Core computing, algorithms & software systems' },
    { category: 'branches', name: 'Information Technology', code: 'IT', description: 'Enterprise software, networks & cloud' },
    { category: 'branches', name: 'Electronics & Communication', code: 'ECE', description: 'VLSI, embedded systems & IoT' },
    { category: 'branches', name: 'Mechanical Engineering', code: 'ME', description: 'Manufacturing, CAD & automation' },
    { category: 'courses', name: 'B.Tech', code: 'BTECH', description: '4-Year Bachelor of Technology program' },
    { category: 'courses', name: 'MCA', code: 'MCA', description: 'Master of Computer Applications' },
    { category: 'courses', name: 'MBA', code: 'MBA', description: 'Master of Business Administration' },
    { category: 'industries', name: 'Information Technology & SaaS', code: 'IND-IT', description: 'Software products, cloud platforms & IT services' },
    { category: 'industries', name: 'FinTech & Banking', code: 'IND-FIN', description: 'Financial platforms, payments & analytics' },
    { category: 'industries', name: 'Core Manufacturing & EV', code: 'IND-MFG', description: 'Hardware engineering, EV & industrial tech' },
    { category: 'job_types', name: 'Full-Time Placement', code: 'FT', description: 'Permanent campus graduate hire' },
    { category: 'job_types', name: 'Summer Internship (6 Months)', code: 'INT6', description: 'Pre-placement conversion internship' },
    { category: 'locations', name: 'Bengaluru', code: 'BLR', description: 'Primary technology & startup hub' },
    { category: 'locations', name: 'Hyderabad', code: 'HYD', description: 'Enterprise software & R&D hub' },
    { category: 'locations', name: 'Pune', code: 'PNQ', description: 'IT, SaaS & automotive engineering hub' },
    { category: 'locations', name: 'Delhi NCR', code: 'NCR', description: 'Noida & Gurugram corporate corridor' }
];

exports.getMasterData = async (req, res) => {
    try {
        const count = await MasterDataEntry.countDocuments();
        if (count === 0) {
            await MasterDataEntry.insertMany(DEFAULT_MASTER_DATA);
        }

        const { category = 'all', search = '', status = 'all' } = req.query;
        const query = {};
        if (category && category !== 'all') query.category = category;
        if (status === 'active') query.isActive = true;
        if (status === 'inactive') query.isActive = false;
        if (search && String(search).trim()) {
            const safeSearch = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const regex = new RegExp(safeSearch, 'i');
            query.$or = [{ name: regex }, { code: regex }, { description: regex }];
        }

        const [entries, categoryStats] = await Promise.all([
            MasterDataEntry.find(query).sort({ category: 1, sortOrder: 1, name: 1 }).lean(),
            MasterDataEntry.aggregate([
                { $group: { _id: '$category', total: { $sum: 1 }, active: { $sum: { $cond: ['$isActive', 1, 0] } } } }
            ])
        ]);

        const countsByCategory = {};
        for (const c of categoryStats) {
            countsByCategory[c._id] = { total: c.total, active: c.active };
        }

        res.status(200).json({
            success: true,
            data: entries,
            countsByCategory,
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error fetching master data:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch master data entries' });
    }
};

exports.createMasterData = async (req, res) => {
    try {
        const { category, name, code, description, isActive } = req.body || {};
        if (!category || !name) {
            return res.status(400).json({ success: false, error: 'Category and entry name are required.' });
        }

        const created = await MasterDataEntry.create({
            category,
            name: String(name).trim(),
            code: String(code || '').trim().toUpperCase(),
            description: String(description || '').trim(),
            isActive: isActive !== undefined ? Boolean(isActive) : true,
            updatedBy: req.user?.email || 'Administrator'
        });

        await logAdminActivity(req, 'Master Data Management', 'CREATED_MASTER_ENTRY', `${created.category}:${created.name}`, `Added master record '${created.name}'.`);
        res.status(201).json({ success: true, message: 'Master data entry created.', data: created });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ success: false, error: 'An entry with this name already exists in the selected category.' });
        }
        console.error('Error creating master data:', error);
        res.status(500).json({ success: false, error: error.message || 'Failed to create master data entry' });
    }
};

exports.updateMasterData = async (req, res) => {
    try {
        const entry = await MasterDataEntry.findById(req.params.id);
        if (!entry) {
            return res.status(404).json({ success: false, error: 'Master data entry not found.' });
        }

        if (req.body?.name !== undefined) entry.name = String(req.body.name).trim();
        if (req.body?.code !== undefined) entry.code = String(req.body.code).trim().toUpperCase();
        if (req.body?.description !== undefined) entry.description = String(req.body.description).trim();
        if (req.body?.category !== undefined) entry.category = req.body.category;
        if (typeof req.body?.isActive === 'boolean') entry.isActive = req.body.isActive;
        entry.updatedBy = req.user?.email || 'Administrator';

        await entry.save();
        await logAdminActivity(req, 'Master Data Management', 'UPDATED_MASTER_ENTRY', `${entry.category}:${entry.name}`, `Updated master entry '${entry.name}'.`);

        res.status(200).json({ success: true, message: 'Master data entry updated.', data: entry });
    } catch (error) {
        console.error('Error updating master data:', error);
        res.status(500).json({ success: false, error: error.message || 'Failed to update master data entry' });
    }
};

exports.deleteMasterData = async (req, res) => {
    try {
        const deleted = await MasterDataEntry.findByIdAndDelete(req.params.id);
        if (!deleted) {
            return res.status(404).json({ success: false, error: 'Master data entry not found.' });
        }
        await logAdminActivity(req, 'Master Data Management', 'DELETED_MASTER_ENTRY', `${deleted.category}:${deleted.name}`, 'Removed master entry.', 'warning');
        res.status(200).json({ success: true, message: 'Master data entry deleted.' });
    } catch (error) {
        console.error('Error deleting master data:', error);
        res.status(500).json({ success: false, error: 'Failed to delete master data entry' });
    }
};

/* =======================================================
   7. SYSTEM HEALTH MONITORING
   ======================================================= */
const measureEventLoopLagMs = () => new Promise((resolve) => {
    const start = process.hrtime.bigint();
    setImmediate(() => {
        const diffNs = process.hrtime.bigint() - start;
        resolve(Number(diffNs) / 1e6);
    });
});

exports.getSystemHealth = async (req, res) => {
    try {
        const db = mongoose.connection.db;
        const dbStart = Date.now();
        await db.admin().ping();
        const dbPingMs = Date.now() - dbStart;

        const [dbStats, eventLoopLagMs, totalUsers, pendingUsers, openGrievances, siteSettings] = await Promise.all([
            db.stats(),
            measureEventLoopLagMs(),
            User.countDocuments(),
            User.countDocuments({ verificationStatus: 'pending' }),
            GrievanceTicket.countDocuments({ status: { $nin: ['Resolved', 'Closed', 'Rejected'] } }),
            SiteSettings.findOne({ key: 'global' }).lean()
        ]);

        const memUsage = process.memoryUsage();
        const totalSysMem = os.totalmem();
        const freeSysMem = os.freemem();
        const usedSysMem = totalSysMem - freeSysMem;
        const cpus = os.cpus() || [];
        const loadAvg = os.loadavg();

        const services = [
            {
                name: 'Express API Gateway',
                status: 'Healthy',
                latencyMs: Number(eventLoopLagMs.toFixed(2)),
                detail: `Node ${process.version} • PID ${process.pid}`
            },
            {
                name: 'MongoDB Atlas Cluster',
                status: mongoose.connection.readyState === 1 && dbPingMs < 600 ? 'Healthy' : 'Degraded',
                latencyMs: dbPingMs,
                detail: `${mongoose.connection.name} (${mongoose.connection.host})`
            },
            {
                name: 'Authentication & JWT Engine',
                status: process.env.JWT_SECRET ? 'Healthy' : 'Warning',
                latencyMs: 1,
                detail: `${totalUsers} registered identities • ${pendingUsers} pending review`
            },
            {
                name: 'Portal Availability Gate',
                status: siteSettings?.isSiteClosed ? 'Maintenance' : 'Operational',
                latencyMs: 0,
                detail: siteSettings?.isSiteClosed ? 'Global shutdown active' : 'Website & portals online'
            }
        ];

        res.status(200).json({
            success: true,
            data: {
                overallStatus: mongoose.connection.readyState === 1 ? 'Operational' : 'Degraded',
                timestamp: new Date().toISOString(),
                uptimeSeconds: Math.floor(process.uptime()),
                osUptimeSeconds: Math.floor(os.uptime()),
                platform: `${os.type()} ${os.release()} (${os.arch()})`,
                cpuCount: cpus.length,
                cpuModel: cpus[0]?.model || 'Virtual CPU',
                loadAverage: loadAvg.map((v) => Number(v.toFixed(2))),
                memory: {
                    rssMb: Number((memUsage.rss / (1024 * 1024)).toFixed(1)),
                    heapUsedMb: Number((memUsage.heapUsed / (1024 * 1024)).toFixed(1)),
                    heapTotalMb: Number((memUsage.heapTotal / (1024 * 1024)).toFixed(1)),
                    systemTotalGb: Number((totalSysMem / (1024 * 1024 * 1024)).toFixed(2)),
                    systemUsedPercent: Number(((usedSysMem / totalSysMem) * 100).toFixed(1))
                },
                database: {
                    readyState: mongoose.connection.readyState,
                    pingMs: dbPingMs,
                    collections: dbStats.collections,
                    objects: dbStats.objects,
                    dataSizeMb: Number(((dbStats.dataSize || 0) / (1024 * 1024)).toFixed(2)),
                    storageSizeMb: Number(((dbStats.storageSize || 0) / (1024 * 1024)).toFixed(2))
                },
                eventLoopLagMs: Number(eventLoopLagMs.toFixed(2)),
                activeAlertsCount: openGrievances + pendingUsers,
                services
            }
        });
    } catch (error) {
        console.error('Error fetching system health:', error);
        res.status(500).json({ success: false, error: 'Failed to sample live system health telemetry' });
    }
};

/* =======================================================
   8. DATA IMPORT & EXPORT
   ======================================================= */
const IMPORTABLE_COLLECTIONS = {
    masterdataentries: {
        label: 'Master Data Entries',
        sampleFields: ['category', 'name', 'code', 'description', 'isActive']
    },
    industryroles: {
        label: 'Industry Roles & Taxonomy',
        sampleFields: ['title', 'industry', 'description']
    },
    institutiondepartments: {
        label: 'Institutions & Departments',
        sampleFields: ['name', 'institutionCode', 'type', 'city', 'state', 'tpoName', 'contactEmail']
    },
    notifications: {
        label: 'Circulars & Notifications',
        sampleFields: ['title', 'message', 'audience', 'category', 'priority']
    }
};

const convertRowsToCsv = (rows = []) => {
    if (!Array.isArray(rows) || rows.length === 0) return '';
    const keys = Array.from(
        rows.reduce((set, row) => {
            Object.keys(row || {}).forEach((k) => {
                if (k !== '__v') set.add(k);
            });
            return set;
        }, new Set())
    );

    const escapeCsv = (val) => {
        if (val === null || val === undefined) return '';
        const str = typeof val === 'object' ? JSON.stringify(val) : String(val);
        if (/[",\n\r]/.test(str)) {
            return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
    };

    const header = keys.map(escapeCsv).join(',');
    const body = rows.map((row) => keys.map((k) => escapeCsv(row?.[k])).join(','));
    return [header, ...body].join('\n');
};

exports.getDataTransferSummary = async (req, res) => {
    try {
        const [exportTargets, recentTransfers] = await Promise.all([
            Promise.all(
                Object.entries(COLLECTION_MODEL_MAP).map(async ([key, cfg]) => ({
                    key,
                    label: cfg.label,
                    count: await cfg.model.countDocuments(),
                    importable: Boolean(IMPORTABLE_COLLECTIONS[key]),
                    sampleFields: IMPORTABLE_COLLECTIONS[key]?.sampleFields || []
                }))
            ),
            AdminActivityLog.find({ module: 'Data Import & Export' }).sort({ createdAt: -1 }).limit(15).lean()
        ]);

        res.status(200).json({
            success: true,
            collections: exportTargets,
            importableTargets: IMPORTABLE_COLLECTIONS,
            recentTransfers,
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error loading data transfer summary:', error);
        res.status(500).json({ success: false, error: 'Failed to load data transfer summary' });
    }
};

exports.exportCollectionTransfer = async (req, res) => {
    try {
        const { collection } = req.params;
        const format = String(req.query.format || 'json').toLowerCase();
        const cfg = COLLECTION_MODEL_MAP[collection];

        if (!cfg) {
            return res.status(404).json({ success: false, error: `Collection '${collection}' not supported.` });
        }

        const rawDocs = await cfg.model.find().sort({ _id: -1 }).limit(2000).lean();
        const cleanDocs = cfg.sensitiveFields?.length
            ? rawDocs.map((d) => stripSensitiveFields(d, cfg.sensitiveFields))
            : rawDocs;

        await logAdminActivity(
            req,
            'Data Import & Export',
            `EXPORTED_${format.toUpperCase()}`,
            collection,
            `Exported ${cleanDocs.length} records from ${cfg.label} as ${format.toUpperCase()}.`
        );

        if (format === 'csv') {
            const csvText = convertRowsToCsv(cleanDocs);
            return res.status(200).json({
                success: true,
                format: 'csv',
                collection,
                count: cleanDocs.length,
                content: csvText
            });
        }

        res.status(200).json({
            success: true,
            format: 'json',
            collection,
            count: cleanDocs.length,
            data: cleanDocs
        });
    } catch (error) {
        console.error('Error exporting collection transfer:', error);
        res.status(500).json({ success: false, error: 'Failed to export collection data' });
    }
};

exports.importCollectionData = async (req, res) => {
    try {
        const { collection, records } = req.body || {};
        if (!IMPORTABLE_COLLECTIONS[collection]) {
            return res.status(400).json({ success: false, error: 'Target collection is not enabled for bulk import.' });
        }
        if (!Array.isArray(records) || records.length === 0) {
            return res.status(400).json({ success: false, error: 'Please provide a non-empty array of records to import.' });
        }
        if (records.length > 500) {
            return res.status(400).json({ success: false, error: 'Maximum 500 records allowed per import batch.' });
        }

        let insertedCount = 0;
        let updatedCount = 0;
        let skippedCount = 0;
        const errors = [];

        for (let idx = 0; idx < records.length; idx++) {
            const row = records[idx];
            if (!row || typeof row !== 'object') {
                skippedCount++;
                continue;
            }
            try {
                if (collection === 'masterdataentries') {
                    const category = String(row.category || 'skills').trim();
                    const name = String(row.name || '').trim();
                    if (!name) {
                        skippedCount++;
                        continue;
                    }
                    const existing = await MasterDataEntry.findOneAndUpdate(
                        { category, name },
                        {
                            $set: {
                                code: String(row.code || '').trim().toUpperCase(),
                                description: String(row.description || '').trim(),
                                isActive: row.isActive !== undefined ? String(row.isActive).toLowerCase() !== 'false' && Boolean(row.isActive) : true,
                                updatedBy: req.user?.email || 'Administrator'
                            }
                        },
                        { upsert: true, new: false }
                    );
                    if (existing) updatedCount++;
                    else insertedCount++;
                } else if (collection === 'industryroles') {
                    const title = String(row.title || '').trim();
                    if (!title) {
                        skippedCount++;
                        continue;
                    }
                    const existing = await IndustryRole.findOneAndUpdate(
                        { title },
                        {
                            $set: {
                                industry: String(row.industry || 'IT').trim(),
                                description: String(row.description || '').trim(),
                                createdBy: req.user?._id
                            }
                        },
                        { upsert: true, new: false }
                    );
                    if (existing) updatedCount++;
                    else insertedCount++;
                } else if (collection === 'institutiondepartments') {
                    const name = String(row.name || '').trim();
                    const institutionCode = String(row.institutionCode || '').trim().toUpperCase();
                    if (!name || !institutionCode) {
                        skippedCount++;
                        continue;
                    }
                    const existing = await InstitutionDepartment.findOneAndUpdate(
                        { institutionCode },
                        {
                            $set: {
                                name,
                                type: row.type || 'Engineering College',
                                city: String(row.city || '').trim(),
                                state: String(row.state || '').trim(),
                                tpoName: String(row.tpoName || '').trim(),
                                contactEmail: String(row.contactEmail || '').trim().toLowerCase(),
                                createdBy: req.user?.email || 'Administrator'
                            }
                        },
                        { upsert: true, new: false }
                    );
                    if (existing) updatedCount++;
                    else insertedCount++;
                } else if (collection === 'notifications') {
                    const title = String(row.title || '').trim();
                    const description = String(row.description || row.message || '').trim();
                    if (!title || !description) {
                        skippedCount++;
                        continue;
                    }
                    const rawCat = String(row.category || 'notices').toLowerCase().trim();
                    const normalizedCategory = ['drives', 'notices', 'events', 'academic', 'igrs', 'message'].includes(rawCat)
                        ? rawCat
                        : (rawCat === 'drive' ? 'drives' : 'notices');
                    const rawPri = String(row.priority || 'normal').toLowerCase().trim();
                    const normalizedPriority = rawPri === 'medium'
                        ? 'normal'
                        : (['low', 'normal', 'high'].includes(rawPri) ? rawPri : 'normal');
                    const audienceVal = String(row.audience || 'all').toLowerCase().trim();
                    const visibleTo = Array.isArray(row.visibleTo) && row.visibleTo.length > 0
                        ? row.visibleTo
                        : (audienceVal === 'all' ? ['faculty', 'student', 'recruiter', 'tpo', 'home', 'admin'] : [audienceVal]);
                    await Notification.create({
                        title,
                        description,
                        visibleTo,
                        category: normalizedCategory,
                        priority: normalizedPriority,
                        sender: row.sender || req.user?.name || 'Administrator',
                        senderRole: row.senderRole || 'System Import',
                        createdBy: req.user?._id
                    });
                    insertedCount++;
                }
            } catch (rowErr) {
                skippedCount++;
                if (errors.length < 10) {
                    errors.push(`Row ${idx + 1}: ${rowErr.message}`);
                }
            }
        }

        await logAdminActivity(
            req,
            'Data Import & Export',
            'IMPORTED_RECORDS',
            collection,
            `Imported into ${collection}: ${insertedCount} inserted, ${updatedCount} updated, ${skippedCount} skipped.`
        );

        res.status(200).json({
            success: true,
            message: `Import completed: ${insertedCount} inserted, ${updatedCount} updated, ${skippedCount} skipped.`,
            summary: { insertedCount, updatedCount, skippedCount, errors }
        });
    } catch (error) {
        console.error('Error importing records:', error);
        res.status(500).json({ success: false, error: 'Failed to import records' });
    }
};

/**
 * CareerSync Capstone Project
 * 
 * @module Backend/Controllers/tpoController
 * @description Comprehensive TPO Controller backed exclusively by MongoDB (17 Real-Time Modules).
 * Zero hardcoded mock records, zero in-memory overrides.
 */
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const CompanyProfile = require('../models/CompanyProfile');
const Opportunity = require('../models/Opportunity');
const Application = require('../models/Application');
const Event = require('../models/Event');
const Notification = require('../models/Notification');
const GrievanceTicket = require('../models/GrievanceTicket');
const TpoSettings = require('../models/TpoSettings');
const TrainingBootcamp = require('../models/TrainingBootcamp');
const TpoSupportTicket = require('../models/TpoSupportTicket');
const { applyAdminStudentVisibilityPolicy } = require('../utils/studentVisibility');

// Helper: Parse salary string to LPA number
const parseSalaryInLpa = (salaryStr) => {
    if (!salaryStr || typeof salaryStr !== 'string') return null;
    const matches = salaryStr.match(/(\d+(\.\d+)?)/g);
    if (!matches || matches.length === 0) return null;
    const nums = matches.map(m => parseFloat(m)).filter(n => n > 0 && n < 200);
    if (nums.length === 0) return null;
    return nums.reduce((a, b) => a + b, 0) / nums.length;
};

// Helper: Normalize department / branch label without inventing random buckets
const resolveBranchName = (rawBranch) => {
    if (!rawBranch || !String(rawBranch).trim()) return 'Unspecified';
    const raw = String(rawBranch).trim();
    const lower = raw.toLowerCase();
    if (lower.includes('computer') || lower === 'cse') return 'Computer Science (CSE)';
    if (lower.includes('information tech') || lower === 'it') return 'Information Technology (IT)';
    if (lower.includes('electronics') || lower === 'ece') return 'Electronics & Comm (ECE)';
    if (lower.includes('electrical') || lower === 'ee') return 'Electrical Engineering (EE)';
    if (lower.includes('mech')) return 'Mechanical Engineering (ME)';
    if (lower.includes('civil')) return 'Civil Engineering (CE)';
    return raw;
};

// ==========================================
// MULTI-TENANT INSTITUTIONAL SCOPING HELPERS
// ==========================================
const normalizeTenantValue = (v) => String(v || '').replace(/\s+/g, ' ').trim().toLowerCase();

const resolveTpoTenant = async (req) => {
    const allTpos = await User.find({ role: 'tpo' })
        .sort({ createdAt: 1 })
        .select('_id college institutionCode')
        .lean();

    const userId = req.user?._id;
    const userIdStr = userId ? userId.toString() : '';
    const firstTpoIdStr = allTpos[0]?._id ? allTpos[0]._id.toString() : '';

    const rawCode = String(req.user?.institutionCode || '').trim();
    const rawCollege = String(req.user?.college || '').trim();
    const normCode = normalizeTenantValue(rawCode);
    const normCollege = normalizeTenantValue(rawCollege);

    const isLegacyPrimaryTpo =
        (req.user?.role || '').toLowerCase() === 'admin' ||
        normCode === 'default' ||
        (!normCode && !normCollege) ||
        (Boolean(firstTpoIdStr) && userIdStr === firstTpoIdStr);

    const otherTpoCodes = new Set();
    const otherTpoColleges = new Set();
    allTpos.forEach(t => {
        if (t._id.toString() === userIdStr) return;
        const c = normalizeTenantValue(t.institutionCode);
        const col = normalizeTenantValue(t.college);
        if (c && c !== normCode && c !== 'default') otherTpoCodes.add(c);
        if (col && col !== normCollege) otherTpoColleges.add(col);
    });

    const settingsKey = rawCode || (normCollege ? `COLLEGE_${normCollege.replace(/\s+/g, '_').toUpperCase()}` : 'DEFAULT');

    return {
        userId,
        userIdStr,
        rawCode,
        rawCollege,
        normCode,
        normCollege,
        isLegacyPrimaryTpo,
        otherTpoCodes,
        otherTpoColleges,
        settingsKey
    };
};

const stampTenantFields = (tenant) => ({
    institutionCode: tenant.rawCode || '',
    college: tenant.rawCollege || '',
    createdBy: tenant.userId
});

const belongsToTenant = (doc, tenant, { extraCollege = '', ownerField = 'createdBy', ownerIdsSet = null } = {}) => {
    if (!doc) return false;
    const docCode = normalizeTenantValue(doc.institutionCode);
    const docCollege = normalizeTenantValue(extraCollege || doc.college);
    const creatorId = doc[ownerField] ? doc[ownerField].toString() : '';

    if (creatorId && tenant.userIdStr && creatorId === tenant.userIdStr) return true;
    if (ownerIdsSet && doc.user && ownerIdsSet.has(doc.user.toString())) return true;

    const hasExplicitTag = Boolean(docCode || docCollege);
    if (hasExplicitTag) {
        if (tenant.normCode && docCode && tenant.normCode === docCode) return true;
        if (tenant.normCollege && docCollege && tenant.normCollege === docCollege) return true;
        if (tenant.isLegacyPrimaryTpo) {
            // Legacy primary TPO inherits pre-existing records not owned by any newer college TPO
            const ownedByOtherCollege =
                (docCode && tenant.otherTpoCodes.has(docCode)) ||
                (docCollege && tenant.otherTpoColleges.has(docCollege));
            return !ownedByOtherCollege;
        }
        return false;
    }

    return Boolean(tenant.isLegacyPrimaryTpo);
};

const getScopedCollegeEntities = async (req, providedTenant = null) => {
    const tenant = providedTenant || await resolveTpoTenant(req);
    const [allStudents, allProfiles, allRecruiters, allCompanyProfiles, allOpportunities, allApplications] = await Promise.all([
        User.find({ role: 'student' })
            .select('name email phone college department branch studentId verificationStatus placementEligible eligibilityStatus isActive activeBacklogs institutionCode gender createdAt')
            .sort({ createdAt: -1 })
            .lean(),
        StudentProfile.find().lean(),
        User.find({ role: 'recruiter' })
            .select('name email corporateEmail companyName website industryType companySize location registrationInfo verificationStatus rejectionReason createdAt phone college institutionCode')
            .lean(),
        CompanyProfile.find().populate('user').lean(),
        Opportunity.find().populate('company').sort({ createdAt: -1 }).lean(),
        Application.find()
            .populate({ path: 'student', populate: { path: 'user', select: 'name email studentId department branch college institutionCode gender' } })
            .populate({ path: 'opportunity', populate: { path: 'company', select: 'companyName industryDomain website contactEmail college institutionCode' } })
            .sort({ createdAt: -1 })
            .lean()
    ]);

    const profileByUserId = new Map();
    allProfiles.forEach(p => { if (p.user) profileByUserId.set(p.user.toString(), p); });

    const companyProfileByUserId = new Map();
    allCompanyProfiles.forEach(cp => { if (cp.user?._id) companyProfileByUserId.set(cp.user._id.toString(), cp); });

    const visibilityResult = applyAdminStudentVisibilityPolicy({
        viewerUser: req.user,
        students: allStudents,
        studentProfiles: allProfiles,
        applyDefaultFilterFn: (s) => {
            const prof = profileByUserId.get(s._id.toString());
            return belongsToTenant(s, tenant, { extraCollege: s.college || prof?.academicInfo?.college || '', ownerField: '_id' });
        }
    });
    const students = visibilityResult.students;
    const studentUserIds = visibilityResult.allowedStudentUserIds;
    const studentProfiles = visibilityResult.studentProfiles;
    const studentProfileIds = new Set(studentProfiles.map(p => p._id.toString()));

    const recruiters = allRecruiters.filter(r => {
        const cp = companyProfileByUserId.get(r._id.toString());
        return belongsToTenant(r, tenant, { extraCollege: r.college || cp?.college || '', ownerField: '_id' });
    });
    const recruiterUserIds = new Set(recruiters.map(r => r._id.toString()));
    const companyProfiles = allCompanyProfiles.filter(cp =>
        (cp.user?._id && recruiterUserIds.has(cp.user._id.toString())) || belongsToTenant(cp, tenant)
    );
    const companyProfileIds = new Set(companyProfiles.map(cp => cp._id.toString()));

    const opportunities = allOpportunities.filter(o => {
        const compId = o.company?._id?.toString() || o.company?.toString() || '';
        return belongsToTenant(o, tenant) || (compId && companyProfileIds.has(compId));
    });
    const opportunityIds = new Set(opportunities.map(o => o._id.toString()));

    const applications = allApplications.filter(a => {
        const sid = a.student?._id?.toString() || a.student?.toString() || '';
        const oid = a.opportunity?._id?.toString() || a.opportunity?.toString() || '';
        return (sid && studentProfileIds.has(sid)) || (oid && opportunityIds.has(oid));
    });

    return {
        tenant,
        students,
        studentUserIds,
        studentProfiles,
        studentProfileIds,
        profileByUserId,
        recruiters,
        companyProfiles,
        companyProfileByUserId,
        opportunities,
        applications
    };
};

// Helper: Fetch or initialize institutional settings in MongoDB
const getOrInitTpoSettings = async (req, providedTenant = null) => {
    const tenant = providedTenant || await resolveTpoTenant(req);
    const code = tenant.settingsKey || 'DEFAULT';
    let settings = await TpoSettings.findOne({ institutionCode: code }).lean();
    if (!settings && tenant.isLegacyPrimaryTpo && code !== 'DEFAULT') {
        settings = await TpoSettings.findOne({ institutionCode: 'DEFAULT' }).lean();
    }
    if (!settings) {
        const created = await TpoSettings.create({
            institutionCode: code,
            college: tenant.rawCollege || '',
            supportEmail: req.user?.email || '',
            helplinePhone: req.user?.phone || '',
            officeLocation: req.user?.college || ''
        });
        settings = created.toObject();
    }
    return settings;
};

// Helper: Calculate SRI factor scores for a student profile
const computeStudentSriScores = (prof, opportunitySkillsSet) => {
    const sCount = prof?.skills?.length || 0;
    const pCount = prof?.projects?.length || 0;
    const cCount = prof?.certifications?.length || 0;
    const cgpa = prof?.academicInfo?.cgpa;

    const assessment = cgpa !== undefined && cgpa !== null ? Math.min(Math.round((cgpa / 10) * 100), 100) : 0;
    const skills = Math.min(sCount * 20, 100);
    const projects = Math.min(pCount * 35, 100);
    const certifications = Math.min(cCount * 40, 100);
    const internships = prof?.personalInfo?.portfolioUrl || prof?.personalInfo?.githubUrl ? 75 : 0;

    let matchedIndustrySkills = 0;
    if (opportunitySkillsSet && opportunitySkillsSet.size > 0 && Array.isArray(prof?.skills)) {
        prof.skills.forEach(sk => {
            if (sk.name && opportunitySkillsSet.has(sk.name.trim().toLowerCase())) {
                matchedIndustrySkills++;
            }
        });
    }
    const industryMatch = opportunitySkillsSet && opportunitySkillsSet.size > 0
        ? Math.min(Math.round((matchedIndustrySkills / Math.min(opportunitySkillsSet.size, 5)) * 100), 100)
        : Math.min(sCount * 15, 100);

    const aggregate =
        (assessment * 0.25) +
        (skills * 0.20) +
        (projects * 0.15) +
        (certifications * 0.15) +
        (internships * 0.15) +
        (industryMatch * 0.10);

    return { assessment, skills, projects, certifications, internships, industryMatch, aggregate };
};

// ==========================================
// 1. PLACEMENT DASHBOARD OVERVIEW (UC-25)
// ==========================================
exports.getDashboardOverview = async (req, res, next) => {
    try {
        const tenant = await resolveTpoTenant(req);
        const [scoped, allEvents, settings] = await Promise.all([
            getScopedCollegeEntities(req, tenant),
            Event.find().sort({ eventDate: 1 }).lean(),
            getOrInitTpoSettings(req, tenant)
        ]);

        const {
            students,
            studentProfiles,
            profileByUserId,
            recruiters: liveRecruiters,
            opportunities: liveOpportunities,
            applications: liveApplications
        } = scoped;
        const liveEvents = allEvents.filter(e => belongsToTenant(e, tenant));

        const totalStudents = students.length;
        const minCgpa = settings.minCgpaCutoff ?? 6.5;
        const maxBacklogs = settings.maxActiveBacklogs ?? 0;

        let eligibleStudents = 0;
        students.forEach(s => {
            if (s.placementEligible === false) return;
            const prof = profileByUserId.get(s._id.toString());
            const cgpa = prof?.academicInfo?.cgpa;
            const backlogs = s.activeBacklogs ?? 0;
            const cgpaOk = cgpa === undefined || cgpa === null || cgpa >= minCgpa;
            const backlogOk = backlogs <= maxBacklogs;
            if (cgpaOk && backlogOk) eligibleStudents++;
        });

        const totalApplications = liveApplications.length;
        const totalInternships = liveOpportunities.filter(o => o.type === 'Internship').length;
        const selectedApps = liveApplications.filter(a => a.status === 'Selected');
        const totalOffers = selectedApps.length;
        const totalCompanies = liveRecruiters.length;
        const activeCampusDrives = liveEvents.length;

        const placementRate = eligibleStudents > 0
            ? Number(((totalOffers / eligibleStudents) * 100).toFixed(1))
            : 0;

        // Salary stats from selected placement offers, falling back to active placement opportunities if none selected yet
        const salaryValues = [];
        selectedApps.forEach(a => {
            const val = parseSalaryInLpa(a.opportunity?.stipendOrSalary);
            if (val !== null) salaryValues.push(val);
        });
        if (salaryValues.length === 0) {
            liveOpportunities
                .filter(o => o.type === 'Placement')
                .forEach(o => {
                    const val = parseSalaryInLpa(o.stipendOrSalary);
                    if (val !== null) salaryValues.push(val);
                });
        }

        let highestPackage = '0.0 LPA';
        let averagePackage = '0.0 LPA';
        let medianPackage = '0.0 LPA';

        if (salaryValues.length > 0) {
            salaryValues.sort((a, b) => a - b);
            const maxVal = Math.max(...salaryValues);
            const sumVal = salaryValues.reduce((acc, curr) => acc + curr, 0);
            const avgVal = sumVal / salaryValues.length;
            const mid = Math.floor(salaryValues.length / 2);
            const medVal = salaryValues.length % 2 !== 0
                ? salaryValues[mid]
                : (salaryValues[mid - 1] + salaryValues[mid]) / 2;

            highestPackage = `${maxVal.toFixed(1)} LPA`;
            averagePackage = `${avgVal.toFixed(1)} LPA`;
            medianPackage = `${medVal.toFixed(1)} LPA`;
        }

        const oppSkillsSet = new Set();
        liveOpportunities.forEach(o => {
            (o.requiredSkills || []).forEach(rs => {
                if (rs.name) oppSkillsSet.add(rs.name.trim().toLowerCase());
            });
        });

        let totalSriScore = 0;
        let evaluatedStudents = 0;
        studentProfiles.forEach(p => {
            const scores = computeStudentSriScores(p, oppSkillsSet);
            totalSriScore += scores.aggregate;
            evaluatedStudents++;
        });
        const averageSkillReadiness = evaluatedStudents > 0
            ? `${(totalSriScore / evaluatedStudents).toFixed(1)}%`
            : '0.0%';

        const upcomingDrives = liveEvents.map(e => ({
            id: e._id,
            _id: e._id,
            company: e.organizer,
            role: e.title,
            date: e.eventDate ? new Date(e.eventDate).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }) : '',
            type: e.type,
            format: e.format,
            status: e.status,
            venue: e.location
        }));

        res.status(200).json({
            success: true,
            data: {
                metrics: {
                    totalStudents,
                    eligibleStudents,
                    totalApplications,
                    totalInternships,
                    totalOffers,
                    totalCompanies,
                    activeCampusDrives,
                    placementRate,
                    highestPackage,
                    averagePackage,
                    medianPackage,
                    averageSkillReadiness,
                    minCgpaCutoff: minCgpa
                },
                upcomingDrives
            }
        });
    } catch (err) {
        next(err);
    }
};

// ==========================================
// 2. COMPANY MANAGEMENT (UC-26)
// ==========================================
exports.getCompanyManagement = async (req, res, next) => {
    try {
        const { recruiters, companyProfileByUserId: profileMap, opportunities: liveOpps } = await getScopedCollegeEntities(req);

        const companyList = recruiters.map(r => {
            const profile = profileMap.get(r._id.toString()) || {};
            return {
                id: r._id,
                _id: r._id,
                isLiveUser: true,
                companyName: r.companyName || profile.companyName || r.name || 'Unnamed Company',
                corporateEmail: r.corporateEmail || profile.contactEmail || r.email || '',
                recruiterName: r.name || '',
                industryType: r.industryType || profile.industryDomain || 'Not Specified',
                companySize: r.companySize || 'Not Specified',
                location: r.location || (profile.locations && profile.locations.join(', ')) || 'Not Specified',
                website: r.website || profile.website || '',
                registrationInfo: r.registrationInfo || 'Not Provided',
                verificationStatus: r.verificationStatus || (profile.isVerified ? 'approved' : 'pending'),
                phone: r.phone || 'Not Provided',
                joinedDate: r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : ''
            };
        });

        const opportunitiesList = liveOpps.map(o => ({
            id: o._id,
            _id: o._id,
            title: o.title,
            companyName: o.company?.companyName || 'Unknown Company',
            industryDomain: o.company?.industryDomain || 'Not Specified',
            companyWebsite: o.company?.website || '',
            contactEmail: o.company?.contactEmail || '',
            type: o.type,
            stipendOrSalary: o.stipendOrSalary || 'Not Disclosed',
            duration: o.duration || 'Not Specified',
            workMode: o.workMode || 'On-site',
            location: o.location || 'Not Specified',
            minCgpa: o.eligibilityCriteria?.minCgpa ?? null,
            branches: o.eligibilityCriteria?.branches || [],
            gradYear: o.eligibilityCriteria?.gradYear || [],
            requiredSkills: (o.requiredSkills || []).map(rs => rs.name).filter(Boolean),
            description: o.description || '',
            jobStatus: o.status || 'Open',
            moderationStatus: o.moderationStatus || 'pending',
            createdAt: o.createdAt ? new Date(o.createdAt).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }) : ''
        }));

        res.status(200).json({
            success: true,
            data: {
                companies: companyList,
                opportunities: opportunitiesList
            }
        });
    } catch (err) {
        next(err);
    }
};

// Verify / Reject / Blacklist / Block Company
exports.verifyCompany = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { status, rejectionReason } = req.body;
        const allowedStatuses = ['pending', 'approved', 'rejected', 'blacklisted', 'blocked'];

        if (!id || id.length !== 24) {
            return res.status(400).json({ success: false, error: 'Invalid company ID' });
        }
        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({ success: false, error: 'Invalid verification status' });
        }

        await User.findByIdAndUpdate(id, {
            verificationStatus: status,
            rejectionReason: ['rejected', 'blacklisted', 'blocked'].includes(status)
                ? (rejectionReason || `Company marked as ${status} by TPO Officer.`)
                : '',
            verifiedAt: new Date(),
            verifiedBy: req.user?.name || 'TPO Officer'
        });

        await CompanyProfile.findOneAndUpdate(
            { user: id },
            { isVerified: status === 'approved' }
        );

        res.status(200).json({
            success: true,
            message: `Company status successfully updated to ${status}.`
        });
    } catch (err) {
        next(err);
    }
};

// Approve / Reject / Revoke / Blacklist / Block Opportunity
exports.moderateOpportunity = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { status, reason } = req.body;
        const allowedStatuses = ['pending', 'approved', 'flagged', 'rejected', 'revoked', 'blacklisted', 'blocked'];

        if (!id || id.length !== 24) {
            return res.status(400).json({ success: false, error: 'Invalid opportunity ID' });
        }

        const normalizedStatus = status === 'active' ? 'approved' : status;
        if (!allowedStatuses.includes(normalizedStatus)) {
            return res.status(400).json({ success: false, error: 'Invalid moderation status' });
        }

        const updated = await Opportunity.findByIdAndUpdate(
            id,
            {
                moderationStatus: normalizedStatus,
                moderationReason: reason || (['rejected', 'revoked', 'blacklisted', 'blocked'].includes(normalizedStatus)
                    ? `Opportunity marked as ${normalizedStatus} by TPO Officer.`
                    : ''),
                moderatedBy: req.user?.name || 'TPO Officer',
                moderatedAt: new Date()
            },
            { new: true }
        );

        if (!updated) {
            return res.status(404).json({ success: false, error: 'Opportunity not found' });
        }

        res.status(200).json({
            success: true,
            message: `Opportunity ${normalizedStatus === 'approved' ? 'approved for campus application' : `marked as ${normalizedStatus}`}.`
        });
    } catch (err) {
        next(err);
    }
};

// Shared builder for creating/updating a campus recruitment drive Event
const buildDriveEventPayload = (body) => {
    const {
        title,
        company,
        type,
        format,
        employmentType,
        stipend,
        ctc,
        eventDate,
        registrationDeadline,
        location,
        companyLocation,
        tenthPercent,
        twelfthPercent,
        graduationMetric,
        graduationScore,
        maxBacklogs,
        assignedTpoName,
        assignedTpoContact,
        bondDetails,
        description,
        jdFileName,
        jdFileData,
        jdFileType,
        externalLink,
        package: pkg,
        eligibleBranches,
        visibilityMode,
        visibleStudentIds,
        visibilityStatusFilter,
        visibilityBranchFilter
    } = body;

    const formattedPackage = pkg || (
        ctc && stipend
            ? `CTC: ${ctc} | Stipend: ${stipend}`
            : ctc || stipend || ''
    );

    return {
        title,
        organizer: company,
        type: type || 'Campus Drive',
        format: format || 'In-Person',
        employmentType: ['Full Time', 'Internship', 'Part Time'].includes(employmentType) ? employmentType : 'Full Time',
        stipend: stipend || '',
        ctc: ctc || '',
        eventDate,
        registrationDeadline: registrationDeadline || '',
        location: location || 'Campus Auditorium',
        companyLocation: companyLocation || '',
        eligibility: {
            tenthPercent: tenthPercent || '',
            twelfthPercent: twelfthPercent || '',
            graduationMetric: graduationMetric === 'Percentage' ? 'Percentage' : 'CGPA',
            graduationScore: graduationScore || '',
            maxBacklogs: maxBacklogs !== undefined && maxBacklogs !== '' ? String(maxBacklogs) : '0'
        },
        assignedTpoName: assignedTpoName || '',
        assignedTpoContact: assignedTpoContact || '',
        bondDetails: bondDetails || '',
        description: description || 'Official campus recruitment drive organized by TPO Cell.',
        jdFileName: jdFileName || '',
        jdFileData: jdFileData || '',
        jdFileType: jdFileType || '',
        externalLink: externalLink || '',
        package: formattedPackage,
        eligibleBranches: Array.isArray(eligibleBranches) ? eligibleBranches : [],
        visibilityMode: visibilityMode === 'filtered' ? 'filtered' : 'all',
        visibleStudentIds: Array.isArray(visibleStudentIds) ? visibleStudentIds : [],
        visibilityStatusFilter: visibilityStatusFilter || 'all',
        visibilityBranchFilter: visibilityBranchFilter || 'all',
        ...(body.currentRound ? { currentRound: String(body.currentRound).trim() } : {})
    };
};

// Schedule Drive or Interview
exports.scheduleDrive = async (req, res, next) => {
    try {
        const { title, company, eventDate } = req.body;
        if (!title || !company || !eventDate) {
            return res.status(400).json({ success: false, error: 'Title, company, and event date are required' });
        }

        const tenant = await resolveTpoTenant(req);
        const newEvent = await Event.create({
            ...buildDriveEventPayload(req.body),
            ...stampTenantFields(tenant),
            currentRound: req.body.currentRound ? String(req.body.currentRound).trim() : 'Registration',
            status: 'Scheduled'
        });

        res.status(201).json({
            success: true,
            message: 'Drive scheduled successfully',
            data: newEvent
        });
    } catch (err) {
        next(err);
    }
};

// Update an existing Campus Drive (all fields & JD file)
exports.updateDrive = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { title, company, eventDate, status } = req.body;
        if (!title || !company || !eventDate) {
            return res.status(400).json({ success: false, error: 'Title, company, and event date are required' });
        }

        const tenant = await resolveTpoTenant(req);
        const existingEvent = await Event.findById(id).lean();
        if (!existingEvent || !belongsToTenant(existingEvent, tenant)) {
            return res.status(404).json({ success: false, error: 'Drive not found' });
        }

        const updateFields = buildDriveEventPayload(req.body);
        if (status && typeof status === 'string') {
            const cleanStatus = status.trim();
            if (cleanStatus && !cleanStatus.startsWith('__') && cleanStatus.length <= 80) {
                updateFields.status = cleanStatus;
            }
        }

        const updated = await Event.findByIdAndUpdate(id, updateFields, { new: true });
        if (!updated) {
            return res.status(404).json({ success: false, error: 'Drive not found' });
        }

        res.status(200).json({
            success: true,
            message: 'Drive details updated successfully',
            data: updated
        });
    } catch (err) {
        next(err);
    }
};

// Communicate with Recruiters (All or Filtered/Selected)
exports.communicateRecruiter = async (req, res, next) => {
    try {
        const {
            subject,
            message,
            urgency,
            recipientMode = 'all',
            recipientIds = [],
            statusFilter = 'all',
            domainFilter = 'all',
            locationFilter = 'all',
            searchQuery = '',
            targetLabel = ''
        } = req.body;

        if (!subject || !message) {
            return res.status(400).json({ success: false, error: 'Subject and message are required' });
        }

        const { tenant, recruiters: allRecruiters } = await getScopedCollegeEntities(req);

        const isAllMode =
            recipientMode === 'all' &&
            (!Array.isArray(recipientIds) || recipientIds.length === 0) &&
            statusFilter === 'all' &&
            domainFilter === 'all' &&
            locationFilter === 'all' &&
            !String(searchQuery || '').trim();

        if (isAllMode) {
            const recruiterCount = allRecruiters.length;

            await Notification.create({
                title: `[TPO Broadcast] ${subject}`,
                description: message,
                sender: req.user?.name || 'TPO Office',
                senderRole: 'TPO',
                category: 'notices',
                priority: urgency === 'High' ? 'high' : 'normal',
                visibleTo: ['recruiter', 'tpo'],
                targetAudienceLabel: 'All Recruiters',
                isTicker: urgency === 'High',
                isActive: true,
                ...stampTenantFields(tenant)
            });

            return res.status(200).json({
                success: true,
                message: `Circular dispatched to all ${recruiterCount} registered recruiters.`
            });
        }

        let matchedRecruiters = allRecruiters;
        if (Array.isArray(recipientIds) && recipientIds.length > 0) {
            const idSet = new Set(recipientIds.map(id => String(id)));
            matchedRecruiters = matchedRecruiters.filter(r => idSet.has(r._id.toString()));
        } else {
            const q = String(searchQuery || '').toLowerCase().trim();
            matchedRecruiters = matchedRecruiters.filter(r => {
                const status = r.verificationStatus || 'pending';
                const matchStatus = statusFilter === 'all' || status === statusFilter;
                const matchDomain = domainFilter === 'all' || (r.industryType || 'Not Specified') === domainFilter;
                const matchLoc = locationFilter === 'all' || (r.location || 'Not Specified') === locationFilter;
                const matchQ = !q ||
                    (r.companyName || '').toLowerCase().includes(q) ||
                    (r.name || '').toLowerCase().includes(q) ||
                    (r.location || '').toLowerCase().includes(q) ||
                    (r.industryType || '').toLowerCase().includes(q) ||
                    (r.corporateEmail || r.email || '').toLowerCase().includes(q);
                return matchStatus && matchDomain && matchLoc && matchQ;
            });
        }

        if (matchedRecruiters.length === 0) {
            return res.status(400).json({
                success: false,
                error: 'No matching recruiters found for the selected filter.'
            });
        }

        const recipientEmails = Array.from(
            new Set(
                matchedRecruiters
                    .flatMap(r => [r.corporateEmail, r.email])
                    .filter(Boolean)
                    .map(e => String(e).toLowerCase().trim())
            )
        );

        const computedLabel = targetLabel || (
            matchedRecruiters.length <= 2
                ? matchedRecruiters.map(r => r.companyName || r.name).join(', ')
                : `${matchedRecruiters.length} Filtered Companies`
        );

        await Notification.create({
            title: `[TPO Broadcast] ${subject}`,
            description: message,
            sender: req.user?.name || 'TPO Office',
            senderRole: 'TPO',
            category: 'notices',
            priority: urgency === 'High' ? 'high' : 'normal',
            visibleTo: ['recruiter', 'tpo'],
            recipientEmail: recipientEmails.length === 1 ? recipientEmails[0] : '',
            recipientEmails,
            targetAudienceLabel: computedLabel,
            isTicker: urgency === 'High',
            isActive: true,
            ...stampTenantFields(tenant)
        });

        res.status(200).json({
            success: true,
            message: `Circular dispatched to ${matchedRecruiters.length} selected recruiter(s) (${computedLabel}).`
        });
    } catch (err) {
        next(err);
    }
};

// ==========================================
// 3. PLACEMENT ANALYTICS (UC-27)
// ==========================================
exports.getPlacementAnalytics = async (req, res, next) => {
    try {
        const { students, studentProfiles, opportunities, applications } = await getScopedCollegeEntities(req);

        const selectedApps = applications.filter(a => a.status === 'Selected');

        const profileMap = new Map();
        studentProfiles.forEach(p => {
            if (p.user) profileMap.set(p.user.toString(), p);
        });

        const studentUserMap = new Map();
        students.forEach(s => {
            studentUserMap.set(s._id.toString(), s);
        });

        // 1. Branch-Wise Real-time Performance (strictly from actual student departments/branches)
        const branchGroups = {};
        students.forEach(s => {
            const prof = profileMap.get(s._id.toString());
            const branchName = resolveBranchName(prof?.academicInfo?.department || s.department || s.branch);
            if (!branchGroups[branchName]) {
                branchGroups[branchName] = { total: 0, placedStudents: new Set(), salaries: [] };
            }
            branchGroups[branchName].total++;
        });

        selectedApps.forEach(app => {
            const studentUserId = app.student?.user?.toString() || app.student?._id?.toString();
            if (!studentUserId) return;
            const sObj = studentUserMap.get(studentUserId);
            const prof = profileMap.get(studentUserId) || app.student;
            const branchName = resolveBranchName(prof?.academicInfo?.department || sObj?.department || sObj?.branch);
            if (!branchGroups[branchName]) {
                branchGroups[branchName] = { total: 0, placedStudents: new Set(), salaries: [] };
            }
            branchGroups[branchName].placedStudents.add(studentUserId);
            const sal = parseSalaryInLpa(app.opportunity?.stipendOrSalary);
            if (sal !== null) branchGroups[branchName].salaries.push(sal);
        });

        const branchWise = Object.keys(branchGroups).map(branch => {
            const data = branchGroups[branch];
            const total = data.total;
            const placed = data.placedStudents.size;
            const rate = total > 0 ? Number(((placed / total) * 100).toFixed(1)) : 0;
            const sals = data.salaries;
            const avgCtc = sals.length > 0 ? Number((sals.reduce((a, b) => a + b, 0) / sals.length).toFixed(1)) : 0;
            const highestCtc = sals.length > 0 ? Number(Math.max(...sals).toFixed(1)) : 0;

            return { branch, total, placed, rate, avgCtc, highestCtc };
        });

        // 2. Skill-wise placement correlation calculated purely from DB skills
        const skillNamesMap = new Map();
        opportunities.forEach(o => {
            (o.requiredSkills || []).forEach(rs => {
                if (rs.name && rs.name.trim()) {
                    skillNamesMap.set(rs.name.trim().toLowerCase(), rs.name.trim());
                }
            });
        });
        studentProfiles.forEach(p => {
            (p.skills || []).forEach(sk => {
                if (sk.name && sk.name.trim()) {
                    const key = sk.name.trim().toLowerCase();
                    if (!skillNamesMap.has(key)) skillNamesMap.set(key, sk.name.trim());
                }
            });
        });

        const skillWise = Array.from(skillNamesMap.entries()).slice(0, 12).map(([key, displayName]) => {
            const demandCount = opportunities.filter(o =>
                (o.requiredSkills || []).some(rs => rs.name && rs.name.trim().toLowerCase() === key)
            ).length;

            let skilledStudents = 0;
            let masteredStudents = 0;
            studentProfiles.forEach(p => {
                const sMatch = (p.skills || []).find(sk => sk.name && sk.name.trim().toLowerCase() === key);
                if (sMatch) {
                    skilledStudents++;
                    if (['Intermediate', 'Advanced', 'Expert'].includes(sMatch.level)) {
                        masteredStudents++;
                    }
                }
            });

            const masteryPercent = skilledStudents > 0
                ? Math.round((masteredStudents / skilledStudents) * 100)
                : 0;
            const correlation = skilledStudents > 0 || demandCount > 0
                ? Math.min(masteryPercent + (demandCount > 0 ? 15 : 0), 100)
                : 0;

            return {
                skill: displayName,
                demandCount,
                masteryPercent,
                correlation
            };
        });

        // 3. Company-wise recruitment distribution
        const companyHiresMap = {};
        selectedApps.forEach(a => {
            const cName = a.opportunity?.company?.companyName || 'Unknown Company';
            if (!companyHiresMap[cName]) {
                companyHiresMap[cName] = { company: cName, hires: 0, salaries: [], roles: new Set() };
            }
            companyHiresMap[cName].hires++;
            if (a.opportunity?.title) companyHiresMap[cName].roles.add(a.opportunity.title);
            const sal = parseSalaryInLpa(a.opportunity?.stipendOrSalary);
            if (sal !== null) companyHiresMap[cName].salaries.push(sal);
        });

        if (Object.keys(companyHiresMap).length === 0) {
            opportunities.forEach(o => {
                const cName = o.company?.companyName;
                if (!cName) return;
                if (!companyHiresMap[cName]) {
                    companyHiresMap[cName] = { company: cName, hires: 0, salaries: [], roles: new Set() };
                }
                if (o.title) companyHiresMap[cName].roles.add(o.title);
                const sal = parseSalaryInLpa(o.stipendOrSalary);
                if (sal !== null) companyHiresMap[cName].salaries.push(sal);
            });
        }

        const companyWise = Object.values(companyHiresMap).map(c => {
            const avgSal = c.salaries.length > 0 ? (c.salaries.reduce((a, b) => a + b, 0) / c.salaries.length).toFixed(1) : '0.0';
            const tier = parseFloat(avgSal) >= 15 ? 'Dream / Tier 1' : parseFloat(avgSal) >= 8 ? 'Tier 1 / High Growth' : 'Standard';
            return {
                company: c.company,
                tier,
                hires: c.hires,
                avgPackage: `${avgSal} LPA`,
                roles: Array.from(c.roles).join(', ') || 'Not Specified'
            };
        });

        // 4. Internship Conversion derived strictly from DB Internship opportunities & applications
        const internshipOpps = opportunities.filter(o => o.type === 'Internship');
        const internshipApps = applications.filter(a => a.opportunity?.type === 'Internship');
        const ppoOffered = internshipApps.filter(a => a.status === 'Selected').length;
        const totalInternships = internshipOpps.length;
        const conversionRate = internshipApps.length > 0
            ? Number(((ppoOffered / internshipApps.length) * 100).toFixed(1))
            : 0;

        const domainMap = {};
        internshipOpps.forEach(o => {
            const domainName = o.title || 'General Internship';
            if (!domainMap[domainName]) {
                domainMap[domainName] = { domain: domainName, interns: 0, converted: 0 };
            }
            const appsForOpp = internshipApps.filter(a => a.opportunity?._id?.toString() === o._id.toString());
            domainMap[domainName].interns += appsForOpp.length;
            domainMap[domainName].converted += appsForOpp.filter(a => a.status === 'Selected').length;
        });

        const conversionByDomain = Object.values(domainMap).map(d => ({
            ...d,
            rate: d.interns > 0 ? Number(((d.converted / d.interns) * 100).toFixed(1)) : 0
        }));

        const internshipConversion = {
            totalInternships,
            ppoOffered,
            conversionRate,
            conversionByDomain
        };

        // 5. Salary Bands Distribution from live DB records
        const allSalaries = [];
        const sourceForSalaries = selectedApps.length > 0 ? selectedApps.map(a => a.opportunity) : opportunities;
        sourceForSalaries.forEach(o => {
            if (!o) return;
            const sal = parseSalaryInLpa(o.stipendOrSalary);
            if (sal !== null) allSalaries.push(sal);
        });

        const b1 = allSalaries.filter(s => s < 4.5).length;
        const b2 = allSalaries.filter(s => s >= 4.5 && s < 7.5).length;
        const b3 = allSalaries.filter(s => s >= 7.5 && s < 12.0).length;
        const b4 = allSalaries.filter(s => s >= 12.0 && s < 20.0).length;
        const b5 = allSalaries.filter(s => s >= 20.0).length;
        const totalS = allSalaries.length;

        const salaryBands = totalS > 0 ? [
            { band: '< 4.5 LPA', students: b1, percentage: Number(((b1 / totalS) * 100).toFixed(1)), color: '#94a3b8' },
            { band: '4.5 - 7.5 LPA', students: b2, percentage: Number(((b2 / totalS) * 100).toFixed(1)), color: '#38bdf8' },
            { band: '7.5 - 12.0 LPA', students: b3, percentage: Number(((b3 / totalS) * 100).toFixed(1)), color: '#6366f1' },
            { band: '12.0 - 20.0 LPA', students: b4, percentage: Number(((b4 / totalS) * 100).toFixed(1)), color: '#10b981' },
            { band: '20.0+ LPA (Super Dream)', students: b5, percentage: Number(((b5 / totalS) * 100).toFixed(1)), color: '#f59e0b' }
        ] : [];

        // 6. Year-wise Trends calculated solely from real DB record years
        const yearsSet = new Set();
        students.forEach(s => { if (s.createdAt) yearsSet.add(new Date(s.createdAt).getFullYear()); });
        opportunities.forEach(o => { if (o.createdAt) yearsSet.add(new Date(o.createdAt).getFullYear()); });
        selectedApps.forEach(a => { if (a.createdAt) yearsSet.add(new Date(a.createdAt).getFullYear()); });

        const sortedYears = Array.from(yearsSet).sort((a, b) => a - b);
        const yearWiseTrends = sortedYears.map(yr => {
            const yrStudents = students.filter(s => s.createdAt && new Date(s.createdAt).getFullYear() === yr);
            const yrOffers = selectedApps.filter(a => a.createdAt && new Date(a.createdAt).getFullYear() === yr);
            const yrOpps = opportunities.filter(o => o.createdAt && new Date(o.createdAt).getFullYear() === yr);
            const yrSals = [];
            yrOffers.forEach(a => {
                const sal = parseSalaryInLpa(a.opportunity?.stipendOrSalary);
                if (sal !== null) yrSals.push(sal);
            });
            const uniqueCompanies = new Set(yrOpps.map(o => o.company?.companyName).filter(Boolean)).size;
            return {
                year: `${yr}`,
                placementRate: yrStudents.length > 0 ? Number(((yrOffers.length / yrStudents.length) * 100).toFixed(1)) : 0,
                avgPackage: yrSals.length > 0 ? Number((yrSals.reduce((a, b) => a + b, 0) / yrSals.length).toFixed(1)) : 0,
                highestPackage: yrSals.length > 0 ? Number(Math.max(...yrSals).toFixed(1)) : 0,
                companies: uniqueCompanies,
                totalOffers: yrOffers.length
            };
        });

        res.status(200).json({
            success: true,
            data: {
                branchWise,
                skillWise,
                companyWise,
                internshipConversion,
                salaryBands,
                yearWiseTrends
            }
        });
    } catch (err) {
        next(err);
    }
};

// ==========================================
// 4. SKILL READINESS INDEX (UC-28)
// ==========================================
exports.getSkillReadinessIndex = async (req, res, next) => {
    try {
        const { students, studentProfiles, opportunities } = await getScopedCollegeEntities(req);

        const profileMap = new Map();
        studentProfiles.forEach(p => {
            if (p.user) profileMap.set(p.user.toString(), p);
        });

        const oppSkillsSet = new Set();
        const oppSkillNames = [];
        opportunities.forEach(o => {
            (o.requiredSkills || []).forEach(rs => {
                if (rs.name && rs.name.trim()) {
                    const lower = rs.name.trim().toLowerCase();
                    if (!oppSkillsSet.has(lower)) {
                        oppSkillsSet.add(lower);
                        oppSkillNames.push(rs.name.trim());
                    }
                }
            });
        });

        // Group students strictly by their actual department/branch from DB
        const deptGroups = {};
        students.forEach(s => {
            const prof = profileMap.get(s._id.toString());
            const deptName = resolveBranchName(prof?.academicInfo?.department || s.department || s.branch);
            if (!deptGroups[deptName]) {
                deptGroups[deptName] = { students: [], profiles: [] };
            }
            deptGroups[deptName].students.push(s);
            if (prof) deptGroups[deptName].profiles.push(prof);
        });

        const departmentIndices = Object.keys(deptGroups).map(dName => {
            const grp = deptGroups[dName];
            const count = grp.students.length;

            let sumAssess = 0;
            let sumSkills = 0;
            let sumProj = 0;
            let sumCerts = 0;
            let sumIntern = 0;
            let sumInd = 0;

            const deptSkillCounts = {};
            grp.students.forEach(s => {
                const prof = profileMap.get(s._id.toString());
                const sc = computeStudentSriScores(prof, oppSkillsSet);
                sumAssess += sc.assessment;
                sumSkills += sc.skills;
                sumProj += sc.projects;
                sumCerts += sc.certifications;
                sumIntern += sc.internships;
                sumInd += sc.industryMatch;

                (prof?.skills || []).forEach(sk => {
                    if (sk.name) {
                        const k = sk.name.trim().toLowerCase();
                        deptSkillCounts[k] = (deptSkillCounts[k] || 0) + 1;
                    }
                });
            });

            const factors = count > 0 ? {
                assessment: Math.round(sumAssess / count),
                skills: Math.round(sumSkills / count),
                projects: Math.round(sumProj / count),
                certifications: Math.round(sumCerts / count),
                internships: Math.round(sumIntern / count),
                industryMatch: Math.round(sumInd / count)
            } : { assessment: 0, skills: 0, projects: 0, certifications: 0, internships: 0, industryMatch: 0 };

            const aggregateScore = Number((
                (factors.assessment * 0.25) +
                (factors.skills * 0.20) +
                (factors.projects * 0.15) +
                (factors.certifications * 0.15) +
                (factors.internships * 0.15) +
                (factors.industryMatch * 0.10)
            ).toFixed(1));

            let status = 'High Readiness';
            let statusColor = 'green';
            if (aggregateScore < 65) {
                status = 'Needs Immediate Preparation';
                statusColor = 'red';
            } else if (aggregateScore < 75) {
                status = 'Moderate Readiness';
                statusColor = 'amber';
            }

            // Identify real skill gaps compared to live Opportunity skill requirements
            const missingSkills = oppSkillNames
                .filter(skillName => (deptSkillCounts[skillName.toLowerCase()] || 0) < Math.ceil(count * 0.5))
                .slice(0, 3);

            return {
                department: dName,
                studentsCount: count,
                factors,
                aggregateScore,
                status,
                statusColor,
                identifiedGaps: missingSkills.length > 0 ? missingSkills : [],
                recommendedBootcamp: missingSkills.length > 0 ? `${missingSkills[0]} Readiness Bootcamp` : ''
            };
        });

        const totalCampusStudents = departmentIndices.reduce((acc, d) => acc + d.studentsCount, 0);
        const weightedScore = departmentIndices.reduce((acc, d) => acc + (d.aggregateScore * d.studentsCount), 0);
        const campusOverallScore = totalCampusStudents > 0
            ? Number((weightedScore / totalCampusStudents).toFixed(1))
            : 0;

        res.status(200).json({
            success: true,
            data: {
                campusOverallScore,
                formula: 'SRI = (Assessment × 25%) + (Skills × 20%) + (Projects × 15%) + (Certifications × 15%) + (Internship × 15%) + (Industry Requirements × 10%)',
                departmentIndices
            }
        });
    } catch (err) {
        next(err);
    }
};

// ==========================================
// 5. STUDENT DIRECTORY & ELIGIBILITY MATRIX
// ==========================================
exports.getStudentDirectory = async (req, res, next) => {
    try {
        const tenant = await resolveTpoTenant(req);
        const [scoped, settings] = await Promise.all([
            getScopedCollegeEntities(req, tenant),
            getOrInitTpoSettings(req, tenant)
        ]);
        const { students: dbStudents, studentProfiles: profiles, applications } = scoped;

        const profileMap = {};
        profiles.forEach(p => { if (p.user) profileMap[p.user.toString()] = p; });

        const appsByStudentProfile = {};
        applications.forEach(a => {
            if (a.student) {
                const pid = a.student?._id?.toString() || a.student.toString();
                if (!appsByStudentProfile[pid]) appsByStudentProfile[pid] = [];
                appsByStudentProfile[pid].push(a);
            }
        });

        const minCgpa = settings.minCgpaCutoff ?? 6.5;
        const maxBacklogs = settings.maxActiveBacklogs ?? 0;

        const mappedStudents = dbStudents.map(u => {
            const prof = profileMap[u._id.toString()];
            const cgpa = prof?.academicInfo?.cgpa ?? null;
            const backlogs = u.activeBacklogs ?? 0;
            const studentApps = prof ? (appsByStudentProfile[prof._id.toString()] || []) : [];

            const selectedApp = studentApps.find(a => a.status === 'Selected');
            const activeApp = studentApps.find(a => a.status === 'Interview' || a.status === 'Shortlisted');

            let placementStatus = 'Unplaced';
            let company = 'None';
            let pkg = '-';

            if (selectedApp) {
                placementStatus = 'Placed';
                company = selectedApp.opportunity?.company?.companyName || 'Corporate Partner';
                pkg = selectedApp.opportunity?.stipendOrSalary || 'Not Disclosed';
            } else if (activeApp) {
                placementStatus = activeApp.status;
                company = activeApp.opportunity?.company?.companyName || 'Corporate Partner';
                pkg = activeApp.opportunity?.stipendOrSalary || 'In Process';
            }

            const isActiveStudent = u.isActive !== false && u.eligibilityStatus !== 'inactive';
            const meetsCriteria = (cgpa === null || cgpa >= minCgpa) && backlogs <= maxBacklogs;
            const eligible = isActiveStudent && u.placementEligible !== false && meetsCriteria;
            const eligibilityStatus = !isActiveStudent
                ? 'inactive'
                : u.placementEligible === false
                ? (['disqualified', 'hold', 'blacklisted', 'blocked'].includes(u.eligibilityStatus) ? u.eligibilityStatus : 'disqualified')
                : (eligible ? 'approved' : 'disqualified');

            return {
                id: u._id.toString(),
                name: u.name || 'Unnamed Student',
                rollNo: u.studentId || 'Not Assigned',
                email: u.email,
                phone: prof?.personalInfo?.phone || u.phone || 'Not Provided',
                college: prof?.academicInfo?.college || u.college || 'Not Specified',
                branch: resolveBranchName(prof?.academicInfo?.department || u.department || u.branch),
                semester: prof?.academicInfo?.semester ?? null,
                graduationYear: prof?.academicInfo?.graduationYear ?? null,
                tenthPercent: prof?.academicInfo?.tenthPercent ?? null,
                twelfthPercent: prof?.academicInfo?.twelfthPercent ?? null,
                graduationPercent: prof?.academicInfo?.graduationPercent ?? (cgpa !== null ? Number((cgpa * 9.5).toFixed(1)) : null),
                address: prof?.personalInfo?.address || '',
                portfolioUrl: prof?.personalInfo?.portfolioUrl || '',
                githubUrl: prof?.personalInfo?.githubUrl || '',
                linkedinUrl: prof?.personalInfo?.linkedinUrl || '',
                skills: (prof?.skills || []).map(sk => ({
                    name: sk.name,
                    level: sk.level,
                    category: sk.category
                })),
                targetRoles: prof?.careerInterests?.targetRoles || [],
                certificationsCount: (prof?.certifications || []).length,
                projectsCount: (prof?.projects || []).length,
                applicationsCount: studentApps.length,
                cgpa: cgpa !== null ? Number(Number(cgpa).toFixed(2)) : 'N/A',
                backlogs,
                placementStatus,
                company,
                package: pkg,
                eligible,
                isActive: isActiveStudent,
                eligibilityStatus,
                verified: u.verificationStatus === 'approved'
            };
        });

        const totalCount = mappedStudents.length;
        const eligibleCount = mappedStudents.filter(s => s.eligible).length;
        const placedCount = mappedStudents.filter(s => s.placementStatus === 'Placed').length;

        res.status(200).json({
            success: true,
            data: {
                students: mappedStudents,
                summary: { totalCount, eligibleCount, placedCount, unplacedCount: totalCount - placedCount }
            }
        });
    } catch (err) {
        next(err);
    }
};

exports.toggleStudentEligibility = async (req, res, next) => {
    try {
        const { id } = req.params;
        const action = req.body?.action;
        const allowedActions = ['approved', 'eligible', 'disqualified', 'hold', 'blacklisted', 'blocked', 'active', 'inactive'];
        const { studentUserIds } = await getScopedCollegeEntities(req);
        const student = await User.findOne({ _id: id, role: 'student' });
        if (!student || !studentUserIds.has(id.toString())) {
            return res.status(404).json({ success: false, error: 'Student not found' });
        }

        if (action && !allowedActions.includes(action)) {
            return res.status(400).json({ success: false, error: 'Invalid student action' });
        }

        const normalizedAction = (action === 'eligible' || action === 'active') ? 'approved' : action;
        let nextIsActive = student.isActive !== false;
        let nextEligible;
        let nextStatus;

        if (action === 'inactive') {
            nextIsActive = false;
            nextEligible = false;
            nextStatus = 'inactive';
        } else if (normalizedAction) {
            if (action === 'active' || normalizedAction === 'approved') {
                nextIsActive = true;
            }
            nextEligible = normalizedAction === 'approved';
            nextStatus = normalizedAction;
        } else {
            nextIsActive = true;
            nextEligible = !(student.placementEligible !== false);
            nextStatus = nextEligible ? 'approved' : 'disqualified';
        }

        student.isActive = nextIsActive;
        student.placementEligible = nextEligible;
        student.eligibilityStatus = nextStatus;
        await student.save();

        res.status(200).json({
            success: true,
            message: `Student status updated to ${nextStatus === 'approved' ? 'Eligible (Active)' : nextStatus}.`,
            eligible: nextEligible,
            isActive: nextIsActive,
            eligibilityStatus: nextStatus
        });
    } catch (err) {
        next(err);
    }
};

// ==========================================
// 6. CAMPUS DRIVES & CALENDAR
// ==========================================
const formatTimestampParts = (dateInput) => {
    const parsed = dateInput ? new Date(dateInput) : null;
    if (!parsed || Number.isNaN(parsed.getTime())) {
        return { iso: '', date: 'N/A', day: 'N/A', time: 'N/A' };
    }
    return {
        iso: parsed.toISOString(),
        date: parsed.toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            timeZone: 'Asia/Kolkata'
        }),
        day: parsed.toLocaleDateString('en-IN', {
            weekday: 'long',
            timeZone: 'Asia/Kolkata'
        }),
        time: parsed.toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
            timeZone: 'Asia/Kolkata'
        }).toUpperCase()
    };
};

const getDayNameFromDateString = (dateStr) => {
    if (!dateStr || typeof dateStr !== 'string') return '';
    const trimmed = dateStr.trim();
    const parsed = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
        ? new Date(`${trimmed}T00:00:00+05:30`)
        : new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) return '';
    return parsed.toLocaleDateString('en-IN', { weekday: 'long', timeZone: 'Asia/Kolkata' });
};

const formatTime12Hour = (timeStr) => {
    if (!timeStr || typeof timeStr !== 'string') return '';
    const m = /^(\d{1,2}):(\d{2})$/.exec(timeStr.trim());
    if (!m) return timeStr.trim();
    const hours = Number(m[1]);
    const mins = m[2];
    if (Number.isNaN(hours) || hours < 0 || hours > 23) return timeStr.trim();
    const suffix = hours >= 12 ? 'PM' : 'AM';
    const hour12 = hours % 12 === 0 ? 12 : hours % 12;
    return `${String(hour12).padStart(2, '0')}:${mins} ${suffix}`;
};

const buildStudentLookupForEvents = async (events) => {
    const userIdSet = new Set();
    events.forEach(e => {
        if (Array.isArray(e.attendees)) {
            e.attendees.forEach(id => { if (id) userIdSet.add(id.toString()); });
        }
        if (Array.isArray(e.registrations)) {
            e.registrations.forEach(r => { if (r?.student) userIdSet.add(r.student.toString()); });
        }
    });

    const userIds = Array.from(userIdSet);
    if (userIds.length === 0) {
        return { userById: new Map(), profileByUserId: new Map() };
    }

    const [users, profiles] = await Promise.all([
        User.find({ _id: { $in: userIds } })
            .select('name email studentId department branch activeBacklogs eligibilityStatus isActive placementEligible')
            .lean(),
        StudentProfile.find({ user: { $in: userIds } }).lean()
    ]);

    const userById = new Map(users.map(u => [u._id.toString(), u]));
    const profileByUserId = new Map();
    profiles.forEach(p => { if (p.user) profileByUserId.set(p.user.toString(), p); });
    return { userById, profileByUserId };
};

const mapDriveEventDto = (e, userById, profileByUserId) => {
    const regMap = new Map();

    if (Array.isArray(e.registrations)) {
        e.registrations.forEach(r => {
            if (!r?.student) return;
            const uid = r.student.toString();
            regMap.set(uid, {
                studentId: uid,
                registeredAt: r.registeredAt || e.createdAt || new Date(),
                round: r.round || e.currentRound || 'Registration',
                shortlistStatus: r.shortlistStatus || 'Registered',
                attendance: r.attendance || 'Scheduled',
                attendanceMarkedAt: r.attendanceMarkedAt || null,
                notes: r.notes || ''
            });
        });
    }

    if (Array.isArray(e.attendees)) {
        e.attendees.forEach(id => {
            if (!id) return;
            const uid = id.toString();
            if (!regMap.has(uid)) {
                regMap.set(uid, {
                    studentId: uid,
                    registeredAt: e.createdAt || e.updatedAt || new Date(),
                    round: e.currentRound || 'Registration',
                    shortlistStatus: 'Registered',
                    attendance: 'Scheduled',
                    attendanceMarkedAt: null,
                    notes: ''
                });
            }
        });
    }

    const registeredCandidates = Array.from(regMap.values())
        .map(reg => {
            const u = userById.get(reg.studentId);
            const prof = profileByUserId.get(reg.studentId);
            const cgpaVal = prof?.academicInfo?.cgpa ?? null;
            const ts = formatTimestampParts(reg.registeredAt);
            const attTs = reg.attendanceMarkedAt ? formatTimestampParts(reg.attendanceMarkedAt) : null;
            return {
                studentId: reg.studentId,
                name: u?.name || 'Registered Student',
                email: u?.email || '',
                rollNo: u?.studentId || 'N/A',
                branch: resolveBranchName(prof?.academicInfo?.department || u?.department || u?.branch),
                cgpa: cgpaVal !== null ? Number(Number(cgpaVal).toFixed(2)) : 'N/A',
                tenthPercent: prof?.academicInfo?.tenthPercent ?? null,
                twelfthPercent: prof?.academicInfo?.twelfthPercent ?? null,
                backlogs: u?.activeBacklogs ?? 0,
                registeredAt: ts.iso,
                registeredDate: ts.date,
                registeredDay: ts.day,
                registeredTime: ts.time,
                round: reg.round || e.currentRound || 'Registration',
                shortlistStatus: reg.shortlistStatus || 'Registered',
                attendance: reg.attendance || 'Scheduled',
                attendanceMarkedTime: attTs ? `${attTs.date} • ${attTs.time}` : '',
                notes: reg.notes || ''
            };
        })
        .sort((a, b) => new Date(b.registeredAt || 0) - new Date(a.registeredAt || 0));

    const driveDateIso = e.eventDate ? new Date(e.eventDate).toISOString().split('T')[0] : '';
    const nextProc = e.nextProcess && (e.nextProcess.roundName || e.nextProcess.scheduledDate)
        ? {
            roundName: e.nextProcess.roundName || '',
            scheduledDate: e.nextProcess.scheduledDate || '',
            scheduledDay: e.nextProcess.scheduledDay || getDayNameFromDateString(e.nextProcess.scheduledDate),
            scheduledTime: e.nextProcess.scheduledTime || '',
            scheduledTimeDisplay: formatTime12Hour(e.nextProcess.scheduledTime || ''),
            venue: e.nextProcess.venue || '',
            instructions: e.nextProcess.instructions || '',
            notifyShortlistedOnly: e.nextProcess.notifyShortlistedOnly !== false
        }
        : null;

    return {
        id: e._id.toString(),
        company: e.organizer,
        role: e.title,
        employmentType: e.employmentType || 'Full Time',
        stipend: e.stipend || '',
        ctc: e.ctc || '',
        package: e.package || (e.ctc && e.stipend ? `CTC: ${e.ctc} | Stipend: ${e.stipend}` : e.ctc || e.stipend || 'Not Disclosed'),
        date: driveDateIso,
        dateDay: getDayNameFromDateString(driveDateIso),
        registrationDeadline: e.registrationDeadline ? new Date(e.registrationDeadline).toISOString().split('T')[0] : '',
        venue: e.location || 'Campus Venue',
        companyLocation: e.companyLocation || '',
        format: e.format || 'In-Person',
        externalLink: e.externalLink || '',
        eligibility: {
            tenthPercent: e.eligibility?.tenthPercent || '',
            twelfthPercent: e.eligibility?.twelfthPercent || '',
            graduationMetric: e.eligibility?.graduationMetric || 'CGPA',
            graduationScore: e.eligibility?.graduationScore || '',
            maxBacklogs: e.eligibility?.maxBacklogs || '0'
        },
        assignedTpoName: e.assignedTpoName || '',
        assignedTpoContact: e.assignedTpoContact || '',
        bondDetails: e.bondDetails || '',
        description: e.description || '',
        jdFileName: e.jdFileName || '',
        jdFileData: e.jdFileData || '',
        jdFileType: e.jdFileType || '',
        currentRound: e.currentRound || 'Registration',
        customRounds: Array.isArray(e.customRounds) ? e.customRounds : [],
        removedRounds: Array.isArray(e.removedRounds) ? e.removedRounds : [],
        nextProcess: nextProc,
        processHistory: Array.isArray(e.processHistory)
            ? e.processHistory.map(ph => ({
                roundName: ph.roundName || '',
                scheduledDate: ph.scheduledDate || '',
                scheduledDay: ph.scheduledDay || getDayNameFromDateString(ph.scheduledDate),
                scheduledTime: ph.scheduledTime || '',
                scheduledTimeDisplay: formatTime12Hour(ph.scheduledTime || ''),
                venue: ph.venue || '',
                instructions: ph.instructions || '',
                createdAt: ph.createdAt
            }))
            : [],
        registeredStudents: registeredCandidates.length,
        shortlistedCount: registeredCandidates.filter(c => c.shortlistStatus === 'Shortlisted' || c.shortlistStatus === 'Selected').length,
        selectedCount: registeredCandidates.filter(c => c.shortlistStatus === 'Selected').length,
        latestRegistration: registeredCandidates[0]
            ? {
                date: registeredCandidates[0].registeredDate,
                day: registeredCandidates[0].registeredDay,
                time: registeredCandidates[0].registeredTime,
                iso: registeredCandidates[0].registeredAt
            }
            : null,
        registeredCandidates,
        status: e.status || 'Scheduled',
        eligibleBranches: Array.isArray(e.eligibleBranches) ? e.eligibleBranches : [],
        visibilityMode: e.visibilityMode || 'all',
        visibleStudentsCount: Array.isArray(e.visibleStudentIds) ? e.visibleStudentIds.length : 0,
        visibleStudentIds: Array.isArray(e.visibleStudentIds) ? e.visibleStudentIds.map(id => id.toString()) : [],
        visibilityStatusFilter: e.visibilityStatusFilter || 'all',
        visibilityBranchFilter: e.visibilityBranchFilter || 'all'
    };
};

const DEFAULT_DRIVE_ROUNDS = [
    'Registration',
    'Pre-Placement Talk',
    'Round 1: Online Assessment',
    'Round 2: Coding / Technical Test',
    'Round 3: Group Discussion',
    'Round 4: Technical Interview',
    'Round 5: HR Interview',
    'Final Selection'
];

const ensureRoundInCatalog = async (req, roundName, providedTenant = null) => {
    const clean = String(roundName || '').trim();
    if (!clean) return DEFAULT_DRIVE_ROUNDS;
    const tenant = providedTenant || await resolveTpoTenant(req);
    const settingsDoc = await getOrInitTpoSettings(req, tenant);
    const currentCatalog = Array.isArray(settingsDoc.driveRounds) && settingsDoc.driveRounds.length > 0
        ? settingsDoc.driveRounds
        : [...DEFAULT_DRIVE_ROUNDS];
    if (!currentCatalog.includes(clean)) {
        const nextRounds = [...currentCatalog, clean];
        await TpoSettings.findOneAndUpdate(
            { institutionCode: settingsDoc.institutionCode },
            { $set: { driveRounds: nextRounds } },
            { new: true }
        );
        return nextRounds;
    }
    return currentCatalog;
};

exports.getDrivesManagement = async (req, res, next) => {
    try {
        const tenant = await resolveTpoTenant(req);
        const [allEvents, settings] = await Promise.all([
            Event.find().sort({ createdAt: -1, eventDate: 1 }).lean(),
            getOrInitTpoSettings(req, tenant)
        ]);
        const events = allEvents.filter(e => belongsToTenant(e, tenant));
        const { userById, profileByUserId } = await buildStudentLookupForEvents(events);
        const mappedDrives = events.map(e => mapDriveEventDto(e, userById, profileByUserId));

        const baseCatalog = Array.isArray(settings?.driveRounds) && settings.driveRounds.length > 0
            ? settings.driveRounds
            : [...DEFAULT_DRIVE_ROUNDS];
        const roundCatalog = Array.from(new Set([
            ...baseCatalog,
            ...events.flatMap(e => [...(e.customRounds || []), e.currentRound].filter(Boolean))
        ]));

        res.status(200).json({ success: true, data: mappedDrives, roundCatalog });
    } catch (err) {
        next(err);
    }
};

exports.updateDriveRound = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { currentRound } = req.body;
        const cleanRound = currentRound ? String(currentRound).trim() : '';
        if (!cleanRound) {
            return res.status(400).json({ success: false, error: 'Round name is required' });
        }

        const tenant = await resolveTpoTenant(req);
        const existingEvent = await Event.findById(id).lean();
        if (!existingEvent || !belongsToTenant(existingEvent, tenant)) {
            return res.status(404).json({ success: false, error: 'Drive not found' });
        }

        const updateQuery = {
            currentRound: cleanRound,
            $pull: { removedRounds: cleanRound }
        };
        if (!DEFAULT_DRIVE_ROUNDS.includes(cleanRound)) {
            updateQuery.$addToSet = { customRounds: cleanRound };
        }

        const updated = await Event.findByIdAndUpdate(id, updateQuery, { new: true }).lean();
        if (!updated) {
            return res.status(404).json({ success: false, error: 'Drive not found' });
        }

        const roundCatalog = await ensureRoundInCatalog(req, cleanRound, tenant);
        const { userById, profileByUserId } = await buildStudentLookupForEvents([updated]);
        const mapped = mapDriveEventDto(updated, userById, profileByUserId);

        res.status(200).json({
            success: true,
            message: `Drive round updated to ${mapped.currentRound}`,
            data: mapped,
            roundCatalog
        });
    } catch (err) {
        next(err);
    }
};

exports.removeDriveRound = async (req, res, next) => {
    try {
        const { id } = req.params;
        const roundName = req.body?.roundName || req.query?.roundName;
        const cleanRound = roundName ? String(roundName).trim() : '';
        if (!cleanRound) {
            return res.status(400).json({ success: false, error: 'Round name is required' });
        }
        if (cleanRound === 'Registration') {
            return res.status(400).json({ success: false, error: '"Registration" is the base stage and cannot be removed' });
        }

        const tenant = await resolveTpoTenant(req);
        const event = await Event.findById(id);
        if (!event || !belongsToTenant(event, tenant)) {
            return res.status(404).json({ success: false, error: 'Drive not found' });
        }

        event.customRounds = (event.customRounds || []).filter(r => r !== cleanRound);
        if (!Array.isArray(event.removedRounds)) event.removedRounds = [];
        if (!event.removedRounds.includes(cleanRound)) {
            event.removedRounds.push(cleanRound);
        }
        if (event.currentRound === cleanRound) {
            event.currentRound = 'Registration';
        }
        await event.save();

        const freshEvent = await Event.findById(id).lean();
        const { userById, profileByUserId } = await buildStudentLookupForEvents([freshEvent]);
        const mapped = mapDriveEventDto(freshEvent, userById, profileByUserId);

        res.status(200).json({
            success: true,
            message: `Round "${cleanRound}" removed from ${event.organizer}.`,
            data: mapped
        });
    } catch (err) {
        next(err);
    }
};

exports.removeGlobalDriveRound = async (req, res, next) => {
    try {
        const roundName = req.body?.roundName || req.query?.roundName;
        const cleanRound = roundName ? String(roundName).trim() : '';
        if (!cleanRound) {
            return res.status(400).json({ success: false, error: 'Round name is required' });
        }
        if (cleanRound === 'Registration') {
            return res.status(400).json({ success: false, error: '"Registration" is the base stage and cannot be removed' });
        }

        const tenant = await resolveTpoTenant(req);
        const settingsDoc = await getOrInitTpoSettings(req, tenant);
        const currentCatalog = Array.isArray(settingsDoc.driveRounds) && settingsDoc.driveRounds.length > 0
            ? settingsDoc.driveRounds
            : [...DEFAULT_DRIVE_ROUNDS];
        const nextRounds = currentCatalog.filter(r => r !== cleanRound);
        await TpoSettings.findOneAndUpdate(
            { institutionCode: settingsDoc.institutionCode },
            { $set: { driveRounds: nextRounds } }
        );

        const allEvents = await Event.find().sort({ createdAt: -1, eventDate: 1 });
        const ownedEvents = allEvents.filter(e => belongsToTenant(e, tenant));
        const ownedIds = ownedEvents.map(e => e._id);

        if (ownedIds.length > 0) {
            await Promise.all([
                Event.updateMany(
                    { _id: { $in: ownedIds } },
                    {
                        $pull: { customRounds: cleanRound },
                        $addToSet: { removedRounds: cleanRound }
                    }
                ),
                Event.updateMany(
                    { _id: { $in: ownedIds }, currentRound: cleanRound },
                    { $set: { currentRound: 'Registration' } }
                )
            ]);
        }

        const refreshedAll = await Event.find({ _id: { $in: ownedIds } }).sort({ createdAt: -1, eventDate: 1 }).lean();
        const { userById, profileByUserId } = await buildStudentLookupForEvents(refreshedAll);
        const mappedDrives = refreshedAll.map(e => mapDriveEventDto(e, userById, profileByUserId));

        res.status(200).json({
            success: true,
            message: `Round "${cleanRound}" removed from filter and drives.`,
            data: mappedDrives,
            roundCatalog: nextRounds
        });
    } catch (err) {
        next(err);
    }
};

exports.shortlistDriveCandidates = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { studentIds, shortlistStatus = 'Shortlisted', round, notes = '', updateDriveRound = false, notifyStudents = false } = req.body;

        const allowedShortlistStatuses = ['Registered', 'Shortlisted', 'Selected', 'Rejected', 'On Hold'];
        if (!allowedShortlistStatuses.includes(shortlistStatus)) {
            return res.status(400).json({ success: false, error: 'Invalid shortlist status' });
        }
        if (!Array.isArray(studentIds) || studentIds.length === 0) {
            return res.status(400).json({ success: false, error: 'Please select at least one candidate' });
        }

        const tenant = await resolveTpoTenant(req);
        const event = await Event.findById(id);
        if (!event || !belongsToTenant(event, tenant)) {
            return res.status(404).json({ success: false, error: 'Drive not found' });
        }

        if (!Array.isArray(event.registrations)) event.registrations = [];
        if (!Array.isArray(event.attendees)) event.attendees = [];

        const targetRound = (round && String(round).trim()) || event.currentRound || 'Registration';
        const now = new Date();
        const existingAttendeeSet = new Set(event.attendees.map(a => a.toString()));

        studentIds.forEach(rawSid => {
            if (!rawSid) return;
            const sid = String(rawSid);

            if (!existingAttendeeSet.has(sid)) {
                event.attendees.push(sid);
                existingAttendeeSet.add(sid);
            }

            const existingReg = event.registrations.find(r => r.student && r.student.toString() === sid);
            if (existingReg) {
                existingReg.shortlistStatus = shortlistStatus;
                existingReg.round = targetRound;
                if (notes !== undefined && notes !== '') existingReg.notes = String(notes);
                existingReg.updatedAt = now;
            } else {
                event.registrations.push({
                    student: sid,
                    registeredAt: now,
                    round: targetRound,
                    shortlistStatus,
                    notes: notes ? String(notes) : '',
                    updatedAt: now
                });
            }
        });

        if (updateDriveRound && targetRound) {
            event.currentRound = targetRound;
        }

        await event.save();

        if (notifyStudents && (shortlistStatus === 'Shortlisted' || shortlistStatus === 'Selected')) {
            const matchedUsers = await User.find({ _id: { $in: studentIds } }).select('email').lean();
            const recipientEmails = matchedUsers.map(u => u.email).filter(Boolean);
            if (recipientEmails.length > 0) {
                await Notification.create({
                    title: `${event.organizer}: ${shortlistStatus} for ${targetRound}`,
                    description: `Congratulations! You have been marked "${shortlistStatus}" for ${event.title} at ${event.organizer} (${targetRound}). Check your Events & Drives schedule for next process updates.`,
                    category: 'drives',
                    sender: 'Training & Placement Office',
                    senderRole: 'Campus Drive Shortlist',
                    priority: 'high',
                    visibleTo: ['student', 'tpo'],
                    recipientEmails,
                    targetAudienceLabel: `${recipientEmails.length} ${shortlistStatus} Candidate(s)`,
                    isManual: true,
                    isActive: true,
                    ...stampTenantFields(tenant)
                });
            }
        }

        const freshEvent = await Event.findById(id).lean();
        const { userById, profileByUserId } = await buildStudentLookupForEvents([freshEvent]);
        const mapped = mapDriveEventDto(freshEvent, userById, profileByUserId);

        res.status(200).json({
            success: true,
            message: `${studentIds.length} candidate(s) updated to ${shortlistStatus} (${targetRound}).`,
            data: mapped
        });
    } catch (err) {
        next(err);
    }
};

exports.scheduleDriveNextProcess = async (req, res, next) => {
    try {
        const { id } = req.params;
        const {
            roundName,
            scheduledDate,
            scheduledTime = '',
            venue = '',
            instructions = '',
            updateCurrentRound = true,
            promoteShortlisted = true,
            notifyStudents = true
        } = req.body;

        if (!roundName || !String(roundName).trim() || !scheduledDate) {
            return res.status(400).json({ success: false, error: 'Next round name and scheduled date are required' });
        }

        const tenant = await resolveTpoTenant(req);
        const event = await Event.findById(id);
        if (!event || !belongsToTenant(event, tenant)) {
            return res.status(404).json({ success: false, error: 'Drive not found' });
        }

        const cleanRound = String(roundName).trim();
        const scheduledDay = getDayNameFromDateString(scheduledDate);
        const now = new Date();

        const processEntry = {
            roundName: cleanRound,
            scheduledDate,
            scheduledDay,
            scheduledTime,
            venue: venue || event.location || 'Campus Venue',
            instructions: instructions || '',
            notifyShortlistedOnly: true,
            updatedAt: now
        };

        event.nextProcess = processEntry;
        if (!Array.isArray(event.processHistory)) event.processHistory = [];
        event.processHistory.push({
            roundName: cleanRound,
            scheduledDate,
            scheduledDay,
            scheduledTime,
            venue: processEntry.venue,
            instructions: processEntry.instructions,
            createdAt: now
        });

        if (updateCurrentRound) {
            event.currentRound = cleanRound;
        }
        if (!DEFAULT_DRIVE_ROUNDS.includes(cleanRound)) {
            if (!Array.isArray(event.customRounds)) event.customRounds = [];
            if (!event.customRounds.includes(cleanRound)) {
                event.customRounds.push(cleanRound);
            }
        }
        if (Array.isArray(event.removedRounds)) {
            event.removedRounds = event.removedRounds.filter(r => r !== cleanRound);
        }

        const shortlistedIds = [];
        if (Array.isArray(event.registrations)) {
            event.registrations.forEach(reg => {
                if (reg.shortlistStatus === 'Shortlisted') {
                    if (promoteShortlisted) {
                        reg.round = cleanRound;
                        reg.updatedAt = now;
                    }
                    if (reg.student) shortlistedIds.push(reg.student);
                }
            });
        }

        await event.save();

        if (notifyStudents) {
            const targetUserIds = shortlistedIds.length > 0 ? shortlistedIds : (event.attendees || []);
            const matchedUsers = targetUserIds.length > 0
                ? await User.find({ _id: { $in: targetUserIds } }).select('email').lean()
                : [];
            const recipientEmails = matchedUsers.map(u => u.email).filter(Boolean);
            const timeDisp = formatTime12Hour(scheduledTime);

            await Notification.create({
                title: `Next Round Scheduled: ${event.organizer} — ${cleanRound}`,
                description: `${event.title} (${event.organizer}) next process "${cleanRound}" is scheduled on ${scheduledDate}${scheduledDay ? ` (${scheduledDay})` : ''}${timeDisp ? ` at ${timeDisp}` : ''} • Venue: ${processEntry.venue}.${instructions ? ` Instructions: ${instructions}` : ''}`,
                category: 'drives',
                sender: 'Training & Placement Office',
                senderRole: 'Next Process Schedule',
                priority: 'high',
                visibleTo: ['student', 'tpo'],
                recipientEmails,
                targetAudienceLabel: recipientEmails.length > 0 ? `${recipientEmails.length} Candidate(s)` : 'All Eligible Students',
                isManual: true,
                isActive: true,
                ...stampTenantFields(tenant)
            });
        }

        const roundCatalog = await ensureRoundInCatalog(req, cleanRound, tenant);
        const freshEvent = await Event.findById(id).lean();
        const { userById, profileByUserId } = await buildStudentLookupForEvents([freshEvent]);
        const mapped = mapDriveEventDto(freshEvent, userById, profileByUserId);

        res.status(200).json({
            success: true,
            message: `Next process "${cleanRound}" scheduled for ${scheduledDate}${scheduledDay ? ` (${scheduledDay})` : ''}.`,
            data: mapped,
            roundCatalog
        });
    } catch (err) {
        next(err);
    }
};

exports.updateDriveStatus = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        const cleanStatus = typeof status === 'string' ? status.trim() : '';
        if (!cleanStatus || cleanStatus.startsWith('__') || cleanStatus.length > 80) {
            return res.status(400).json({ success: false, error: 'Please provide a valid drive status (1-80 characters)' });
        }
        const tenant = await resolveTpoTenant(req);
        const existingEvent = await Event.findById(id).lean();
        if (!existingEvent || !belongsToTenant(existingEvent, tenant)) {
            return res.status(404).json({ success: false, error: 'Drive not found' });
        }
        const updated = await Event.findByIdAndUpdate(id, { status: cleanStatus }, { new: true });
        res.status(200).json({ success: true, message: `Drive status updated to "${cleanStatus}"`, status: updated.status });
    } catch (err) {
        next(err);
    }
};

exports.attachDriveJd = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { jdFileName, jdFileData, jdFileType, description } = req.body;
        if (!jdFileData) {
            return res.status(400).json({ success: false, error: 'JD file content is required' });
        }

        const tenant = await resolveTpoTenant(req);
        const existingEvent = await Event.findById(id).lean();
        if (!existingEvent || !belongsToTenant(existingEvent, tenant)) {
            return res.status(404).json({ success: false, error: 'Drive not found' });
        }

        const updatePayload = {
            jdFileName: jdFileName || 'Job_Description.pdf',
            jdFileData,
            jdFileType: jdFileType || 'application/pdf'
        };
        if (description) {
            updatePayload.description = description;
        }

        const updated = await Event.findByIdAndUpdate(id, updatePayload, { new: true });

        res.status(200).json({
            success: true,
            message: 'JD PDF attached and saved.',
            data: {
                jdFileName: updated.jdFileName,
                jdFileData: updated.jdFileData,
                jdFileType: updated.jdFileType,
                description: updated.description
            }
        });
    } catch (err) {
        next(err);
    }
};

exports.deleteDrive = async (req, res, next) => {
    try {
        const { id } = req.params;
        const tenant = await resolveTpoTenant(req);
        const existingEvent = await Event.findById(id).lean();
        if (!existingEvent || !belongsToTenant(existingEvent, tenant)) {
            return res.status(404).json({ success: false, error: 'Drive not found' });
        }
        await Event.findByIdAndDelete(id);
        res.status(200).json({
            success: true,
            message: 'Drive removed permanently.'
        });
    } catch (err) {
        next(err);
    }
};

// ==========================================
// 7. JOB & INTERNSHIP MODERATION HUB
// ==========================================
exports.getOpportunityApprovals = async (req, res, next) => {
    try {
        const { opportunities: opps } = await getScopedCollegeEntities(req);

        const mappedOpps = opps.map(o => ({
            id: o._id.toString(),
            title: o.title,
            company: o.company?.companyName || 'Corporate Partner',
            type: o.type,
            stipend: o.stipendOrSalary || 'Not Disclosed',
            minCgpa: o.eligibilityCriteria?.minCgpa ?? 'N/A',
            deadline: '',
            openings: null,
            status: o.moderationStatus === 'approved'
                ? 'Approved'
                : o.moderationStatus === 'rejected'
                ? 'Rejected'
                : o.moderationStatus === 'revoked'
                ? 'Revoked'
                : o.moderationStatus === 'blacklisted'
                ? 'Blacklisted'
                : o.moderationStatus === 'blocked'
                ? 'Blocked'
                : 'Pending Review',
            submittedOn: o.createdAt ? new Date(o.createdAt).toISOString().split('T')[0] : '',
            skills: (o.requiredSkills || []).map(rs => rs.name).filter(Boolean)
        }));

        res.status(200).json({ success: true, data: mappedOpps });
    } catch (err) {
        next(err);
    }
};

// ==========================================
// 8. LIVE APPLICATIONS TRACKER
// ==========================================
const parseCompositeDriveRowId = (rawId) => {
    if (!rawId || typeof rawId !== 'string' || !rawId.startsWith('drive_')) return null;
    const parts = rawId.split('_');
    if (parts.length < 3) return null;
    return { driveId: parts[1], studentId: parts.slice(2).join('_') };
};

const upsertDriveRegistrationFields = async (driveId, studentId, fields = {}, tenant = null) => {
    const event = await Event.findById(driveId);
    if (!event) return null;
    if (tenant && !belongsToTenant(event, tenant)) return null;

    if (!Array.isArray(event.registrations)) event.registrations = [];
    if (!Array.isArray(event.attendees)) event.attendees = [];
    const sidStr = String(studentId);
    if (!event.attendees.some(a => a && a.toString() === sidStr)) {
        event.attendees.push(sidStr);
    }

    const now = new Date();
    let reg = event.registrations.find(r => r.student && r.student.toString() === sidStr);
    if (!reg) {
        reg = {
            student: sidStr,
            registeredAt: event.createdAt || now,
            round: event.currentRound || 'Registration',
            shortlistStatus: 'Registered',
            attendance: 'Scheduled',
            notes: '',
            updatedAt: now
        };
        event.registrations.push(reg);
        reg = event.registrations[event.registrations.length - 1];
    }

    if (fields.shortlistStatus) reg.shortlistStatus = fields.shortlistStatus;
    if (fields.round) reg.round = fields.round;
    if (fields.attendance) {
        reg.attendance = fields.attendance;
        reg.attendanceMarkedAt = fields.attendance === 'Scheduled' ? null : now;
    }
    reg.updatedAt = now;
    await event.save();
    return reg;
};

exports.getApplicationsTracker = async (req, res, next) => {
    try {
        const tenant = await resolveTpoTenant(req);
        const [scoped, allEvents] = await Promise.all([
            getScopedCollegeEntities(req, tenant),
            Event.find().sort({ createdAt: -1 }).lean()
        ]);
        const apps = scoped.applications;
        const events = allEvents.filter(e => belongsToTenant(e, tenant));

        const mappedOppApps = apps.map(a => {
            const ts = formatTimestampParts(a.createdAt);
            const prof = a.student;
            const u = prof?.user;
            return {
                id: a._id.toString(),
                sourceType: 'application',
                studentId: u?._id?.toString() || '',
                studentName: u?.name || 'Unknown Candidate',
                email: u?.email || '',
                rollNo: u?.studentId || 'N/A',
                branch: resolveBranchName(prof?.academicInfo?.department || u?.department || u?.branch),
                cgpa: prof?.academicInfo?.cgpa ?? 'N/A',
                company: a.opportunity?.company?.companyName || 'Corporate Partner',
                role: a.opportunity?.title || 'Role',
                driveStatus: 'Active',
                appliedAt: ts.iso,
                appliedDate: ts.date,
                appliedDay: ts.day,
                appliedTime: ts.time,
                round: a.interviewRound || a.currentStage || a.status || 'Applied',
                stage: a.currentStage || a.status || 'Applied',
                score: a.matchScore ?? 0,
                status: a.status || 'Applied',
                attendance: a.interviewAttendance || 'Scheduled'
            };
        });

        const { userById, profileByUserId } = await buildStudentLookupForEvents(events);
        const mappedDriveEntries = events.flatMap(e => {
            const dto = mapDriveEventDto(e, userById, profileByUserId);
            return (dto.registeredCandidates || []).map(c => ({
                id: `drive_${dto.id}_${c.studentId}`,
                sourceType: 'drive',
                driveId: dto.id,
                studentId: c.studentId,
                studentName: c.name,
                email: c.email,
                rollNo: c.rollNo,
                branch: c.branch,
                cgpa: c.cgpa,
                company: dto.company,
                role: dto.role,
                driveStatus: dto.status,
                appliedAt: c.registeredAt,
                appliedDate: c.registeredDate,
                appliedDay: c.registeredDay,
                appliedTime: c.registeredTime,
                round: c.round || dto.currentRound || 'Registration',
                stage: c.round || dto.currentRound || 'Registration',
                score: null,
                status: c.shortlistStatus || 'Registered',
                attendance: c.attendance || 'Scheduled'
            }));
        });

        const combined = [...mappedDriveEntries, ...mappedOppApps]
            .sort((a, b) => new Date(b.appliedAt || 0) - new Date(a.appliedAt || 0));

        res.status(200).json({ success: true, data: combined });
    } catch (err) {
        next(err);
    }
};

exports.updateApplicationStage = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { stage, status, round } = req.body;

        const composite = parseCompositeDriveRowId(id);
        if (composite) {
            const driveStatusMap = {
                Applied: 'Registered',
                Registered: 'Registered',
                Shortlisted: 'Shortlisted',
                Interview: 'Shortlisted',
                Selected: 'Selected',
                'On Hold': 'On Hold',
                Rejected: 'Rejected',
                'Not Selected': 'Rejected'
            };
            const tenant = await resolveTpoTenant(req);
            const targetShortlistStatus = driveStatusMap[status || stage] || 'Registered';
            const updatedReg = await upsertDriveRegistrationFields(composite.driveId, composite.studentId, {
                shortlistStatus: targetShortlistStatus,
                round: round || (targetShortlistStatus === 'Shortlisted' ? stage : undefined)
            }, tenant);
            if (!updatedReg) {
                return res.status(404).json({ success: false, error: 'Drive registration not found' });
            }
            return res.status(200).json({
                success: true,
                message: `Drive candidate status updated to ${updatedReg.shortlistStatus}`,
                stage: updatedReg.round,
                status: updatedReg.shortlistStatus
            });
        }

        const updatePayload = { currentStage: stage || status };
        if (status && ['Applied', 'Shortlisted', 'Interview', 'Selected', 'Not Selected'].includes(status)) {
            updatePayload.status = status;
        }
        if (round) {
            updatePayload.interviewRound = round;
        }

        const updated = await Application.findByIdAndUpdate(id, updatePayload, { new: true });
        if (!updated) {
            return res.status(404).json({ success: false, error: 'Application not found' });
        }

        res.status(200).json({
            success: true,
            message: `Application progressed to ${stage || status}`,
            stage: updated.currentStage,
            status: updated.status
        });
    } catch (err) {
        next(err);
    }
};

// ==========================================
// 9. OFFER LETTERS & CTC VERIFICATION HUB
// ==========================================
exports.getOffersHub = async (req, res, next) => {
    try {
        const { applications } = await getScopedCollegeEntities(req);
        const selectedApps = applications.filter(a => a.status === 'Selected');

        const offers = selectedApps.map(a => ({
            id: a._id.toString(),
            studentName: a.student?.user?.name || 'Unknown Candidate',
            rollNo: a.student?.user?.studentId || 'N/A',
            company: a.opportunity?.company?.companyName || 'Corporate Partner',
            role: a.opportunity?.title || 'Role',
            ctc: a.opportunity?.stipendOrSalary || 'Not Disclosed',
            joiningDate: a.joiningDate || 'TBD',
            verified: Boolean(a.offerVerified),
            verificationDate: a.offerVerifiedAt ? new Date(a.offerVerifiedAt).toISOString().split('T')[0] : null,
            verifiedBy: a.offerVerifiedBy || 'Pending Audit',
            letterRef: a.offerLetterRef || `OFR-${a._id.toString().slice(-6).toUpperCase()}`
        }));

        const totalVerifiedCount = offers.filter(o => o.verified).length;
        const totalPendingCount = offers.filter(o => !o.verified).length;

        const ctcNumbers = offers
            .map(o => parseSalaryInLpa(o.ctc))
            .filter(v => v !== null);

        const avgCtc = ctcNumbers.length > 0
            ? `${(ctcNumbers.reduce((a, b) => a + b, 0) / ctcNumbers.length).toFixed(2)} LPA`
            : '0.00 LPA';
        const highestCtc = ctcNumbers.length > 0
            ? `${Math.max(...ctcNumbers).toFixed(1)} LPA`
            : '0.0 LPA';

        res.status(200).json({
            success: true,
            data: {
                offers,
                metrics: {
                    totalVerifiedCount,
                    totalPendingCount,
                    avgCtc,
                    highestCtc
                }
            }
        });
    } catch (err) {
        next(err);
    }
};

exports.verifyOffer = async (req, res, next) => {
    try {
        const { id } = req.params;
        const updated = await Application.findByIdAndUpdate(
            id,
            {
                offerVerified: true,
                offerVerifiedAt: new Date(),
                offerVerifiedBy: req.user?.name || 'Placement Officer'
            },
            { new: true }
        );
        if (!updated) {
            return res.status(404).json({ success: false, error: 'Offer application not found' });
        }
        res.status(200).json({ success: true, message: 'Offer verified and official placement recorded.' });
    } catch (err) {
        next(err);
    }
};

// ==========================================
// 10. INTERVIEW ROUNDS & DRIVE ATTENDANCE LOG
// ==========================================
exports.getInterviewSlots = async (req, res, next) => {
    try {
        const tenant = await resolveTpoTenant(req);
        const [scoped, allEvents] = await Promise.all([
            getScopedCollegeEntities(req, tenant),
            Event.find().sort({ createdAt: -1 }).lean()
        ]);
        const interviewApps = scoped.applications.filter(a => ['Interview', 'Shortlisted', 'Selected'].includes(a.status));
        const events = allEvents.filter(e => belongsToTenant(e, tenant));

        const appSlots = interviewApps.map(a => {
            const prof = a.student;
            const u = prof?.user;
            const rawDate = a.interviewDate || (a.updatedAt ? new Date(a.updatedAt).toISOString().split('T')[0] : '');
            const ts = formatTimestampParts(a.createdAt);
            return {
                id: a._id.toString(),
                sourceType: 'application',
                studentId: u?._id?.toString() || '',
                company: a.opportunity?.company?.companyName || 'Corporate Partner',
                role: a.opportunity?.title || 'Role',
                studentName: u?.name || 'Unknown Candidate',
                email: u?.email || '',
                rollNo: u?.studentId || 'N/A',
                branch: resolveBranchName(prof?.academicInfo?.department || u?.department || u?.branch),
                cgpa: prof?.academicInfo?.cgpa ?? 'N/A',
                round: a.interviewRound || a.currentStage || a.status,
                shortlistStatus: a.status,
                time: a.interviewTime || 'TBD',
                date: rawDate,
                day: getDayNameFromDateString(rawDate) || ts.day,
                registeredDate: ts.date,
                registeredDay: ts.day,
                registeredTime: ts.time,
                registeredAt: ts.iso,
                panelName: a.interviewPanel || 'Assigned Panel',
                venue: a.interviewVenue || a.opportunity?.workMode || 'Campus / Virtual',
                attendance: a.interviewAttendance || 'Scheduled',
                attendanceMarkedTime: ''
            };
        });

        const { userById, profileByUserId } = await buildStudentLookupForEvents(events);
        const driveAttendanceSlots = events.flatMap(e => {
            const dto = mapDriveEventDto(e, userById, profileByUserId);
            const activeScheduleDate = dto.nextProcess?.scheduledDate || dto.date || '';
            const activeScheduleDay = dto.nextProcess?.scheduledDay || dto.dateDay || '';
            const activeScheduleTime = dto.nextProcess?.scheduledTimeDisplay || dto.nextProcess?.scheduledTime || '';
            const activeVenue = dto.nextProcess?.venue || dto.venue || 'Campus Venue';
            const panelLabel = dto.assignedTpoName || 'TPO Placement Cell';

            return (dto.registeredCandidates || []).map(c => ({
                id: `drive_${dto.id}_${c.studentId}`,
                sourceType: 'drive',
                driveId: dto.id,
                studentId: c.studentId,
                company: dto.company,
                role: dto.role,
                driveStatus: dto.status,
                studentName: c.name,
                email: c.email,
                rollNo: c.rollNo,
                branch: c.branch,
                cgpa: c.cgpa,
                round: c.round || dto.currentRound || 'Registration',
                shortlistStatus: c.shortlistStatus || 'Registered',
                date: activeScheduleDate || c.registeredDate,
                day: activeScheduleDay || c.registeredDay,
                time: activeScheduleTime || c.registeredTime,
                registeredDate: c.registeredDate,
                registeredDay: c.registeredDay,
                registeredTime: c.registeredTime,
                registeredAt: c.registeredAt,
                panelName: panelLabel,
                venue: activeVenue,
                attendance: c.attendance || 'Scheduled',
                attendanceMarkedTime: c.attendanceMarkedTime || ''
            }));
        });

        const combinedSlots = [...driveAttendanceSlots, ...appSlots]
            .sort((a, b) => new Date(b.registeredAt || 0) - new Date(a.registeredAt || 0));

        res.status(200).json({ success: true, data: combinedSlots });
    } catch (err) {
        next(err);
    }
};

exports.markInterviewAttendance = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { attendance } = req.body;
        if (!['Scheduled', 'Present', 'Absent'].includes(attendance)) {
            return res.status(400).json({ success: false, error: 'Invalid attendance status' });
        }

        const composite = parseCompositeDriveRowId(id);
        if (composite) {
            const tenant = await resolveTpoTenant(req);
            const updatedReg = await upsertDriveRegistrationFields(composite.driveId, composite.studentId, { attendance }, tenant);
            if (!updatedReg) {
                return res.status(404).json({ success: false, error: 'Drive registration not found' });
            }
            return res.status(200).json({
                success: true,
                message: `Drive attendance marked as ${attendance}`,
                attendance: updatedReg.attendance
            });
        }

        const updated = await Application.findByIdAndUpdate(
            id,
            { interviewAttendance: attendance },
            { new: true }
        );
        if (!updated) {
            return res.status(404).json({ success: false, error: 'Attendance record not found' });
        }
        res.status(200).json({ success: true, message: `Attendance marked as ${attendance}`, attendance });
    } catch (err) {
        next(err);
    }
};

exports.bulkMarkInterviewAttendance = async (req, res, next) => {
    try {
        const { slotIds, attendance } = req.body;
        if (!Array.isArray(slotIds) || slotIds.length === 0) {
            return res.status(400).json({ success: false, error: 'Please select at least one candidate' });
        }
        if (!['Scheduled', 'Present', 'Absent'].includes(attendance)) {
            return res.status(400).json({ success: false, error: 'Invalid attendance status' });
        }

        const appIds = [];
        const driveUpdates = [];

        slotIds.forEach(rawId => {
            const composite = parseCompositeDriveRowId(String(rawId));
            if (composite) {
                driveUpdates.push(composite);
            } else {
                appIds.push(rawId);
            }
        });

        const tasks = [];
        if (appIds.length > 0) {
            tasks.push(Application.updateMany({ _id: { $in: appIds } }, { $set: { interviewAttendance: attendance } }));
        }
        if (driveUpdates.length > 0) {
            const tenant = await resolveTpoTenant(req);
            // Group updates per driveId so multiple updates to the same Event run sequentially without save races
            const updatesByDrive = new Map();
            driveUpdates.forEach(({ driveId, studentId }) => {
                if (!updatesByDrive.has(driveId)) updatesByDrive.set(driveId, []);
                updatesByDrive.get(driveId).push(studentId);
            });
            for (const [driveId, studentIds] of updatesByDrive.entries()) {
                tasks.push((async () => {
                    for (const studentId of studentIds) {
                        await upsertDriveRegistrationFields(driveId, studentId, { attendance }, tenant);
                    }
                })());
            }
        }

        await Promise.all(tasks);

        res.status(200).json({
            success: true,
            message: `${slotIds.length} candidate(s) attendance marked as ${attendance}.`
        });
    } catch (err) {
        next(err);
    }
};

// ==========================================
// 11. PRE-PLACEMENT BOOTCAMPS & DRILLS
// ==========================================
exports.getTrainingBootcamps = async (req, res, next) => {
    try {
        const tenant = await resolveTpoTenant(req);
        const allBootcamps = await TrainingBootcamp.find().sort({ createdAt: -1 }).lean();
        const bootcamps = allBootcamps.filter(b => belongsToTenant(b, tenant));
        const mapped = bootcamps.map(b => ({
            id: b._id.toString(),
            title: b.title,
            trainer: b.trainer,
            topicFocus: b.topicFocus || '',
            enrolledStudents: b.enrolledStudents || 0,
            startDate: b.startDate,
            endDate: b.endDate,
            status: b.status || 'Scheduled',
            targetBatch: b.targetBatch || 'All Batches'
        }));
        res.status(200).json({ success: true, data: mapped });
    } catch (err) {
        next(err);
    }
};

exports.createBootcamp = async (req, res, next) => {
    try {
        const { title, trainer, topicFocus, startDate, endDate, targetBatch } = req.body;
        if (!title || !trainer) {
            return res.status(400).json({ success: false, error: 'Bootcamp title and trainer are required.' });
        }

        const tenant = await resolveTpoTenant(req);
        const today = new Date().toISOString().split('T')[0];
        const created = await TrainingBootcamp.create({
            title,
            trainer,
            topicFocus: topicFocus || '',
            enrolledStudents: 0,
            startDate: startDate || today,
            endDate: endDate || today,
            status: 'Scheduled',
            targetBatch: targetBatch || 'All Batches',
            ...stampTenantFields(tenant)
        });

        res.status(201).json({
            success: true,
            message: 'Bootcamp launched and saved to training calendar.',
            data: {
                id: created._id.toString(),
                title: created.title,
                trainer: created.trainer,
                topicFocus: created.topicFocus,
                enrolledStudents: created.enrolledStudents,
                startDate: created.startDate,
                endDate: created.endDate,
                status: created.status,
                targetBatch: created.targetBatch
            }
        });
    } catch (err) {
        next(err);
    }
};

exports.updateBootcampStatus = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        const tenant = await resolveTpoTenant(req);
        const existing = await TrainingBootcamp.findById(id).lean();
        if (!existing || !belongsToTenant(existing, tenant)) {
            return res.status(404).json({ success: false, error: 'Bootcamp not found.' });
        }
        const updated = await TrainingBootcamp.findByIdAndUpdate(
            id,
            { status },
            { new: true }
        );
        res.status(200).json({
            success: true,
            message: `Bootcamp status updated to ${updated.status}.`,
            status: updated.status
        });
    } catch (err) {
        next(err);
    }
};

// ==========================================
// 12. ALUMNI MENTORS & REFERRALS NETWORK
// ==========================================
exports.getAlumniDirectory = async (req, res, next) => {
    try {
        const { students, profileByUserId, applications } = await getScopedCollegeEntities(req);
        const alumniApps = applications.filter(a => a.status === 'Selected');

        const selectedByProfile = new Map();
        alumniApps.forEach(a => {
            if (a.student) {
                const pid = a.student._id?.toString() || a.student.toString();
                selectedByProfile.set(pid, a);
            }
        });

        const alumniList = [];
        students.forEach(u => {
            const sp = profileByUserId.get(u._id.toString());
            if (!sp?.academicInfo?.graduationYear) return;
            const offer = selectedByProfile.get(sp._id.toString());
            alumniList.push({
                id: u._id.toString(),
                name: u.name,
                batch: sp.academicInfo?.graduationYear ? String(sp.academicInfo.graduationYear) : '',
                currentCompany: offer?.opportunity?.company?.companyName || sp.careerInterests?.targetRoles?.[0] || 'Industry Professional',
                role: offer?.opportunity?.title || 'Alumni Mentor',
                domain: sp.academicInfo?.department || u.branch || u.department || '',
                activeMenteeCount: 0,
                referralsCount: 0,
                email: u.email,
                willingToRefer: true
            });
        });

        res.status(200).json({ success: true, data: alumniList });
    } catch (err) {
        next(err);
    }
};

exports.connectAlumni = async (req, res, next) => {
    try {
        const { id } = req.params;
        const tenant = await resolveTpoTenant(req);
        const alumnus = await User.findById(id).select('name email college institutionCode');
        if (!alumnus || !belongsToTenant(alumnus, tenant, { ownerField: '_id' })) {
            return res.status(404).json({ success: false, error: 'Alumnus record not found.' });
        }

        await Notification.create({
            title: `TPO Mentorship & Referral Invite`,
            description: `${req.user?.name || 'Training & Placement Cell'} invited you to mentor final-year students or share corporate referral openings.`,
            sender: req.user?.name || 'TPO Office',
            senderRole: 'TPO',
            category: 'message',
            priority: 'normal',
            recipientEmail: alumnus.email ? alumnus.email.toLowerCase().trim() : '',
            visibleTo: ['student', 'tpo'],
            isTicker: false,
            isActive: true,
            ...stampTenantFields(tenant)
        });

        res.status(200).json({
            success: true,
            message: `Mentorship & referral invitation dispatched to ${alumnus.name}.`
        });
    } catch (err) {
        next(err);
    }
};

// ==========================================
// 13. INSTITUTIONAL REPORTS & NAAC/NIRF AUDIT
// ==========================================
exports.getInstitutionalAuditReports = async (req, res, next) => {
    try {
        const { students, applications, recruiters, opportunities } = await getScopedCollegeEntities(req);
        const selectedApps = applications.filter(a => a.status === 'Selected');

        const graduatingBatchCount = students.length;
        const uniquePlacedUserIds = new Set();
        const placedSalaries = [];
        let femalePlaced = 0;
        let malePlaced = 0;

        selectedApps.forEach(a => {
            const uid = a.student?.user?._id?.toString() || a.student?._id?.toString();
            if (uid && !uniquePlacedUserIds.has(uid)) {
                uniquePlacedUserIds.add(uid);
                const gender = a.student?.user?.gender;
                if (gender === 'Female') femalePlaced++;
                else if (gender === 'Male') malePlaced++;
            }
            const sal = parseSalaryInLpa(a.opportunity?.stipendOrSalary);
            if (sal !== null) placedSalaries.push(sal);
        });

        const placedStudentsCount = uniquePlacedUserIds.size;
        const naacPlacementPercentage = graduatingBatchCount > 0
            ? Number(((placedStudentsCount / graduatingBatchCount) * 100).toFixed(1))
            : 0;

        const salaryPool = placedSalaries.length > 0
            ? placedSalaries
            : opportunities.filter(o => o.type === 'Placement').map(o => parseSalaryInLpa(o.stipendOrSalary)).filter(v => v !== null);

        salaryPool.sort((a, b) => a - b);
        let medianSalaryOffered = '0.00 LPA';
        let meanSalaryOffered = '0.00 LPA';
        let topDecileSalary = '0.00 LPA';

        if (salaryPool.length > 0) {
            const mid = Math.floor(salaryPool.length / 2);
            const med = salaryPool.length % 2 !== 0 ? salaryPool[mid] : (salaryPool[mid - 1] + salaryPool[mid]) / 2;
            const mean = salaryPool.reduce((a, b) => a + b, 0) / salaryPool.length;
            const max = salaryPool[salaryPool.length - 1];
            medianSalaryOffered = `${med.toFixed(2)} LPA`;
            meanSalaryOffered = `${mean.toFixed(2)} LPA`;
            topDecileSalary = `${max.toFixed(2)} LPA`;
        }

        const genderSpecifiedTotal = femalePlaced + malePlaced;
        const femalePlacedRatio = genderSpecifiedTotal > 0 ? `${((femalePlaced / genderSpecifiedTotal) * 100).toFixed(1)}%` : 'N/A';
        const malePlacedRatio = genderSpecifiedTotal > 0 ? `${((malePlaced / genderSpecifiedTotal) * 100).toFixed(1)}%` : 'N/A';

        const currentYear = new Date().getFullYear();

        const auditData = {
            naacCriteria521: {
                criterionCode: '5.2.1',
                criterionTitle: 'Percentage of placement of outgoing students and progression to higher education',
                graduatingBatchCount,
                placedStudentsCount,
                higherStudiesProgression: 0,
                naacPlacementPercentage,
                naacCombinedSuccessRate: naacPlacementPercentage
            },
            nirfMetric: {
                rankingYear: `${currentYear - 1}-${currentYear}`,
                medianSalaryOffered,
                meanSalaryOffered,
                topDecileSalary,
                campusRecruitingCompaniesCount: recruiters.length,
                genderDiversity: {
                    femalePlacedRatio,
                    malePlacedRatio
                }
            }
        };

        res.status(200).json({ success: true, data: auditData });
    } catch (err) {
        next(err);
    }
};

// ==========================================
// 14. NOTICE BOARD & CIRCULAR BROADCASTS
// ==========================================
exports.getBroadcastCirculars = async (req, res, next) => {
    try {
        const tenant = await resolveTpoTenant(req);
        const liveNotifs = await Notification.find({})
            .populate('createdBy', 'name email tpoId studentId facultyId corporateEmail role')
            .sort({ createdAt: -1 })
            .lean();

        const tpoEmail = normalizeTenantValue(req.user?.email);
        const scopedNotifs = liveNotifs.filter(n => {
            if (belongsToTenant(n, tenant)) return true;

            // Include global/system-wide TPO or Home notices (not owned by another college)
            const hasTenantTag = Boolean(
                normalizeTenantValue(n.institutionCode) ||
                normalizeTenantValue(n.college)
            );
            if (hasTenantTag) return false;

            const audList = Array.isArray(n.visibleTo) ? n.visibleTo.map(v => normalizeTenantValue(v)) : [];
            const isTpoAudience =
                audList.length === 0 ||
                audList.includes('tpo') ||
                audList.includes('home') ||
                audList.includes('all');
            if (!isTpoAudience) return false;

            const recEmail = normalizeTenantValue(n.recipientEmail);
            const recList = Array.isArray(n.recipientEmails) ? n.recipientEmails.map(e => normalizeTenantValue(e)).filter(Boolean) : [];
            if (recEmail || recList.length > 0) {
                return Boolean(tpoEmail && (recEmail === tpoEmail || recList.includes(tpoEmail)));
            }
            return true;
        });

        const mappedLive = scopedNotifs.map(n => {
            const creator = n.createdBy && typeof n.createdBy === 'object' ? n.createdBy : null;
            const resolvedSenderName = creator?.name || n.sender || 'System Admin';
            const resolvedSenderId =
                creator?.tpoId ||
                creator?.studentId ||
                creator?.facultyId ||
                creator?.email ||
                creator?.corporateEmail ||
                (creator?._id ? creator._id.toString().slice(-6).toUpperCase() : '') ||
                `NTF-${n._id.toString().slice(-6).toUpperCase()}`;

            return {
                id: n._id.toString(),
                title: n.title,
                description: n.description || '',
                audience: n.targetAudienceLabel || (Array.isArray(n.visibleTo) && n.visibleTo.length > 0 ? n.visibleTo.join(', ') : 'Campus Users'),
                category: n.category || 'notices',
                regardingLabel: n.regardingLabel || '',
                visibleTo: Array.isArray(n.visibleTo) ? n.visibleTo : ['tpo'],
                studentTargetMode: n.studentTargetMode || 'all',
                targetColleges: Array.isArray(n.targetColleges) ? n.targetColleges : [],
                targetStudentEmails: Array.isArray(n.targetStudentEmails) ? n.targetStudentEmails : [],
                date: n.createdAt ? new Date(n.createdAt).toISOString().split('T')[0] : '',
                time: n.createdAt ? new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
                createdAt: n.createdAt || null,
                urgency: n.priority === 'high' ? 'High' : 'Normal',
                dispatchedBy: n.sender || 'TPO Office',
                senderName: resolvedSenderName,
                senderId: resolvedSenderId,
                createdById: creator?._id ? creator._id.toString() : (n.createdBy ? n.createdBy.toString() : ''),
                senderRole: n.senderRole || '',
                status: n.isActive ? 'Published' : 'Archived',
                isActive: Boolean(n.isActive)
            };
        });

        res.status(200).json({ success: true, data: mappedLive });
    } catch (err) {
        next(err);
    }
};

const VALID_CIRCULAR_CATEGORIES = ['drives', 'notices', 'events', 'academic', 'igrs', 'message'];

const resolveCircularTargeting = async (body, tenant) => {
    const {
        category = 'notices',
        customRegarding = '',
        targetRoles = ['student', 'recruiter'],
        studentTargetMode = 'all',
        selectedStudentColleges = [],
        selectedStudentEmails = []
    } = body || {};

    const rawCat = String(category || 'notices').toLowerCase().trim();
    const normalizedCategory = rawCat === 'other'
        ? 'message'
        : VALID_CIRCULAR_CATEGORIES.includes(rawCat)
        ? rawCat
        : 'notices';

    const resolvedRegardingLabel = rawCat === 'other'
        ? (String(customRegarding || '').trim() || 'Other')
        : String(customRegarding || '').trim();

    const allowedRoles = ['admin', 'student', 'recruiter'];
    const cleanTargetRoles = Array.isArray(targetRoles)
        ? Array.from(new Set(targetRoles.map(r => String(r).toLowerCase().trim()).filter(r => allowedRoles.includes(r))))
        : ['student', 'recruiter'];

    // Always include 'tpo' so sender retains visibility in Notice Board & My Sent
    const visibleTo = Array.from(new Set(['tpo', ...cleanTargetRoles]));

    let resolvedStudentMode = 'all';
    let resolvedColleges = [];
    let resolvedStudentEmails = [];

    if (cleanTargetRoles.includes('student')) {
        if (studentTargetMode === 'specific' && Array.isArray(selectedStudentEmails) && selectedStudentEmails.length > 0) {
            resolvedStudentMode = 'specific';
            resolvedStudentEmails = Array.from(new Set(selectedStudentEmails.map(e => String(e).toLowerCase().trim()).filter(Boolean)));
        } else if (studentTargetMode === 'college' && Array.isArray(selectedStudentColleges) && selectedStudentColleges.length > 0) {
            resolvedStudentMode = 'college';
            resolvedColleges = selectedStudentColleges.map(c => String(c).trim()).filter(Boolean);
            const collegeRegexes = resolvedColleges.map(c => new RegExp(`^${c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'));
            const matchedStudents = await User.find({
                role: 'student',
                college: { $in: collegeRegexes }
            }).select('email').lean();
            resolvedStudentEmails = matchedStudents.map(s => String(s.email || '').toLowerCase().trim()).filter(Boolean);
        } else {
            resolvedStudentMode = 'all';
            const allStudents = await User.find({ role: 'student' })
                .select('email college institutionCode')
                .lean();
            const scopedStudents = allStudents.filter(s => belongsToTenant(s, tenant));
            resolvedStudentEmails = scopedStudents.map(s => String(s.email || '').toLowerCase().trim()).filter(Boolean);
        }
    }

    const audienceParts = [];
    if (cleanTargetRoles.includes('admin')) audienceParts.push('Admin');
    if (cleanTargetRoles.includes('student')) {
        if (resolvedStudentMode === 'specific') {
            audienceParts.push(`${resolvedStudentEmails.length} Specific Student(s)`);
        } else if (resolvedStudentMode === 'college') {
            audienceParts.push(`Students (${resolvedColleges.join(', ')})`);
        } else {
            audienceParts.push('All College Students');
        }
    }
    if (cleanTargetRoles.includes('recruiter')) audienceParts.push('Recruiters');

    return {
        normalizedCategory,
        resolvedRegardingLabel,
        visibleTo,
        resolvedStudentMode,
        resolvedColleges,
        resolvedStudentEmails,
        targetAudienceLabel: audienceParts.length > 0 ? audienceParts.join(', ') : 'TPO Office'
    };
};

exports.publishCircular = async (req, res, next) => {
    try {
        const { title, audience, urgency, message } = req.body;
        if (!title || !message) {
            return res.status(400).json({ success: false, error: 'Title and announcement message are required.' });
        }

        const tenant = await resolveTpoTenant(req);
        const targeting = await resolveCircularTargeting(req.body, tenant);

        const created = await Notification.create({
            title: String(title).trim(),
            description: String(message).trim(),
            sender: req.user?.name || 'Training & Placement Office',
            senderRole: 'TPO',
            category: targeting.normalizedCategory,
            regardingLabel: targeting.resolvedRegardingLabel,
            priority: urgency === 'High' ? 'high' : 'normal',
            visibleTo: targeting.visibleTo,
            targetStudentEmails: targeting.resolvedStudentEmails,
            studentTargetMode: targeting.resolvedStudentMode,
            targetColleges: targeting.resolvedColleges,
            targetAudienceLabel: audience || targeting.targetAudienceLabel,
            isTicker: urgency === 'High',
            isActive: true,
            ...stampTenantFields(tenant)
        });

        const responseNotice = {
            id: created._id.toString(),
            title: created.title,
            description: created.description || '',
            audience: created.targetAudienceLabel || created.visibleTo.join(', '),
            category: created.category,
            regardingLabel: created.regardingLabel || '',
            visibleTo: created.visibleTo,
            studentTargetMode: created.studentTargetMode || 'all',
            targetColleges: created.targetColleges || [],
            targetStudentEmails: created.targetStudentEmails || [],
            date: created.createdAt ? new Date(created.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
            time: created.createdAt ? new Date(created.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
            createdAt: created.createdAt || new Date(),
            urgency: urgency || 'Normal',
            dispatchedBy: created.sender,
            senderName: req.user?.name || created.sender || 'TPO Office',
            senderId: req.user?.tpoId || req.user?.email || (req.user?._id ? req.user._id.toString().slice(-6).toUpperCase() : `NTF-${created._id.toString().slice(-6).toUpperCase()}`),
            createdById: tenant.userIdStr || '',
            senderRole: created.senderRole || 'TPO',
            status: 'Published'
        };

        res.status(201).json({
            success: true,
            message: `Circular dispatched to ${targeting.targetAudienceLabel}.`,
            data: responseNotice
        });
    } catch (err) {
        next(err);
    }
};

exports.updateCircular = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { title, message, urgency } = req.body;
        if (!title || !message) {
            return res.status(400).json({ success: false, error: 'Title and message are required.' });
        }

        const tenant = await resolveTpoTenant(req);
        const existing = await Notification.findById(id);
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Circular not found.' });
        }

        const creatorId = existing.createdBy ? existing.createdBy.toString() : '';
        const isOwner = Boolean(creatorId && tenant.userIdStr && creatorId === tenant.userIdStr);
        const isAdmin = (req.user?.role || '').toLowerCase() === 'admin';
        if (!isOwner && !isAdmin) {
            return res.status(403).json({ success: false, error: 'You can only update circulars dispatched by you.' });
        }

        existing.title = String(title).trim();
        existing.description = String(message).trim();
        if (urgency !== undefined) {
            existing.priority = urgency === 'High' ? 'high' : 'normal';
        }
        if (req.body.category !== undefined || req.body.targetRoles !== undefined) {
            const targeting = await resolveCircularTargeting(req.body, tenant);
            existing.category = targeting.normalizedCategory;
            existing.regardingLabel = targeting.resolvedRegardingLabel;
            existing.visibleTo = targeting.visibleTo;
            existing.targetStudentEmails = targeting.resolvedStudentEmails;
            existing.studentTargetMode = targeting.resolvedStudentMode;
            existing.targetColleges = targeting.resolvedColleges;
            existing.targetAudienceLabel = targeting.targetAudienceLabel;
        }
        await existing.save();

        res.status(200).json({
            success: true,
            message: 'Circular updated successfully.',
            data: {
                id: existing._id.toString(),
                title: existing.title,
                description: existing.description,
                category: existing.category,
                regardingLabel: existing.regardingLabel || '',
                visibleTo: existing.visibleTo,
                studentTargetMode: existing.studentTargetMode || 'all',
                targetColleges: existing.targetColleges || [],
                targetStudentEmails: existing.targetStudentEmails || [],
                urgency: existing.priority === 'high' ? 'High' : 'Normal'
            }
        });
    } catch (err) {
        next(err);
    }
};

exports.deleteCircular = async (req, res, next) => {
    try {
        const { id } = req.params;
        const tenant = await resolveTpoTenant(req);
        const existing = await Notification.findById(id);
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Circular not found.' });
        }

        const creatorId = existing.createdBy ? existing.createdBy.toString() : '';
        const isOwner = Boolean(creatorId && tenant.userIdStr && creatorId === tenant.userIdStr);
        const isAdmin = (req.user?.role || '').toLowerCase() === 'admin';
        if (!isOwner && !isAdmin) {
            return res.status(403).json({ success: false, error: 'You can only delete circulars dispatched by you.' });
        }

        await existing.deleteOne();

        res.status(200).json({
            success: true,
            message: 'Circular deleted successfully.'
        });
    } catch (err) {
        next(err);
    }
};

// ==========================================
// 15. INSTITUTIONAL SETTINGS & POLICIES
// ==========================================
exports.getInstitutionalSettings = async (req, res, next) => {
    try {
        const settings = await getOrInitTpoSettings(req);
        res.status(200).json({ success: true, data: settings });
    } catch (err) {
        next(err);
    }
};

exports.updateInstitutionalSettings = async (req, res, next) => {
    try {
        const tenant = await resolveTpoTenant(req);
        const code = tenant.settingsKey || 'DEFAULT';
        const allowedFields = [
            'minCgpaCutoff',
            'maxActiveBacklogs',
            'maxOffersPerStudent',
            'dreamOfferThreshold',
            'enforceCorporateEmail',
            'autoApproveVerifiedRecruiters',
            'allowStudentDirectOptOut',
            'academicYear',
            'placementSeasonStatus',
            'emailAlerts',
            'dailyDigest',
            'helplinePhone',
            'supportEmail',
            'officeHours',
            'officeLocation'
        ];

        const updates = {};
        allowedFields.forEach(field => {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        });

        const updated = await TpoSettings.findOneAndUpdate(
            { institutionCode: code },
            { $set: updates },
            { new: true, upsert: true }
        ).lean();

        res.status(200).json({
            success: true,
            message: 'Institutional placement policy settings saved to database.',
            data: updated
        });
    } catch (err) {
        next(err);
    }
};

// ==========================================
// 16. HELP & SUPPORT DESK
// ==========================================
exports.getSupportDesk = async (req, res, next) => {
    try {
        const tenant = await resolveTpoTenant(req);
        const [settings, allDbTickets] = await Promise.all([
            getOrInitTpoSettings(req, tenant),
            TpoSupportTicket.find().sort({ createdAt: -1 }).lean()
        ]);
        const dbTickets = allDbTickets.filter(t => belongsToTenant(t, tenant));

        const contactInfo = {
            helplinePhone: settings.helplinePhone || req.user?.phone || 'Not Configured',
            supportEmail: settings.supportEmail || req.user?.email || 'Not Configured',
            officeHours: settings.officeHours || 'Not Configured',
            officeLocation: settings.officeLocation || req.user?.college || 'Not Configured'
        };

        const tickets = dbTickets.map(t => ({
            id: t._id.toString(),
            ticketId: t.ticketId,
            subject: t.subject,
            category: t.category,
            priority: t.priority,
            status: t.status,
            createdAt: t.createdAt ? new Date(t.createdAt).toISOString().split('T')[0] : '',
            response: t.response
        }));

        res.status(200).json({
            success: true,
            data: {
                contactInfo,
                faqs: [],
                tickets
            }
        });
    } catch (err) {
        next(err);
    }
};

exports.createSupportTicket = async (req, res, next) => {
    try {
        const { subject, category, priority, description } = req.body;
        if (!subject || !description) {
            return res.status(400).json({ success: false, error: 'Subject and description are required.' });
        }

        const tenant = await resolveTpoTenant(req);
        const count = await TpoSupportTicket.countDocuments();
        const ticketId = `HD-${new Date().getFullYear()}-${String(count + 1).padStart(3, '0')}-${Date.now().toString().slice(-3)}`;

        const created = await TpoSupportTicket.create({
            ticketId,
            subject,
            category: category || 'General Operations',
            priority: priority || 'Medium',
            description,
            status: 'Open',
            ...stampTenantFields(tenant)
        });

        res.status(201).json({
            success: true,
            message: 'Support ticket successfully submitted.',
            data: {
                id: created._id.toString(),
                ticketId: created.ticketId,
                subject: created.subject,
                category: created.category,
                priority: created.priority,
                status: created.status,
                createdAt: created.createdAt.toISOString().split('T')[0],
                response: created.response
            }
        });
    } catch (err) {
        next(err);
    }
};

// ==========================================
// 17. IGRS - INTEGRATED GRIEVANCE REDRESSAL
// ==========================================
exports.getGrievances = async (req, res, next) => {
    try {
        const tenant = await resolveTpoTenant(req);
        const [{ studentUserIds }, allTickets] = await Promise.all([
            getScopedCollegeEntities(req, tenant),
            GrievanceTicket.find().sort({ createdAt: -1 }).lean()
        ]);
        const tickets = allTickets.filter(t => belongsToTenant(t, tenant, { ownerField: 'createdBy', ownerIdsSet: studentUserIds }));

        const grievances = tickets.map(t => ({
            id: t._id.toString(),
            ticketNo: t.ticketCode,
            complainantName: t.userName,
            complainantRole: t.userRole ? (t.userRole.charAt(0).toUpperCase() + t.userRole.slice(1)) : 'Student',
            category: t.category,
            subject: t.subject,
            urgency: t.priority,
            status: t.status,
            hearingDate: t.forwardedTo?.forwardedAt
                ? new Date(t.forwardedTo.forwardedAt).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
                : (t.status === 'Hearing Scheduled' ? 'Scheduled with Committee' : 'Pending Assignment'),
            filedDate: t.createdAt ? new Date(t.createdAt).toISOString().split('T')[0] : '',
            resolutionRemarks: t.resolution?.notes || t.resolution?.actionTaken || (t.timeline?.length ? t.timeline[t.timeline.length - 1].notes : '')
        }));

        const total = grievances.length;
        const underReview = grievances.filter(g => g.status === 'Pending' || g.status === 'Under Review').length;
        const hearingScheduled = grievances.filter(g => g.status === 'Hearing Scheduled' || g.status === 'Forwarded').length;
        const resolved = grievances.filter(g => g.status === 'Resolved' || g.status === 'Closed').length;

        res.status(200).json({
            success: true,
            data: {
                summary: {
                    total,
                    underReview,
                    hearingScheduled,
                    resolved
                },
                grievances
            }
        });
    } catch (err) {
        next(err);
    }
};

exports.updateGrievanceStatus = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { status, resolutionRemarks } = req.body;

        const tenant = await resolveTpoTenant(req);
        const [{ studentUserIds }, ticket] = await Promise.all([
            getScopedCollegeEntities(req, tenant),
            GrievanceTicket.findById(id)
        ]);
        if (!ticket || !belongsToTenant(ticket, tenant, { ownerField: 'createdBy', ownerIdsSet: studentUserIds })) {
            return res.status(404).json({ success: false, error: 'Grievance ticket not found' });
        }

        if (status) ticket.status = status;
        if (resolutionRemarks) {
            ticket.resolution = {
                ...ticket.resolution,
                notes: resolutionRemarks,
                resolvedBy: req.user?.name || 'TPO Officer',
                ...(status === 'Resolved' ? { resolvedAt: new Date() } : {})
            };
        }
        if (status === 'Hearing Scheduled') {
            ticket.forwardedTo = {
                ...ticket.forwardedTo,
                personName: req.user?.name || 'TPO Committee',
                forwardedAt: new Date(),
                notes: resolutionRemarks || 'Hearing scheduled with Placement Committee.'
            };
        }
        ticket.timeline.push({
            action: `Status updated to ${status}`,
            updatedBy: req.user?.name || 'TPO Officer',
            notes: resolutionRemarks || '',
            timestamp: new Date()
        });

        await ticket.save();

        res.status(200).json({
            success: true,
            message: `Grievance ${ticket.ticketCode} status updated to ${status}.`,
            data: ticket
        });
    } catch (err) {
        next(err);
    }
};

exports.fileGrievance = async (req, res, next) => {
    try {
        const { complainantName, complainantRole, category, subject, description, urgency } = req.body;
        if (!subject || !complainantName) {
            return res.status(400).json({ success: false, error: 'Complainant name and subject are required.' });
        }

        const { ticketNumber, ticketCode } = await GrievanceTicket.getNextTicketNumber();
        const normalizedRole = complainantRole?.toLowerCase().includes('faculty')
            ? 'faculty'
            : complainantRole?.toLowerCase().includes('recruiter')
            ? 'recruiter'
            : 'student';

        const tenant = await resolveTpoTenant(req);
        const created = await GrievanceTicket.create({
            ticketNumber,
            ticketCode,
            user: req.user?._id,
            userName: complainantName.trim(),
            userEmail: req.user?.email || 'tpo-logged@careersync.edu',
            userRole: normalizedRole,
            college: req.user?.college || '',
            institutionCode: tenant.rawCode || '',
            createdBy: req.user?._id,
            category: category || 'General Placement Dispute',
            subject: subject.trim(),
            description: (description || subject).trim(),
            priority: urgency === 'High' ? 'High' : 'Medium',
            status: 'Under Review',
            timeline: [{
                action: 'Filed via TPO IGRS',
                updatedBy: req.user?.name || 'TPO Officer',
                notes: `Grievance registered with docket ${ticketCode}.`,
                timestamp: new Date()
            }]
        });

        res.status(201).json({
            success: true,
            message: 'Official grievance successfully logged into IGRS register.',
            data: {
                id: created._id.toString(),
                ticketNo: created.ticketCode,
                complainantName: created.userName,
                complainantRole: complainantRole || 'Student',
                category: created.category,
                subject: created.subject,
                urgency: created.priority,
                status: created.status,
                filedDate: created.createdAt.toISOString().split('T')[0]
            }
        });
    } catch (err) {
        next(err);
    }
};

// ==========================================
// 18. TPO PROFILE & PASSWORD MANAGEMENT
// ==========================================
exports.getTpoProfile = async (req, res, next) => {
    try {
        const userDoc = await User.findById(req.user._id)
            .select('-password -loginOtp -loginOtpExpire -resetPasswordToken -resetPasswordExpire')
            .lean();

        if (!userDoc) {
            return res.status(404).json({ success: false, error: 'TPO user account not found.' });
        }

        res.status(200).json({
            success: true,
            data: userDoc
        });
    } catch (err) {
        next(err);
    }
};

exports.updateTpoProfile = async (req, res, next) => {
    try {
        const userDoc = await User.findById(req.user._id);
        if (!userDoc) {
            return res.status(404).json({ success: false, error: 'TPO user account not found.' });
        }

        const {
            name,
            email,
            phone,
            designation,
            department,
            college,
            location,
            gender
        } = req.body || {};

        if (name !== undefined) {
            const trimmedName = String(name).trim();
            if (!trimmedName) {
                return res.status(400).json({ success: false, error: 'Full name cannot be empty.' });
            }
            userDoc.name = trimmedName;
        }

        if (email !== undefined) {
            const normalizedEmail = String(email).trim().toLowerCase();
            const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
            if (!emailRegex.test(normalizedEmail)) {
                return res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
            }
            if (normalizedEmail !== String(userDoc.email || '').toLowerCase()) {
                const existing = await User.findOne({
                    email: normalizedEmail,
                    _id: { $ne: userDoc._id }
                }).select('_id').lean();
                if (existing) {
                    return res.status(409).json({ success: false, error: 'This email address is already registered with another account.' });
                }
                userDoc.email = normalizedEmail;
            }
        }

        if (phone !== undefined) userDoc.phone = String(phone).trim();
        if (designation !== undefined) userDoc.designation = String(designation).trim();
        if (department !== undefined) userDoc.department = String(department).trim();
        if (college !== undefined) userDoc.college = String(college).trim();
        if (location !== undefined) userDoc.location = String(location).trim();

        if (gender !== undefined) {
            const allowedGenders = ['Male', 'Female', 'Other', 'Unspecified'];
            if (!allowedGenders.includes(gender)) {
                return res.status(400).json({ success: false, error: 'Invalid gender selection.' });
            }
            userDoc.gender = gender;
        }

        await userDoc.save();

        const safeUser = await User.findById(userDoc._id)
            .select('-password -loginOtp -loginOtpExpire -resetPasswordToken -resetPasswordExpire')
            .lean();

        res.status(200).json({
            success: true,
            message: 'TPO profile details updated in database.',
            data: safeUser
        });
    } catch (err) {
        next(err);
    }
};

exports.updateTpoPassword = async (req, res, next) => {
    try {
        const { currentPassword, newPassword, confirmPassword } = req.body || {};

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                error: 'Current password and new password are required.'
            });
        }

        if (String(newPassword).length < 6) {
            return res.status(400).json({
                success: false,
                error: 'New password must be at least 6 characters long.'
            });
        }

        if (confirmPassword !== undefined && newPassword !== confirmPassword) {
            return res.status(400).json({
                success: false,
                error: 'New password and confirm password do not match.'
            });
        }

        const userDoc = await User.findById(req.user._id).select('+password');
        if (!userDoc) {
            return res.status(404).json({ success: false, error: 'TPO user account not found.' });
        }

        const isMatch = await userDoc.matchPassword(String(currentPassword));
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                error: 'Current password is incorrect.'
            });
        }

        userDoc.password = String(newPassword);
        await userDoc.save();

        res.status(200).json({
            success: true,
            message: 'Password updated successfully in database.'
        });
    } catch (err) {
        next(err);
    }
};

exports._helpers = {
    resolveTpoTenant,
    stampTenantFields,
    belongsToTenant,
    getScopedCollegeEntities,
    parseSalaryInLpa,
    resolveBranchName
};

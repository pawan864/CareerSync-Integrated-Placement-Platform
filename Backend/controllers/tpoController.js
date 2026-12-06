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

// Helper: Fetch or initialize institutional settings in MongoDB
const getOrInitTpoSettings = async (req) => {
    const code = req.user?.institutionCode || 'DEFAULT';
    let settings = await TpoSettings.findOne({ institutionCode: code }).lean();
    if (!settings) {
        settings = await TpoSettings.findOne({ institutionCode: 'DEFAULT' }).lean();
    }
    if (!settings) {
        const created = await TpoSettings.create({
            institutionCode: code,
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
        const [
            students,
            studentProfiles,
            liveRecruiters,
            liveOpportunities,
            liveApplications,
            liveEvents,
            settings
        ] = await Promise.all([
            User.find({ role: 'student' }).select('placementEligible activeBacklogs').lean(),
            StudentProfile.find().lean(),
            User.find({ role: 'recruiter' }).select('_id').lean(),
            Opportunity.find().lean(),
            Application.find().populate('opportunity').lean(),
            Event.find().sort({ eventDate: 1 }).lean(),
            getOrInitTpoSettings(req)
        ]);

        const profileMap = new Map();
        studentProfiles.forEach(p => {
            if (p.user) profileMap.set(p.user.toString(), p);
        });

        const totalStudents = students.length;
        const minCgpa = settings.minCgpaCutoff ?? 6.5;
        const maxBacklogs = settings.maxActiveBacklogs ?? 0;

        let eligibleStudents = 0;
        students.forEach(s => {
            if (s.placementEligible === false) return;
            const prof = profileMap.get(s._id.toString());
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
        const recruiters = await User.find({ role: 'recruiter' })
            .select('name email corporateEmail companyName website industryType companySize location registrationInfo verificationStatus rejectionReason createdAt phone')
            .lean();

        const companyProfiles = await CompanyProfile.find().populate('user').lean();
        const profileMap = new Map();
        companyProfiles.forEach(cp => {
            if (cp.user?._id) {
                profileMap.set(cp.user._id.toString(), cp);
            }
        });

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

        const liveOpps = await Opportunity.find().populate('company').sort({ createdAt: -1 }).lean();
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

// Schedule Drive or Interview
exports.scheduleDrive = async (req, res, next) => {
    try {
        const { title, company, type, format, eventDate, location, description, externalLink, package: pkg, eligibleBranches } = req.body;

        if (!title || !company || !eventDate) {
            return res.status(400).json({ success: false, error: 'Title, company, and event date are required' });
        }

        const newEvent = await Event.create({
            title,
            organizer: company,
            type: type || 'Campus Drive',
            format: format || 'In-Person',
            eventDate,
            location: location || 'Campus Auditorium',
            description: description || 'Official campus recruitment drive organized by TPO Cell.',
            externalLink: externalLink || '',
            package: pkg || '',
            eligibleBranches: Array.isArray(eligibleBranches) ? eligibleBranches : [],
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

// Communicate with Recruiters (Notification Broadcast)
exports.communicateRecruiter = async (req, res, next) => {
    try {
        const { subject, message, urgency } = req.body;
        if (!subject || !message) {
            return res.status(400).json({ success: false, error: 'Subject and message are required' });
        }

        const recruiterCount = await User.countDocuments({ role: 'recruiter' });

        await Notification.create({
            title: `[TPO Broadcast] ${subject}`,
            description: message,
            sender: req.user?.name || 'TPO Office',
            senderRole: 'TPO',
            category: 'notices',
            priority: urgency === 'High' ? 'high' : 'normal',
            visibleTo: ['recruiter', 'tpo'],
            isTicker: urgency === 'High',
            isActive: true
        });

        res.status(200).json({
            success: true,
            message: `Circular dispatched to ${recruiterCount} registered recruiters.`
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
        const [students, studentProfiles, opportunities, applications] = await Promise.all([
            User.find({ role: 'student' }).lean(),
            StudentProfile.find().lean(),
            Opportunity.find().populate('company').lean(),
            Application.find()
                .populate({ path: 'opportunity', populate: { path: 'company' } })
                .populate('student')
                .lean()
        ]);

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
        const [students, studentProfiles, opportunities] = await Promise.all([
            User.find({ role: 'student' }).lean(),
            StudentProfile.find().lean(),
            Opportunity.find().lean()
        ]);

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
        const [dbStudents, profiles, applications, settings] = await Promise.all([
            User.find({ role: 'student' })
                .select('name email phone college department branch studentId verificationStatus placementEligible eligibilityStatus activeBacklogs createdAt')
                .sort({ createdAt: -1 })
                .lean(),
            StudentProfile.find().lean(),
            Application.find()
                .populate({ path: 'opportunity', populate: { path: 'company' } })
                .lean(),
            getOrInitTpoSettings(req)
        ]);

        const profileMap = {};
        profiles.forEach(p => { if (p.user) profileMap[p.user.toString()] = p; });

        const appsByStudentProfile = {};
        applications.forEach(a => {
            if (a.student) {
                const pid = a.student.toString();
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

            const meetsCriteria = (cgpa === null || cgpa >= minCgpa) && backlogs <= maxBacklogs;
            const eligible = u.placementEligible !== false && meetsCriteria;
            const eligibilityStatus = u.placementEligible === false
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
        const allowedActions = ['approved', 'eligible', 'disqualified', 'hold', 'blacklisted', 'blocked'];
        const student = await User.findOne({ _id: id, role: 'student' });
        if (!student) {
            return res.status(404).json({ success: false, error: 'Student not found' });
        }

        if (action && !allowedActions.includes(action)) {
            return res.status(400).json({ success: false, error: 'Invalid student action' });
        }

        const normalizedAction = action === 'eligible' ? 'approved' : action;
        const nextEligible = normalizedAction
            ? normalizedAction === 'approved'
            : !(student.placementEligible !== false);
        const nextStatus = normalizedAction || (nextEligible ? 'approved' : 'disqualified');

        student.placementEligible = nextEligible;
        student.eligibilityStatus = nextStatus;
        await student.save();

        res.status(200).json({
            success: true,
            message: `Student status updated to ${nextStatus === 'approved' ? 'Eligible' : nextStatus}.`,
            eligible: nextEligible,
            eligibilityStatus: nextStatus
        });
    } catch (err) {
        next(err);
    }
};

// ==========================================
// 6. CAMPUS DRIVES & CALENDAR
// ==========================================
exports.getDrivesManagement = async (req, res, next) => {
    try {
        const events = await Event.find().sort({ eventDate: 1 }).lean();
        const mappedDrives = events.map(e => ({
            id: e._id.toString(),
            company: e.organizer,
            role: e.title,
            package: e.package || 'Not Disclosed',
            date: e.eventDate ? new Date(e.eventDate).toISOString().split('T')[0] : '',
            venue: e.location || 'Campus Venue',
            format: e.format || 'In-Person',
            registeredStudents: Array.isArray(e.attendees) ? e.attendees.length : 0,
            status: e.status || 'Scheduled',
            eligibleBranches: Array.isArray(e.eligibleBranches) ? e.eligibleBranches : []
        }));

        res.status(200).json({ success: true, data: mappedDrives });
    } catch (err) {
        next(err);
    }
};

exports.updateDriveStatus = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        const updated = await Event.findByIdAndUpdate(id, { status }, { new: true });
        if (!updated) {
            return res.status(404).json({ success: false, error: 'Drive not found' });
        }
        res.status(200).json({ success: true, message: `Drive status updated to ${status}`, status: updated.status });
    } catch (err) {
        next(err);
    }
};

// ==========================================
// 7. JOB & INTERNSHIP MODERATION HUB
// ==========================================
exports.getOpportunityApprovals = async (req, res, next) => {
    try {
        const opps = await Opportunity.find().populate('company').sort({ createdAt: -1 }).lean();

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
exports.getApplicationsTracker = async (req, res, next) => {
    try {
        const apps = await Application.find()
            .sort({ createdAt: -1 })
            .populate({ path: 'student', populate: { path: 'user', select: 'name email studentId' } })
            .populate({ path: 'opportunity', populate: { path: 'company', select: 'companyName' } })
            .lean();

        const mappedApps = apps.map(a => ({
            id: a._id.toString(),
            studentName: a.student?.user?.name || 'Unknown Candidate',
            rollNo: a.student?.user?.studentId || 'N/A',
            company: a.opportunity?.company?.companyName || 'Corporate Partner',
            role: a.opportunity?.title || 'Role',
            appliedDate: a.createdAt ? new Date(a.createdAt).toISOString().split('T')[0] : '',
            stage: a.currentStage || a.status || 'Applied',
            score: a.matchScore ?? 0,
            status: a.status || 'Applied'
        }));

        res.status(200).json({ success: true, data: mappedApps });
    } catch (err) {
        next(err);
    }
};

exports.updateApplicationStage = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { stage, status } = req.body;

        const updatePayload = { currentStage: stage };
        if (status && ['Applied', 'Shortlisted', 'Interview', 'Selected', 'Not Selected'].includes(status)) {
            updatePayload.status = status;
        }

        const updated = await Application.findByIdAndUpdate(id, updatePayload, { new: true });
        if (!updated) {
            return res.status(404).json({ success: false, error: 'Application not found' });
        }

        res.status(200).json({
            success: true,
            message: `Application progressed to ${stage}`,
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
        const selectedApps = await Application.find({ status: 'Selected' })
            .sort({ updatedAt: -1 })
            .populate({ path: 'student', populate: { path: 'user', select: 'name email studentId' } })
            .populate({ path: 'opportunity', populate: { path: 'company', select: 'companyName' } })
            .lean();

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
// 10. INTERVIEW ROUNDS & ATTENDANCE LOG
// ==========================================
exports.getInterviewSlots = async (req, res, next) => {
    try {
        const interviewApps = await Application.find({ status: { $in: ['Interview', 'Shortlisted'] } })
            .sort({ updatedAt: -1 })
            .populate({ path: 'student', populate: { path: 'user', select: 'name email studentId' } })
            .populate({ path: 'opportunity', populate: { path: 'company', select: 'companyName' } })
            .lean();

        const slots = interviewApps.map(a => ({
            id: a._id.toString(),
            company: a.opportunity?.company?.companyName || 'Corporate Partner',
            studentName: a.student?.user?.name || 'Unknown Candidate',
            rollNo: a.student?.user?.studentId || 'N/A',
            round: a.interviewRound || a.currentStage || a.status,
            time: a.interviewTime || 'TBD',
            date: a.interviewDate || (a.updatedAt ? new Date(a.updatedAt).toISOString().split('T')[0] : ''),
            panelName: a.interviewPanel || 'Assigned Panel',
            venue: a.interviewVenue || a.opportunity?.workMode || 'Campus / Virtual',
            attendance: a.interviewAttendance || 'Scheduled'
        }));

        res.status(200).json({ success: true, data: slots });
    } catch (err) {
        next(err);
    }
};

exports.markInterviewAttendance = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { attendance } = req.body;
        const updated = await Application.findByIdAndUpdate(
            id,
            { interviewAttendance: attendance },
            { new: true }
        );
        if (!updated) {
            return res.status(404).json({ success: false, error: 'Interview slot not found' });
        }
        res.status(200).json({ success: true, message: `Attendance marked as ${attendance}`, attendance });
    } catch (err) {
        next(err);
    }
};

// ==========================================
// 11. PRE-PLACEMENT BOOTCAMPS & DRILLS
// ==========================================
exports.getTrainingBootcamps = async (req, res, next) => {
    try {
        const bootcamps = await TrainingBootcamp.find().sort({ createdAt: -1 }).lean();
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
            createdBy: req.user?._id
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
        const updated = await TrainingBootcamp.findByIdAndUpdate(
            id,
            { status },
            { new: true }
        );
        if (!updated) {
            return res.status(404).json({ success: false, error: 'Bootcamp not found.' });
        }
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
        const studentProfiles = await StudentProfile.find({
            'academicInfo.graduationYear': { $exists: true, $ne: null }
        }).populate('user', 'name email college branch department').lean();

        const alumniApps = await Application.find({ status: 'Selected' })
            .populate({ path: 'opportunity', populate: { path: 'company', select: 'companyName' } })
            .lean();

        const selectedByProfile = new Map();
        alumniApps.forEach(a => {
            if (a.student) selectedByProfile.set(a.student.toString(), a);
        });

        const alumniList = [];
        studentProfiles.forEach(sp => {
            if (!sp.user) return;
            const offer = selectedByProfile.get(sp._id.toString());
            alumniList.push({
                id: sp.user._id.toString(),
                name: sp.user.name,
                batch: sp.academicInfo?.graduationYear ? String(sp.academicInfo.graduationYear) : '',
                currentCompany: offer?.opportunity?.company?.companyName || sp.careerInterests?.targetRoles?.[0] || 'Industry Professional',
                role: offer?.opportunity?.title || 'Alumni Mentor',
                domain: sp.academicInfo?.department || sp.user.branch || sp.user.department || '',
                activeMenteeCount: 0,
                referralsCount: 0,
                email: sp.user.email,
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
        const alumnus = await User.findById(id).select('name email');
        if (!alumnus) {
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
            isActive: true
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
        const [students, selectedApps, recruiters, opportunities] = await Promise.all([
            User.find({ role: 'student' }).select('gender createdAt').lean(),
            Application.find({ status: 'Selected' })
                .populate({ path: 'student', populate: { path: 'user', select: 'gender' } })
                .populate('opportunity')
                .lean(),
            User.find({ role: 'recruiter' }).select('verificationStatus').lean(),
            Opportunity.find().lean()
        ]);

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
        const liveNotifs = await Notification.find({
            $or: [{ senderRole: 'TPO' }, { visibleTo: 'tpo' }, { category: 'notices' }]
        }).sort({ createdAt: -1 }).limit(30).lean();

        const mappedLive = liveNotifs.map(n => ({
            id: n._id.toString(),
            title: n.title,
            audience: Array.isArray(n.visibleTo) && n.visibleTo.length > 0 ? n.visibleTo.join(', ') : 'Campus Users',
            category: n.category || 'notices',
            date: n.createdAt ? new Date(n.createdAt).toISOString().split('T')[0] : '',
            urgency: n.priority === 'high' ? 'High' : 'Normal',
            dispatchedBy: n.sender || 'TPO Office',
            status: n.isActive ? 'Published' : 'Archived'
        }));

        res.status(200).json({ success: true, data: mappedLive });
    } catch (err) {
        next(err);
    }
};

exports.publishCircular = async (req, res, next) => {
    try {
        const { title, audience, category, urgency, message } = req.body;
        if (!title || !message) {
            return res.status(400).json({ success: false, error: 'Title and announcement message are required.' });
        }

        const created = await Notification.create({
            title: `[TPO Official Notice] ${title}`,
            description: message,
            sender: req.user?.name || 'TPO Office',
            senderRole: 'TPO',
            category: 'notices',
            priority: urgency === 'High' ? 'high' : 'normal',
            visibleTo: ['home', 'student', 'recruiter', 'tpo'],
            isTicker: true,
            isActive: true
        });

        const responseNotice = {
            id: created._id.toString(),
            title: created.title,
            audience: audience || created.visibleTo.join(', '),
            category: category || created.category,
            date: created.createdAt ? new Date(created.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
            urgency: urgency || 'Normal',
            dispatchedBy: created.sender,
            status: 'Published'
        };

        res.status(201).json({
            success: true,
            message: 'Official circular published and pushed to all campus users.',
            data: responseNotice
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
        const code = req.user?.institutionCode || 'DEFAULT';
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
        const [settings, dbTickets] = await Promise.all([
            getOrInitTpoSettings(req),
            TpoSupportTicket.find().sort({ createdAt: -1 }).lean()
        ]);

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

        const count = await TpoSupportTicket.countDocuments();
        const ticketId = `HD-${new Date().getFullYear()}-${String(count + 1).padStart(3, '0')}`;

        const created = await TpoSupportTicket.create({
            ticketId,
            subject,
            category: category || 'General Operations',
            priority: priority || 'Medium',
            description,
            status: 'Open',
            createdBy: req.user?._id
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
        const tickets = await GrievanceTicket.find().sort({ createdAt: -1 }).lean();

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

        const ticket = await GrievanceTicket.findById(id);
        if (!ticket) {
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

        const created = await GrievanceTicket.create({
            ticketNumber,
            ticketCode,
            user: req.user?._id,
            userName: complainantName.trim(),
            userEmail: req.user?.email || 'tpo-logged@careersync.edu',
            userRole: normalizedRole,
            college: req.user?.college || '',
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

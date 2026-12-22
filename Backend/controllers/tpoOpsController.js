const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const Opportunity = require('../models/Opportunity');
const Application = require('../models/Application');
const Event = require('../models/Event');
const TpoMockInterview = require('../models/TpoMockInterview');
const TpoCompanyCrm = require('../models/TpoCompanyCrm');
const TpoSurvey = require('../models/TpoSurvey');
const TpoTaskEvent = require('../models/TpoTaskEvent');
const tpoController = require('./tpoController');

const getHelpers = () => tpoController._helpers;

/* =======================================================
   1. STUDENT ELIGIBILITY & SHORTLISTING
   ======================================================= */
exports.getEligibilityConsole = async (req, res) => {
    try {
        const {
            resolveTpoTenant,
            getScopedCollegeEntities,
            resolveBranchName
        } = getHelpers();

        const tenant = await resolveTpoTenant(req);
        const { students, profileByUserId, opportunities, applications } = await getScopedCollegeEntities(req, tenant);

        const appCountByStudent = new Map();
        const placedStudentsSet = new Set();
        for (const app of applications) {
            const uid = app.student?.user?._id?.toString() || app.student?.user?.toString() || '';
            if (!uid) continue;
            appCountByStudent.set(uid, (appCountByStudent.get(uid) || 0) + 1);
            if (app.status === 'Selected' || app.ppoStatus === 'PPO Accepted / Placed') {
                placedStudentsSet.add(uid);
            }
        }

        const roster = students.map((s) => {
            const prof = profileByUserId.get(s._id.toString());
            const branch = resolveBranchName(s.branch || s.department || prof?.academicInfo?.department);
            const cgpa = Number(prof?.academicInfo?.cgpa || 0);
            const backlogs = Number(s.activeBacklogs || 0);
            const isVerified = s.verificationStatus === 'approved';
            const isEligible = s.placementEligible !== false && s.eligibilityStatus !== 'disqualified' && s.eligibilityStatus !== 'blocked';

            return {
                _id: s._id,
                profileId: prof?._id || null,
                name: s.name,
                email: s.email,
                studentId: s.studentId || '—',
                college: s.college || prof?.academicInfo?.college || '',
                branch,
                cgpa,
                tenthPercent: Number(prof?.academicInfo?.tenthPercent || 0),
                twelfthPercent: Number(prof?.academicInfo?.twelfthPercent || 0),
                activeBacklogs: backlogs,
                skills: (prof?.skills || []).map((sk) => sk.name).filter(Boolean),
                verificationStatus: s.verificationStatus || 'pending',
                eligibilityStatus: s.eligibilityStatus || 'approved',
                placementEligible: isEligible,
                isVerified,
                applicationsCount: appCountByStudent.get(s._id.toString()) || 0,
                isPlaced: placedStudentsSet.has(s._id.toString())
            };
        });

        const openDrives = opportunities.map((o) => ({
            _id: o._id,
            title: o.title,
            type: o.type,
            companyName: o.company?.companyName || 'Corporate Partner',
            minCgpa: o.eligibilityCriteria?.minCgpa || 0,
            status: o.status,
            stipendOrSalary: o.stipendOrSalary || ''
        }));

        res.status(200).json({
            success: true,
            data: {
                students: roster,
                drives: openDrives,
                summary: {
                    total: roster.length,
                    eligible: roster.filter((s) => s.placementEligible).length,
                    disqualified: roster.filter((s) => !s.placementEligible).length,
                    placed: roster.filter((s) => s.isPlaced).length
                }
            },
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error loading eligibility console:', error);
        res.status(500).json({ success: false, error: 'Failed to load student eligibility console' });
    }
};

exports.updateStudentEligibilityState = async (req, res) => {
    try {
        const { resolveTpoTenant, getScopedCollegeEntities } = getHelpers();
        const tenant = await resolveTpoTenant(req);
        const { studentUserIds } = await getScopedCollegeEntities(req, tenant);

        const targetId = String(req.params.studentId || '');
        if (!studentUserIds.has(targetId)) {
            return res.status(403).json({ success: false, error: 'Student does not belong to your institutional scope.' });
        }

        const { placementEligible, activeBacklogs } = req.body || {};
        const updateData = {};
        if (typeof placementEligible === 'boolean') {
            updateData.placementEligible = placementEligible;
            updateData.eligibilityStatus = placementEligible ? 'approved' : 'disqualified';
        }
        if (activeBacklogs !== undefined) {
            updateData.activeBacklogs = Math.max(0, Number(activeBacklogs) || 0);
        }

        const updated = await User.findByIdAndUpdate(targetId, updateData, { new: true })
            .select('name email placementEligible eligibilityStatus activeBacklogs');

        res.status(200).json({
            success: true,
            message: `Updated eligibility for ${updated?.name || 'student'}.`,
            data: updated
        });
    } catch (error) {
        console.error('Error updating student eligibility:', error);
        res.status(500).json({ success: false, error: 'Failed to update student eligibility' });
    }
};

exports.bulkShortlistStudentsForDrive = async (req, res) => {
    try {
        const { resolveTpoTenant, getScopedCollegeEntities } = getHelpers();
        const tenant = await resolveTpoTenant(req);
        const { studentUserIds, profileByUserId, opportunities } = await getScopedCollegeEntities(req, tenant);

        const { opportunityId, studentIds = [], roundName = 'Shortlisted for Drive' } = req.body || {};
        if (!opportunityId || !Array.isArray(studentIds) || studentIds.length === 0) {
            return res.status(400).json({ success: false, error: 'Select a drive and at least one eligible student.' });
        }

        const targetDrive = opportunities.find((o) => o._id.toString() === String(opportunityId));
        if (!targetDrive) {
            return res.status(404).json({ success: false, error: 'Drive not found in your institutional scope.' });
        }

        let shortlistedCount = 0;
        for (const uid of studentIds) {
            if (!studentUserIds.has(String(uid))) continue;
            let profile = profileByUserId.get(String(uid));
            if (!profile) {
                profile = await StudentProfile.create({ user: uid });
            }

            await Application.findOneAndUpdate(
                { student: profile._id, opportunity: targetDrive._id },
                {
                    $set: {
                        status: 'Shortlisted',
                        currentStage: String(roundName || 'Shortlisted for Drive').trim(),
                        interviewRound: String(roundName || 'Shortlisted for Drive').trim()
                    }
                },
                { upsert: true, new: true }
            );
            shortlistedCount++;
        }

        res.status(200).json({
            success: true,
            message: `Shortlisted ${shortlistedCount} students into '${targetDrive.title}'.`,
            shortlistedCount
        });
    } catch (error) {
        console.error('Error bulk shortlisting students:', error);
        res.status(500).json({ success: false, error: 'Failed to shortlist students for drive' });
    }
};

/* =======================================================
   2. RESUME BUILDER & REPOSITORY
   ======================================================= */
exports.getResumeRepository = async (req, res) => {
    try {
        const { resolveTpoTenant, getScopedCollegeEntities, resolveBranchName } = getHelpers();
        const tenant = await resolveTpoTenant(req);
        const { students, profileByUserId } = await getScopedCollegeEntities(req, tenant);

        const resumes = students.map((s) => {
            const prof = profileByUserId.get(s._id.toString());
            const skills = prof?.skills || [];
            const projects = prof?.projects || [];
            const certifications = prof?.certifications || [];
            const cgpa = Number(prof?.academicInfo?.cgpa || 0);

            let completeness = 20;
            if (s.phone || prof?.personalInfo?.phone) completeness += 15;
            if (cgpa > 0) completeness += 15;
            if (skills.length > 0) completeness += 20;
            if (projects.length > 0) completeness += 15;
            if (certifications.length > 0) completeness += 15;

            return {
                userId: s._id,
                profileId: prof?._id || null,
                name: s.name,
                email: s.email,
                studentId: s.studentId || '—',
                phone: prof?.personalInfo?.phone || s.phone || '',
                college: s.college || prof?.academicInfo?.college || '',
                branch: resolveBranchName(s.branch || s.department || prof?.academicInfo?.department),
                semester: prof?.academicInfo?.semester || '',
                graduationYear: prof?.academicInfo?.graduationYear || '',
                cgpa,
                tenthPercent: prof?.academicInfo?.tenthPercent || '',
                twelfthPercent: prof?.academicInfo?.twelfthPercent || '',
                githubUrl: prof?.personalInfo?.githubUrl || '',
                linkedinUrl: prof?.personalInfo?.linkedinUrl || '',
                portfolioUrl: prof?.personalInfo?.portfolioUrl || '',
                skills,
                projects,
                certifications,
                targetRoles: prof?.careerInterests?.targetRoles || [],
                completeness: Math.min(100, completeness),
                updatedAt: prof?.updatedAt || s.createdAt
            };
        });

        res.status(200).json({
            success: true,
            data: resumes,
            summary: {
                total: resumes.length,
                completeResumes: resumes.filter((r) => r.completeness >= 70).length,
                withProjects: resumes.filter((r) => r.projects.length > 0).length
            },
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error loading resume repository:', error);
        res.status(500).json({ success: false, error: 'Failed to load student resume repository' });
    }
};

exports.updateStudentResumeProfile = async (req, res) => {
    try {
        const { resolveTpoTenant, getScopedCollegeEntities } = getHelpers();
        const tenant = await resolveTpoTenant(req);
        const { studentUserIds } = await getScopedCollegeEntities(req, tenant);

        const targetUserId = String(req.params.studentUserId || '');
        if (!studentUserIds.has(targetUserId)) {
            return res.status(403).json({ success: false, error: 'Student is outside your institutional scope.' });
        }

        const {
            phone,
            githubUrl,
            linkedinUrl,
            portfolioUrl,
            cgpa,
            tenthPercent,
            twelfthPercent,
            skills,
            projects,
            certifications,
            targetRoles
        } = req.body || {};

        let prof = await StudentProfile.findOne({ user: targetUserId });
        if (!prof) {
            prof = new StudentProfile({ user: targetUserId });
        }

        prof.personalInfo = {
            ...(prof.personalInfo?.toObject?.() || prof.personalInfo || {}),
            ...(phone !== undefined ? { phone: String(phone).trim() } : {}),
            ...(githubUrl !== undefined ? { githubUrl: String(githubUrl).trim() } : {}),
            ...(linkedinUrl !== undefined ? { linkedinUrl: String(linkedinUrl).trim() } : {}),
            ...(portfolioUrl !== undefined ? { portfolioUrl: String(portfolioUrl).trim() } : {})
        };

        prof.academicInfo = {
            ...(prof.academicInfo?.toObject?.() || prof.academicInfo || {}),
            ...(cgpa !== undefined && cgpa !== '' ? { cgpa: Number(cgpa) } : {}),
            ...(tenthPercent !== undefined && tenthPercent !== '' ? { tenthPercent: Number(tenthPercent) } : {}),
            ...(twelfthPercent !== undefined && twelfthPercent !== '' ? { twelfthPercent: Number(twelfthPercent) } : {})
        };

        if (Array.isArray(skills)) prof.skills = skills;
        if (Array.isArray(projects)) prof.projects = projects;
        if (Array.isArray(certifications)) prof.certifications = certifications;
        if (Array.isArray(targetRoles)) {
            prof.careerInterests = {
                ...(prof.careerInterests?.toObject?.() || prof.careerInterests || {}),
                targetRoles
            };
        }

        await prof.save();
        res.status(200).json({
            success: true,
            message: 'Student resume profile updated in MongoDB.',
            data: prof
        });
    } catch (error) {
        console.error('Error updating resume profile:', error);
        res.status(500).json({ success: false, error: 'Failed to update student resume' });
    }
};

/* =======================================================
   3. MOCK INTERVIEW MANAGEMENT
   ======================================================= */
exports.getMockInterviews = async (req, res) => {
    try {
        const { resolveTpoTenant, belongsToTenant, getScopedCollegeEntities } = getHelpers();
        const tenant = await resolveTpoTenant(req);

        const [allMocks, { students }] = await Promise.all([
            TpoMockInterview.find().sort({ createdAt: -1 }).lean(),
            getScopedCollegeEntities(req, tenant)
        ]);

        const scopedMocks = allMocks.filter((m) => belongsToTenant(m, tenant));
        const completed = scopedMocks.filter((m) => m.status === 'Completed');
        const scored = completed.filter((m) => typeof m.score === 'number');
        const avgScore = scored.length > 0
            ? Math.round(scored.reduce((s, m) => s + m.score, 0) / scored.length)
            : 0;

        res.status(200).json({
            success: true,
            data: scopedMocks,
            students: students.map((s) => ({
                _id: s._id,
                name: s.name,
                email: s.email,
                branch: s.branch || s.department || ''
            })),
            summary: {
                total: scopedMocks.length,
                scheduled: scopedMocks.filter((m) => m.status === 'Scheduled').length,
                completed: completed.length,
                avgScore
            },
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error fetching mock interviews:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch mock interviews' });
    }
};

exports.createMockInterview = async (req, res) => {
    try {
        const { resolveTpoTenant, stampTenantFields } = getHelpers();
        const tenant = await resolveTpoTenant(req);
        const {
            title, companyFocus, interviewerName, interviewerRole,
            student, studentName, studentEmail, branch,
            scheduledDate, scheduledTime, mode, meetingLinkOrVenue
        } = req.body || {};

        if (!title || !interviewerName || !scheduledDate) {
            return res.status(400).json({ success: false, error: 'Title, interviewer name, and date are required.' });
        }

        const created = await TpoMockInterview.create({
            title: String(title).trim(),
            companyFocus: String(companyFocus || 'Technical & HR').trim(),
            interviewerName: String(interviewerName).trim(),
            interviewerRole: String(interviewerRole || 'Panel Mentor').trim(),
            student: student || null,
            studentName: String(studentName || '').trim(),
            studentEmail: String(studentEmail || '').trim().toLowerCase(),
            branch: String(branch || '').trim(),
            scheduledDate: String(scheduledDate).trim(),
            scheduledTime: String(scheduledTime || '10:30 AM').trim(),
            mode: mode === 'In-Person' ? 'In-Person' : 'Online',
            meetingLinkOrVenue: String(meetingLinkOrVenue || '').trim(),
            ...stampTenantFields(tenant)
        });

        res.status(201).json({ success: true, message: 'Mock interview scheduled in MongoDB.', data: created });
    } catch (error) {
        console.error('Error creating mock interview:', error);
        res.status(500).json({ success: false, error: 'Failed to create mock interview' });
    }
};

exports.updateMockInterview = async (req, res) => {
    try {
        const { resolveTpoTenant, belongsToTenant } = getHelpers();
        const tenant = await resolveTpoTenant(req);
        const doc = await TpoMockInterview.findById(req.params.id);
        if (!doc || !belongsToTenant(doc, tenant)) {
            return res.status(404).json({ success: false, error: 'Mock interview session not found.' });
        }

        const { status, score, strengths, improvements, feedback, scheduledDate, scheduledTime } = req.body || {};
        if (status) doc.status = status;
        if (score !== undefined && score !== '') doc.score = Math.min(100, Math.max(0, Number(score)));
        if (strengths !== undefined) doc.strengths = String(strengths);
        if (improvements !== undefined) doc.improvements = String(improvements);
        if (feedback !== undefined) doc.feedback = String(feedback);
        if (scheduledDate) doc.scheduledDate = String(scheduledDate);
        if (scheduledTime) doc.scheduledTime = String(scheduledTime);

        await doc.save();
        res.status(200).json({ success: true, message: 'Mock interview updated.', data: doc });
    } catch (error) {
        console.error('Error updating mock interview:', error);
        res.status(500).json({ success: false, error: 'Failed to update mock interview' });
    }
};

exports.deleteMockInterview = async (req, res) => {
    try {
        const { resolveTpoTenant, belongsToTenant } = getHelpers();
        const tenant = await resolveTpoTenant(req);
        const doc = await TpoMockInterview.findById(req.params.id);
        if (!doc || !belongsToTenant(doc, tenant)) {
            return res.status(404).json({ success: false, error: 'Mock interview not found.' });
        }
        await doc.deleteOne();
        res.status(200).json({ success: true, message: 'Mock interview deleted.' });
    } catch (error) {
        console.error('Error deleting mock interview:', error);
        res.status(500).json({ success: false, error: 'Failed to delete mock interview' });
    }
};

/* =======================================================
   4. COMPANY CRM
   ======================================================= */
exports.getCompanyCrm = async (req, res) => {
    try {
        const { resolveTpoTenant, belongsToTenant, stampTenantFields, getScopedCollegeEntities } = getHelpers();
        const tenant = await resolveTpoTenant(req);
        const [allCrm, { companyProfiles }] = await Promise.all([
            TpoCompanyCrm.find().sort({ updatedAt: -1 }).lean(),
            getScopedCollegeEntities(req, tenant)
        ]);

        let scopedCrm = allCrm.filter((c) => belongsToTenant(c, tenant));
        const existingNames = new Set(scopedCrm.map((c) => String(c.companyName || '').trim().toLowerCase()));

        // Auto-sync verified registered companies into CRM if not yet listed
        for (const cp of companyProfiles) {
            const cname = String(cp.companyName || '').trim();
            if (!cname || existingNames.has(cname.toLowerCase())) continue;
            try {
                await TpoCompanyCrm.create({
                    companyName: cname,
                    hrName: cp.user?.name || '',
                    hrEmail: cp.contactEmail || cp.user?.email || '',
                    industry: cp.industryDomain || 'Corporate Partner',
                    stage: cp.isVerified ? 'Active Partner' : 'Contacted',
                    priority: 'Medium',
                    ...stampTenantFields(tenant)
                });
                existingNames.add(cname.toLowerCase());
            } catch {}
        }

        const refreshed = await TpoCompanyCrm.find().sort({ updatedAt: -1 }).lean();
        scopedCrm = refreshed.filter((c) => belongsToTenant(c, tenant));

        res.status(200).json({
            success: true,
            data: scopedCrm,
            summary: {
                total: scopedCrm.length,
                activePartners: scopedCrm.filter((c) => c.stage === 'Active Partner' || c.stage === 'Drive Scheduled').length,
                leads: scopedCrm.filter((c) => c.stage === 'Lead' || c.stage === 'Contacted').length,
                mouSigned: scopedCrm.filter((c) => c.stage === 'MOU Signed').length
            },
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error loading Company CRM:', error);
        res.status(500).json({ success: false, error: 'Failed to load Company CRM' });
    }
};

exports.createCompanyCrm = async (req, res) => {
    try {
        const { resolveTpoTenant, stampTenantFields } = getHelpers();
        const tenant = await resolveTpoTenant(req);
        const { companyName, hrName, hrEmail, hrPhone, industry, stage, priority, packageOffered, nextFollowUpDate, notes } = req.body || {};

        if (!companyName) {
            return res.status(400).json({ success: false, error: 'Company name is required.' });
        }

        const created = await TpoCompanyCrm.create({
            companyName: String(companyName).trim(),
            hrName: String(hrName || '').trim(),
            hrEmail: String(hrEmail || '').trim().toLowerCase(),
            hrPhone: String(hrPhone || '').trim(),
            industry: String(industry || 'IT / Software').trim(),
            stage: stage || 'Lead',
            priority: priority || 'Medium',
            packageOffered: String(packageOffered || '').trim(),
            nextFollowUpDate: String(nextFollowUpDate || '').trim(),
            notes: String(notes || '').trim(),
            ...stampTenantFields(tenant)
        });

        res.status(201).json({ success: true, message: `Added '${created.companyName}' to Company CRM.`, data: created });
    } catch (error) {
        console.error('Error creating CRM contact:', error);
        res.status(500).json({ success: false, error: 'Failed to create Company CRM record' });
    }
};

exports.updateCompanyCrm = async (req, res) => {
    try {
        const { resolveTpoTenant, belongsToTenant } = getHelpers();
        const tenant = await resolveTpoTenant(req);
        const doc = await TpoCompanyCrm.findById(req.params.id);
        if (!doc || !belongsToTenant(doc, tenant)) {
            return res.status(404).json({ success: false, error: 'CRM record not found.' });
        }

        const fields = ['companyName', 'hrName', 'hrEmail', 'hrPhone', 'industry', 'stage', 'priority', 'packageOffered', 'nextFollowUpDate', 'notes'];
        for (const f of fields) {
            if (req.body?.[f] !== undefined) doc[f] = String(req.body[f]).trim();
        }
        if (req.body?.newInteraction?.note) {
            doc.interactions.push({
                channel: req.body.newInteraction.channel || 'Email',
                note: String(req.body.newInteraction.note).trim(),
                loggedBy: req.user?.name || 'TPO Coordinator'
            });
        }

        await doc.save();
        res.status(200).json({ success: true, message: `Updated '${doc.companyName}'.`, data: doc });
    } catch (error) {
        console.error('Error updating CRM contact:', error);
        res.status(500).json({ success: false, error: 'Failed to update CRM contact' });
    }
};

exports.deleteCompanyCrm = async (req, res) => {
    try {
        const { resolveTpoTenant, belongsToTenant } = getHelpers();
        const tenant = await resolveTpoTenant(req);
        const doc = await TpoCompanyCrm.findById(req.params.id);
        if (!doc || !belongsToTenant(doc, tenant)) {
            return res.status(404).json({ success: false, error: 'CRM contact not found.' });
        }
        await doc.deleteOne();
        res.status(200).json({ success: true, message: 'CRM contact deleted.' });
    } catch (error) {
        console.error('Error deleting CRM contact:', error);
        res.status(500).json({ success: false, error: 'Failed to delete CRM contact' });
    }
};

/* =======================================================
   5. PLACEMENT STATISTICS & REPORTS
   ======================================================= */
exports.getPlacementStatsReport = async (req, res) => {
    try {
        const { resolveTpoTenant, getScopedCollegeEntities, parseSalaryInLpa, resolveBranchName } = getHelpers();
        const tenant = await resolveTpoTenant(req);
        const { students, profileByUserId, companyProfiles, opportunities, applications } = await getScopedCollegeEntities(req, tenant);

        const placedApps = applications.filter(
            (a) => a.status === 'Selected' || a.ppoStatus === 'PPO Accepted / Placed'
        );

        const placedStudentIds = new Set();
        const branchStatsMap = new Map();
        const companyStatsMap = new Map();
        const salaries = [];

        for (const s of students) {
            const prof = profileByUserId.get(s._id.toString());
            const b = resolveBranchName(s.branch || s.department || prof?.academicInfo?.department);
            if (!branchStatsMap.has(b)) {
                branchStatsMap.set(b, { branch: b, totalStudents: 0, eligibleStudents: 0, placedSet: new Set(), offers: 0, salaries: [] });
            }
            const entry = branchStatsMap.get(b);
            entry.totalStudents++;
            if (s.placementEligible !== false) entry.eligibleStudents++;
        }

        for (const app of placedApps) {
            const uid = app.student?.user?._id?.toString() || app.student?.user?.toString() || '';
            const branchName = resolveBranchName(app.student?.user?.branch || app.student?.user?.department || app.student?.academicInfo?.department);
            const compName = app.opportunity?.company?.companyName || 'Corporate Partner';
            const lpa = parseSalaryInLpa(app.ppoPackage || app.opportunity?.stipendOrSalary || '');

            if (uid) placedStudentIds.add(uid);
            if (lpa !== null) salaries.push(lpa);

            if (!branchStatsMap.has(branchName)) {
                branchStatsMap.set(branchName, { branch: branchName, totalStudents: 0, eligibleStudents: 0, placedSet: new Set(), offers: 0, salaries: [] });
            }
            const bEntry = branchStatsMap.get(branchName);
            bEntry.offers++;
            if (uid) bEntry.placedSet.add(uid);
            if (lpa !== null) bEntry.salaries.push(lpa);

            if (!companyStatsMap.has(compName)) {
                companyStatsMap.set(compName, { companyName: compName, offers: 0, salaries: [] });
            }
            const cEntry = companyStatsMap.get(compName);
            cEntry.offers++;
            if (lpa !== null) cEntry.salaries.push(lpa);
        }

        salaries.sort((a, b) => a - b);
        const highestLpa = salaries.length ? Number(salaries[salaries.length - 1].toFixed(2)) : 0;
        const avgLpa = salaries.length ? Number((salaries.reduce((s, n) => s + n, 0) / salaries.length).toFixed(2)) : 0;
        const medianLpa = salaries.length
            ? Number((salaries.length % 2 === 1
                ? salaries[Math.floor(salaries.length / 2)]
                : (salaries[salaries.length / 2 - 1] + salaries[salaries.length / 2]) / 2
            ).toFixed(2))
            : 0;

        const eligibleTotal = students.filter((s) => s.placementEligible !== false).length;
        const placementRate = eligibleTotal > 0 ? Number(((placedStudentIds.size / eligibleTotal) * 100).toFixed(1)) : 0;

        const branchBreakdown = Array.from(branchStatsMap.values()).map((b) => ({
            branch: b.branch,
            totalStudents: b.totalStudents,
            eligibleStudents: b.eligibleStudents,
            placedCount: b.placedSet.size,
            offers: b.offers,
            placementRate: b.eligibleStudents > 0 ? Number(((b.placedSet.size / b.eligibleStudents) * 100).toFixed(1)) : 0,
            avgLpa: b.salaries.length ? Number((b.salaries.reduce((s, n) => s + n, 0) / b.salaries.length).toFixed(2)) : 0,
            highestLpa: b.salaries.length ? Number(Math.max(...b.salaries).toFixed(2)) : 0
        }));

        const recruiterBreakdown = Array.from(companyStatsMap.values())
            .map((c) => ({
                companyName: c.companyName,
                offers: c.offers,
                avgLpa: c.salaries.length ? Number((c.salaries.reduce((s, n) => s + n, 0) / c.salaries.length).toFixed(2)) : 0
            }))
            .sort((a, b) => b.offers - a.offers);

        const funnel = {
            Applied: applications.filter((a) => a.status === 'Applied').length,
            Shortlisted: applications.filter((a) => a.status === 'Shortlisted').length,
            Interview: applications.filter((a) => a.status === 'Interview').length,
            Selected: placedApps.length,
            NotSelected: applications.filter((a) => a.status === 'Not Selected').length
        };

        res.status(200).json({
            success: true,
            data: {
                kpis: {
                    totalStudents: students.length,
                    eligibleStudents: eligibleTotal,
                    placedStudents: placedStudentIds.size,
                    totalOffers: placedApps.length,
                    placementRate,
                    activeDrives: opportunities.length,
                    partnerCompanies: companyProfiles.length,
                    highestLpa,
                    avgLpa,
                    medianLpa
                },
                branchBreakdown,
                recruiterBreakdown,
                funnel
            },
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error generating placement statistics:', error);
        res.status(500).json({ success: false, error: 'Failed to load placement statistics & reports' });
    }
};

/* =======================================================
   6. STUDENT FEEDBACK & SURVEY
   ======================================================= */
exports.getSurveys = async (req, res) => {
    try {
        const { resolveTpoTenant, belongsToTenant, getScopedCollegeEntities } = getHelpers();
        const tenant = await resolveTpoTenant(req);

        const [allSurveys, { students }] = await Promise.all([
            TpoSurvey.find().sort({ createdAt: -1 }).lean(),
            getScopedCollegeEntities(req, tenant)
        ]);

        const scopedSurveys = allSurveys.filter((s) => belongsToTenant(s, tenant));
        const allRatings = scopedSurveys.flatMap((s) => (s.responses || []).map((r) => r.rating)).filter(Boolean);
        const avgRating = allRatings.length > 0
            ? Number((allRatings.reduce((a, b) => a + b, 0) / allRatings.length).toFixed(2))
            : 0;

        res.status(200).json({
            success: true,
            data: scopedSurveys,
            students: students.map((s) => ({ _id: s._id, name: s.name, email: s.email })),
            summary: {
                totalSurveys: scopedSurveys.length,
                activeSurveys: scopedSurveys.filter((s) => s.status === 'Active').length,
                totalResponses: allRatings.length,
                avgRating
            },
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error loading surveys:', error);
        res.status(500).json({ success: false, error: 'Failed to load surveys' });
    }
};

exports.createSurvey = async (req, res) => {
    try {
        const { resolveTpoTenant, stampTenantFields } = getHelpers();
        const tenant = await resolveTpoTenant(req);
        const { title, category, targetAudience, description, questions } = req.body || {};

        if (!title) {
            return res.status(400).json({ success: false, error: 'Survey title is required.' });
        }

        const parsedQuestions = Array.isArray(questions)
            ? questions.filter(Boolean)
            : String(questions || '').split('\n').map((q) => q.trim()).filter(Boolean);

        const created = await TpoSurvey.create({
            title: String(title).trim(),
            category: category || 'Placement Drive',
            targetAudience: String(targetAudience || 'All Students').trim(),
            description: String(description || '').trim(),
            questions: parsedQuestions,
            ...stampTenantFields(tenant)
        });

        res.status(201).json({ success: true, message: 'Feedback survey published.', data: created });
    } catch (error) {
        console.error('Error creating survey:', error);
        res.status(500).json({ success: false, error: 'Failed to create survey' });
    }
};

exports.addSurveyResponse = async (req, res) => {
    try {
        const { resolveTpoTenant, belongsToTenant } = getHelpers();
        const tenant = await resolveTpoTenant(req);
        const survey = await TpoSurvey.findById(req.params.id);
        if (!survey || !belongsToTenant(survey, tenant)) {
            return res.status(404).json({ success: false, error: 'Survey not found.' });
        }

        const { studentName, studentEmail, rating, feedback } = req.body || {};
        if (!studentName || !feedback) {
            return res.status(400).json({ success: false, error: 'Student name and feedback comment are required.' });
        }

        survey.responses.push({
            studentName: String(studentName).trim(),
            studentEmail: String(studentEmail || '').trim().toLowerCase(),
            rating: Math.min(5, Math.max(1, Number(rating) || 5)),
            feedback: String(feedback).trim()
        });
        await survey.save();

        res.status(200).json({ success: true, message: 'Feedback response recorded.', data: survey });
    } catch (error) {
        console.error('Error recording survey response:', error);
        res.status(500).json({ success: false, error: 'Failed to record survey response' });
    }
};

exports.toggleSurveyStatus = async (req, res) => {
    try {
        const { resolveTpoTenant, belongsToTenant } = getHelpers();
        const tenant = await resolveTpoTenant(req);
        const survey = await TpoSurvey.findById(req.params.id);
        if (!survey || !belongsToTenant(survey, tenant)) {
            return res.status(404).json({ success: false, error: 'Survey not found.' });
        }

        survey.status = survey.status === 'Active' ? 'Closed' : 'Active';
        await survey.save();
        res.status(200).json({ success: true, message: `Survey marked ${survey.status}.`, data: survey });
    } catch (error) {
        console.error('Error toggling survey status:', error);
        res.status(500).json({ success: false, error: 'Failed to toggle survey status' });
    }
};

exports.deleteSurvey = async (req, res) => {
    try {
        const { resolveTpoTenant, belongsToTenant } = getHelpers();
        const tenant = await resolveTpoTenant(req);
        const survey = await TpoSurvey.findById(req.params.id);
        if (!survey || !belongsToTenant(survey, tenant)) {
            return res.status(404).json({ success: false, error: 'Survey not found.' });
        }
        await survey.deleteOne();
        res.status(200).json({ success: true, message: 'Survey deleted.' });
    } catch (error) {
        console.error('Error deleting survey:', error);
        res.status(500).json({ success: false, error: 'Failed to delete survey' });
    }
};

/* =======================================================
   7. INTERNSHIP-TO-PLACEMENT CONVERSION (PPO TRACKER)
   ======================================================= */
exports.getPpoConversions = async (req, res) => {
    try {
        const { resolveTpoTenant, getScopedCollegeEntities, resolveBranchName } = getHelpers();
        const tenant = await resolveTpoTenant(req);
        const { applications } = await getScopedCollegeEntities(req, tenant);

        const internshipApps = applications
            .filter((a) => a.opportunity?.type === 'Internship' || Boolean(a.ppoStatus))
            .map((a) => ({
                _id: a._id,
                studentName: a.student?.user?.name || 'Candidate',
                studentEmail: a.student?.user?.email || '',
                studentId: a.student?.user?.studentId || '—',
                branch: resolveBranchName(a.student?.user?.branch || a.student?.user?.department || a.student?.academicInfo?.department),
                companyName: a.opportunity?.company?.companyName || 'Corporate Partner',
                roleTitle: a.opportunity?.title || 'Internship',
                stipend: a.opportunity?.stipendOrSalary || '',
                applicationStatus: a.status,
                ppoStatus: a.ppoStatus || 'Internship Active',
                ppoPackage: a.ppoPackage || '',
                ppoRemarks: a.ppoRemarks || '',
                joiningDate: a.joiningDate || '',
                ppoUpdatedAt: a.ppoUpdatedAt || a.updatedAt
            }));

        const ppoOffered = internshipApps.filter((i) => i.ppoStatus === 'PPO Offered').length;
        const ppoAccepted = internshipApps.filter((i) => i.ppoStatus === 'PPO Accepted / Placed').length;
        const conversionRate = internshipApps.length > 0
            ? Number(((ppoAccepted / internshipApps.length) * 100).toFixed(1))
            : 0;

        res.status(200).json({
            success: true,
            data: internshipApps,
            summary: {
                totalInterns: internshipApps.length,
                ppoOffered,
                ppoAccepted,
                conversionRate
            },
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error loading PPO conversions:', error);
        res.status(500).json({ success: false, error: 'Failed to load internship conversion tracker' });
    }
};

exports.updatePpoConversion = async (req, res) => {
    try {
        const { resolveTpoTenant, getScopedCollegeEntities } = getHelpers();
        const tenant = await resolveTpoTenant(req);
        const { applications } = await getScopedCollegeEntities(req, tenant);

        const appId = String(req.params.applicationId || '');
        const allowed = applications.some((a) => a._id.toString() === appId);
        if (!allowed) {
            return res.status(403).json({ success: false, error: 'Application record is outside your institutional scope.' });
        }

        const { ppoStatus, ppoPackage, ppoRemarks, joiningDate } = req.body || {};
        const appDoc = await Application.findById(appId);
        if (!appDoc) {
            return res.status(404).json({ success: false, error: 'Application not found.' });
        }

        if (ppoStatus !== undefined) appDoc.ppoStatus = ppoStatus;
        if (ppoPackage !== undefined) appDoc.ppoPackage = String(ppoPackage).trim();
        if (ppoRemarks !== undefined) appDoc.ppoRemarks = String(ppoRemarks).trim();
        if (joiningDate !== undefined) appDoc.joiningDate = String(joiningDate).trim();
        appDoc.ppoUpdatedAt = new Date();

        if (ppoStatus === 'PPO Accepted / Placed') {
            appDoc.status = 'Selected';
            appDoc.currentStage = 'PPO Converted (Full-Time)';
            appDoc.offerVerified = true;
            appDoc.offerVerifiedAt = new Date();
            appDoc.offerVerifiedBy = req.user?.name || req.user?.email || 'TPO Coordinator';
        }

        await appDoc.save();
        res.status(200).json({
            success: true,
            message: `Updated conversion stage to '${appDoc.ppoStatus}'.`,
            data: appDoc
        });
    } catch (error) {
        console.error('Error updating PPO conversion:', error);
        res.status(500).json({ success: false, error: 'Failed to update internship conversion' });
    }
};

/* =======================================================
   8. TPO TASK & EVENT CALENDAR
   ======================================================= */
exports.getCalendarItems = async (req, res) => {
    try {
        const { resolveTpoTenant, belongsToTenant, getScopedCollegeEntities } = getHelpers();
        const tenant = await resolveTpoTenant(req);

        const [allTasks, allEvents, { opportunities }] = await Promise.all([
            TpoTaskEvent.find().sort({ eventDate: 1, createdAt: -1 }).lean(),
            Event.find().select('title type format eventDate location college institutionCode').sort({ eventDate: 1, createdAt: -1 }).limit(50).lean(),
            getScopedCollegeEntities(req, tenant)
        ]);

        const scopedTasks = allTasks.filter((t) => belongsToTenant(t, tenant));

        const driveSchedules = opportunities
            .filter((o) => o.scheduledDate)
            .map((o) => ({
                _id: `drive_${o._id}`,
                readonly: true,
                title: `${o.company?.companyName || 'Drive'}: ${o.title}`,
                itemType: 'Drive',
                eventDate: o.scheduledDate,
                eventTime: o.scheduledTime || '10:00 AM',
                venue: o.venue || o.location || 'Campus Placement Cell',
                priority: 'High',
                status: o.status === 'Closed' ? 'Completed' : 'In Progress'
            }));

        const campusEvents = allEvents
            .filter((ev) => belongsToTenant(ev, tenant))
            .map((ev) => {
                const rawDate = ev.eventDate || ev.date;
                return {
                    _id: `ev_${ev._id}`,
                    readonly: true,
                    title: ev.title,
                    itemType: ev.type || 'Pre-Placement Talk',
                    eventDate: rawDate ? String(rawDate).slice(0, 10) : '',
                    eventTime: ev.time || '11:00 AM',
                    venue: ev.location || ev.venue || ev.format || ev.mode || 'Auditorium',
                    priority: 'Medium',
                    status: 'Pending'
                };
            });

        res.status(200).json({
            success: true,
            tasks: scopedTasks,
            campusSchedules: [...driveSchedules, ...campusEvents],
            summary: {
                totalTasks: scopedTasks.length,
                pendingTasks: scopedTasks.filter((t) => t.status === 'Pending' || t.status === 'In Progress').length,
                completedTasks: scopedTasks.filter((t) => t.status === 'Completed').length,
                upcomingSchedules: driveSchedules.length + campusEvents.length
            },
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error loading calendar:', error);
        res.status(500).json({ success: false, error: 'Failed to load TPO task & event calendar' });
    }
};

exports.createCalendarItem = async (req, res) => {
    try {
        const { resolveTpoTenant, stampTenantFields } = getHelpers();
        const tenant = await resolveTpoTenant(req);
        const { title, itemType, eventDate, eventTime, venue, priority, assignedTo, description } = req.body || {};

        if (!title || !eventDate) {
            return res.status(400).json({ success: false, error: 'Title and event date are required.' });
        }

        const created = await TpoTaskEvent.create({
            title: String(title).trim(),
            itemType: itemType || 'Task',
            eventDate: String(eventDate).trim(),
            eventTime: String(eventTime || '10:00 AM').trim(),
            venue: String(venue || '').trim(),
            priority: priority || 'Medium',
            status: 'Pending',
            assignedTo: String(assignedTo || req.user?.name || 'Placement Cell').trim(),
            description: String(description || '').trim(),
            ...stampTenantFields(tenant)
        });

        res.status(201).json({ success: true, message: `'${created.title}' added to calendar.`, data: created });
    } catch (error) {
        console.error('Error creating calendar item:', error);
        res.status(500).json({ success: false, error: 'Failed to create calendar item' });
    }
};

exports.updateCalendarItem = async (req, res) => {
    try {
        const { resolveTpoTenant, belongsToTenant } = getHelpers();
        const tenant = await resolveTpoTenant(req);
        const doc = await TpoTaskEvent.findById(req.params.id);
        if (!doc || !belongsToTenant(doc, tenant)) {
            return res.status(404).json({ success: false, error: 'Calendar item not found.' });
        }

        const fields = ['title', 'itemType', 'eventDate', 'eventTime', 'venue', 'priority', 'status', 'assignedTo', 'description'];
        for (const f of fields) {
            if (req.body?.[f] !== undefined) doc[f] = String(req.body[f]).trim();
        }
        await doc.save();

        res.status(200).json({ success: true, message: 'Calendar item updated.', data: doc });
    } catch (error) {
        console.error('Error updating calendar item:', error);
        res.status(500).json({ success: false, error: 'Failed to update calendar item' });
    }
};

exports.deleteCalendarItem = async (req, res) => {
    try {
        const { resolveTpoTenant, belongsToTenant } = getHelpers();
        const tenant = await resolveTpoTenant(req);
        const doc = await TpoTaskEvent.findById(req.params.id);
        if (!doc || !belongsToTenant(doc, tenant)) {
            return res.status(404).json({ success: false, error: 'Calendar item not found.' });
        }
        await doc.deleteOne();
        res.status(200).json({ success: true, message: 'Calendar item deleted.' });
    } catch (error) {
        console.error('Error deleting calendar item:', error);
        res.status(500).json({ success: false, error: 'Failed to delete calendar item' });
    }
};

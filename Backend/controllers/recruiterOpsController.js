const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const CompanyProfile = require('../models/CompanyProfile');
const Opportunity = require('../models/Opportunity');
const Application = require('../models/Application');
const StudentDocument = require('../models/StudentDocument');
const Notification = require('../models/Notification');
const TpoCompanyCrm = require('../models/TpoCompanyCrm');
const TpoSurvey = require('../models/TpoSurvey');
const RecruiterEvaluation = require('../models/RecruiterEvaluation');
const RecruiterAssessment = require('../models/RecruiterAssessment');
const RecruiterTeamMember = require('../models/RecruiterTeamMember');
const RecruiterBudget = require('../models/RecruiterBudget');
const RecruiterIntegration = require('../models/RecruiterIntegration');
const RecruiterAuditLog = require('../models/RecruiterAuditLog');
const { applyAdminStudentVisibilityPolicy, normalizePolicyText } = require('../utils/studentVisibility');

const logRecruiterAudit = async (req, module, action, target = '', details = '') => {
    try {
        await RecruiterAuditLog.create({
            recruiter: req.user._id,
            actorEmail: req.user?.email || 'recruiter@careersync.com',
            module,
            action,
            target,
            details
        });
    } catch {}
};

const getRecruiterScope = async (req) => {
    let company = await CompanyProfile.findOne({ user: req.user._id }).lean();
    if (!company && req.user?.companyName) {
        company = await CompanyProfile.findOne({ companyName: req.user.companyName }).lean();
    }

    const oppQuery = company ? { $or: [{ company: company._id }] } : {};
    const [allOpps, allStudents, allProfiles, allApps] = await Promise.all([
        company ? Opportunity.find(oppQuery).sort({ createdAt: -1 }).lean() : Opportunity.find().sort({ createdAt: -1 }).limit(30).lean(),
        User.find({ role: 'student' })
            .select('name email studentId college branch department semester gender activeBacklogs placementEligible eligibilityStatus institutionCode verificationStatus')
            .sort({ createdAt: -1 })
            .lean(),
        StudentProfile.find().lean(),
        Application.find()
            .populate({ path: 'student', populate: { path: 'user', select: 'name email studentId branch department college gender activeBacklogs verificationStatus' } })
            .populate({ path: 'opportunity', populate: { path: 'company', select: 'companyName industryDomain' } })
            .sort({ updatedAt: -1 })
            .lean()
    ]);

    const profileByUserId = new Map();
    allProfiles.forEach((p) => { if (p.user) profileByUserId.set(String(p.user), p); });

    const viewerCollege = normalizePolicyText(req.user?.college || company?.college);
    const viewerCode = normalizePolicyText(req.user?.institutionCode || company?.institutionCode);

    const vis = applyAdminStudentVisibilityPolicy({
        viewerUser: req.user,
        students: allStudents,
        studentProfiles: allProfiles,
        applyDefaultFilterFn: (s) => {
            if (!viewerCollege && !viewerCode) return true;
            const prof = profileByUserId.get(String(s._id));
            const sCode = normalizePolicyText(s.institutionCode);
            const sCollege = normalizePolicyText(prof?.academicInfo?.college || s.college);
            if (viewerCode && sCode && viewerCode === sCode) return true;
            if (viewerCollege && sCollege && viewerCollege === sCollege) return true;
            return !sCode && !sCollege;
        }
    });

    const oppIds = new Set(allOpps.map((o) => String(o._id)));
    const scopedApps = allApps.filter((a) => {
        const oid = String(a.opportunity?._id || a.opportunity || '');
        const suid = String(a.student?.user?._id || a.student?.user || '');
        return oppIds.has(oid) || vis.allowedStudentUserIds.has(suid);
    });

    return {
        company,
        opportunities: allOpps,
        students: vis.students,
        studentProfiles: vis.studentProfiles,
        allowedStudentUserIds: vis.allowedStudentUserIds,
        profileByUserId,
        applications: scopedApps
    };
};

/* =======================================================
   A. RECRUITMENT OPERATIONS (Applicants, Pipeline, Selection, Offers, Onboarding)
   ======================================================= */
exports.getApplicantsWorkspace = async (req, res) => {
    try {
        const { opportunities, applications, students, profileByUserId } = await getRecruiterScope(req);

        const applicants = applications.map((a) => {
            const su = a.student?.user || {};
            const prof = a.student || profileByUserId.get(String(su._id || '')) || {};
            return {
                _id: a._id,
                studentUserId: su._id || null,
                name: su.name || 'Candidate',
                email: su.email || '',
                studentId: su.studentId || '—',
                branch: su.branch || su.department || prof?.academicInfo?.department || 'General',
                college: su.college || prof?.academicInfo?.college || '',
                cgpa: Number(prof?.academicInfo?.cgpa || 0),
                skills: (prof?.skills || []).map((s) => s.name),
                opportunityId: a.opportunity?._id || '',
                opportunityTitle: a.opportunity?.title || 'Opportunity',
                opportunityType: a.opportunity?.type || 'Placement',
                packageOffered: a.ppoPackage || a.opportunity?.stipendOrSalary || '',
                status: a.status,
                currentStage: a.currentStage || a.status,
                matchScore: a.matchScore || 78,
                interviewRound: a.interviewRound || 'Technical Interview',
                interviewDate: a.interviewDate || '',
                interviewTime: a.interviewTime || '',
                interviewVenue: a.interviewVenue || '',
                interviewPanel: a.interviewPanel || '',
                interviewAttendance: a.interviewAttendance || 'Scheduled',
                offerVerified: Boolean(a.offerVerified),
                offerLetterRef: a.offerLetterRef || '',
                joiningDate: a.joiningDate || '',
                onboardingStatus: a.onboardingStatus || (a.status === 'Selected' ? 'Offer Accepted' : 'Pending Docs'),
                onboardingNotes: a.onboardingNotes || '',
                updatedAt: a.updatedAt
            };
        });

        const visibleCandidates = students.map((s) => {
            const prof = profileByUserId.get(String(s._id));
            return {
                _id: s._id,
                profileId: prof?._id || null,
                name: s.name,
                email: s.email,
                branch: s.branch || s.department || prof?.academicInfo?.department || 'General',
                college: s.college || prof?.academicInfo?.college || '',
                cgpa: Number(prof?.academicInfo?.cgpa || 0),
                activeBacklogs: Number(s.activeBacklogs || 0),
                skills: (prof?.skills || []).map((sk) => sk.name),
                placementEligible: s.placementEligible !== false
            };
        });

        res.status(200).json({
            success: true,
            applicants,
            opportunities,
            candidates: visibleCandidates,
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error loading applicants workspace:', error);
        res.status(500).json({ success: false, error: 'Failed to load recruiter operations workspace' });
    }
};

exports.updateApplicantLifecycle = async (req, res) => {
    try {
        const appDoc = await Application.findById(req.params.id).populate('opportunity', 'title').populate({ path: 'student', populate: { path: 'user', select: 'name email' } });
        if (!appDoc) return res.status(404).json({ success: false, error: 'Application not found.' });

        const {
            status, currentStage, interviewRound, interviewDate, interviewTime,
            interviewVenue, interviewPanel, offerLetterRef, joiningDate,
            offerVerified, onboardingStatus, onboardingNotes
        } = req.body || {};

        if (status) appDoc.status = status;
        if (currentStage !== undefined) appDoc.currentStage = String(currentStage).trim();
        if (interviewRound !== undefined) appDoc.interviewRound = String(interviewRound).trim();
        if (interviewDate !== undefined) appDoc.interviewDate = String(interviewDate).trim();
        if (interviewTime !== undefined) appDoc.interviewTime = String(interviewTime).trim();
        if (interviewVenue !== undefined) appDoc.interviewVenue = String(interviewVenue).trim();
        if (interviewPanel !== undefined) appDoc.interviewPanel = String(interviewPanel).trim();
        if (offerLetterRef !== undefined) appDoc.offerLetterRef = String(offerLetterRef).trim();
        if (joiningDate !== undefined) appDoc.joiningDate = String(joiningDate).trim();
        if (typeof offerVerified === 'boolean') {
            appDoc.offerVerified = offerVerified;
            if (offerVerified) {
                appDoc.offerVerifiedAt = new Date();
                appDoc.offerVerifiedBy = req.user?.email || 'Recruiter';
            }
        }
        if (onboardingStatus !== undefined) appDoc.onboardingStatus = onboardingStatus;
        if (onboardingNotes !== undefined) appDoc.onboardingNotes = String(onboardingNotes).trim();

        await appDoc.save();
        const candName = appDoc.student?.user?.name || 'Candidate';
        await logRecruiterAudit(req, 'Hiring Operations', 'UPDATED_APPLICATION', candName, `Stage -> ${appDoc.status} / ${appDoc.currentStage} (${appDoc.opportunity?.title || ''}).`);

        res.status(200).json({ success: true, message: `Updated ${candName} (${appDoc.status}).`, data: appDoc });
    } catch (error) {
        console.error('Error updating applicant lifecycle:', error);
        res.status(500).json({ success: false, error: 'Failed to update applicant record' });
    }
};

exports.smartShortlistCandidates = async (req, res) => {
    try {
        const { opportunityId, studentIds = [], minCgpa = 0 } = req.body || {};
        const { opportunities, allowedStudentUserIds, profileByUserId } = await getRecruiterScope(req);

        const targetOpp = opportunities.find((o) => String(o._id) === String(opportunityId)) || opportunities[0];
        if (!targetOpp) return res.status(404).json({ success: false, error: 'Post at least one opportunity before shortlisting.' });

        let shortlisted = 0;
        for (const sid of studentIds) {
            if (!allowedStudentUserIds.has(String(sid))) continue;
            let prof = profileByUserId.get(String(sid));
            if (!prof) prof = await StudentProfile.create({ user: sid });
            if (Number(minCgpa) > 0 && Number(prof.academicInfo?.cgpa || 0) < Number(minCgpa)) continue;

            await Application.findOneAndUpdate(
                { student: prof._id, opportunity: targetOpp._id },
                { $set: { status: 'Shortlisted', currentStage: 'Smart Shortlisted' } },
                { upsert: true, new: true }
            );
            shortlisted++;
        }

        await logRecruiterAudit(req, 'Smart Shortlisting', 'BULK_SHORTLIST', targetOpp.title, `Shortlisted ${shortlisted} candidates.`);
        res.status(200).json({ success: true, message: `Smart-shortlisted ${shortlisted} candidates for '${targetOpp.title}'.`, shortlisted });
    } catch (error) {
        console.error('Error smart shortlisting:', error);
        res.status(500).json({ success: false, error: 'Failed to run smart shortlisting' });
    }
};

/* =======================================================
   ASSESSMENT CENTER & INTERVIEW EVALUATION
   ======================================================= */
exports.getAssessments = async (req, res) => {
    try {
        const docs = await RecruiterAssessment.find({ recruiter: req.user._id }).sort({ createdAt: -1 }).lean();
        res.status(200).json({ success: true, data: docs, serverTime: new Date().toISOString() });
    } catch {
        res.status(500).json({ success: false, error: 'Failed to load assessment center' });
    }
};

exports.createAssessment = async (req, res) => {
    try {
        const { title, category, durationMinutes, passingScore, scheduledDate } = req.body || {};
        if (!title) return res.status(400).json({ success: false, error: 'Assessment title is required.' });
        const created = await RecruiterAssessment.create({
            recruiter: req.user._id,
            title: String(title).trim(),
            category: category || 'Coding',
            durationMinutes: Number(durationMinutes || 60),
            passingScore: Number(passingScore || 65),
            scheduledDate: String(scheduledDate || '').trim()
        });
        await logRecruiterAudit(req, 'Assessment Center', 'CREATED_ASSESSMENT', created.title, `Category: ${created.category}`);
        res.status(201).json({ success: true, message: `Assessment '${created.title}' published.`, data: created });
    } catch {
        res.status(500).json({ success: false, error: 'Failed to create assessment' });
    }
};

exports.addAssessmentResult = async (req, res) => {
    try {
        const doc = await RecruiterAssessment.findOne({ _id: req.params.id, recruiter: req.user._id });
        if (!doc) return res.status(404).json({ success: false, error: 'Assessment not found.' });
        const { candidateName, candidateEmail, score } = req.body || {};
        if (!candidateName || score === undefined) return res.status(400).json({ success: false, error: 'Candidate and score required.' });
        const numScore = Math.min(100, Math.max(0, Number(score)));
        doc.results.push({ candidateName: String(candidateName).trim(), candidateEmail: String(candidateEmail || '').trim(), score: numScore, passed: numScore >= doc.passingScore });
        await doc.save();
        res.status(200).json({ success: true, message: 'Candidate assessment score saved.', data: doc });
    } catch {
        res.status(500).json({ success: false, error: 'Failed to record score' });
    }
};

exports.deleteAssessment = async (req, res) => {
    try {
        await RecruiterAssessment.findOneAndDelete({ _id: req.params.id, recruiter: req.user._id });
        res.status(200).json({ success: true, message: 'Assessment removed.' });
    } catch {
        res.status(500).json({ success: false, error: 'Delete failed' });
    }
};

exports.getEvaluations = async (req, res) => {
    try {
        const [evals, { candidates }] = await Promise.all([
            RecruiterEvaluation.find({ recruiter: req.user._id }).sort({ createdAt: -1 }).lean(),
            getRecruiterScope(req).then((s) => ({ candidates: s.students.map((u) => ({ _id: u._id, name: u.name, email: u.email })) }))
        ]);
        res.status(200).json({ success: true, data: evals, candidates, serverTime: new Date().toISOString() });
    } catch {
        res.status(500).json({ success: false, error: 'Failed to load interview evaluations' });
    }
};

exports.createEvaluation = async (req, res) => {
    try {
        const { candidateName, candidateEmail, opportunityTitle, roundName, technicalScore, problemSolvingScore, communicationScore, recommendation, strengths, notes } = req.body || {};
        if (!candidateName) return res.status(400).json({ success: false, error: 'Candidate name is required.' });
        const t = Number(technicalScore || 8);
        const p = Number(problemSolvingScore || 8);
        const c = Number(communicationScore || 8);
        const overallScore = Math.round(((t + p + c) / 30) * 100);
        const created = await RecruiterEvaluation.create({
            recruiter: req.user._id,
            candidateName: String(candidateName).trim(),
            candidateEmail: String(candidateEmail || '').trim(),
            opportunityTitle: String(opportunityTitle || 'Campus Role').trim(),
            roundName: String(roundName || 'Technical Round').trim(),
            technicalScore: t,
            problemSolvingScore: p,
            communicationScore: c,
            overallScore,
            recommendation: recommendation || 'Hire',
            strengths: String(strengths || '').trim(),
            notes: String(notes || '').trim()
        });
        await logRecruiterAudit(req, 'Interview Evaluation', 'SUBMITTED_SCORECARD', created.candidateName, `Score ${overallScore}% • ${created.recommendation}`);
        res.status(201).json({ success: true, message: `Evaluation scorecard saved (${overallScore}%).`, data: created });
    } catch {
        res.status(500).json({ success: false, error: 'Failed to save scorecard' });
    }
};

exports.deleteEvaluation = async (req, res) => {
    try {
        await RecruiterEvaluation.findOneAndDelete({ _id: req.params.id, recruiter: req.user._id });
        res.status(200).json({ success: true, message: 'Evaluation deleted.' });
    } catch {
        res.status(500).json({ success: false, error: 'Delete failed' });
    }
};

/* =======================================================
   B. AI-POWERED RECRUITMENT INTELLIGENCE
   ======================================================= */
exports.getAiIntelligence = async (req, res) => {
    try {
        const { students, profileByUserId, opportunities, applications } = await getRecruiterScope(req);
        const oppId = req.query.opportunityId;
        const targetOpp = (oppId && opportunities.find((o) => String(o._id) === String(oppId))) || opportunities[0] || null;
        const targetSkills = (targetOpp?.requiredSkills || []).map((s) => String(s.name || '').trim()).filter(Boolean);
        const fallbackSkills = targetSkills.length > 0 ? targetSkills : ['JavaScript', 'React.js', 'Python', 'SQL', 'Node.js'];

        const analyzedCandidates = students.map((s) => {
            const prof = profileByUserId.get(String(s._id));
            const skills = (prof?.skills || []).map((sk) => sk.name).filter(Boolean);
            const skillSet = new Set(skills.map((x) => x.toLowerCase()));
            const matched = fallbackSkills.filter((reqSk) => skillSet.has(reqSk.toLowerCase()));
            const missing = fallbackSkills.filter((reqSk) => !skillSet.has(reqSk.toLowerCase()));
            const cgpa = Number(prof?.academicInfo?.cgpa || 0);
            const projectsCount = (prof?.projects || []).length;
            const certsCount = (prof?.certifications || []).length;

            const skillScore = Math.round((matched.length / fallbackSkills.length) * 60);
            const cgpaScore = cgpa >= 8 ? 25 : cgpa >= 7 ? 18 : cgpa >= 6 ? 10 : 5;
            const expScore = Math.min(15, projectsCount * 5 + certsCount * 3);
            const aiMatchScore = Math.min(99, skillScore + cgpaScore + expScore);

            return {
                _id: s._id,
                name: s.name,
                email: s.email,
                branch: s.branch || s.department || prof?.academicInfo?.department || 'General',
                college: s.college || prof?.academicInfo?.college || '',
                cgpa,
                skills,
                projects: prof?.projects || [],
                certifications: prof?.certifications || [],
                matchedSkills: matched,
                missingSkills: missing,
                aiMatchScore,
                recommendationTier: aiMatchScore >= 80 ? 'Top AI Pick' : aiMatchScore >= 60 ? 'Strong Fit' : 'Upskilling Needed'
            };
        }).sort((a, b) => b.aiMatchScore - a.aiMatchScore);

        // Skill Gap Intelligence aggregation across cohort
        const gapCounts = new Map();
        for (const c of analyzedCandidates) {
            for (const m of c.missingSkills) {
                gapCounts.set(m, (gapCounts.get(m) || 0) + 1);
            }
        }
        const cohortSkillGaps = Array.from(gapCounts.entries())
            .map(([skill, missingBy]) => ({
                skill,
                missingBy,
                coveragePercent: analyzedCandidates.length > 0
                    ? Math.round(((analyzedCandidates.length - missingBy) / analyzedCandidates.length) * 100)
                    : 100
            }))
            .sort((a, b) => b.missingBy - a.missingBy);

        // Predictive Hiring Analytics from live applications funnel
        const totalApps = applications.length;
        const shortlisted = applications.filter((a) => ['Shortlisted', 'Interview', 'Selected'].includes(a.status)).length;
        const selected = applications.filter((a) => a.status === 'Selected').length;
        const shortlistToOfferRate = shortlisted > 0 ? Math.round((selected / shortlisted) * 100) : 28;
        const projectedHires = Math.max(selected, Math.round((shortlisted * shortlistToOfferRate) / 100) + Math.round(totalApps * 0.12));

        // AI Interview Assistant role-tailored questions
        const questionPrompts = fallbackSkills.slice(0, 5).map((sk, idx) => ({
            id: `q_${idx}`,
            skill: sk,
            difficulty: idx % 2 === 0 ? 'Intermediate' : 'Advanced',
            question: `Design & explain a production scenario where you used ${sk} to optimize performance or solve a complex bottleneck.`,
            rubric: `Evaluate architectural trade-offs, edge-case handling, and practical depth in ${sk}.`
        }));

        res.status(200).json({
            success: true,
            opportunities,
            targetRoleTitle: targetOpp?.title || 'Campus Full-Stack & Data Track',
            requiredSkills: fallbackSkills,
            candidates: analyzedCandidates,
            topRecommendations: analyzedCandidates.slice(0, 8),
            cohortSkillGaps,
            predictive: {
                totalApplicants: totalApps,
                shortlistedCount: shortlisted,
                selectedCount: selected,
                shortlistToOfferRate,
                projectedHires,
                avgAiFit: analyzedCandidates.length > 0
                    ? Math.round(analyzedCandidates.reduce((s, c) => s + c.aiMatchScore, 0) / analyzedCandidates.length)
                    : 0
            },
            interviewAssistantQuestions: questionPrompts,
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error computing AI intelligence:', error);
        res.status(500).json({ success: false, error: 'Failed to generate AI recruitment intelligence' });
    }
};

/* =======================================================
   C. COMPANY, CRM, TEAM, CALENDAR, COMMUNICATION, FEEDBACK, HISTORY
   ======================================================= */
exports.getCampusCrm = async (req, res) => {
    try {
        const crm = await TpoCompanyCrm.find().sort({ updatedAt: -1 }).lean();
        res.status(200).json({ success: true, data: crm, serverTime: new Date().toISOString() });
    } catch {
        res.status(500).json({ success: false, error: 'Failed to load Campus CRM' });
    }
};

exports.createCampusCrmEntry = async (req, res) => {
    try {
        const { college, hrName, hrEmail, stage, packageOffered, notes } = req.body || {};
        if (!college) return res.status(400).json({ success: false, error: 'Campus / College name is required.' });
        const created = await TpoCompanyCrm.create({
            companyName: req.user?.companyName || 'Corporate Recruiter',
            college: String(college).trim(),
            hrName: String(hrName || req.user?.name || '').trim(),
            hrEmail: String(hrEmail || req.user?.email || '').trim(),
            stage: stage || 'Contacted',
            packageOffered: String(packageOffered || '').trim(),
            notes: String(notes || '').trim(),
            createdBy: req.user._id
        });
        await logRecruiterAudit(req, 'Campus Relationship CRM', 'ADDED_CAMPUS_PARTNER', created.college, `Stage: ${created.stage}`);
        res.status(201).json({ success: true, message: `Added '${created.college}' to Campus CRM.`, data: created });
    } catch {
        res.status(500).json({ success: false, error: 'Failed to add campus CRM entry' });
    }
};

exports.getTeamMembers = async (req, res) => {
    try {
        const list = await RecruiterTeamMember.find({ recruiter: req.user._id }).sort({ createdAt: -1 }).lean();
        res.status(200).json({ success: true, data: list, serverTime: new Date().toISOString() });
    } catch {
        res.status(500).json({ success: false, error: 'Failed to load recruitment team' });
    }
};

exports.addTeamMember = async (req, res) => {
    try {
        const { name, email, roleTitle, permissions } = req.body || {};
        if (!name || !email) return res.status(400).json({ success: false, error: 'Name and email are required.' });
        const created = await RecruiterTeamMember.create({
            recruiter: req.user._id,
            name: String(name).trim(),
            email: String(email).trim().toLowerCase(),
            roleTitle: roleTitle || 'Technical Panelist',
            permissions: permissions || { canShortlist: true, canInterview: true, canMakeOffer: false, canViewBudget: false }
        });
        await logRecruiterAudit(req, 'Recruitment Team Management', 'ADDED_TEAM_MEMBER', created.email, created.roleTitle);
        res.status(201).json({ success: true, message: `Added ${created.name} to recruitment team.`, data: created });
    } catch {
        res.status(500).json({ success: false, error: 'Failed to add team member' });
    }
};

exports.updateTeamMember = async (req, res) => {
    try {
        const doc = await RecruiterTeamMember.findOne({ _id: req.params.id, recruiter: req.user._id });
        if (!doc) return res.status(404).json({ success: false, error: 'Team member not found.' });
        if (req.body?.permissions) doc.permissions = { ...doc.permissions.toObject(), ...req.body.permissions };
        if (typeof req.body?.isActive === 'boolean') doc.isActive = req.body.isActive;
        await doc.save();
        res.status(200).json({ success: true, message: 'Team member permissions updated.', data: doc });
    } catch {
        res.status(500).json({ success: false, error: 'Failed to update team member' });
    }
};

exports.deleteTeamMember = async (req, res) => {
    try {
        await RecruiterTeamMember.findOneAndDelete({ _id: req.params.id, recruiter: req.user._id });
        res.status(200).json({ success: true, message: 'Team member removed.' });
    } catch {
        res.status(500).json({ success: false, error: 'Delete failed' });
    }
};

exports.getRecruitmentCalendar = async (req, res) => {
    try {
        const { opportunities, applications } = await getRecruiterScope(req);
        const interviews = applications
            .filter((a) => a.interviewDate)
            .map((a) => ({
                _id: `int_${a._id}`,
                kind: 'Interview',
                title: `${a.student?.user?.name || 'Candidate'} — ${a.interviewRound || 'Interview'}`,
                date: a.interviewDate,
                time: a.interviewTime || '10:00 AM',
                venue: a.interviewVenue || 'Online',
                status: a.status
            }));
        const drives = opportunities.map((o) => ({
            _id: `opp_${o._id}`,
            kind: o.type,
            title: o.title,
            date: o.scheduledDate || new Date(o.createdAt).toISOString().slice(0, 10),
            time: o.scheduledTime || '09:30 AM',
            venue: o.location || o.workMode,
            status: o.status
        }));
        res.status(200).json({ success: true, events: [...interviews, ...drives], serverTime: new Date().toISOString() });
    } catch {
        res.status(500).json({ success: false, error: 'Failed to load recruitment calendar' });
    }
};

exports.getCommunications = async (req, res) => {
    try {
        const userId = req.user?._id;
        const messages = await Notification.find({
            isActive: true,
            $or: [
                ...(userId ? [{ createdBy: userId }] : []),
                { visibleTo: { $in: ['recruiter', 'all'] } }
            ]
        }).sort({ createdAt: -1 }).limit(40).lean();
        res.status(200).json({ success: true, data: messages, serverTime: new Date().toISOString() });
    } catch {
        res.status(500).json({ success: false, error: 'Failed to load communication center' });
    }
};

exports.sendCommunication = async (req, res) => {
    try {
        const { title, description, audience = 'tpo', priority = 'normal' } = req.body || {};
        if (!title || !description) return res.status(400).json({ success: false, error: 'Subject and message body are required.' });
        const rawPri = String(priority || 'normal').toLowerCase();
        const normalizedPriority = rawPri === 'medium' ? 'normal' : (['high', 'normal', 'low'].includes(rawPri) ? rawPri : 'normal');
        const visibleTo = audience === 'all' ? ['tpo', 'student', 'faculty', 'recruiter'] : [String(audience).toLowerCase()];
        const created = await Notification.create({
            title: String(title).trim(),
            description: String(description).trim(),
            visibleTo,
            priority: normalizedPriority,
            category: 'drives',
            regardingLabel: 'Recruiter Communication',
            targetAudienceLabel: String(audience).toUpperCase(),
            sender: req.user?.name || req.user?.companyName || 'Corporate Recruiter',
            senderRole: 'Recruiter Dispatch',
            createdBy: req.user?._id
        });
        await logRecruiterAudit(req, 'Communication Center', 'SENT_MESSAGE', audience, title);
        res.status(201).json({ success: true, message: 'Message dispatched successfully.', data: created });
    } catch {
        res.status(500).json({ success: false, error: 'Failed to send communication' });
    }
};

exports.getHiringFeedback = async (req, res) => {
    try {
        const surveys = await TpoSurvey.find().sort({ createdAt: -1 }).limit(20).lean();
        res.status(200).json({ success: true, data: surveys, serverTime: new Date().toISOString() });
    } catch {
        res.status(500).json({ success: false, error: 'Failed to load hiring feedback' });
    }
};

exports.submitHiringFeedback = async (req, res) => {
    try {
        const { title, rating = 5, feedback } = req.body || {};
        if (!title || !feedback) return res.status(400).json({ success: false, error: 'Survey title and feedback are required.' });
        const created = await TpoSurvey.create({
            title: String(title).trim(),
            category: 'Placement Drive',
            targetAudience: 'Campus Hiring Team',
            responses: [{
                student: req.user._id,
                studentName: req.user?.companyName || req.user?.name || 'Recruiter',
                studentEmail: req.user?.email || '',
                rating: Number(rating),
                feedback: String(feedback).trim()
            }],
            createdBy: req.user._id
        });
        res.status(201).json({ success: true, message: 'Hiring feedback logged.', data: created });
    } catch {
        res.status(500).json({ success: false, error: 'Failed to submit hiring feedback' });
    }
};

/* =======================================================
   D. ENTERPRISE ANALYTICS, D&I, BUDGET, DOC VERIFICATION, AUDIT, INTEGRATIONS
   ======================================================= */
exports.getEnterpriseAnalytics = async (req, res) => {
    try {
        const { opportunities, applications, students } = await getRecruiterScope(req);
        const totalApps = applications.length;
        const selectedApps = applications.filter((a) => a.status === 'Selected');
        const branchCounts = new Map();
        const genderCounts = new Map();

        for (const s of students) {
            const b = s.branch || s.department || 'General';
            branchCounts.set(b, (branchCounts.get(b) || 0) + 1);
            const g = s.gender || 'Unspecified';
            genderCounts.set(g, (genderCounts.get(g) || 0) + 1);
        }

        res.status(200).json({
            success: true,
            kpis: {
                totalDrives: opportunities.length,
                totalApplicants: totalApps,
                shortlisted: applications.filter((a) => a.status === 'Shortlisted').length,
                interviewing: applications.filter((a) => a.status === 'Interview').length,
                offersExtended: selectedApps.length,
                conversionRate: totalApps > 0 ? Number(((selectedApps.length / totalApps) * 100).toFixed(1)) : 0
            },
            diversity: {
                byGender: Array.from(genderCounts.entries()).map(([label, count]) => ({ label, count })),
                byBranch: Array.from(branchCounts.entries()).map(([label, count]) => ({ label, count }))
            },
            historyDrives: opportunities.map((o) => ({
                _id: o._id,
                title: o.title,
                type: o.type,
                status: o.status,
                package: o.stipendOrSalary || '',
                applicants: applications.filter((a) => String(a.opportunity?._id || a.opportunity) === String(o._id)).length,
                selected: selectedApps.filter((a) => String(a.opportunity?._id || a.opportunity) === String(o._id)).length,
                createdAt: o.createdAt
            })),
            serverTime: new Date().toISOString()
        });
    } catch {
        res.status(500).json({ success: false, error: 'Failed to load enterprise analytics' });
    }
};

exports.getBudgets = async (req, res) => {
    try {
        const items = await RecruiterBudget.find({ recruiter: req.user._id }).sort({ createdAt: -1 }).lean();
        const allocated = items.reduce((s, b) => s + (b.allocatedAmount || 0), 0);
        const spent = items.reduce((s, b) => s + (b.spentAmount || 0), 0);
        res.status(200).json({ success: true, data: items, summary: { allocated, spent, remaining: allocated - spent }, serverTime: new Date().toISOString() });
    } catch {
        res.status(500).json({ success: false, error: 'Failed to load budgets' });
    }
};

exports.createBudget = async (req, res) => {
    try {
        const { title, category, collegeName, allocatedAmount, spentAmount, driveDate, notes } = req.body || {};
        if (!title) return res.status(400).json({ success: false, error: 'Budget title is required.' });
        const created = await RecruiterBudget.create({
            recruiter: req.user._id,
            title: String(title).trim(),
            category: category || 'Campus Travel',
            collegeName: String(collegeName || '').trim(),
            allocatedAmount: Number(allocatedAmount || 0),
            spentAmount: Number(spentAmount || 0),
            driveDate: String(driveDate || '').trim(),
            notes: String(notes || '').trim()
        });
        await logRecruiterAudit(req, 'Recruitment Budget Tracker', 'ADDED_BUDGET', created.title, `Allocated ₹${created.allocatedAmount}`);
        res.status(201).json({ success: true, message: 'Budget entry saved.', data: created });
    } catch {
        res.status(500).json({ success: false, error: 'Failed to save budget entry' });
    }
};

exports.deleteBudget = async (req, res) => {
    try {
        await RecruiterBudget.findOneAndDelete({ _id: req.params.id, recruiter: req.user._id });
        res.status(200).json({ success: true, message: 'Budget entry deleted.' });
    } catch {
        res.status(500).json({ success: false, error: 'Delete failed' });
    }
};

exports.getCandidateDocuments = async (req, res) => {
    try {
        const { allowedStudentUserIds } = await getRecruiterScope(req);
        const docs = await StudentDocument.find({ student: { $in: Array.from(allowedStudentUserIds) } })
            .populate('student', 'name email studentId')
            .sort({ createdAt: -1 })
            .lean();
        res.status(200).json({ success: true, data: docs, serverTime: new Date().toISOString() });
    } catch {
        res.status(500).json({ success: false, error: 'Failed to load candidate documents' });
    }
};

exports.verifyCandidateDocument = async (req, res) => {
    try {
        const doc = await StudentDocument.findById(req.params.id).populate('student', 'name');
        if (!doc) return res.status(404).json({ success: false, error: 'Document not found.' });
        doc.isVerified = !doc.isVerified;
        await doc.save();
        await logRecruiterAudit(req, 'Document Verification Center', doc.isVerified ? 'VERIFIED_DOC' : 'UNVERIFIED_DOC', doc.title, `Student: ${doc.student?.name || ''}`);
        res.status(200).json({ success: true, message: `'${doc.title}' marked ${doc.isVerified ? 'Verified' : 'Pending'}.`, data: doc });
    } catch {
        res.status(500).json({ success: false, error: 'Failed to verify document' });
    }
};

exports.getAuditTrail = async (req, res) => {
    try {
        const logs = await RecruiterAuditLog.find({ recruiter: req.user._id }).sort({ createdAt: -1 }).limit(100).lean();
        res.status(200).json({ success: true, data: logs, serverTime: new Date().toISOString() });
    } catch {
        res.status(500).json({ success: false, error: 'Failed to load audit trail' });
    }
};

exports.getIntegrations = async (req, res) => {
    try {
        let items = await RecruiterIntegration.find({ recruiter: req.user._id }).sort({ createdAt: -1 }).lean();
        if (items.length === 0) {
            await RecruiterIntegration.insertMany([
                { recruiter: req.user._id, providerName: 'Workday HCM Sync', category: 'HRMS', endpointUrl: 'https://api.workday.example/sync', status: 'Connected' },
                { recruiter: req.user._id, providerName: 'HackerRank Assessment Webhook', category: 'Assessment Platform', endpointUrl: 'https://www.hackerrank.com/api/webhook', status: 'Connected' },
                { recruiter: req.user._id, providerName: 'Greenhouse ATS Connector', category: 'ATS', endpointUrl: 'https://harvest.greenhouse.io/v1', status: 'Disconnected' }
            ]);
            items = await RecruiterIntegration.find({ recruiter: req.user._id }).sort({ createdAt: -1 }).lean();
        }
        res.status(200).json({ success: true, data: items, serverTime: new Date().toISOString() });
    } catch {
        res.status(500).json({ success: false, error: 'Failed to load API integrations' });
    }
};

exports.createIntegration = async (req, res) => {
    try {
        const { providerName, category, endpointUrl, apiKeyMasked } = req.body || {};
        if (!providerName) return res.status(400).json({ success: false, error: 'Provider name is required.' });
        const created = await RecruiterIntegration.create({
            recruiter: req.user._id,
            providerName: String(providerName).trim(),
            category: category || 'ATS',
            endpointUrl: String(endpointUrl || '').trim(),
            apiKeyMasked: String(apiKeyMasked || 'sk_live_••••••••').trim(),
            status: 'Connected'
        });
        await logRecruiterAudit(req, 'Integration & API Center', 'ADDED_INTEGRATION', created.providerName, created.category);
        res.status(201).json({ success: true, message: `Integration '${created.providerName}' added.`, data: created });
    } catch {
        res.status(500).json({ success: false, error: 'Failed to create integration' });
    }
};

exports.toggleIntegration = async (req, res) => {
    try {
        const doc = await RecruiterIntegration.findOne({ _id: req.params.id, recruiter: req.user._id });
        if (!doc) return res.status(404).json({ success: false, error: 'Integration not found.' });
        doc.status = doc.status === 'Connected' ? 'Disconnected' : 'Connected';
        doc.lastSyncedAt = new Date();
        await doc.save();
        await logRecruiterAudit(req, 'Integration & API Center', `INTEGRATION_${doc.status.toUpperCase()}`, doc.providerName, doc.category);
        res.status(200).json({ success: true, message: `${doc.providerName} is now ${doc.status}.`, data: doc });
    } catch {
        res.status(500).json({ success: false, error: 'Failed to toggle integration' });
    }
};

exports.deleteIntegration = async (req, res) => {
    try {
        await RecruiterIntegration.findOneAndDelete({ _id: req.params.id, recruiter: req.user._id });
        res.status(200).json({ success: true, message: 'Integration removed.' });
    } catch {
        res.status(500).json({ success: false, error: 'Delete failed' });
    }
};

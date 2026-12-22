const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const Opportunity = require('../models/Opportunity');
const Application = require('../models/Application');
const IndustryRole = require('../models/IndustryRole');
const TpoMockInterview = require('../models/TpoMockInterview');
const TrainingBootcamp = require('../models/TrainingBootcamp');
const TpoSurvey = require('../models/TpoSurvey');
const TpoTaskEvent = require('../models/TpoTaskEvent');
const Event = require('../models/Event');
const StudentAssessmentAttempt = require('../models/StudentAssessmentAttempt');
const StudentAchievement = require('../models/StudentAchievement');
const StudentDocument = require('../models/StudentDocument');

const norm = (v) => String(v || '').replace(/\s+/g, ' ').trim().toLowerCase();

const matchesStudentCampus = (doc, user, profile) => {
    const uCode = norm(user?.institutionCode);
    const uCollege = norm(user?.college || profile?.academicInfo?.college);
    const dCode = norm(doc?.institutionCode);
    const dCollege = norm(doc?.college);
    if (!dCode && !dCollege) return true;
    if (uCode && dCode && uCode === dCode) return true;
    if (uCollege && dCollege && uCollege === dCollege) return true;
    return !uCode && !uCollege;
};

const ensureStudentProfile = async (userId) => {
    let prof = await StudentProfile.findOne({ user: userId });
    if (!prof) {
        prof = await StudentProfile.create({ user: userId });
    }
    return prof;
};

/* =======================================================
   1. PLACEMENT ELIGIBILITY
   ======================================================= */
exports.getStudentEligibility = async (req, res) => {
    try {
        const userDoc = await User.findById(req.user._id).lean();
        const profile = await ensureStudentProfile(req.user._id);
        const profObj = profile.toObject();

        const [opportunities, myApplications] = await Promise.all([
            Opportunity.find({ status: 'Open', moderationStatus: 'approved' })
                .populate('company', 'companyName industryDomain website')
                .sort({ createdAt: -1 })
                .lean(),
            Application.find({ student: profile._id }).select('opportunity status').lean()
        ]);

        const appliedMap = new Map(myApplications.map((a) => [String(a.opportunity), a.status]));
        const cgpa = Number(profObj.academicInfo?.cgpa || 0);
        const tenth = Number(profObj.academicInfo?.tenthPercent || 0);
        const twelfth = Number(profObj.academicInfo?.twelfthPercent || 0);
        const backlogs = Number(userDoc?.activeBacklogs || 0);
        const studentBranch = norm(userDoc?.branch || userDoc?.department || profObj.academicInfo?.department);
        const globalEligible = userDoc?.placementEligible !== false && userDoc?.eligibilityStatus !== 'disqualified' && userDoc?.eligibilityStatus !== 'blocked';

        const driveEligibility = opportunities
            .filter((o) => matchesStudentCampus(o, userDoc, profObj))
            .map((o) => {
                const reqCgpa = Number(o.eligibilityCriteria?.minCgpa || 0);
                const reqBranches = (o.eligibilityCriteria?.branches || []).map(norm).filter(Boolean);
                const meetsCgpa = reqCgpa === 0 || cgpa >= reqCgpa;
                const meetsBranch = reqBranches.length === 0 || !studentBranch || reqBranches.some((b) => studentBranch.includes(b) || b.includes(studentBranch));
                const isEligible = globalEligible && backlogs === 0 && meetsCgpa && meetsBranch;

                const reasons = [];
                if (!globalEligible) reasons.push('Account placement clearance on hold by TPO');
                if (backlogs > 0) reasons.push(`${backlogs} active backlog(s)`);
                if (!meetsCgpa) reasons.push(`Requires ${reqCgpa} CGPA (Yours: ${cgpa || 0})`);
                if (!meetsBranch) reasons.push(`Restricted to ${(o.eligibilityCriteria?.branches || []).join(', ')}`);

                return {
                    _id: o._id,
                    title: o.title,
                    type: o.type,
                    companyName: o.company?.companyName || 'Corporate Partner',
                    location: o.location || o.workMode || 'On-site',
                    stipendOrSalary: o.stipendOrSalary || 'Competitive',
                    minCgpa: reqCgpa,
                    branches: o.eligibilityCriteria?.branches || [],
                    isEligible,
                    reasonText: reasons.length > 0 ? reasons.join(' • ') : 'All eligibility criteria satisfied',
                    appliedStatus: appliedMap.get(String(o._id)) || null
                };
            });

        res.status(200).json({
            success: true,
            data: {
                studentStatus: {
                    name: userDoc?.name,
                    college: userDoc?.college || profObj.academicInfo?.college || '',
                    branch: userDoc?.branch || userDoc?.department || profObj.academicInfo?.department || 'Not specified',
                    cgpa,
                    tenthPercent: tenth,
                    twelfthPercent: twelfth,
                    activeBacklogs: backlogs,
                    placementEligible: globalEligible,
                    eligibilityStatus: userDoc?.eligibilityStatus || 'approved',
                    verificationStatus: userDoc?.verificationStatus || 'pending'
                },
                drives: driveEligibility,
                summary: {
                    totalDrives: driveEligibility.length,
                    eligibleDrives: driveEligibility.filter((d) => d.isEligible).length,
                    appliedCount: driveEligibility.filter((d) => Boolean(d.appliedStatus)).length
                }
            },
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error fetching student eligibility:', error);
        res.status(500).json({ success: false, error: 'Failed to load placement eligibility status' });
    }
};

exports.applyEligibleDrive = async (req, res) => {
    try {
        const profile = await ensureStudentProfile(req.user._id);
        const opp = await Opportunity.findById(req.params.opportunityId).lean();
        if (!opp) {
            return res.status(404).json({ success: false, error: 'Placement drive not found.' });
        }

        const existing = await Application.findOne({ student: profile._id, opportunity: opp._id });
        if (existing) {
            return res.status(409).json({ success: false, error: `Already applied (${existing.status}).` });
        }

        const app = await Application.create({
            student: profile._id,
            opportunity: opp._id,
            status: 'Applied',
            currentStage: 'Application Submitted'
        });

        res.status(201).json({ success: true, message: `Successfully applied to '${opp.title}'.`, data: app });
    } catch (error) {
        console.error('Error applying to drive:', error);
        res.status(500).json({ success: false, error: 'Failed to submit application' });
    }
};

/* =======================================================
   2. MY ASSESSMENTS
   ======================================================= */
const ASSESSMENT_BANK = [
    {
        key: 'dsa_arrays',
        title: 'DSA & Algorithmic Thinking',
        category: 'DSA & Coding',
        durationMinutes: 10,
        questions: [
            { q: 'What is the worst-case time complexity of Binary Search on a sorted array?', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], answerIndex: 1 },
            { q: 'Which data structure follows LIFO (Last In, First Out)?', options: ['Queue', 'Stack', 'Min Heap', 'Linked List'], answerIndex: 1 },
            { q: 'Which traversal of a Binary Search Tree yields sorted ascending order?', options: ['Preorder', 'Postorder', 'Inorder', 'Level-order'], answerIndex: 2 },
            { q: 'What is the average lookup complexity of a well-distributed Hash Table?', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n^2)'], answerIndex: 0 },
            { q: 'Which algorithm finds the shortest path in an unweighted graph?', options: ['DFS', 'BFS', 'Kruskal', 'Prim'], answerIndex: 1 }
        ]
    },
    {
        key: 'core_cs_dbms',
        title: 'Core CS: DBMS, OS & Networks',
        category: 'Core CS Fundamentals',
        durationMinutes: 10,
        questions: [
            { q: 'Which ACID property guarantees that committed changes survive crashes?', options: ['Atomicity', 'Consistency', 'Isolation', 'Durability'], answerIndex: 3 },
            { q: 'Which normal form eliminates transitive functional dependencies?', options: ['1NF', '2NF', '3NF', 'Unnormalized'], answerIndex: 2 },
            { q: 'Which scheduling algorithm can cause starvation of long processes?', options: ['Round Robin', 'FCFS', 'Shortest Job First', 'FIFO'], answerIndex: 2 },
            { q: 'Which protocol operates at the Transport layer and guarantees ordered delivery?', options: ['UDP', 'TCP', 'IP', 'ICMP'], answerIndex: 1 },
            { q: 'Which HTTP status code represents Created?', options: ['200', '201', '204', '401'], answerIndex: 1 }
        ]
    },
    {
        key: 'fullstack_web',
        title: 'Full-Stack MERN & API Readiness',
        category: 'Web & Full-Stack',
        durationMinutes: 10,
        questions: [
            { q: 'Which React hook is designed for performing side effects like API calls?', options: ['useMemo', 'useRef', 'useEffect', 'useId'], answerIndex: 2 },
            { q: 'Which HTTP method is typically used for idempotent full resource replacement?', options: ['POST', 'PUT', 'CONNECT', 'TRACE'], answerIndex: 1 },
            { q: 'Which MongoDB stage filters documents inside an aggregation pipeline?', options: ['$group', '$match', '$project', '$unwind'], answerIndex: 1 },
            { q: 'Where are JWT credentials normally sent in Bearer authentication?', options: ['Authorization header', 'Host header', 'Origin header', 'ETag header'], answerIndex: 0 },
            { q: 'Which status code indicates authentication failed / unauthorized?', options: ['400', '401', '404', '500'], answerIndex: 1 }
        ]
    },
    {
        key: 'aptitude_quant',
        title: 'Campus Aptitude & Quantitative Logic',
        category: 'Aptitude & Reasoning',
        durationMinutes: 10,
        questions: [
            { q: 'If a train travels 180 km in 3 hours, what is its speed in m/s?', options: ['15 m/s', '16.67 m/s', '20 m/s', '60 m/s'], answerIndex: 1 },
            { q: 'A number increased by 20% becomes 144. What is the original number?', options: ['110', '115', '120', '125'], answerIndex: 2 },
            { q: 'What is the next term in the series: 2, 6, 12, 20, 30, ...?', options: ['36', '40', '42', '44'], answerIndex: 2 },
            { q: 'If 6 workers finish a task in 8 days, how many days will 12 workers take?', options: ['3', '4', '6', '16'], answerIndex: 1 },
            { q: 'What is the probability of getting a sum of 7 when rolling two fair dice?', options: ['1/6', '1/12', '5/36', '1/9'], answerIndex: 0 }
        ]
    }
];

exports.getStudentAssessments = async (req, res) => {
    try {
        const attempts = await StudentAssessmentAttempt.find({ student: req.user._id })
            .sort({ createdAt: -1 })
            .limit(40)
            .lean();

        const avgScore = attempts.length > 0
            ? Math.round(attempts.reduce((s, a) => s + a.scorePercent, 0) / attempts.length)
            : 0;
        const bestScore = attempts.length > 0
            ? Math.max(...attempts.map((a) => a.scorePercent))
            : 0;

        // Omit answer keys when sending quiz list to client
        const catalog = ASSESSMENT_BANK.map((a) => ({
            key: a.key,
            title: a.title,
            category: a.category,
            durationMinutes: a.durationMinutes,
            questionCount: a.questions.length,
            questions: a.questions.map((q) => ({ q: q.q, options: q.options }))
        }));

        res.status(200).json({
            success: true,
            catalog,
            attempts,
            summary: {
                totalAttempts: attempts.length,
                avgScore,
                bestScore,
                passedCount: attempts.filter((a) => a.status === 'Passed').length
            },
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error loading student assessments:', error);
        res.status(500).json({ success: false, error: 'Failed to load assessments' });
    }
};

exports.submitStudentAssessment = async (req, res) => {
    try {
        const { assessmentKey, selectedAnswers = [], durationSeconds = 0 } = req.body || {};
        const quiz = ASSESSMENT_BANK.find((q) => q.key === assessmentKey);
        if (!quiz) {
            return res.status(404).json({ success: false, error: 'Assessment module not found.' });
        }

        let correct = 0;
        quiz.questions.forEach((q, idx) => {
            if (Number(selectedAnswers[idx]) === q.answerIndex) {
                correct++;
            }
        });

        const total = quiz.questions.length;
        const scorePercent = Math.round((correct / total) * 100);
        const status = scorePercent >= 60 ? 'Passed' : 'Needs Practice';

        const saved = await StudentAssessmentAttempt.create({
            student: req.user._id,
            assessmentKey: quiz.key,
            title: quiz.title,
            category: quiz.category,
            scorePercent,
            correctAnswers: correct,
            totalQuestions: total,
            durationSeconds: Number(durationSeconds) || 0,
            status
        });

        res.status(201).json({
            success: true,
            message: `Scored ${scorePercent}% (${correct}/${total} correct) — ${status}`,
            data: saved
        });
    } catch (error) {
        console.error('Error submitting assessment:', error);
        res.status(500).json({ success: false, error: 'Failed to submit assessment attempt' });
    }
};

/* =======================================================
   3. MOCK INTERVIEWS
   ======================================================= */
exports.getStudentMockInterviews = async (req, res) => {
    try {
        const userDoc = await User.findById(req.user._id).lean();
        const profile = await ensureStudentProfile(req.user._id);
        const allMocks = await TpoMockInterview.find().sort({ scheduledDate: 1, createdAt: -1 }).lean();

        const myMocks = allMocks.filter((m) => {
            const isAssignedToMe = m.student && String(m.student) === String(req.user._id);
            const emailMatches = m.studentEmail && norm(m.studentEmail) === norm(userDoc?.email);
            const isBatchWideSameCampus = !m.student && !m.studentEmail && matchesStudentCampus(m, userDoc, profile);
            return isAssignedToMe || emailMatches || isBatchWideSameCampus;
        });

        const scored = myMocks.filter((m) => typeof m.score === 'number');
        const avgScore = scored.length > 0
            ? Math.round(scored.reduce((s, m) => s + m.score, 0) / scored.length)
            : 0;

        res.status(200).json({
            success: true,
            data: myMocks,
            summary: {
                total: myMocks.length,
                upcoming: myMocks.filter((m) => m.status === 'Scheduled').length,
                completed: myMocks.filter((m) => m.status === 'Completed').length,
                avgScore
            },
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error fetching student mock interviews:', error);
        res.status(500).json({ success: false, error: 'Failed to load mock interviews' });
    }
};

exports.requestStudentMockInterview = async (req, res) => {
    try {
        const userDoc = await User.findById(req.user._id).lean();
        const { title, companyFocus, scheduledDate, scheduledTime, mode } = req.body || {};
        if (!title || !scheduledDate) {
            return res.status(400).json({ success: false, error: 'Practice topic and preferred date are required.' });
        }

        const created = await TpoMockInterview.create({
            title: String(title).trim(),
            companyFocus: String(companyFocus || 'DSA & Technical').trim(),
            interviewerName: 'TPO / Alumni Panel (Pending Assignment)',
            interviewerRole: 'Placement Practice Panel',
            student: userDoc._id,
            studentName: userDoc.name,
            studentEmail: userDoc.email,
            branch: userDoc.branch || userDoc.department || '',
            scheduledDate: String(scheduledDate).trim(),
            scheduledTime: String(scheduledTime || '04:00 PM').trim(),
            mode: mode === 'In-Person' ? 'In-Person' : 'Online',
            status: 'Scheduled',
            institutionCode: userDoc.institutionCode || '',
            college: userDoc.college || '',
            createdBy: userDoc._id
        });

        res.status(201).json({ success: true, message: 'Mock interview slot requested and synced with TPO.', data: created });
    } catch (error) {
        console.error('Error requesting mock interview:', error);
        res.status(500).json({ success: false, error: 'Failed to request mock interview' });
    }
};

/* =======================================================
   4. ATTENDANCE & TRAINING
   ======================================================= */
exports.getStudentAttendanceTraining = async (req, res) => {
    try {
        const userDoc = await User.findById(req.user._id).lean();
        const profile = await ensureStudentProfile(req.user._id);

        const [myApps, allBootcamps] = await Promise.all([
            Application.find({ student: profile._id })
                .populate({ path: 'opportunity', populate: { path: 'company', select: 'companyName' } })
                .sort({ updatedAt: -1 })
                .lean(),
            TrainingBootcamp.find().sort({ startDate: -1, createdAt: -1 }).lean()
        ]);

        const driveAttendance = myApps.map((a) => ({
            _id: a._id,
            driveTitle: a.opportunity?.title || 'Placement Drive',
            companyName: a.opportunity?.company?.companyName || 'Corporate Partner',
            round: a.interviewRound || a.currentStage || 'Drive Process',
            date: a.interviewDate || 'TBA',
            time: a.interviewTime || '',
            venue: a.interviewVenue || a.opportunity?.location || '',
            attendanceStatus: a.interviewAttendance || 'Scheduled',
            applicationStatus: a.status
        }));

        const bootcamps = allBootcamps.filter((b) => matchesStudentCampus(b, userDoc, profile));

        const presentCount = driveAttendance.filter((d) => d.attendanceStatus === 'Present').length;
        const absentCount = driveAttendance.filter((d) => d.attendanceStatus === 'Absent').length;
        const markedCount = presentCount + absentCount;
        const attendancePercent = markedCount > 0 ? Math.round((presentCount / markedCount) * 100) : 100;

        res.status(200).json({
            success: true,
            data: {
                driveAttendance,
                bootcamps,
                summary: {
                    totalDrives: driveAttendance.length,
                    presentCount,
                    absentCount,
                    attendancePercent,
                    activeBootcamps: bootcamps.filter((b) => b.status !== 'Completed').length
                }
            },
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error loading attendance & training:', error);
        res.status(500).json({ success: false, error: 'Failed to load attendance & training data' });
    }
};

exports.enrollBootcamp = async (req, res) => {
    try {
        const bootcamp = await TrainingBootcamp.findByIdAndUpdate(
            req.params.bootcampId,
            { $inc: { enrolledStudents: 1 } },
            { new: true }
        );
        if (!bootcamp) {
            return res.status(404).json({ success: false, error: 'Bootcamp session not found.' });
        }
        res.status(200).json({ success: true, message: `Enrolled in '${bootcamp.title}'.`, data: bootcamp });
    } catch (error) {
        console.error('Error enrolling in bootcamp:', error);
        res.status(500).json({ success: false, error: 'Failed to enroll in training bootcamp' });
    }
};

/* =======================================================
   5. SKILL GAP ANALYSIS
   ======================================================= */
exports.getStudentSkillGap = async (req, res) => {
    try {
        const userDoc = await User.findById(req.user._id).lean();
        const profile = await ensureStudentProfile(req.user._id);
        const mySkills = (profile.skills || []).map((s) => ({ name: s.name, level: s.level || 'Intermediate' }));
        const mySkillSet = new Set(mySkills.map((s) => norm(s.name)));

        const [roles, openOpps] = await Promise.all([
            IndustryRole.find().lean(),
            Opportunity.find({ status: 'Open', moderationStatus: 'approved' })
                .populate('company', 'companyName')
                .limit(20)
                .lean()
        ]);

        const benchmarkTargets = [
            ...roles.map((r) => ({
                id: String(r._id),
                source: 'Industry Role',
                title: r.title,
                subtitle: r.industry || 'Industry Standard',
                requiredSkills: (r.requiredSkills || []).map((s) => s.name).filter(Boolean)
            })),
            ...openOpps
                .filter((o) => matchesStudentCampus(o, userDoc, profile) && (o.requiredSkills || []).length > 0)
                .map((o) => ({
                    id: String(o._id),
                    source: 'Live Drive',
                    title: o.title,
                    subtitle: o.company?.companyName || 'Corporate Drive',
                    requiredSkills: (o.requiredSkills || []).map((s) => s.name).filter(Boolean)
                }))
        ];

        // Provide fallback industry role targets if DB catalog is empty
        if (benchmarkTargets.length === 0) {
            benchmarkTargets.push(
                { id: 'default_sde', source: 'Benchmark', title: 'Full-Stack Software Engineer', subtitle: 'IT & SaaS Standard', requiredSkills: ['JavaScript', 'React.js', 'Node.js', 'MongoDB', 'DSA', 'Git'] },
                { id: 'default_data', source: 'Benchmark', title: 'Data Analyst / ML Engineer', subtitle: 'Analytics Standard', requiredSkills: ['Python', 'SQL', 'Statistics', 'Power BI', 'Machine Learning'] }
            );
        }

        const analysis = benchmarkTargets.map((target) => {
            const reqList = Array.from(new Set(target.requiredSkills));
            const matched = reqList.filter((sk) => mySkillSet.has(norm(sk)));
            const missing = reqList.filter((sk) => !mySkillSet.has(norm(sk)));
            const matchPercent = reqList.length > 0 ? Math.round((matched.length / reqList.length) * 100) : 100;
            return { ...target, requiredSkills: reqList, matchedSkills: matched, missingSkills: missing, matchPercent };
        });

        res.status(200).json({
            success: true,
            data: {
                mySkills,
                targets: analysis
            },
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error analyzing skill gap:', error);
        res.status(500).json({ success: false, error: 'Failed to analyze skill gaps' });
    }
};

exports.addStudentSkill = async (req, res) => {
    try {
        const { skillName, level = 'Beginner' } = req.body || {};
        const cleanName = String(skillName || '').trim();
        if (!cleanName) {
            return res.status(400).json({ success: false, error: 'Skill name is required.' });
        }

        const profile = await ensureStudentProfile(req.user._id);
        const already = (profile.skills || []).some((s) => norm(s.name) === norm(cleanName));
        if (!already) {
            profile.skills.push({ name: cleanName, level, category: 'Technical' });
            await profile.save();
        }

        res.status(200).json({
            success: true,
            message: `Added '${cleanName}' to your verified profile skills.`,
            skills: profile.skills
        });
    } catch (error) {
        console.error('Error adding skill:', error);
        res.status(500).json({ success: false, error: 'Failed to add skill' });
    }
};

/* =======================================================
   6. MY ACHIEVEMENTS
   ======================================================= */
exports.getAchievements = async (req, res) => {
    try {
        const items = await StudentAchievement.find({ student: req.user._id }).sort({ createdAt: -1 }).lean();
        res.status(200).json({ success: true, data: items, serverTime: new Date().toISOString() });
    } catch (error) {
        console.error('Error loading achievements:', error);
        res.status(500).json({ success: false, error: 'Failed to load achievements' });
    }
};

exports.createAchievement = async (req, res) => {
    try {
        const { title, category, issuer, level, achievedDate, description, proofUrl } = req.body || {};
        if (!title) {
            return res.status(400).json({ success: false, error: 'Achievement title is required.' });
        }
        const created = await StudentAchievement.create({
            student: req.user._id,
            title: String(title).trim(),
            category: category || 'Hackathon',
            issuer: String(issuer || '').trim(),
            level: level || 'Campus',
            achievedDate: String(achievedDate || '').trim(),
            description: String(description || '').trim(),
            proofUrl: String(proofUrl || '').trim()
        });
        res.status(201).json({ success: true, message: 'Achievement added to portfolio.', data: created });
    } catch (error) {
        console.error('Error creating achievement:', error);
        res.status(500).json({ success: false, error: 'Failed to create achievement' });
    }
};

exports.deleteAchievement = async (req, res) => {
    try {
        const deleted = await StudentAchievement.findOneAndDelete({ _id: req.params.id, student: req.user._id });
        if (!deleted) {
            return res.status(404).json({ success: false, error: 'Achievement not found.' });
        }
        res.status(200).json({ success: true, message: 'Achievement removed.' });
    } catch (error) {
        console.error('Error deleting achievement:', error);
        res.status(500).json({ success: false, error: 'Failed to delete achievement' });
    }
};

/* =======================================================
   7. DOCUMENT VAULT
   ======================================================= */
exports.getDocuments = async (req, res) => {
    try {
        const docs = await StudentDocument.find({ student: req.user._id }).sort({ createdAt: -1 }).lean();
        res.status(200).json({ success: true, data: docs, serverTime: new Date().toISOString() });
    } catch (error) {
        console.error('Error loading document vault:', error);
        res.status(500).json({ success: false, error: 'Failed to load document vault' });
    }
};

exports.uploadDocument = async (req, res) => {
    try {
        const { title, docType, fileName, mimeType, fileSizeKb, fileUrl, dataUri, notes } = req.body || {};
        if (!title) {
            return res.status(400).json({ success: false, error: 'Document title is required.' });
        }
        if (!fileUrl && !dataUri) {
            return res.status(400).json({ success: false, error: 'Upload a file or provide a document link.' });
        }

        const created = await StudentDocument.create({
            student: req.user._id,
            title: String(title).trim(),
            docType: docType || 'Resume',
            fileName: String(fileName || title).trim(),
            mimeType: String(mimeType || ''),
            fileSizeKb: Number(fileSizeKb || 0),
            fileUrl: String(fileUrl || '').trim(),
            dataUri: String(dataUri || ''),
            notes: String(notes || '').trim()
        });

        res.status(201).json({ success: true, message: `'${created.title}' saved securely to Document Vault.`, data: created });
    } catch (error) {
        console.error('Error uploading document:', error);
        res.status(500).json({ success: false, error: 'Failed to save document' });
    }
};

exports.deleteDocument = async (req, res) => {
    try {
        const deleted = await StudentDocument.findOneAndDelete({ _id: req.params.id, student: req.user._id });
        if (!deleted) {
            return res.status(404).json({ success: false, error: 'Document not found.' });
        }
        res.status(200).json({ success: true, message: 'Document deleted from vault.' });
    } catch (error) {
        console.error('Error deleting document:', error);
        res.status(500).json({ success: false, error: 'Failed to delete document' });
    }
};

/* =======================================================
   8. INTERVIEW SCHEDULE
   ======================================================= */
exports.getStudentInterviewSchedule = async (req, res) => {
    try {
        const userDoc = await User.findById(req.user._id).lean();
        const profile = await ensureStudentProfile(req.user._id);

        const [myApps, allMocks, allCalendarTasks, allEvents] = await Promise.all([
            Application.find({ student: profile._id })
                .populate({ path: 'opportunity', populate: { path: 'company', select: 'companyName' } })
                .sort({ updatedAt: -1 })
                .lean(),
            TpoMockInterview.find().sort({ scheduledDate: 1 }).lean(),
            TpoTaskEvent.find({ itemType: { $in: ['Drive', 'Pre-Placement Talk', 'Assessment'] } }).sort({ eventDate: 1 }).lean(),
            Event.find().select('title type format eventDate location college institutionCode').sort({ eventDate: 1, createdAt: -1 }).limit(30).lean()
        ]);

        const driveSlots = myApps
            .filter((a) => ['Shortlisted', 'Interview', 'Selected'].includes(a.status) || a.interviewDate)
            .map((a) => ({
                _id: `app_${a._id}`,
                kind: 'Campus Drive Interview',
                title: `${a.opportunity?.company?.companyName || 'Company'} — ${a.opportunity?.title || 'Placement'}`,
                round: a.interviewRound || a.currentStage || a.status,
                date: a.interviewDate || 'TBA',
                time: a.interviewTime || 'Check Circulars',
                venue: a.interviewVenue || a.opportunity?.location || 'Campus Placement Cell',
                panel: a.interviewPanel || 'Corporate Hiring Panel',
                status: a.interviewAttendance || a.status
            }));

        const mockSlots = allMocks
            .filter((m) => (m.student && String(m.student) === String(req.user._id)) || (m.studentEmail && norm(m.studentEmail) === norm(userDoc?.email)))
            .map((m) => ({
                _id: `mock_${m._id}`,
                kind: 'Mock Interview',
                title: m.title,
                round: m.companyFocus,
                date: m.scheduledDate,
                time: m.scheduledTime,
                venue: m.meetingLinkOrVenue || m.mode,
                panel: m.interviewerName,
                status: m.status
            }));

        const campusEvents = [
            ...allCalendarTasks.filter((t) => matchesStudentCampus(t, userDoc, profile)).map((t) => ({
                _id: `cal_${t._id}`,
                kind: t.itemType,
                title: t.title,
                round: t.priority,
                date: t.eventDate,
                time: t.eventTime,
                venue: t.venue || 'Campus',
                panel: t.assignedTo || 'TPO Cell',
                status: t.status
            })),
            ...allEvents.filter((e) => matchesStudentCampus(e, userDoc, profile)).map((e) => {
                const rawDate = e.eventDate || e.date;
                return {
                    _id: `ev_${e._id}`,
                    kind: e.type || 'Campus Event',
                    title: e.title,
                    round: e.format || e.mode || 'Event',
                    date: rawDate ? String(rawDate).slice(0, 10) : 'TBA',
                    time: e.time || '',
                    venue: e.location || e.venue || 'Campus',
                    panel: 'Placement Cell',
                    status: 'Scheduled'
                };
            })
        ];

        res.status(200).json({
            success: true,
            data: {
                driveSlots,
                mockSlots,
                campusEvents
            },
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error loading interview schedule:', error);
        res.status(500).json({ success: false, error: 'Failed to load interview schedule' });
    }
};

/* =======================================================
   9. FEEDBACK & SURVEYS
   ======================================================= */
exports.getStudentSurveys = async (req, res) => {
    try {
        const userDoc = await User.findById(req.user._id).lean();
        const profile = await ensureStudentProfile(req.user._id);
        const allSurveys = await TpoSurvey.find().sort({ createdAt: -1 }).lean();

        const scoped = allSurveys
            .filter((s) => matchesStudentCampus(s, userDoc, profile))
            .map((s) => {
                const myResponse = (s.responses || []).find(
                    (r) => (r.student && String(r.student) === String(userDoc._id)) || (r.studentEmail && norm(r.studentEmail) === norm(userDoc.email))
                );
                return {
                    _id: s._id,
                    title: s.title,
                    category: s.category,
                    targetAudience: s.targetAudience,
                    description: s.description,
                    questions: s.questions || [],
                    status: s.status,
                    responseCount: s.responses?.length || 0,
                    myResponse: myResponse || null,
                    createdAt: s.createdAt
                };
            });

        res.status(200).json({
            success: true,
            data: scoped,
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error fetching student surveys:', error);
        res.status(500).json({ success: false, error: 'Failed to load feedback surveys' });
    }
};

exports.submitStudentSurveyResponse = async (req, res) => {
    try {
        const userDoc = await User.findById(req.user._id).lean();
        const survey = await TpoSurvey.findById(req.params.id);
        if (!survey) {
            return res.status(404).json({ success: false, error: 'Survey not found.' });
        }
        if (survey.status === 'Closed') {
            return res.status(400).json({ success: false, error: 'This survey is closed for new responses.' });
        }

        const { rating, feedback } = req.body || {};
        if (!String(feedback || '').trim()) {
            return res.status(400).json({ success: false, error: 'Please write your feedback before submitting.' });
        }

        const alreadyIdx = (survey.responses || []).findIndex(
            (r) => (r.student && String(r.student) === String(userDoc._id)) || (r.studentEmail && norm(r.studentEmail) === norm(userDoc.email))
        );

        const entry = {
            student: userDoc._id,
            studentName: userDoc.name,
            studentEmail: userDoc.email,
            rating: Math.min(5, Math.max(1, Number(rating) || 5)),
            feedback: String(feedback).trim(),
            submittedAt: new Date()
        };

        if (alreadyIdx >= 0) {
            survey.responses[alreadyIdx] = entry;
        } else {
            survey.responses.push(entry);
        }

        await survey.save();
        res.status(200).json({ success: true, message: 'Thank you! Your feedback has been submitted to TPO.', data: survey });
    } catch (error) {
        console.error('Error submitting survey feedback:', error);
        res.status(500).json({ success: false, error: 'Failed to submit survey feedback' });
    }
};

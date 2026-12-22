const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const Application = require('../models/Application');
const StudentAssessmentAttempt = require('../models/StudentAssessmentAttempt');
const TpoMockInterview = require('../models/TpoMockInterview');
const FacultyAttendance = require('../models/FacultyAttendance');
const FacultyLessonPlan = require('../models/FacultyLessonPlan');
const FacultyQuestionBank = require('../models/FacultyQuestionBank');
const FacultyAssessment = require('../models/FacultyAssessment');
const FacultyProject = require('../models/FacultyProject');
const FacultyPublication = require('../models/FacultyPublication');
const FacultyWorkloadLeave = require('../models/FacultyWorkloadLeave');
const { applyAdminStudentVisibilityPolicy, normalizePolicyText } = require('../utils/studentVisibility');

const getVisibleStudentsForFaculty = async (req) => {
    const [allStudents, allProfiles] = await Promise.all([
        User.find({ role: 'student' })
            .select('name email studentId college branch department semester activeBacklogs placementEligible eligibilityStatus institutionCode isActive verificationStatus')
            .sort({ createdAt: -1 })
            .lean(),
        StudentProfile.find().lean()
    ]);

    const profileByUserId = new Map();
    allProfiles.forEach((p) => {
        if (p.user) profileByUserId.set(String(p.user), p);
    });

    const viewerCollege = normalizePolicyText(req.user?.college);
    const viewerCode = normalizePolicyText(req.user?.institutionCode);

    const visibility = applyAdminStudentVisibilityPolicy({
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

    return {
        students: visibility.students,
        studentUserIds: visibility.allowedStudentUserIds,
        studentProfiles: visibility.studentProfiles,
        profileByUserId
    };
};

const stampFacultyScope = (req) => ({
    faculty: req.user._id,
    institutionCode: String(req.user?.institutionCode || '').trim(),
    college: String(req.user?.college || '').trim()
});

/* =======================================================
   1. ATTENDANCE MANAGEMENT
   ======================================================= */
exports.getFacultyAttendance = async (req, res) => {
    try {
        const [{ students }, sessions] = await Promise.all([
            getVisibleStudentsForFaculty(req),
            FacultyAttendance.find({ faculty: req.user._id }).sort({ sessionDate: -1, createdAt: -1 }).lean()
        ]);

        const totalRecords = sessions.reduce((s, ses) => s + (ses.records?.length || 0), 0);
        const presentRecords = sessions.reduce((s, ses) => s + (ses.records || []).filter((r) => r.status === 'Present').length, 0);
        const avgAttendance = totalRecords > 0 ? Math.round((presentRecords / totalRecords) * 100) : 100;

        res.status(200).json({
            success: true,
            sessions,
            students: students.map((s) => ({
                _id: s._id,
                name: s.name,
                email: s.email,
                studentId: s.studentId || '—',
                branch: s.branch || s.department || 'General'
            })),
            summary: {
                totalSessions: sessions.length,
                totalStudents: students.length,
                avgAttendance
            },
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error loading attendance:', error);
        res.status(500).json({ success: false, error: 'Failed to load attendance sessions' });
    }
};

exports.createAttendanceSession = async (req, res) => {
    try {
        const { courseName, subjectCode, sessionDate, topicCovered, records = [] } = req.body || {};
        if (!courseName || !sessionDate) {
            return res.status(400).json({ success: false, error: 'Course name and session date are required.' });
        }

        const created = await FacultyAttendance.create({
            ...stampFacultyScope(req),
            courseName: String(courseName).trim(),
            subjectCode: String(subjectCode || '').trim().toUpperCase(),
            sessionDate: String(sessionDate).trim(),
            topicCovered: String(topicCovered || '').trim(),
            records: Array.isArray(records) ? records : []
        });

        res.status(201).json({ success: true, message: `Attendance session '${created.courseName}' saved.`, data: created });
    } catch (error) {
        console.error('Error creating attendance session:', error);
        res.status(500).json({ success: false, error: 'Failed to save attendance session' });
    }
};

exports.updateAttendanceSession = async (req, res) => {
    try {
        const doc = await FacultyAttendance.findOne({ _id: req.params.id, faculty: req.user._id });
        if (!doc) return res.status(404).json({ success: false, error: 'Attendance session not found.' });

        if (Array.isArray(req.body?.records)) doc.records = req.body.records;
        if (req.body?.topicCovered !== undefined) doc.topicCovered = String(req.body.topicCovered).trim();
        await doc.save();

        res.status(200).json({ success: true, message: 'Attendance updated.', data: doc });
    } catch (error) {
        console.error('Error updating attendance:', error);
        res.status(500).json({ success: false, error: 'Failed to update attendance' });
    }
};

exports.deleteAttendanceSession = async (req, res) => {
    try {
        const deleted = await FacultyAttendance.findOneAndDelete({ _id: req.params.id, faculty: req.user._id });
        if (!deleted) return res.status(404).json({ success: false, error: 'Session not found.' });
        res.status(200).json({ success: true, message: 'Attendance session deleted.' });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to delete session' });
    }
};

/* =======================================================
   2. LESSON PLANNING
   ======================================================= */
exports.getLessonPlans = async (req, res) => {
    try {
        const items = await FacultyLessonPlan.find({ faculty: req.user._id }).sort({ scheduledDate: 1, createdAt: -1 }).lean();
        res.status(200).json({
            success: true,
            data: items,
            summary: {
                total: items.length,
                completed: items.filter((i) => i.status === 'Completed').length,
                inProgress: items.filter((i) => i.status === 'In Progress').length,
                planned: items.filter((i) => i.status === 'Planned').length
            },
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to load lesson plans' });
    }
};

exports.createLessonPlan = async (req, res) => {
    try {
        const { courseName, subjectCode, semester, unitNumber, topicTitle, objectives, scheduledDate, durationMinutes, resourcesUrl } = req.body || {};
        if (!courseName || !topicTitle || !scheduledDate) {
            return res.status(400).json({ success: false, error: 'Course name, topic title, and date are required.' });
        }
        const created = await FacultyLessonPlan.create({
            ...stampFacultyScope(req),
            courseName: String(courseName).trim(),
            subjectCode: String(subjectCode || '').trim().toUpperCase(),
            semester: String(semester || 'Sem 6').trim(),
            unitNumber: String(unitNumber || 'Unit 1').trim(),
            topicTitle: String(topicTitle).trim(),
            objectives: String(objectives || '').trim(),
            scheduledDate: String(scheduledDate).trim(),
            durationMinutes: Number(durationMinutes || 60),
            resourcesUrl: String(resourcesUrl || '').trim()
        });
        res.status(201).json({ success: true, message: 'Lesson plan added.', data: created });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to create lesson plan' });
    }
};

exports.updateLessonPlan = async (req, res) => {
    try {
        const doc = await FacultyLessonPlan.findOne({ _id: req.params.id, faculty: req.user._id });
        if (!doc) return res.status(404).json({ success: false, error: 'Lesson plan not found.' });
        ['status', 'topicTitle', 'objectives', 'scheduledDate', 'resourcesUrl'].forEach((k) => {
            if (req.body?.[k] !== undefined) doc[k] = String(req.body[k]).trim();
        });
        await doc.save();
        res.status(200).json({ success: true, message: 'Lesson plan updated.', data: doc });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to update lesson plan' });
    }
};

exports.deleteLessonPlan = async (req, res) => {
    try {
        await FacultyLessonPlan.findOneAndDelete({ _id: req.params.id, faculty: req.user._id });
        res.status(200).json({ success: true, message: 'Lesson plan deleted.' });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to delete lesson plan' });
    }
};

/* =======================================================
   3. QUESTION BANK
   ======================================================= */
exports.getQuestionBank = async (req, res) => {
    try {
        const questions = await FacultyQuestionBank.find({ faculty: req.user._id }).sort({ createdAt: -1 }).lean();
        res.status(200).json({
            success: true,
            data: questions,
            summary: {
                total: questions.length,
                easy: questions.filter((q) => q.difficulty === 'Easy').length,
                medium: questions.filter((q) => q.difficulty === 'Medium').length,
                hard: questions.filter((q) => q.difficulty === 'Hard').length
            },
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to load question bank' });
    }
};

exports.createQuestion = async (req, res) => {
    try {
        const { subject, topic, difficulty, questionType, questionText, options, correctAnswer, marks } = req.body || {};
        if (!subject || !questionText) {
            return res.status(400).json({ success: false, error: 'Subject and question text are required.' });
        }
        const parsedOptions = Array.isArray(options)
            ? options.filter(Boolean)
            : String(options || '').split(',').map((o) => o.trim()).filter(Boolean);

        const created = await FacultyQuestionBank.create({
            ...stampFacultyScope(req),
            subject: String(subject).trim(),
            topic: String(topic || 'Core').trim(),
            difficulty: difficulty || 'Medium',
            questionType: questionType || 'MCQ',
            questionText: String(questionText).trim(),
            options: parsedOptions,
            correctAnswer: String(correctAnswer || '').trim(),
            marks: Number(marks || 2)
        });
        res.status(201).json({ success: true, message: 'Question saved to bank.', data: created });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to save question' });
    }
};

exports.deleteQuestion = async (req, res) => {
    try {
        await FacultyQuestionBank.findOneAndDelete({ _id: req.params.id, faculty: req.user._id });
        res.status(200).json({ success: true, message: 'Question deleted from bank.' });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to delete question' });
    }
};

/* =======================================================
   4. ONLINE ASSESSMENTS
   ======================================================= */
exports.getOnlineAssessments = async (req, res) => {
    try {
        const [{ students }, assessments, questionBank] = await Promise.all([
            getVisibleStudentsForFaculty(req),
            FacultyAssessment.find({ faculty: req.user._id }).sort({ createdAt: -1 }).lean(),
            FacultyQuestionBank.find({ faculty: req.user._id }).select('subject topic difficulty marks').lean()
        ]);

        res.status(200).json({
            success: true,
            data: assessments,
            students: students.map((s) => ({ _id: s._id, name: s.name, email: s.email })),
            questionCount: questionBank.length,
            summary: {
                total: assessments.length,
                published: assessments.filter((a) => a.status === 'Published').length,
                submissions: assessments.reduce((s, a) => s + (a.submissions?.length || 0), 0)
            },
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to load online assessments' });
    }
};

exports.createOnlineAssessment = async (req, res) => {
    try {
        const { title, subject, assessmentType, scheduledDate, durationMinutes, totalMarks, status } = req.body || {};
        if (!title || !subject || !scheduledDate) {
            return res.status(400).json({ success: false, error: 'Title, subject, and scheduled date are required.' });
        }
        const created = await FacultyAssessment.create({
            ...stampFacultyScope(req),
            title: String(title).trim(),
            subject: String(subject).trim(),
            assessmentType: assessmentType || 'Quiz',
            scheduledDate: String(scheduledDate).trim(),
            durationMinutes: Number(durationMinutes || 45),
            totalMarks: Number(totalMarks || 100),
            status: status || 'Published'
        });
        res.status(201).json({ success: true, message: 'Online assessment created.', data: created });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to create online assessment' });
    }
};

exports.recordAssessmentSubmission = async (req, res) => {
    try {
        const doc = await FacultyAssessment.findOne({ _id: req.params.id, faculty: req.user._id });
        if (!doc) return res.status(404).json({ success: false, error: 'Assessment not found.' });

        const { studentId, studentName, studentEmail, score, feedback } = req.body || {};
        if (!studentName || score === undefined) {
            return res.status(400).json({ success: false, error: 'Student name and score are required.' });
        }

        doc.submissions.push({
            student: studentId || null,
            studentName: String(studentName).trim(),
            studentEmail: String(studentEmail || '').trim(),
            score: Math.min(100, Math.max(0, Number(score))),
            feedback: String(feedback || '').trim()
        });
        await doc.save();
        res.status(200).json({ success: true, message: 'Student submission graded.', data: doc });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to record submission' });
    }
};

exports.updateAssessmentStatus = async (req, res) => {
    try {
        const doc = await FacultyAssessment.findOneAndUpdate(
            { _id: req.params.id, faculty: req.user._id },
            { status: req.body?.status || 'Published' },
            { new: true }
        );
        if (!doc) return res.status(404).json({ success: false, error: 'Assessment not found.' });
        res.status(200).json({ success: true, message: `Status updated to ${doc.status}.`, data: doc });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to update status' });
    }
};

exports.deleteOnlineAssessment = async (req, res) => {
    try {
        await FacultyAssessment.findOneAndDelete({ _id: req.params.id, faculty: req.user._id });
        res.status(200).json({ success: true, message: 'Assessment deleted.' });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to delete assessment' });
    }
};

/* =======================================================
   5. PROJECT SUPERVISION
   ======================================================= */
exports.getProjects = async (req, res) => {
    try {
        const [{ students }, projects] = await Promise.all([
            getVisibleStudentsForFaculty(req),
            FacultyProject.find({ faculty: req.user._id }).sort({ updatedAt: -1 }).lean()
        ]);
        res.status(200).json({
            success: true,
            data: projects,
            students: students.map((s) => ({ _id: s._id, name: s.name, email: s.email })),
            summary: {
                total: projects.length,
                completed: projects.filter((p) => p.status === 'Completed').length,
                reviewDue: projects.filter((p) => p.status === 'Review Due').length
            },
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to load supervised projects' });
    }
};

exports.createProject = async (req, res) => {
    try {
        const { title, domain, semester, student, studentName, studentEmail, milestone, repoUrl } = req.body || {};
        if (!title) return res.status(400).json({ success: false, error: 'Project title is required.' });
        const created = await FacultyProject.create({
            ...stampFacultyScope(req),
            title: String(title).trim(),
            domain: String(domain || 'Full-Stack / AI').trim(),
            semester: String(semester || 'Final Year').trim(),
            student: student || null,
            studentName: String(studentName || '').trim(),
            studentEmail: String(studentEmail || '').trim(),
            milestone: String(milestone || 'Synopsis Approved').trim(),
            repoUrl: String(repoUrl || '').trim()
        });
        res.status(201).json({ success: true, message: 'Project added under supervision.', data: created });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to create project' });
    }
};

exports.updateProject = async (req, res) => {
    try {
        const doc = await FacultyProject.findOne({ _id: req.params.id, faculty: req.user._id });
        if (!doc) return res.status(404).json({ success: false, error: 'Project not found.' });
        if (req.body?.status) doc.status = req.body.status;
        if (req.body?.progressPercent !== undefined) doc.progressPercent = Math.min(100, Math.max(0, Number(req.body.progressPercent)));
        if (req.body?.milestone !== undefined) doc.milestone = String(req.body.milestone).trim();
        if (req.body?.remarks !== undefined) doc.remarks = String(req.body.remarks).trim();
        await doc.save();
        res.status(200).json({ success: true, message: 'Project milestone updated.', data: doc });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to update project' });
    }
};

exports.deleteProject = async (req, res) => {
    try {
        await FacultyProject.findOneAndDelete({ _id: req.params.id, faculty: req.user._id });
        res.status(200).json({ success: true, message: 'Project deleted.' });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to delete project' });
    }
};

/* =======================================================
   6. RESEARCH & PUBLICATIONS
   ======================================================= */
exports.getPublications = async (req, res) => {
    try {
        const pubs = await FacultyPublication.find({ faculty: req.user._id }).sort({ year: -1, createdAt: -1 }).lean();
        res.status(200).json({
            success: true,
            data: pubs,
            summary: {
                total: pubs.length,
                published: pubs.filter((p) => p.status === 'Published').length,
                totalCitations: pubs.reduce((s, p) => s + (p.citations || 0), 0)
            },
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to load publications' });
    }
};

exports.createPublication = async (req, res) => {
    try {
        const { title, pubType, venue, year, coAuthors, doiOrUrl, citations, status, abstract } = req.body || {};
        if (!title) return res.status(400).json({ success: false, error: 'Publication title is required.' });
        const created = await FacultyPublication.create({
            faculty: req.user._id,
            title: String(title).trim(),
            pubType: pubType || 'Journal',
            venue: String(venue || '').trim(),
            year: Number(year || new Date().getFullYear()),
            coAuthors: String(coAuthors || '').trim(),
            doiOrUrl: String(doiOrUrl || '').trim(),
            citations: Number(citations || 0),
            status: status || 'Published',
            abstract: String(abstract || '').trim()
        });
        res.status(201).json({ success: true, message: 'Publication recorded in MongoDB.', data: created });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to save publication' });
    }
};

exports.deletePublication = async (req, res) => {
    try {
        await FacultyPublication.findOneAndDelete({ _id: req.params.id, faculty: req.user._id });
        res.status(200).json({ success: true, message: 'Publication deleted.' });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to delete publication' });
    }
};

/* =======================================================
   7. STUDENT SKILL ASSESSMENT
   ======================================================= */
exports.getStudentSkillAssessments = async (req, res) => {
    try {
        const { students, studentUserIds, profileByUserId } = await getVisibleStudentsForFaculty(req);
        const attempts = await StudentAssessmentAttempt.find({
            student: { $in: Array.from(studentUserIds) }
        }).sort({ createdAt: -1 }).lean();

        const attemptsByStudent = new Map();
        for (const a of attempts) {
            const sid = String(a.student);
            if (!attemptsByStudent.has(sid)) attemptsByStudent.set(sid, []);
            attemptsByStudent.get(sid).push(a);
        }

        const roster = students.map((s) => {
            const prof = profileByUserId.get(String(s._id));
            const sAttempts = attemptsByStudent.get(String(s._id)) || [];
            const avgQuiz = sAttempts.length > 0
                ? Math.round(sAttempts.reduce((sum, x) => sum + x.scorePercent, 0) / sAttempts.length)
                : 0;
            return {
                _id: s._id,
                name: s.name,
                email: s.email,
                studentId: s.studentId || '—',
                branch: s.branch || s.department || prof?.academicInfo?.department || 'General',
                skills: prof?.skills || [],
                attemptsCount: sAttempts.length,
                avgQuizScore: avgQuiz
            };
        });

        res.status(200).json({
            success: true,
            data: roster,
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to load student skill assessments' });
    }
};

exports.endorseStudentSkill = async (req, res) => {
    try {
        const { studentUserIds } = await getVisibleStudentsForFaculty(req);
        const studentId = String(req.params.studentId || '');
        if (!studentUserIds.has(studentId)) {
            return res.status(403).json({ success: false, error: 'Student is outside your visibility scope.' });
        }

        const { skillName, level = 'Advanced' } = req.body || {};
        if (!skillName) return res.status(400).json({ success: false, error: 'Skill name is required.' });

        let prof = await StudentProfile.findOne({ user: studentId });
        if (!prof) prof = new StudentProfile({ user: studentId });

        const cleanSkill = String(skillName).trim();
        const existingIdx = (prof.skills || []).findIndex((sk) => sk.name.toLowerCase() === cleanSkill.toLowerCase());
        if (existingIdx >= 0) {
            prof.skills[existingIdx].level = level;
        } else {
            prof.skills.push({ name: cleanSkill, level, category: 'Technical' });
        }
        await prof.save();

        res.status(200).json({ success: true, message: `Updated '${cleanSkill}' (${level}) for student.`, skills: prof.skills });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to update student skill endorsement' });
    }
};

/* =======================================================
   8. PLACEMENT READINESS
   ======================================================= */
exports.getPlacementReadiness = async (req, res) => {
    try {
        const { students, studentUserIds, studentProfiles, profileByUserId } = await getVisibleStudentsForFaculty(req);
        const profileIds = studentProfiles.map((p) => p._id);

        const [apps, mocks, attempts] = await Promise.all([
            Application.find({ student: { $in: profileIds } }).lean(),
            TpoMockInterview.find({ student: { $in: Array.from(studentUserIds) } }).lean(),
            StudentAssessmentAttempt.find({ student: { $in: Array.from(studentUserIds) } }).lean()
        ]);

        const appsByProfileId = new Map();
        apps.forEach((a) => {
            const k = String(a.student);
            if (!appsByProfileId.has(k)) appsByProfileId.set(k, []);
            appsByProfileId.get(k).push(a);
        });
        const mocksByStudentId = new Map();
        mocks.forEach((m) => {
            const k = String(m.student);
            if (!mocksByStudentId.has(k)) mocksByStudentId.set(k, []);
            mocksByStudentId.get(k).push(m);
        });
        const attemptsByStudentId = new Map();
        attempts.forEach((a) => {
            const k = String(a.student);
            if (!attemptsByStudentId.has(k)) attemptsByStudentId.set(k, []);
            attemptsByStudentId.get(k).push(a);
        });

        const readinessList = students.map((s) => {
            const uid = String(s._id);
            const prof = profileByUserId.get(uid);
            const pid = prof?._id ? String(prof._id) : '';
            const cgpa = Number(prof?.academicInfo?.cgpa || 0);
            const skillsCount = (prof?.skills || []).length;
            const projectsCount = (prof?.projects || []).length;
            const certsCount = (prof?.certifications || []).length;
            const myApps = pid ? (appsByProfileId.get(pid) || []) : [];
            const myMocks = mocksByStudentId.get(uid) || [];
            const myAttempts = attemptsByStudentId.get(uid) || [];

            const mockScores = myMocks.filter((m) => typeof m.score === 'number').map((m) => m.score);
            const avgMock = mockScores.length ? Math.round(mockScores.reduce((a, b) => a + b, 0) / mockScores.length) : 0;
            const avgQuiz = myAttempts.length ? Math.round(myAttempts.reduce((a, b) => a + b.scorePercent, 0) / myAttempts.length) : 0;

            let readinessScore = 0;
            if (cgpa >= 7.5) readinessScore += 25;
            else if (cgpa >= 6.0) readinessScore += 15;
            if ((s.activeBacklogs || 0) === 0) readinessScore += 15;
            if (skillsCount >= 3) readinessScore += 20;
            else if (skillsCount > 0) readinessScore += 10;
            if (projectsCount > 0) readinessScore += 15;
            if (certsCount > 0) readinessScore += 10;
            if (avgMock >= 60 || avgQuiz >= 60) readinessScore += 15;

            return {
                _id: uid,
                name: s.name,
                email: s.email,
                branch: s.branch || s.department || prof?.academicInfo?.department || 'General',
                cgpa,
                activeBacklogs: Number(s.activeBacklogs || 0),
                placementEligible: s.placementEligible !== false,
                skillsCount,
                projectsCount,
                certsCount,
                avgMock,
                avgQuiz,
                applicationsCount: myApps.length,
                placedCount: myApps.filter((a) => a.status === 'Selected').length,
                readinessScore: Math.min(100, readinessScore)
            };
        });

        const avgReadiness = readinessList.length > 0
            ? Math.round(readinessList.reduce((s, r) => s + r.readinessScore, 0) / readinessList.length)
            : 0;

        res.status(200).json({
            success: true,
            data: readinessList,
            summary: {
                totalStudents: readinessList.length,
                placementReadyCount: readinessList.filter((r) => r.readinessScore >= 70).length,
                needsMentoringCount: readinessList.filter((r) => r.readinessScore < 50).length,
                avgReadiness
            },
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to compute placement readiness' });
    }
};

/* =======================================================
   9. LEAVE & WORKLOAD MANAGEMENT
   ======================================================= */
exports.getLeaveWorkload = async (req, res) => {
    try {
        const entries = await FacultyWorkloadLeave.find({ faculty: req.user._id }).sort({ createdAt: -1 }).lean();
        const workloads = entries.filter((e) => e.entryKind === 'workload');
        const leaves = entries.filter((e) => e.entryKind === 'leave');
        const totalWeeklyHours = workloads.reduce((s, w) => s + (w.weeklyHours || 0) + (w.labHours || 0), 0);

        res.status(200).json({
            success: true,
            workloads,
            leaves,
            summary: {
                totalCourses: workloads.length,
                totalWeeklyHours,
                pendingLeaves: leaves.filter((l) => l.status === 'Pending').length,
                approvedLeaves: leaves.filter((l) => l.status === 'Approved').length
            },
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to load leave & workload entries' });
    }
};

exports.createLeaveWorkload = async (req, res) => {
    try {
        const { entryKind } = req.body || {};
        if (!['workload', 'leave'].includes(entryKind)) {
            return res.status(400).json({ success: false, error: 'Invalid entry kind.' });
        }

        const payload = {
            ...stampFacultyScope(req),
            entryKind,
            status: entryKind === 'leave' ? 'Pending' : 'Active'
        };

        if (entryKind === 'workload') {
            if (!req.body.courseName) return res.status(400).json({ success: false, error: 'Course name is required.' });
            payload.courseName = String(req.body.courseName).trim();
            payload.subjectCode = String(req.body.subjectCode || '').trim().toUpperCase();
            payload.section = String(req.body.section || 'Section A').trim();
            payload.semester = String(req.body.semester || 'Sem 6').trim();
            payload.weeklyHours = Number(req.body.weeklyHours || 4);
            payload.labHours = Number(req.body.labHours || 2);
        } else {
            if (!req.body.startDate || !req.body.endDate) {
                return res.status(400).json({ success: false, error: 'Start and end dates are required for leave.' });
            }
            payload.leaveType = req.body.leaveType || 'Casual Leave';
            payload.startDate = String(req.body.startDate).trim();
            payload.endDate = String(req.body.endDate).trim();
            payload.substituteFaculty = String(req.body.substituteFaculty || '').trim();
            payload.reason = String(req.body.reason || '').trim();
        }

        const created = await FacultyWorkloadLeave.create(payload);
        res.status(201).json({ success: true, message: `${entryKind === 'leave' ? 'Leave application' : 'Course workload'} saved.`, data: created });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to save entry' });
    }
};

exports.deleteLeaveWorkload = async (req, res) => {
    try {
        await FacultyWorkloadLeave.findOneAndDelete({ _id: req.params.id, faculty: req.user._id });
        res.status(200).json({ success: true, message: 'Entry removed.' });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to delete entry' });
    }
};

/* =======================================================
   10. ACADEMIC REPORTS
   ======================================================= */
exports.getAcademicReports = async (req, res) => {
    try {
        const [{ students, profileByUserId }, attendanceSessions, lessons, questions, assessments, projects, pubs, workloadEntries] = await Promise.all([
            getVisibleStudentsForFaculty(req),
            FacultyAttendance.find({ faculty: req.user._id }).lean(),
            FacultyLessonPlan.find({ faculty: req.user._id }).lean(),
            FacultyQuestionBank.countDocuments({ faculty: req.user._id }),
            FacultyAssessment.find({ faculty: req.user._id }).lean(),
            FacultyProject.find({ faculty: req.user._id }).lean(),
            FacultyPublication.countDocuments({ faculty: req.user._id }),
            FacultyWorkloadLeave.find({ faculty: req.user._id }).lean()
        ]);

        const cgpas = students
            .map((s) => Number(profileByUserId.get(String(s._id))?.academicInfo?.cgpa || 0))
            .filter((n) => n > 0);
        const avgCgpa = cgpas.length > 0 ? Number((cgpas.reduce((a, b) => a + b, 0) / cgpas.length).toFixed(2)) : 0;

        const totalAttendanceRecs = attendanceSessions.reduce((s, x) => s + (x.records?.length || 0), 0);
        const presentRecs = attendanceSessions.reduce((s, x) => s + (x.records || []).filter((r) => r.status === 'Present').length, 0);
        const avgAttendance = totalAttendanceRecs > 0 ? Math.round((presentRecs / totalAttendanceRecs) * 100) : 100;

        const completedLessons = lessons.filter((l) => l.status === 'Completed').length;
        const syllabusCompletion = lessons.length > 0 ? Math.round((completedLessons / lessons.length) * 100) : 0;

        const branchMap = new Map();
        for (const s of students) {
            const b = s.branch || s.department || 'General';
            const cgpa = Number(profileByUserId.get(String(s._id))?.academicInfo?.cgpa || 0);
            if (!branchMap.has(b)) branchMap.set(b, { branch: b, students: 0, cgpas: [], eligible: 0 });
            const row = branchMap.get(b);
            row.students++;
            if (cgpa > 0) row.cgpas.push(cgpa);
            if (s.placementEligible !== false) row.eligible++;
        }

        const departmentSummary = Array.from(branchMap.values()).map((r) => ({
            branch: r.branch,
            students: r.students,
            eligible: r.eligible,
            avgCgpa: r.cgpas.length ? Number((r.cgpas.reduce((a, b) => a + b, 0) / r.cgpas.length).toFixed(2)) : 0
        }));

        res.status(200).json({
            success: true,
            data: {
                kpis: {
                    visibleStudents: students.length,
                    avgCgpa,
                    attendanceSessions: attendanceSessions.length,
                    avgAttendance,
                    syllabusCompletion,
                    totalLessons: lessons.length,
                    questionBankSize: questions,
                    assessmentsCount: assessments.length,
                    projectsSupervised: projects.length,
                    publicationsCount: pubs,
                    weeklyTeachingHours: workloadEntries.filter((w) => w.entryKind === 'workload').reduce((s, w) => s + (w.weeklyHours || 0) + (w.labHours || 0), 0)
                },
                departmentSummary
            },
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to generate academic reports' });
    }
};

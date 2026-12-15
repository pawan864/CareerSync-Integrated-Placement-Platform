const express = require('express');
const { protect, authorize } = require('../middleware/authMiddleware');
const {
    getFacultyAttendance,
    createAttendanceSession,
    updateAttendanceSession,
    deleteAttendanceSession,
    getLessonPlans,
    createLessonPlan,
    updateLessonPlan,
    deleteLessonPlan,
    getQuestionBank,
    createQuestion,
    deleteQuestion,
    getOnlineAssessments,
    createOnlineAssessment,
    recordAssessmentSubmission,
    updateAssessmentStatus,
    deleteOnlineAssessment,
    getProjects,
    createProject,
    updateProject,
    deleteProject,
    getPublications,
    createPublication,
    deletePublication,
    getStudentSkillAssessments,
    endorseStudentSkill,
    getPlacementReadiness,
    getLeaveWorkload,
    createLeaveWorkload,
    deleteLeaveWorkload,
    getAcademicReports
} = require('../controllers/facultyOpsController');

const router = express.Router();

router.use(protect, authorize('faculty', 'admin'));

router.get('/attendance', getFacultyAttendance);
router.post('/attendance', createAttendanceSession);
router.put('/attendance/:id', updateAttendanceSession);
router.delete('/attendance/:id', deleteAttendanceSession);

router.get('/lesson-plans', getLessonPlans);
router.post('/lesson-plans', createLessonPlan);
router.put('/lesson-plans/:id', updateLessonPlan);
router.delete('/lesson-plans/:id', deleteLessonPlan);

router.get('/question-bank', getQuestionBank);
router.post('/question-bank', createQuestion);
router.delete('/question-bank/:id', deleteQuestion);

router.get('/assessments', getOnlineAssessments);
router.post('/assessments', createOnlineAssessment);
router.post('/assessments/:id/submissions', recordAssessmentSubmission);
router.patch('/assessments/:id/status', updateAssessmentStatus);
router.delete('/assessments/:id', deleteOnlineAssessment);

router.get('/projects', getProjects);
router.post('/projects', createProject);
router.put('/projects/:id', updateProject);
router.delete('/projects/:id', deleteProject);

router.get('/publications', getPublications);
router.post('/publications', createPublication);
router.delete('/publications/:id', deletePublication);

router.get('/skill-assessments', getStudentSkillAssessments);
router.post('/skill-assessments/:studentId', endorseStudentSkill);

router.get('/placement-readiness', getPlacementReadiness);

router.get('/leave-workload', getLeaveWorkload);
router.post('/leave-workload', createLeaveWorkload);
router.delete('/leave-workload/:id', deleteLeaveWorkload);

router.get('/academic-reports', getAcademicReports);

module.exports = router;

const express = require('express');
const { protect, authorize } = require('../middleware/authMiddleware');
const {
    getStudentEligibility,
    applyEligibleDrive,
    getStudentAssessments,
    submitStudentAssessment,
    getStudentMockInterviews,
    requestStudentMockInterview,
    getStudentAttendanceTraining,
    enrollBootcamp,
    getStudentSkillGap,
    addStudentSkill,
    getAchievements,
    createAchievement,
    deleteAchievement,
    getDocuments,
    uploadDocument,
    deleteDocument,
    getStudentInterviewSchedule,
    getStudentSurveys,
    submitStudentSurveyResponse
} = require('../controllers/studentOpsController');

const router = express.Router();

router.use(protect, authorize('student', 'admin'));

router.get('/eligibility', getStudentEligibility);
router.post('/eligibility/apply/:opportunityId', applyEligibleDrive);

router.get('/assessments', getStudentAssessments);
router.post('/assessments/submit', submitStudentAssessment);

router.get('/mock-interviews', getStudentMockInterviews);
router.post('/mock-interviews/request', requestStudentMockInterview);

router.get('/attendance-training', getStudentAttendanceTraining);
router.post('/attendance-training/enroll/:bootcampId', enrollBootcamp);

router.get('/skill-gap', getStudentSkillGap);
router.post('/skill-gap/add-skill', addStudentSkill);

router.get('/achievements', getAchievements);
router.post('/achievements', createAchievement);
router.delete('/achievements/:id', deleteAchievement);

router.get('/documents', getDocuments);
router.post('/documents', uploadDocument);
router.delete('/documents/:id', deleteDocument);

router.get('/interview-schedule', getStudentInterviewSchedule);

router.get('/surveys', getStudentSurveys);
router.post('/surveys/:id/submit', submitStudentSurveyResponse);

module.exports = router;

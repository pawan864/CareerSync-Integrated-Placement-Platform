/**
 * Shared utility to enforce Admin-configured Student Visibility Policies
 * across TPO, Faculty, and Recruiter portals.
 */

const normalizePolicyText = (v) => String(v || '').replace(/\s+/g, ' ').trim().toLowerCase();

/**
 * Resolves visible student records for a logged-in TPO, Faculty, or Recruiter
 * based on Admin's per-account `studentAccessPolicy` (default / all / selected / none + maxStudents).
 *
 * @param {Object} params
 * @param {Object} params.viewerUser - req.user Mongoose doc or plain object
 * @param {Array} params.students - Array of User documents (role: 'student')
 * @param {Array} params.studentProfiles - Optional array of StudentProfile documents
 * @param {Function} params.applyDefaultFilterFn - Optional predicate(student) used only when mode === 'default'
 * @returns {{ students: Array, studentProfiles: Array, allowedStudentUserIds: Set<string>, policyMode: string }}
 */
const applyAdminStudentVisibilityPolicy = ({
    viewerUser,
    students = [],
    studentProfiles = [],
    applyDefaultFilterFn = null
}) => {
    const role = String(viewerUser?.role || '').toLowerCase();
    const policy = viewerUser?.studentAccessPolicy || {};
    const mode = ['default', 'all', 'selected', 'none'].includes(policy.mode) ? policy.mode : 'default';

    const maxLimitRaw = policy.maxStudents;
    const hasMaxLimit =
        maxLimitRaw !== null &&
        maxLimitRaw !== undefined &&
        maxLimitRaw !== '' &&
        !Number.isNaN(Number(maxLimitRaw)) &&
        Number(maxLimitRaw) >= 0;
    const maxLimit = hasMaxLimit ? Math.floor(Number(maxLimitRaw)) : null;

    // Admin sees everything unfiltered
    if (role === 'admin') {
        const userIds = new Set(students.map(s => s._id.toString()));
        const filteredProfiles = studentProfiles.filter(p => p.user && userIds.has(p.user.toString()));
        return { students, studentProfiles: filteredProfiles, allowedStudentUserIds: userIds, policyMode: 'all' };
    }

    let visibleStudents = [];

    if (mode === 'none') {
        visibleStudents = [];
    } else if (mode === 'selected') {
        const allowedSet = new Set(
            Array.isArray(policy.allowedStudentIds)
                ? policy.allowedStudentIds.map(id => id.toString())
                : []
        );
        visibleStudents = students.filter(s => allowedSet.has(s._id.toString()));
    } else if (mode === 'all') {
        visibleStudents = [...students];
    } else {
        // 'default' mode obeys the portal's standard scoping predicate if provided
        visibleStudents = typeof applyDefaultFilterFn === 'function'
            ? students.filter(applyDefaultFilterFn)
            : [...students];
    }

    if (maxLimit !== null) {
        visibleStudents = visibleStudents.slice(0, maxLimit);
    }

    const allowedStudentUserIds = new Set(visibleStudents.map(s => s._id.toString()));
    const visibleProfiles = studentProfiles.filter(p => {
        const uid = p.user?._id ? p.user._id.toString() : p.user?.toString();
        return Boolean(uid && allowedStudentUserIds.has(uid));
    });

    return {
        students: visibleStudents,
        studentProfiles: visibleProfiles,
        allowedStudentUserIds,
        policyMode: mode
    };
};

module.exports = {
    normalizePolicyText,
    applyAdminStudentVisibilityPolicy
};

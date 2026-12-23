import React, { useState, useEffect, useContext, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { AuthContext, TPO_ACTIVE_TAB_STORAGE_KEY } from '../context/AuthContext';
import api from '../services/api';
import usePolling from '../hooks/usePolling';
import {
    Users, Briefcase, CheckCircle2, TrendingUp, BarChart3, ShieldAlert, Home,
    RefreshCw, Building2, Calendar, Award, AlertTriangle, XCircle,
    Send, Download, Search, Check, X, BookOpen, Layers,
    Clock, ChevronRight, PieChart, Sparkles, Plus, GraduationCap,
    Menu, LogOut, ArrowLeft, LayoutDashboard, ShieldCheck, CheckSquare, FileText, FileSpreadsheet, Bell, Filter, Activity, CheckCheck, Settings, HelpCircle, Scale, Sliders, Shield, MessageSquare, Headphones, FileQuestion,
    Eye, EyeOff, Mail, Phone, Globe, MapPin, ExternalLink, Pencil, Trash2, User, Lock, KeyRound, Save } from 'lucide-react';
import {
    TpoEligibilityShortlistModule,
    TpoResumeRepositoryModule,
    TpoMockInterviewModule,
    TpoCompanyCrmModule
} from './tpo/TpoTalentModules';
import {
    TpoPlacementStatsModule,
    TpoFeedbackSurveyModule,
    TpoPpoConversionModule,
    TpoTaskCalendarModule
} from './tpo/TpoOperationsModules';

const VALID_TPO_TABS = [
    'overview', 'companies', 'analytics', 'readiness', 'students',
    'eligibility', 'resumes', 'mock-interviews', 'crm',
    'placement-stats', 'surveys', 'ppo-conversions', 'task-calendar',
    'drives', 'approvals', 'applications', 'offers', 'interviews',
    'training', 'alumni', 'reports', 'broadcasts', 'policies',
    'settings', 'support', 'igrs', 'profile'
];

const InstitutionDashboard = () => {
    const { logout, user, updateUser, loading: authLoading } = useContext(AuthContext);
    const navigate = useNavigate();

    // Active Tab Navigation (UC-25 to UC-28) — persisted across page refreshes via URL ?tab= & sessionStorage
    const [activeTab, setActiveTab] = useState(() => {
        if (typeof window !== 'undefined') {
            try {
                const urlTab = new URLSearchParams(window.location.search).get('tab');
                if (urlTab && VALID_TPO_TABS.includes(urlTab)) return urlTab;
                const savedTab = sessionStorage.getItem(TPO_ACTIVE_TAB_STORAGE_KEY);
                if (savedTab && VALID_TPO_TABS.includes(savedTab)) return savedTab;
            } catch {}
        }
        return 'overview';
    }); // 'overview' | 'companies' | 'analytics' | 'readiness' | ... | 'profile'
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [lastSyncedAt, setLastSyncedAt] = useState(new Date());
    const [isLiveSync, setIsLiveSync] = useState(true);
    const [toastMessage, setToastMessage] = useState('');

    // Real-Time TPO Notification Center (persisted per-user in MongoDB readBy + scoped localStorage)
    const tpoReaderKey = String(user?._id || user?.id || user?.email || '').trim();
    const tpoReadStorageKey = tpoReaderKey ? `careersync_tpo_read_notifs_${tpoReaderKey}` : '';
    const [tpoNotifs, setTpoNotifs] = useState([]);
    const [tpoReadIds, setTpoReadIds] = useState([]);
    const [isTpoNotifOpen, setIsTpoNotifOpen] = useState(false);
    const [selectedNotice, setSelectedNotice] = useState(null);
    const [broadcastSearch, setBroadcastSearch] = useState('');
    const [broadcastDateFilter, setBroadcastDateFilter] = useState('');
    const [broadcastHistoryFilter, setBroadcastHistoryFilter] = useState('all');
    const [broadcastCategoryFilter, setBroadcastCategoryFilter] = useState('all');
    const [broadcastViewMode, setBroadcastViewMode] = useState('all'); // 'all' | 'mine'
    const [editingCircularId, setEditingCircularId] = useState(null);
    const [deleteCircularTarget, setDeleteCircularTarget] = useState(null);
    const [deletingCircular, setDeletingCircular] = useState(false);
    const tpoNotifRef = useRef(null);
    const pendingScrollNoticeIdRef = useRef(null);

    useEffect(() => {
        if (!tpoReadStorageKey) {
            setTpoReadIds([]);
            return;
        }
        try {
            const cached = JSON.parse(localStorage.getItem(tpoReadStorageKey));
            setTpoReadIds(Array.isArray(cached) ? cached : []);
        } catch {
            setTpoReadIds([]);
        }
    }, [tpoReadStorageKey]);

    const fetchTpoNotifs = useCallback(async (signal) => {
        if (!tpoReaderKey) return;
        try {
            const res = await api.get('/notifications', {
                signal,
                params: {
                    audience: 'tpo',
                    email: user?.email || '',
                    institutionCode: user?.institutionCode || '',
                    college: user?.college || ''
                }
            });
            if (res.data?.success && Array.isArray(res.data.data)) {
                setTpoNotifs(res.data.data);
            }
        } catch (err) {
            if (err?.name !== 'CanceledError' && err?.code !== 'ERR_CANCELED') {
                console.error('Failed to fetch TPO notifications:', err);
            }
        }
    }, [tpoReaderKey, user?.email, user?.institutionCode, user?.college]);

    usePolling(fetchTpoNotifs, 5000, isLiveSync && Boolean(tpoReaderKey), [fetchTpoNotifs, isLiveSync]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (tpoNotifRef.current && !tpoNotifRef.current.contains(event.target)) {
                setIsTpoNotifOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const isTpoNotifRead = (notif) => {
        if (!notif) return true;
        if (tpoReaderKey && Array.isArray(notif.readBy) && notif.readBy.includes(tpoReaderKey)) {
            return true;
        }
        return tpoReadIds.includes(notif._id);
    };

    const tpoUnreadCount = tpoNotifs.filter(n => !isTpoNotifRead(n)).length;

    const persistLocalReadIds = (idsToAdd) => {
        setTpoReadIds(prev => {
            const merged = Array.from(new Set([...prev, ...idsToAdd]));
            if (tpoReadStorageKey) {
                try {
                    localStorage.setItem(tpoReadStorageKey, JSON.stringify(merged));
                } catch {}
            }
            return merged;
        });
    };

    const markAllTpoNotifsRead = async () => {
        const unreadIds = tpoNotifs.filter(n => !isTpoNotifRead(n)).map(n => n._id);
        if (unreadIds.length === 0) return;

        persistLocalReadIds(unreadIds);
        if (tpoReaderKey) {
            setTpoNotifs(prev => prev.map(n => ({
                ...n,
                readBy: Array.from(new Set([...(Array.isArray(n.readBy) ? n.readBy : []), tpoReaderKey]))
            })));
            try {
                await api.patch('/notifications/read-all', { reader: tpoReaderKey, ids: unreadIds });
            } catch (err) {
                console.error('Failed to mark all TPO notifications read:', err);
            }
        }
    };

    const handleTpoNotifClick = async (notif) => {
        if (!isTpoNotifRead(notif)) {
            persistLocalReadIds([notif._id]);
            if (tpoReaderKey) {
                setTpoNotifs(prev => prev.map(n => (
                    n._id === notif._id
                        ? { ...n, readBy: Array.from(new Set([...(Array.isArray(n.readBy) ? n.readBy : []), tpoReaderKey])) }
                        : n
                )));
                try {
                    await api.patch(`/notifications/${notif._id}/read`, { reader: tpoReaderKey });
                } catch (err) {
                    console.error('Failed to mark TPO notification read:', err);
                }
            }
        }
        setIsTpoNotifOpen(false);
        pendingScrollNoticeIdRef.current = notif._id;
        setBroadcastSearch('');
        setBroadcastDateFilter('');
        setBroadcastHistoryFilter('all');
        setBroadcastCategoryFilter('all');
        setBroadcastViewMode('all');
        setSelectedNotice({
            id: notif._id,
            title: notif.title,
            description: notif.description || '',
            audience: notif.targetAudienceLabel || (Array.isArray(notif.visibleTo) && notif.visibleTo.length > 0 ? notif.visibleTo.join(', ') : 'Campus Users'),
            category: notif.category || 'notices',
            date: notif.createdAt ? new Date(notif.createdAt).toISOString().split('T')[0] : '',
            time: notif.createdAt ? new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
            urgency: notif.priority === 'high' ? 'High' : 'Normal',
            dispatchedBy: notif.sender || 'System Alert',
            senderName: notif.senderName || notif.sender || 'System Alert',
            senderId: notif.senderId || `NTF-${String(notif._id || '').slice(-6).toUpperCase()}`,
            senderRole: notif.senderRole || ''
        });
        setActiveTab('broadcasts');
    };

    const handleLogout = async () => {
        await logout();
        navigate('/login?portal=TPO', { state: { portal: 'TPO' } });
    };

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token && !user) {
            navigate('/login?portal=TPO', { state: { portal: 'TPO' } });
        }
    }, [user, navigate]);

        const sidebarItems = [
        { id: 'overview', label: 'Placement Dashboard', icon: BarChart3 },
        { id: 'companies', label: 'Company Management', icon: Building2 },
        { id: 'crm', label: 'Company CRM', icon: Briefcase },
        { id: 'analytics', label: 'Placement Analytics', icon: PieChart },
        { id: 'placement-stats', label: 'Placement Statistics & Reports', icon: TrendingUp },
        { id: 'readiness', label: 'Skill Readiness Index', icon: Award },
        { id: 'students', label: 'Student Directory', icon: Users },
        { id: 'eligibility', label: 'Student Eligibility & Shortlisting', icon: CheckSquare },
        { id: 'resumes', label: 'Resume Builder & Repository', icon: FileText },
        { id: 'mock-interviews', label: 'Mock Interview Management', icon: Headphones },
        { id: 'drives', label: 'Drive Management', icon: Calendar },
        { id: 'approvals', label: 'Job & Internship Moderation', icon: CheckSquare },
        { id: 'applications', label: 'Live Applications Tracker', icon: FileText },
        { id: 'ppo-conversions', label: 'Internship-to-Placement Conversion', icon: Layers },
        { id: 'offers', label: 'Offer Letters & Verification', icon: CheckCircle2 },
        { id: 'interviews', label: 'Drive Attendance', icon: Clock },
        { id: 'training', label: 'Pre-Placement Bootcamps', icon: BookOpen },
        { id: 'surveys', label: 'Student Feedback & Survey', icon: MessageSquare },
        { id: 'task-calendar', label: 'TPO Task & Event Calendar', icon: Calendar },
        { id: 'alumni', label: 'Alumni Network & Referrals', icon: GraduationCap },
        { id: 'reports', label: 'NAAC & NIRF Audit Reports', icon: FileSpreadsheet },
        { id: 'broadcasts', label: 'Circulars & Notice Broadcast', icon: Bell },
        { id: 'policies', label: 'Placement Policies', icon: ShieldCheck },
        { id: 'settings', label: 'Settings', icon: Settings },
        { id: 'support', label: 'Help & Support Desk', icon: HelpCircle },
        { id: 'igrs', label: 'IGRS Grievance Redressal', icon: Scale },
        { id: 'profile', label: 'Profile', icon: User }
    ];

    // Dashboard Data States
    const [overviewData, setOverviewData] = useState(null);
    const [companyData, setCompanyData] = useState({ companies: [], opportunities: [] });
    const [analyticsData, setAnalyticsData] = useState(null);
    const [readinessData, setReadinessData] = useState(null);
    // 10 Additional Real-Time Modules States
    const [studentsData, setStudentsData] = useState({ students: [], summary: {} });
    const [drivesData, setDrivesData] = useState([]);
    const [approvalsData, setApprovalsData] = useState([]);
    const [applicationsData, setApplicationsData] = useState([]);
    const [offersData, setOffersData] = useState({ offers: [], metrics: {} });
    const [interviewsData, setInterviewsData] = useState([]);
    const [trainingData, setTrainingData] = useState([]);
    const [alumniData, setAlumniData] = useState([]);
    const [reportsData, setReportsData] = useState(null);
    const [broadcastsData, setBroadcastsData] = useState([]);

    // TPO Profile & Password Management States
    const profileDirtyRef = useRef(false);
    const [profileLoading, setProfileLoading] = useState(false);
    const [savingProfile, setSavingProfile] = useState(false);
    const [profileFeedback, setProfileFeedback] = useState(null);
    const [profileForm, setProfileForm] = useState({
        name: user?.name || '',
        email: user?.email || '',
        phone: user?.phone || '',
        designation: user?.designation || '',
        department: user?.department || '',
        college: user?.college || '',
        location: user?.location || '',
        gender: user?.gender || 'Unspecified',
        tpoId: user?.tpoId || '',
        institutionCode: user?.institutionCode || '',
        role: user?.role || 'tpo',
        verificationStatus: user?.verificationStatus || 'approved',
        lastLogin: user?.lastLogin || null,
        createdAt: user?.createdAt || null
    });
    const [passwordForm, setPasswordForm] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });
    const [showPasswords, setShowPasswords] = useState({
        current: false,
        next: false,
        confirm: false
    });
    const [savingPassword, setSavingPassword] = useState(false);
    const [passwordFeedback, setPasswordFeedback] = useState(null);

    useEffect(() => {
        if (!user || profileDirtyRef.current) return;
        setProfileForm((prev) => ({
            ...prev,
            name: user.name || prev.name || '',
            email: user.email || prev.email || '',
            phone: user.phone || prev.phone || '',
            designation: user.designation || prev.designation || '',
            department: user.department || prev.department || '',
            college: user.college || prev.college || '',
            location: user.location || prev.location || '',
            gender: user.gender || prev.gender || 'Unspecified',
            tpoId: user.tpoId || prev.tpoId || '',
            institutionCode: user.institutionCode || prev.institutionCode || '',
            role: user.role || prev.role || 'tpo',
            verificationStatus: user.verificationStatus || prev.verificationStatus || 'approved',
            lastLogin: user.lastLogin || prev.lastLogin || null,
            createdAt: user.createdAt || prev.createdAt || null
        }));
    }, [user]);

    const handleProfileFieldChange = (field, value) => {
        profileDirtyRef.current = true;
        setProfileFeedback(null);
        setProfileForm((prev) => ({ ...prev, [field]: value }));
    };

    const handleSaveProfile = async (e) => {
        e.preventDefault();
        setProfileFeedback(null);
        if (!String(profileForm.name || '').trim()) {
            setProfileFeedback({ type: 'error', text: 'Full name cannot be empty.' });
            return;
        }
        if (!String(profileForm.email || '').trim()) {
            setProfileFeedback({ type: 'error', text: 'Official email cannot be empty.' });
            return;
        }
        setSavingProfile(true);
        try {
            const res = await api.put('/tpo/profile', {
                name: profileForm.name,
                email: profileForm.email,
                phone: profileForm.phone,
                designation: profileForm.designation,
                department: profileForm.department,
                college: profileForm.college,
                location: profileForm.location,
                gender: profileForm.gender
            });
            if (res.data?.success && res.data?.data) {
                const updated = res.data.data;
                profileDirtyRef.current = false;
                setProfileForm((prev) => ({
                    ...prev,
                    name: updated.name || '',
                    email: updated.email || '',
                    phone: updated.phone || '',
                    designation: updated.designation || '',
                    department: updated.department || '',
                    college: updated.college || '',
                    location: updated.location || '',
                    gender: updated.gender || 'Unspecified',
                    tpoId: updated.tpoId || prev.tpoId || '',
                    institutionCode: updated.institutionCode || prev.institutionCode || ''
                }));
                updateUser(updated);
                setProfileFeedback({ type: 'success', text: res.data.message || 'Profile details updated successfully in database.' });
                showToast('TPO profile details updated in database.');
            }
        } catch (err) {
            const errMsg = err.response?.data?.error || 'Failed to update profile details.';
            setProfileFeedback({ type: 'error', text: errMsg });
            showToast(errMsg);
        } finally {
            setSavingProfile(false);
        }
    };

    const handleUpdatePassword = async (e) => {
        e.preventDefault();
        setPasswordFeedback(null);

        if (!passwordForm.currentPassword || !passwordForm.newPassword) {
            setPasswordFeedback({ type: 'error', text: 'Please enter both your current password and a new password.' });
            return;
        }
        if (passwordForm.newPassword.length < 6) {
            setPasswordFeedback({ type: 'error', text: 'New password must be at least 6 characters long.' });
            return;
        }
        if (passwordForm.newPassword !== passwordForm.confirmPassword) {
            setPasswordFeedback({ type: 'error', text: 'New password and confirm password do not match.' });
            return;
        }

        setSavingPassword(true);
        try {
            const res = await api.put('/tpo/profile/password', {
                currentPassword: passwordForm.currentPassword,
                newPassword: passwordForm.newPassword,
                confirmPassword: passwordForm.confirmPassword
            });
            if (res.data?.success) {
                setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
                setShowPasswords({ current: false, next: false, confirm: false });
                setPasswordFeedback({ type: 'success', text: res.data.message || 'Password updated successfully in database.' });
                showToast('Password updated successfully in database.');
            }
        } catch (err) {
            const errMsg = err.response?.data?.error || 'Failed to update password.';
            setPasswordFeedback({ type: 'error', text: errMsg });
            showToast(errMsg);
        } finally {
            setSavingPassword(false);
        }
    };

    useEffect(() => {
        if (activeTab !== 'broadcasts' || !pendingScrollNoticeIdRef.current) return;
        const targetId = pendingScrollNoticeIdRef.current;

        const tryScroll = () => {
            const el = document.getElementById(`tpo-notice-card-${targetId}`);
            if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                pendingScrollNoticeIdRef.current = null;
                return true;
            }
            return false;
        };

        if (tryScroll()) return;
        const t1 = setTimeout(tryScroll, 320);
        const t2 = setTimeout(tryScroll, 700);
        return () => {
            clearTimeout(t1);
            clearTimeout(t2);
        };
    }, [activeTab, broadcastsData, selectedNotice]);

    // 3 New Modules States: Settings, Help & Support, IGRS
    const [settingsData, setSettingsData] = useState({
        minCgpaCutoff: 6.5,
        maxActiveBacklogs: 0,
        maxOffersPerStudent: 2,
        dreamOfferThreshold: 12.0,
        enforceCorporateEmail: true,
        autoApproveVerifiedRecruiters: false,
        allowStudentDirectOptOut: true,
        academicYear: `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`,
        placementSeasonStatus: 'Active - Open Campus',
        emailAlerts: true,
        dailyDigest: true
    });
    const [supportData, setSupportData] = useState({
        contactInfo: {
            helplinePhone: '',
            supportEmail: '',
            officeHours: '',
            officeLocation: ''
        },
        faqs: [],
        tickets: []
    });
    const [igrsData, setIgrsData] = useState({
        summary: { total: 0, underReview: 0, hearingScheduled: 0, resolved: 0 },
        grievances: []
    });

    const [showSupportModal, setShowSupportModal] = useState(false);
    const [supportForm, setSupportForm] = useState({ subject: '', category: 'Compliance & Audit', priority: 'Medium', description: '' });
    const [showGrievanceModal, setShowGrievanceModal] = useState(false);
    const [grievanceForm, setGrievanceForm] = useState({ complainantName: '', complainantRole: 'Student', category: 'Offer Terms Alteration', subject: '', urgency: 'Normal', description: '' });

    // Filters for new modules
    const [studentSearch, setStudentSearch] = useState('');
    const [studentBranchFilter, setStudentBranchFilter] = useState('all');
    const [studentBacklogFilter, setStudentBacklogFilter] = useState('all');
    const [studentTenthMode, setStudentTenthMode] = useState('all');
    const [studentMinTenth, setStudentMinTenth] = useState('');
    const [studentTwelfthMode, setStudentTwelfthMode] = useState('all');
    const [studentMinTwelfth, setStudentMinTwelfth] = useState('');
    const [studentGradMetric, setStudentGradMetric] = useState('CGPA');
    const [studentGradMode, setStudentGradMode] = useState('all');
    const [studentMinGrad, setStudentMinGrad] = useState('');
    const [studentStatusFilter, setStudentStatusFilter] = useState('all');
    const [driveStatusFilter, setDriveStatusFilter] = useState('all');
    const [driveRoundFilter, setDriveRoundFilter] = useState('all');
    const [driveCustomRoundFilter, setDriveCustomRoundFilter] = useState('');
    const [driveCustomFilter, setDriveCustomFilter] = useState({
        search: '',
        status: 'all',
        format: 'all',
        employmentType: 'all',
        roundQuery: '',
        dateFrom: '',
        dateTo: '',
        minRegistered: '',
        hideActions: false,
        bulkStatus: '',
        bulkRound: ''
    });
    const [customDriveRoundModal, setCustomDriveRoundModal] = useState(null);
    const [applicationStatusFilter, setApplicationStatusFilter] = useState('all');
    const [applicationSearch, setApplicationSearch] = useState('');
    const [applicationCompanyFilter, setApplicationCompanyFilter] = useState('all');
    const [applicationRoundFilter, setApplicationRoundFilter] = useState('all');
    const [applicationSourceFilter, setApplicationSourceFilter] = useState('all');
    const [attendanceSearch, setAttendanceSearch] = useState('');
    const [attendanceCompanyFilter, setAttendanceCompanyFilter] = useState('all');
    const [attendanceRoundFilter, setAttendanceRoundFilter] = useState('all');
    const [attendanceStatusFilter, setAttendanceStatusFilter] = useState('all');
    const [selectedAttendanceIds, setSelectedAttendanceIds] = useState([]);
    const [showBootcampModal, setShowBootcampModal] = useState(false);
    const [bootcampForm, setBootcampForm] = useState({
        title: '', trainer: '', topicFocus: '', startDate: '', endDate: '', targetBatch: 'All Batches'
    });


    // Filter & Search States
    const [companySearch, setCompanySearch] = useState('');
    const [companyStatusFilter, setCompanyStatusFilter] = useState('all');
    const [oppSearch, setOppSearch] = useState('');
    const [oppStatusFilter, setOppStatusFilter] = useState('all');
    const [departmentFilter, setDepartmentFilter] = useState('all');

    // Modals States
    const [showScheduleModal, setShowScheduleModal] = useState(false);
    const [showCommunicateModal, setShowCommunicateModal] = useState(false);
    const initialScheduleForm = {
        title: '',
        company: '',
        type: 'Campus Drive',
        format: 'In-Person',
        employmentType: 'Full Time',
        stipend: '',
        ctc: '',
        eventDate: '',
        registrationDeadline: '',
        location: 'Main Auditorium Hall A',
        companyLocation: '',
        tenthPercent: '',
        twelfthPercent: '',
        graduationMetric: 'CGPA',
        graduationScore: '',
        maxBacklogs: '0',
        externalLink: '',
        assignedTpoName: '',
        assignedTpoContact: '',
        bondDetails: '',
        description: '',
        jdFileName: '',
        jdFileData: '',
        jdFileType: ''
    };
    const [scheduleForm, setScheduleForm] = useState(initialScheduleForm);
    const [driveVisibilityMode, setDriveVisibilityMode] = useState('all'); // 'all' | 'filtered'
    const [driveVisibilitySearch, setDriveVisibilitySearch] = useState('');
    const [driveVisibilityBranch, setDriveVisibilityBranch] = useState('all');
    const [driveVisibilityBacklogs, setDriveVisibilityBacklogs] = useState('all');
    const [driveVisibilityTenthMode, setDriveVisibilityTenthMode] = useState('all');
    const [driveVisibilityTenthCustom, setDriveVisibilityTenthCustom] = useState('');
    const [driveVisibilityTwelfthMode, setDriveVisibilityTwelfthMode] = useState('all');
    const [driveVisibilityTwelfthCustom, setDriveVisibilityTwelfthCustom] = useState('');
    const [driveVisibilityGradMetric, setDriveVisibilityGradMetric] = useState('CGPA');
    const [driveVisibilityGradMode, setDriveVisibilityGradMode] = useState('all');
    const [driveVisibilityGradCustom, setDriveVisibilityGradCustom] = useState('');
    const [driveVisibilityStatus, setDriveVisibilityStatus] = useState('all');
    const [selectedDriveStudentIds, setSelectedDriveStudentIds] = useState([]);
    const [commForm, setCommForm] = useState({
        subject: '', message: '', urgency: 'Normal', category: 'drives', customRegarding: ''
    });
    const [circularTargetRoles, setCircularTargetRoles] = useState(['student', 'recruiter']);
    const [circularStudentMode, setCircularStudentMode] = useState('all'); // 'all' | 'college' | 'specific'
    const [circularStudentColleges, setCircularStudentColleges] = useState([]);
    const [circularStudentEmails, setCircularStudentEmails] = useState([]);
    const [circularStudentSearch, setCircularStudentSearch] = useState('');
    const [noticeTargetMode, setNoticeTargetMode] = useState('all'); // 'all' | 'filtered'
    const [noticeSearch, setNoticeSearch] = useState('');
    const [noticeStatusFilter, setNoticeStatusFilter] = useState('all');
    const [noticeDomainFilter, setNoticeDomainFilter] = useState('all');
    const [noticeLocationFilter, setNoticeLocationFilter] = useState('all');
    const [selectedNoticeRecruiters, setSelectedNoticeRecruiters] = useState([]);

    // Maintenance State
    const [maintenanceInfo, setMaintenanceInfo] = useState({ isMaintenance: false, message: '' });
    const [selectedCompanyProfile, setSelectedCompanyProfile] = useState(null);
    const [selectedOpportunityProfile, setSelectedOpportunityProfile] = useState(null);
    const [selectedStudentProfile, setSelectedStudentProfile] = useState(null);
    const [selectedDriveDetails, setSelectedDriveDetails] = useState(null);
    const [jdPreviewModal, setJdPreviewModal] = useState(null);
    const jdPreviewBlobRef = useRef('');

    useEffect(() => {
        jdPreviewBlobRef.current = jdPreviewModal?.blobUrl || '';
    }, [jdPreviewModal?.blobUrl]);

    useEffect(() => {
        return () => {
            if (jdPreviewBlobRef.current && jdPreviewBlobRef.current.startsWith('blob:')) {
                URL.revokeObjectURL(jdPreviewBlobRef.current);
            }
        };
    }, []);
    const [editingDriveId, setEditingDriveId] = useState(null);
    const [confirmRemoveDrive, setConfirmRemoveDrive] = useState(null);
    const [driveVisibleStudentsModal, setDriveVisibleStudentsModal] = useState(null);
    const [driveShortlistModal, setDriveShortlistModal] = useState(null);
    const [nextProcessModal, setNextProcessModal] = useState(null);
    const [inlineCustomStatus, setInlineCustomStatus] = useState(null); // { driveId, value }

    const DRIVE_STATUS_OPTIONS = [
        'Upcoming',
        'Scheduled',
        'Registration Open',
        'Shortlisting Open',
        'Ongoing',
        'Completed',
        'Postponed',
        'Cancelled'
    ];

    const DRIVE_ROUND_OPTIONS = [
        'Registration',
        'Pre-Placement Talk',
        'Round 1: Online Assessment',
        'Round 2: Coding / Technical Test',
        'Round 3: Group Discussion',
        'Round 4: Technical Interview',
        'Round 5: HR Interview',
        'Final Selection'
    ];
    const [driveRoundCatalog, setDriveRoundCatalog] = useState(DRIVE_ROUND_OPTIONS);
    const [expandedCardRoundsId, setExpandedCardRoundsId] = useState(null);

    const getDayLabelFromDate = (dateStr) => {
        if (!dateStr) return '';
        const trimmed = String(dateStr).trim();
        const parsed = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
            ? new Date(`${trimmed}T00:00:00+05:30`)
            : new Date(trimmed);
        if (Number.isNaN(parsed.getTime())) return '';
        return parsed.toLocaleDateString('en-IN', { weekday: 'long', timeZone: 'Asia/Kolkata' });
    };

    const format12HourTime = (timeStr) => {
        if (!timeStr) return '';
        const m = /^(\d{1,2}):(\d{2})$/.exec(String(timeStr).trim());
        if (!m) return String(timeStr);
        const h = Number(m[1]);
        const suffix = h >= 12 ? 'PM' : 'AM';
        const h12 = h % 12 === 0 ? 12 : h % 12;
        return `${String(h12).padStart(2, '0')}:${m[2]} ${suffix}`;
    };

    const showToast = (msg) => {
        setToastMessage(msg);
        setTimeout(() => setToastMessage(''), 4500);
    };

    // Load All Data
    const loadAllData = async () => {
        try {
            setRefreshing(true);
            const [ovRes, compRes, anaRes, sriRes, studRes] = await Promise.allSettled([
                api.get('/tpo/overview'),
                api.get('/tpo/companies'),
                api.get('/tpo/analytics'),
                api.get('/tpo/skill-readiness'),
                api.get('/tpo/students')
            ]);

            if (ovRes.status === 'fulfilled' && ovRes.value?.data?.success) {
                setOverviewData(ovRes.value.data.data);
            }
            if (compRes.status === 'fulfilled' && compRes.value?.data?.success) {
                setCompanyData(compRes.value.data.data);
            }
            if (anaRes.status === 'fulfilled' && anaRes.value?.data?.success) {
                setAnalyticsData(anaRes.value.data.data);
            }
            if (sriRes.status === 'fulfilled' && sriRes.value?.data?.success) {
                setReadinessData(sriRes.value.data.data);
            }
            if (studRes.status === 'fulfilled' && studRes.value?.data?.success) {
                setStudentsData(studRes.value.data.data);
            }
        
            // Also refresh active tab data
            await fetchTabSpecificData(activeTab);
        } catch (err) {
            console.error('Failed to load TPO data:', err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    // Tab-specific live fetcher across ALL 17 sidebar tabs
    const fetchTabSpecificData = async (tab, isBackgroundPoll = false) => {
        try {
            if (tab === 'overview') {
                const res = await api.get('/tpo/overview');
                if (res.data?.success) setOverviewData(res.data.data);
            } else if (tab === 'companies') {
                const res = await api.get('/tpo/companies');
                if (res.data?.success) setCompanyData(res.data.data);
            } else if (tab === 'analytics') {
                const res = await api.get('/tpo/analytics');
                if (res.data?.success) setAnalyticsData(res.data.data);
            } else if (tab === 'readiness') {
                const res = await api.get('/tpo/skill-readiness');
                if (res.data?.success) setReadinessData(res.data.data);
            } else if (tab === 'students') {
                const res = await api.get('/tpo/students');
                if (res.data?.success) setStudentsData(res.data.data);
            } else if (tab === 'drives') {
                const res = await api.get('/tpo/drives/list');
                if (res.data?.success) {
                    setDrivesData(res.data.data);
                    if (Array.isArray(res.data.roundCatalog) && res.data.roundCatalog.length > 0) {
                        setDriveRoundCatalog(res.data.roundCatalog);
                    }
                }
            } else if (tab === 'approvals') {
                const res = await api.get('/tpo/approvals');
                if (res.data?.success) setApprovalsData(res.data.data);
            } else if (tab === 'applications') {
                const res = await api.get('/tpo/applications');
                if (res.data?.success) setApplicationsData(res.data.data);
            } else if (tab === 'offers') {
                const res = await api.get('/tpo/offers');
                if (res.data?.success) setOffersData(res.data.data);
            } else if (tab === 'interviews') {
                const res = await api.get('/tpo/interviews');
                if (res.data?.success) setInterviewsData(res.data.data);
            } else if (tab === 'training') {
                const res = await api.get('/tpo/training');
                if (res.data?.success) setTrainingData(res.data.data);
            } else if (tab === 'alumni') {
                const res = await api.get('/tpo/alumni');
                if (res.data?.success) setAlumniData(res.data.data);
            } else if (tab === 'reports') {
                const res = await api.get('/tpo/reports');
                if (res.data?.success) setReportsData(res.data.data);
            } else if (tab === 'broadcasts') {
                const res = await api.get('/tpo/broadcasts');
                if (res.data?.success) setBroadcastsData(res.data.data);
            } else if ((tab === 'settings' || tab === 'policies') && !isBackgroundPoll) {
                const res = await api.get('/tpo/settings');
                if (res.data?.success) setSettingsData(res.data.data);
            } else if (tab === 'support') {
                const res = await api.get('/tpo/support');
                if (res.data?.success) setSupportData(res.data.data);
            } else if (tab === 'igrs') {
                const res = await api.get('/tpo/igrs');
                if (res.data?.success) setIgrsData(res.data.data);
            } else if (tab === 'profile' && !isBackgroundPoll) {
                setProfileLoading(true);
                try {
                    const res = await api.get('/tpo/profile');
                    if (res.data?.success && res.data?.data) {
                        const p = res.data.data;
                        if (!profileDirtyRef.current) {
                            setProfileForm({
                                name: p.name || '',
                                email: p.email || '',
                                phone: p.phone || '',
                                designation: p.designation || '',
                                department: p.department || '',
                                college: p.college || '',
                                location: p.location || '',
                                gender: p.gender || 'Unspecified',
                                tpoId: p.tpoId || '',
                                institutionCode: p.institutionCode || '',
                                role: p.role || 'tpo',
                                verificationStatus: p.verificationStatus || 'approved',
                                lastLogin: p.lastLogin || null,
                                createdAt: p.createdAt || null
                            });
                        }
                        updateUser(p);
                    }
                } finally {
                    setProfileLoading(false);
                }
            }
            setLastSyncedAt(new Date());
        } catch (err) {
            if (!isBackgroundPoll) {
                console.error('Failed to fetch tab data:', err);
            }
        }
    };

    // Persist active sidebar tab in sessionStorage and URL query param so refresh keeps current page
    useEffect(() => {
        if (typeof window === 'undefined' || !VALID_TPO_TABS.includes(activeTab)) return;
        try {
            sessionStorage.setItem(TPO_ACTIVE_TAB_STORAGE_KEY, activeTab);
            const url = new URL(window.location.href);
            if (url.searchParams.get('tab') !== activeTab) {
                url.searchParams.set('tab', activeTab);
                window.history.replaceState(null, '', url.pathname + url.search + url.hash);
            }
        } catch {}
    }, [activeTab]);

    // Effect to auto-fetch immediately when tab changes
    useEffect(() => {
        fetchTabSpecificData(activeTab, false);
    }, [activeTab]);

    // Ensure student list is loaded when Schedule Drive or Dispatch Circular modal opens
    useEffect(() => {
        if ((showScheduleModal || showCommunicateModal) && (!studentsData.students || studentsData.students.length === 0)) {
            fetchTabSpecificData('students', true);
        }
    }, [showScheduleModal, showCommunicateModal]);

    const SELF_POLLING_TPO_TABS = new Set([
        'eligibility', 'resumes', 'mock-interviews', 'crm',
        'placement-stats', 'surveys', 'ppo-conversions', 'task-calendar'
    ]);
    const liveSyncInFlightRef = useRef(false);

    // Real-Time 5-Second Auto-Sync Polling + Window Focus / Visibility Sync across all 17 sidebar pages
    useEffect(() => {
        if (!isLiveSync) return;

        const runLiveSync = async () => {
            if (typeof document !== 'undefined' && document.hidden) return;
            if (liveSyncInFlightRef.current) return;
            liveSyncInFlightRef.current = true;
            try {
                if (!SELF_POLLING_TPO_TABS.has(activeTab)) {
                    await fetchTabSpecificData(activeTab, true);
                }
                if (activeTab !== 'overview') {
                    try {
                        const ovRes = await api.get('/tpo/overview');
                        if (ovRes.data?.success) setOverviewData(ovRes.data.data);
                    } catch (_) {}
                }
            } finally {
                liveSyncInFlightRef.current = false;
            }
        };

        const intervalId = setInterval(runLiveSync, 5000);
        const handleFocusOrVisible = () => {
            if (typeof document === 'undefined' || !document.hidden) {
                runLiveSync();
            }
        };

        window.addEventListener('focus', handleFocusOrVisible);
        document.addEventListener('visibilitychange', handleFocusOrVisible);

        return () => {
            clearInterval(intervalId);
            window.removeEventListener('focus', handleFocusOrVisible);
            document.removeEventListener('visibilitychange', handleFocusOrVisible);
        };
    }, [activeTab, isLiveSync]);


    const fetchMaintenance = async () => {
        try {
            const res = await api.get('/admin/access-control/public/tpo');
            if (res.data?.success && res.data.data) {
                setMaintenanceInfo({
                    isMaintenance: Boolean(res.data.data.isMaintenance),
                    message: res.data.data.maintenanceMessage || 'TPO portal is currently undergoing scheduled maintenance.'
                });
            }
        } catch (e) {}
    };

    useEffect(() => {
        if (!user?._id && !user?.id && !localStorage.getItem('token')) return;
        setOverviewData(null);
        setCompanyData({ companies: [], opportunities: [] });
        setAnalyticsData(null);
        setReadinessData(null);
        setStudentsData({ students: [], summary: {} });
        setDrivesData([]);
        setApprovalsData([]);
        setApplicationsData([]);
        setOffersData({ offers: [], metrics: {} });
        setInterviewsData([]);
        setTrainingData([]);
        setAlumniData([]);
        setReportsData(null);
        setBroadcastsData([]);
        loadAllData();
        fetchMaintenance();
    }, [user?._id, user?.id]);

    // Company Verification Action (UC-26)
    const handleVerifyCompany = async (companyId, status) => {
        if (!status) return;
        try {
            await api.put(`/tpo/companies/${companyId}/verify`, { status });
            setCompanyData(prev => ({
                ...prev,
                companies: prev.companies.map(c => c.id === companyId ? { ...c, verificationStatus: status } : c)
            }));
            setSelectedCompanyProfile(prev => (prev && prev.id === companyId ? { ...prev, verificationStatus: status } : prev));
            showToast(`Company status successfully updated to ${status}.`);
        } catch (err) {
            showToast(err.response?.data?.error || 'Failed to update company verification status.');
        }
    };

    // Opportunity Moderation Action (UC-26)
    const handleModerateOpportunity = async (oppId, status) => {
        if (!status) return;
        try {
            const normalized = status === 'active' ? 'approved' : status;
            await api.put(`/tpo/opportunities/${oppId}/moderate`, { status: normalized });
            setCompanyData(prev => ({
                ...prev,
                opportunities: prev.opportunities.map(o => (o.id === oppId || o._id === oppId) ? { ...o, moderationStatus: normalized } : o)
            }));
            setSelectedOpportunityProfile(prev => (prev && (prev.id === oppId || prev._id === oppId) ? { ...prev, moderationStatus: normalized } : prev));
            if (activeTab === 'approvals') {
                fetchTabSpecificData('approvals');
            }
            showToast(`Opportunity posting ${normalized === 'approved' ? 'approved for student applications' : `marked as ${normalized}`}.`);
        } catch (err) {
            showToast(err.response?.data?.error || 'Failed to update opportunity moderation status.');
        }
    };

    // Schedule Drive Action (UC-26)
    const handleJdFileUpload = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) {
            showToast('JD file must be 5 MB or smaller.');
            return;
        }

        const isTextLike = /\.(txt|md|csv)$/i.test(file.name) || (file.type && file.type.startsWith('text/'));
        const dataReader = new FileReader();
        dataReader.onload = (ev) => {
            const dataUrl = typeof ev.target?.result === 'string' ? ev.target.result : '';
            setScheduleForm(prev => ({
                ...prev,
                jdFileName: file.name,
                jdFileData: dataUrl,
                jdFileType: file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream')
            }));
        };
        dataReader.readAsDataURL(file);

        if (isTextLike) {
            const textReader = new FileReader();
            textReader.onload = (ev) => {
                const text = typeof ev.target?.result === 'string' ? ev.target.result : '';
                setScheduleForm(prev => ({
                    ...prev,
                    description: text || prev.description
                }));
            };
            textReader.readAsText(file);
        }
    };

    const buildJdBlobPreview = (fileName, fileData, fileType) => {
        if (!fileData) return { blobUrl: '', mime: fileType || 'application/pdf', textContent: '' };
        try {
            const base64Match = fileData.match(/^data:([^;,]+)?(?:;charset=[^;,]+)?;base64,(.*)$/);
            if (base64Match) {
                const mime = fileType || base64Match[1] || (fileName?.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream');
                const byteChars = atob(base64Match[2]);
                const byteNumbers = new Array(byteChars.length);
                for (let i = 0; i < byteChars.length; i++) {
                    byteNumbers[i] = byteChars.charCodeAt(i);
                }
                const bytes = new Uint8Array(byteNumbers);
                const blob = new Blob([bytes], { type: mime });
                const blobUrl = URL.createObjectURL(blob);
                let textContent = '';
                if (mime.startsWith('text/') || /\.(txt|md|csv)$/i.test(fileName || '')) {
                    try {
                        textContent = new TextDecoder().decode(bytes);
                    } catch (_) {}
                }
                return { blobUrl, mime, textContent };
            }
            return { blobUrl: fileData, mime: fileType || 'application/pdf', textContent: '' };
        } catch (err) {
            return { blobUrl: '', mime: fileType || 'application/pdf', textContent: '' };
        }
    };

    const closeJdPreviewModal = () => {
        if (jdPreviewModal?.blobUrl && jdPreviewModal.blobUrl.startsWith('blob:')) {
            URL.revokeObjectURL(jdPreviewModal.blobUrl);
        }
        setJdPreviewModal(null);
    };

    const openJdFile = (driveObj) => {
        if (!driveObj) return;
        if (jdPreviewModal?.blobUrl && jdPreviewModal.blobUrl.startsWith('blob:')) {
            URL.revokeObjectURL(jdPreviewModal.blobUrl);
        }
        const fileName = driveObj.jdFileName || 'Job_Description.pdf';
        const { blobUrl, mime, textContent } = buildJdBlobPreview(fileName, driveObj.jdFileData, driveObj.jdFileType);
        setJdPreviewModal({
            driveId: driveObj.id,
            company: driveObj.company,
            role: driveObj.role,
            fileName,
            fileType: mime,
            blobUrl,
            textContent: textContent || driveObj.description || '',
            hasAttachment: Boolean(driveObj.jdFileData && blobUrl)
        });
    };

    const handleAttachJdToExistingDrive = (driveId, e) => {
        const file = e.target.files?.[0];
        if (!file || !driveId) return;
        if (file.size > 5 * 1024 * 1024) {
            showToast('JD file must be 5 MB or smaller.');
            return;
        }
        const reader = new FileReader();
        reader.onload = async (ev) => {
            const dataUrl = typeof ev.target?.result === 'string' ? ev.target.result : '';
            const resolvedType = file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream');
            try {
                const res = await api.patch(`/tpo/drives/${driveId}/jd`, {
                    jdFileName: file.name,
                    jdFileData: dataUrl,
                    jdFileType: resolvedType
                });
                if (res.data?.success) {
                    const saved = res.data.data || {};
                    setDrivesData(prev => prev.map(d => (d.id === driveId ? { ...d, ...saved } : d)));
                    setSelectedDriveDetails(prev => (prev && prev.id === driveId ? { ...prev, ...saved } : prev));
                    openJdFile({
                        id: driveId,
                        company: jdPreviewModal?.company || '',
                        role: jdPreviewModal?.role || '',
                        jdFileName: saved.jdFileName || file.name,
                        jdFileData: saved.jdFileData || dataUrl,
                        jdFileType: saved.jdFileType || resolvedType,
                        description: saved.description || jdPreviewModal?.textContent || ''
                    });
                    showToast('JD file uploaded and ready to view.');
                }
            } catch (err) {
                showToast(err.response?.data?.error || 'Failed to upload JD file.');
            }
        };
        reader.readAsDataURL(file);
    };

    const handleOpenEditDriveModal = (drv) => {
        if (!drv) return;
        setEditingDriveId(drv.id);
        setScheduleForm({
            title: drv.role || '',
            company: drv.company || '',
            type: 'Campus Drive',
            format: drv.format || 'In-Person',
            employmentType: drv.employmentType || 'Full Time',
            stipend: drv.stipend || '',
            ctc: drv.ctc || '',
            eventDate: drv.date || '',
            registrationDeadline: drv.registrationDeadline || '',
            location: drv.venue || 'Main Auditorium Hall A',
            companyLocation: drv.companyLocation || '',
            tenthPercent: drv.eligibility?.tenthPercent || '',
            twelfthPercent: drv.eligibility?.twelfthPercent || '',
            graduationMetric: drv.eligibility?.graduationMetric || 'CGPA',
            graduationScore: drv.eligibility?.graduationScore || '',
            maxBacklogs: drv.eligibility?.maxBacklogs ?? '0',
            externalLink: drv.externalLink || '',
            assignedTpoName: drv.assignedTpoName || '',
            assignedTpoContact: drv.assignedTpoContact || '',
            bondDetails: drv.bondDetails || '',
            description: drv.description || '',
            jdFileName: drv.jdFileName || '',
            jdFileData: drv.jdFileData || '',
            jdFileType: drv.jdFileType || ''
        });
        setDriveVisibilityMode(drv.visibilityMode || 'all');
        setDriveVisibilitySearch('');
        setDriveVisibilityBranch(drv.visibilityBranchFilter || 'all');
        setDriveVisibilityBacklogs('all');
        setDriveVisibilityTenthMode('all');
        setDriveVisibilityTenthCustom('');
        setDriveVisibilityTwelfthMode('all');
        setDriveVisibilityTwelfthCustom('');
        setDriveVisibilityGradMetric('CGPA');
        setDriveVisibilityGradMode('all');
        setDriveVisibilityGradCustom('');
        setDriveVisibilityStatus(drv.visibilityStatusFilter || 'all');
        setSelectedDriveStudentIds(Array.isArray(drv.visibleStudentIds) ? drv.visibleStudentIds : []);
        setShowScheduleModal(true);
    };

    const resetScheduleModal = () => {
        setShowScheduleModal(false);
        setEditingDriveId(null);
        setScheduleForm(initialScheduleForm);
        setDriveVisibilityMode('all');
        setDriveVisibilitySearch('');
        setDriveVisibilityBranch('all');
        setDriveVisibilityBacklogs('all');
        setDriveVisibilityTenthMode('all');
        setDriveVisibilityTenthCustom('');
        setDriveVisibilityTwelfthMode('all');
        setDriveVisibilityTwelfthCustom('');
        setDriveVisibilityGradMetric('CGPA');
        setDriveVisibilityGradMode('all');
        setDriveVisibilityGradCustom('');
        setDriveVisibilityStatus('all');
        setSelectedDriveStudentIds([]);
    };

    const handleScheduleDriveSubmit = async (e) => {
        e.preventDefault();
        try {
            const hasVisibilityCriteria =
                driveVisibilityMode === 'filtered' ||
                driveVisibilityStatus !== 'all' ||
                driveVisibilityBranch !== 'all' ||
                driveVisibilityBacklogs !== 'all' ||
                driveVisibilityTenthMode !== 'all' ||
                driveVisibilityTwelfthMode !== 'all' ||
                driveVisibilityGradMode !== 'all' ||
                driveVisibilitySearch.trim() !== '' ||
                selectedDriveStudentIds.length > 0;

            const visibleStudentIds = selectedDriveStudentIds.length > 0
                ? selectedDriveStudentIds
                : hasVisibilityCriteria
                ? filteredDriveVisibleStudents.map(s => s.id)
                : [];

            if (hasVisibilityCriteria && visibleStudentIds.length === 0) {
                showToast('No matching students found for the selected drive visibility filter.');
                return;
            }

            const payload = {
                ...scheduleForm,
                tenthPercent: scheduleForm.tenthPercent || resolvedDriveTenth,
                twelfthPercent: scheduleForm.twelfthPercent || resolvedDriveTwelfth,
                graduationMetric: resolvedDriveGradMetric,
                graduationScore: scheduleForm.graduationScore || resolvedDriveGrad,
                maxBacklogs: driveVisibilityBacklogs !== 'all' ? driveVisibilityBacklogs : scheduleForm.maxBacklogs,
                visibilityMode: hasVisibilityCriteria ? 'filtered' : 'all',
                visibleStudentIds,
                visibilityStatusFilter: driveVisibilityStatus,
                visibilityBranchFilter: driveVisibilityBranch
            };

            if (editingDriveId) {
                await api.put(`/tpo/drives/${editingDriveId}`, payload);
                showToast(`Drive details for ${scheduleForm.company} updated successfully!`);
                const editedId = editingDriveId;
                resetScheduleModal();
                const [_, refreshedRes] = await Promise.all([
                    loadAllData(),
                    api.get('/tpo/drives/list')
                ]);
                if (refreshedRes?.data?.success) {
                    setDrivesData(refreshedRes.data.data);
                    const updatedCard = (refreshedRes.data.data || []).find(d => d.id === editedId);
                    if (updatedCard && selectedDriveDetails?.id === editedId) {
                        setSelectedDriveDetails(updatedCard);
                    }
                }
            } else {
                await api.post('/tpo/drives', payload);
                showToast(`Recruitment drive for ${scheduleForm.company} scheduled successfully!`);
                resetScheduleModal();
                setDriveStatusFilter('all');
                await Promise.all([loadAllData(), fetchTabSpecificData('drives')]);
            }
        } catch (err) {
            showToast(err.response?.data?.error || 'Failed to save recruitment drive.');
        }
    };

    // Recruiter Communication Action (UC-26)
    
    // Live action handlers for new modules
    const handleToggleStudentEligibility = async (id, action) => {
        if (!action && action !== undefined) return;
        try {
            const payload = action ? { action } : {};
            const res = await api.patch(`/tpo/students/${id}/eligibility`, payload);
            if (res.data?.success) {
                const nextStatus = res.data.eligibilityStatus || action || (res.data.eligible ? 'approved' : 'disqualified');
                const updatedEligible = typeof res.data.eligible === 'boolean'
                    ? res.data.eligible
                    : nextStatus === 'approved' || nextStatus === 'active';
                const updatedActive = typeof res.data.isActive === 'boolean'
                    ? res.data.isActive
                    : nextStatus !== 'inactive';
                setSelectedStudentProfile(prev => (prev && prev.id === id
                    ? { ...prev, eligible: updatedEligible, isActive: updatedActive, eligibilityStatus: nextStatus }
                    : prev));
                showToast(res.data.message || 'Student eligibility updated.');
                fetchTabSpecificData('students');
            }
        } catch (err) {
            showToast(err.response?.data?.error || 'Failed to update student eligibility.');
        }
    };

    const handleUpdateDriveStatus = async (id, status, driveObj = null) => {
        if (status === '__remove__') {
            setConfirmRemoveDrive(driveObj || drivesData.find(d => d.id === id) || { id, company: 'Selected Drive', role: '' });
            return;
        }
        if (status === '__custom_status__') {
            const currentVal = driveObj?.status || drivesData.find(d => d.id === id)?.status || '';
            setInlineCustomStatus({
                driveId: id,
                value: DRIVE_STATUS_OPTIONS.includes(currentVal) ? '' : currentVal
            });
            return;
        }
        const cleanStatus = typeof status === 'string' ? status.trim() : '';
        if (!cleanStatus) {
            showToast('Please enter a valid status.');
            return;
        }
        try {
            const res = await api.patch(`/tpo/drives/${id}/status`, { status: cleanStatus });
            if (res.data?.success) {
                setDrivesData(prev => prev.map(d => (d.id === id ? { ...d, status: cleanStatus } : d)));
                setSelectedDriveDetails(prev => (prev && prev.id === id ? { ...prev, status: cleanStatus } : prev));
                setInlineCustomStatus(prev => (prev && prev.driveId === id ? null : prev));
                showToast(res.data.message || `Drive status updated to "${cleanStatus}".`);
                fetchTabSpecificData('drives');
            }
        } catch (err) {
            showToast(err.response?.data?.error || 'Failed to update drive status.');
        }
    };

    const renderDriveStatusSelectControl = (drv, compact = false) => {
        if (!drv) return null;
        const statusChoices = Array.from(new Set([
            ...DRIVE_STATUS_OPTIONS,
            drv.status
        ].filter(Boolean)));
        const isEditingCustom = inlineCustomStatus?.driveId === drv.id;

        return (
            <div className="flex flex-col items-end gap-1.5">
                <div className="flex items-center space-x-2">
                    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-md ${
                        drv.status === 'Completed' ? 'bg-emerald-100 text-emerald-800' :
                        drv.status === 'Ongoing' ? 'bg-indigo-100 text-indigo-800' :
                        drv.status === 'Postponed' ? 'bg-amber-100 text-amber-800' :
                        drv.status === 'Cancelled' ? 'bg-rose-100 text-rose-800' :
                        drv.status === 'Registration Open' ? 'bg-cyan-100 text-cyan-800' :
                        DRIVE_STATUS_OPTIONS.includes(drv.status) ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800 border border-purple-200'
                    }`}>
                        {drv.status}
                    </span>
                    <select
                        value={drv.status}
                        onChange={(e) => handleUpdateDriveStatus(drv.id, e.target.value, drv)}
                        className={compact
                            ? 'px-2.5 py-1 text-xs border border-gray-200 rounded-lg text-gray-700 bg-gray-50 focus:outline-none cursor-pointer'
                            : 'py-1.5 px-3 bg-white border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer'
                        }
                    >
                        {statusChoices.map((st) => (
                            <option key={st} value={st}>{st}</option>
                        ))}
                        <option value="__custom_status__" className="font-bold text-indigo-700">+ Custom (Type Text)...</option>
                        <option value="__remove__" className="text-rose-600 font-bold">Remove Drive</option>
                    </select>
                </div>
                {isEditingCustom && (
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            handleUpdateDriveStatus(drv.id, inlineCustomStatus.value, drv);
                        }}
                        className="flex items-center space-x-1.5 bg-indigo-50 p-1.5 rounded-lg border border-indigo-200"
                    >
                        <input
                            type="text"
                            autoFocus
                            required
                            maxLength={80}
                            placeholder="Type custom status..."
                            value={inlineCustomStatus.value}
                            onChange={(e) => setInlineCustomStatus(prev => (prev ? { ...prev, value: e.target.value } : prev))}
                            className="px-2 py-1 text-xs bg-white border border-indigo-200 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 w-36"
                        />
                        <button
                            type="submit"
                            className="px-2.5 py-1 bg-blue-900 hover:bg-blue-950 text-white rounded-md text-[11px] font-bold cursor-pointer"
                        >
                            Save
                        </button>
                        <button
                            type="button"
                            onClick={() => setInlineCustomStatus(null)}
                            className="px-2 py-1 bg-white hover:bg-gray-100 text-gray-700 border border-gray-200 rounded-md text-[11px] font-semibold cursor-pointer"
                        >
                            Cancel
                        </button>
                    </form>
                )}
            </div>
        );
    };

    const handleConfirmRemoveDrive = async () => {
        if (!confirmRemoveDrive?.id) return;
        const targetId = confirmRemoveDrive.id;
        try {
            const res = await api.delete(`/tpo/drives/${targetId}`);
            if (res.data?.success) {
                setDrivesData(prev => prev.filter(d => d.id !== targetId));
                if (selectedDriveDetails?.id === targetId) {
                    setSelectedDriveDetails(null);
                }
                setConfirmRemoveDrive(null);
                showToast(res.data.message || 'Drive removed permanently.');
                loadAllData();
            }
        } catch (err) {
            showToast(err.response?.data?.error || 'Failed to remove drive.');
        }
    };

    const syncUpdatedDrive = (updatedDrive) => {
        if (!updatedDrive?.id) return;
        setDrivesData(prev => prev.map(d => (d.id === updatedDrive.id ? updatedDrive : d)));
        setSelectedDriveDetails(prev => (prev && prev.id === updatedDrive.id ? updatedDrive : prev));
        setDriveShortlistModal(prev => (prev && prev.drive?.id === updatedDrive.id ? { ...prev, drive: updatedDrive } : prev));
        setNextProcessModal(prev => (prev && prev.drive?.id === updatedDrive.id ? { ...prev, drive: updatedDrive } : prev));
    };

    const handleUpdateDriveRound = async (driveId, currentRound) => {
        if (!driveId || !currentRound) return;
        const cleanRound = String(currentRound).trim();
        try {
            const res = await api.patch(`/tpo/drives/${driveId}/round`, { currentRound: cleanRound });
            if (res.data?.success && res.data.data) {
                syncUpdatedDrive(res.data.data);
                if (Array.isArray(res.data.roundCatalog) && res.data.roundCatalog.length > 0) {
                    setDriveRoundCatalog(res.data.roundCatalog);
                } else {
                    setDriveRoundCatalog(prev => (prev.includes(cleanRound) ? prev : [...prev, cleanRound]));
                }
                showToast(res.data.message || `Drive round updated to ${cleanRound}.`);
            }
        } catch (err) {
            showToast(err.response?.data?.error || 'Failed to update drive round.');
        }
    };

    const handleRemoveDriveRound = async (driveId, roundName) => {
        if (!driveId || !roundName) return;
        try {
            const res = await api.delete(`/tpo/drives/${driveId}/rounds`, { data: { roundName } });
            if (res.data?.success && res.data.data) {
                syncUpdatedDrive(res.data.data);
                showToast(res.data.message || `Round "${roundName}" removed from drive.`);
            }
        } catch (err) {
            showToast(err.response?.data?.error || 'Failed to remove round from drive.');
        }
    };

    const handleRemoveGlobalRound = async (roundName) => {
        if (!roundName) return;
        try {
            const res = await api.delete('/tpo/drives/rounds', { data: { roundName } });
            if (res.data?.success) {
                if (Array.isArray(res.data.data)) setDrivesData(res.data.data);
                if (Array.isArray(res.data.roundCatalog)) setDriveRoundCatalog(res.data.roundCatalog);
                if (driveRoundFilter === roundName) setDriveRoundFilter('all');
                showToast(res.data.message || `Round "${roundName}" removed.`);
            }
        } catch (err) {
            showToast(err.response?.data?.error || 'Failed to remove round.');
        }
    };

    const handleOpenDriveShortlistModal = async (drv, initialSubTab = 'registered') => {
        if (!drv) return;
        setDriveShortlistModal({
            drive: drv,
            subTab: initialSubTab,
            search: '',
            roundFilter: 'all',
            statusFilter: 'all',
            selectedStudentIds: [],
            bulkRound: drv.currentRound || 'Round 1: Online Assessment',
            bulkStatus: 'Shortlisted',
            notifyStudents: true,
            submitting: false
        });
        if (!studentsData.students || studentsData.students.length === 0) {
            try {
                const res = await api.get('/tpo/students');
                if (res.data?.success) setStudentsData(res.data.data);
            } catch (err) {
                console.error('Failed to load students for shortlisting:', err);
            }
        }
    };

    const handleShortlistCandidates = async ({
        driveId,
        studentIds,
        shortlistStatus,
        round,
        updateDriveRound = false,
        notifyStudents = true
    }) => {
        if (!driveId || !Array.isArray(studentIds) || studentIds.length === 0) {
            showToast('Please select at least one candidate.');
            return;
        }
        setDriveShortlistModal(prev => (prev ? { ...prev, submitting: true } : prev));
        try {
            const res = await api.post(`/tpo/drives/${driveId}/shortlist`, {
                studentIds,
                shortlistStatus,
                round,
                updateDriveRound,
                notifyStudents
            });
            if (res.data?.success && res.data.data) {
                syncUpdatedDrive(res.data.data);
                setDriveShortlistModal(prev => (prev ? {
                    ...prev,
                    drive: res.data.data,
                    selectedStudentIds: [],
                    subTab: 'registered',
                    submitting: false
                } : prev));
                showToast(res.data.message || 'Candidate shortlist updated.');
            }
        } catch (err) {
            showToast(err.response?.data?.error || 'Failed to update candidate shortlist.');
            setDriveShortlistModal(prev => (prev ? { ...prev, submitting: false } : prev));
        }
    };

    const handleOpenNextProcessModal = (drv) => {
        if (!drv) return;
        const currIdx = DRIVE_ROUND_OPTIONS.indexOf(drv.currentRound || 'Registration');
        const suggestedRound = currIdx >= 0 && currIdx < DRIVE_ROUND_OPTIONS.length - 1
            ? DRIVE_ROUND_OPTIONS[currIdx + 1]
            : (drv.nextProcess?.roundName || 'Round 4: Technical Interview');
        setNextProcessModal({
            drive: drv,
            roundName: drv.nextProcess?.roundName || suggestedRound,
            customRoundName: '',
            scheduledDate: drv.nextProcess?.scheduledDate || drv.date || '',
            scheduledTime: drv.nextProcess?.scheduledTime || '10:00',
            venue: drv.nextProcess?.venue || drv.venue || '',
            instructions: drv.nextProcess?.instructions || '',
            updateCurrentRound: true,
            promoteShortlisted: true,
            notifyStudents: true,
            submitting: false
        });
    };

    const handleScheduleNextProcessSubmit = async (e) => {
        e.preventDefault();
        if (!nextProcessModal?.drive?.id) return;
        const effectiveRound = nextProcessModal.roundName === '__custom__'
            ? nextProcessModal.customRoundName.trim()
            : nextProcessModal.roundName;
        if (!effectiveRound || !nextProcessModal.scheduledDate) {
            showToast('Please specify next round name and scheduled date.');
            return;
        }
        setNextProcessModal(prev => (prev ? { ...prev, submitting: true } : prev));
        try {
            const res = await api.post(`/tpo/drives/${nextProcessModal.drive.id}/next-process`, {
                roundName: effectiveRound,
                scheduledDate: nextProcessModal.scheduledDate,
                scheduledTime: nextProcessModal.scheduledTime,
                venue: nextProcessModal.venue,
                instructions: nextProcessModal.instructions,
                updateCurrentRound: nextProcessModal.updateCurrentRound,
                promoteShortlisted: nextProcessModal.promoteShortlisted,
                notifyStudents: nextProcessModal.notifyStudents
            });
            if (res.data?.success && res.data.data) {
                syncUpdatedDrive(res.data.data);
                setNextProcessModal(null);
                showToast(res.data.message || 'Next process scheduled successfully.');
            }
        } catch (err) {
            showToast(err.response?.data?.error || 'Failed to schedule next process.');
            setNextProcessModal(prev => (prev ? { ...prev, submitting: false } : prev));
        }
    };

    const handleOpenDriveEligibleStudents = async (drv) => {
        if (!drv) return;
        const needsFetch = !studentsData.students || studentsData.students.length === 0;
        setDriveVisibleStudentsModal({ drive: drv, search: '', viewMode: 'eligible', loading: needsFetch });
        try {
            const res = await api.get('/tpo/students');
            if (res.data?.success) {
                setStudentsData(res.data.data);
            }
        } catch (err) {
            console.error('Failed to load students for drive:', err);
        } finally {
            setDriveVisibleStudentsModal(prev => (prev ? { ...prev, loading: false } : prev));
        }
    };

    const getEligibleStudentsForDrive = (drv, searchStr = '', viewMode = 'eligible') => {
        const allStudents = studentsData.students || [];
        if (!drv) return [];

        let list = allStudents;
        if (viewMode !== 'all') {
            if (drv.visibilityMode === 'filtered' && Array.isArray(drv.visibleStudentIds) && drv.visibleStudentIds.length > 0) {
                const allowedIds = new Set(drv.visibleStudentIds.map(id => String(id)));
                list = allStudents.filter(s => allowedIds.has(String(s.id)));
            } else {
                list = allStudents.filter(s =>
                    matchesStudentEligibilityCriteria(s, {
                        search: '',
                        branch: drv.visibilityBranchFilter || 'all',
                        maxBacklogs: drv.eligibility?.maxBacklogs ?? 'all',
                        minTenth: drv.eligibility?.tenthPercent || '',
                        minTwelfth: drv.eligibility?.twelfthPercent || '',
                        gradMetric: drv.eligibility?.graduationMetric || 'CGPA',
                        minGrad: drv.eligibility?.graduationScore || '',
                        status: drv.visibilityStatusFilter && drv.visibilityStatusFilter !== 'all' ? drv.visibilityStatusFilter : 'drive_eligible',
                        allowMissingScores: true
                    })
                );
            }
        }

        const q = searchStr.toLowerCase().trim();
        if (!q) return list;
        return list.filter(s =>
            (s.name || '').toLowerCase().includes(q) ||
            (s.rollNo || '').toLowerCase().includes(q) ||
            (s.branch || '').toLowerCase().includes(q) ||
            (s.email || '').toLowerCase().includes(q)
        );
    };

    const handleAdvanceApplicationStage = async (id, nextStatus) => {
        try {
            const res = await api.patch(`/tpo/applications/${id}/stage`, { stage: nextStatus, status: nextStatus });
            if (res.data?.success) {
                showToast(res.data.message || `Application updated to ${nextStatus}.`);
                fetchTabSpecificData('applications');
            }
        } catch (err) {
            showToast(err.response?.data?.error || 'Failed to update application stage.');
        }
    };

    const handleVerifyOffer = async (id) => {
        try {
            const res = await api.patch(`/tpo/offers/${id}/verify`);
            if (res.data?.success) {
                showToast(res.data.message || 'Offer verified and logged.');
                fetchTabSpecificData('offers');
            }
        } catch (err) {
            showToast('Failed to verify offer.');
        }
    };

    const handleMarkAttendance = async (id, attendance) => {
        try {
            const res = await api.patch(`/tpo/interviews/${id}/attendance`, { attendance });
            if (res.data?.success) {
                showToast(res.data.message || `Attendance set to ${attendance}.`);
                fetchTabSpecificData('interviews');
            }
        } catch (err) {
            showToast(err.response?.data?.error || 'Failed to mark drive attendance.');
        }
    };

    const handleBulkMarkAttendance = async (attendance) => {
        if (selectedAttendanceIds.length === 0) {
            showToast('Please select at least one candidate.');
            return;
        }
        try {
            const res = await api.patch('/tpo/interviews/bulk/attendance', {
                slotIds: selectedAttendanceIds,
                attendance
            });
            if (res.data?.success) {
                setSelectedAttendanceIds([]);
                showToast(res.data.message || `${selectedAttendanceIds.length} candidate(s) marked ${attendance}.`);
                fetchTabSpecificData('interviews');
            }
        } catch (err) {
            showToast(err.response?.data?.error || 'Failed to bulk mark attendance.');
        }
    };

    const handleCreateBootcampSubmit = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/tpo/training', bootcampForm);
            if (res.data?.success) {
                showToast(res.data.message || 'Bootcamp launched successfully!');
                setShowBootcampModal(false);
                setBootcampForm({ title: '', trainer: '', topicFocus: '', startDate: '', endDate: '', targetBatch: 'All Batches' });
                fetchTabSpecificData('training');
            }
        } catch (err) {
            showToast('Failed to launch bootcamp.');
        }
    };

    const handleUpdateBootcampStatus = async (id, status) => {
        try {
            const res = await api.patch(`/tpo/training/${id}/status`, { status });
            if (res.data?.success) {
                showToast(res.data.message || `Bootcamp status updated to ${status}.`);
                fetchTabSpecificData('training');
            }
        } catch (err) {
            showToast(err.response?.data?.error || 'Failed to update bootcamp status.');
        }
    };

    const handleConnectAlumni = async (alm) => {
        try {
            const res = await api.post(`/tpo/alumni/${alm.id}/connect`);
            if (res.data?.success) {
                showToast(res.data.message || `Invitation dispatched to ${alm.name}.`);
            }
        } catch (err) {
            showToast(err.response?.data?.error || 'Failed to send invitation.');
        }
    };

    // Action handlers for Settings, Support, and IGRS
    const handleSaveSettings = async (e) => {
        if (e) e.preventDefault();
        try {
            const res = await api.post('/tpo/settings', settingsData);
            if (res.data?.success) {
                if (res.data.data) setSettingsData(res.data.data);
                showToast(res.data.message || 'Institutional placement policies saved!');
            }
        } catch (err) {
            showToast(err.response?.data?.error || 'Failed to save institutional placement policies.');
        }
    };

    const handleCreateSupportTicket = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/tpo/support/tickets', supportForm);
            if (res.data?.success) {
                showToast(res.data.message || 'Support ticket logged.');
                setShowSupportModal(false);
                setSupportForm({ subject: '', category: 'Compliance & Audit', priority: 'Medium', description: '' });
                fetchTabSpecificData('support');
            }
        } catch (err) {
            showToast(err.response?.data?.error || 'Failed to submit support ticket.');
        }
    };

    const handleCreateGrievance = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/tpo/igrs', grievanceForm);
            if (res.data?.success) {
                showToast(res.data.message || 'Official grievance logged.');
                setShowGrievanceModal(false);
                setGrievanceForm({ complainantName: '', complainantRole: 'Student', category: 'Offer Terms Alteration', subject: '', urgency: 'Normal', description: '' });
                fetchTabSpecificData('igrs');
            }
        } catch (err) {
            showToast(err.response?.data?.error || 'Failed to file grievance.');
        }
    };

    const handleUpdateGrievanceStatusAction = async (id, status, resolutionRemarks) => {
        try {
            const res = await api.patch(`/tpo/igrs/${id}/status`, { status, resolutionRemarks });
            if (res.data?.success) {
                showToast(res.data.message || 'Grievance updated.');
                fetchTabSpecificData('igrs');
            }
        } catch (err) {
            showToast(err.response?.data?.error || 'Failed to update grievance status.');
        }
    };

    const resetNoticeModal = () => {
        setShowCommunicateModal(false);
        setEditingCircularId(null);
        setCommForm({ subject: '', message: '', urgency: 'Normal', category: 'drives', customRegarding: '' });
        setCircularTargetRoles(['student', 'recruiter']);
        setCircularStudentMode('all');
        setCircularStudentColleges([]);
        setCircularStudentEmails([]);
        setCircularStudentSearch('');
        setNoticeTargetMode('all');
        setNoticeSearch('');
        setNoticeStatusFilter('all');
        setNoticeDomainFilter('all');
        setNoticeLocationFilter('all');
        setSelectedNoticeRecruiters([]);
    };

    const handleEditCircular = (item) => {
        setEditingCircularId(item.id);
        const existingCat = (item.category || 'notices').toLowerCase();
        const isCustomOther = existingCat === 'message' && Boolean(item.regardingLabel);
        const roles = Array.isArray(item.visibleTo)
            ? item.visibleTo.filter(r => ['admin', 'student', 'recruiter'].includes(r))
            : ['student', 'recruiter'];

        setCommForm({
            subject: (item.title || '').replace(/^\[TPO Official Notice\]\s*/i, ''),
            message: item.description || '',
            urgency: item.urgency === 'High' ? 'High' : 'Normal',
            category: isCustomOther ? 'other' : existingCat,
            customRegarding: isCustomOther ? item.regardingLabel : ''
        });
        setCircularTargetRoles(roles.length > 0 ? roles : ['student']);
        setCircularStudentMode(item.studentTargetMode || 'all');
        setCircularStudentColleges(Array.isArray(item.targetColleges) ? item.targetColleges : []);
        setCircularStudentEmails(Array.isArray(item.targetStudentEmails) ? item.targetStudentEmails : []);
        setCircularStudentSearch('');
        setShowCommunicateModal(true);
    };

    const handleDeleteCircular = (item) => {
        if (!item?.id) return;
        setDeleteCircularTarget(item);
    };

    const confirmDeleteCircular = async () => {
        if (!deleteCircularTarget?.id || deletingCircular) return;
        setDeletingCircular(true);
        const targetId = deleteCircularTarget.id;
        try {
            await api.delete(`/tpo/broadcasts/${targetId}`);
            setBroadcastsData(prev => prev.filter(item => item.id !== targetId));
            setTpoNotifs(prev => prev.filter(n => n._id !== targetId));
            if (selectedNotice?.id === targetId) setSelectedNotice(null);
            setDeleteCircularTarget(null);
            showToast('Circular deleted successfully!');
        } catch (err) {
            showToast(err.response?.data?.error || 'Failed to delete circular.');
        } finally {
            setDeletingCircular(false);
        }
    };

    const handleCommunicateSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingCircularId || activeTab === 'broadcasts') {
                if (circularTargetRoles.length === 0) {
                    showToast('Please select at least one recipient (Admin, Students, or Recruiters).');
                    return;
                }
                if (circularTargetRoles.includes('student')) {
                    if (circularStudentMode === 'college' && circularStudentColleges.length === 0) {
                        showToast('Please select at least one college for Student targeting.');
                        return;
                    }
                    if (circularStudentMode === 'specific' && circularStudentEmails.length === 0) {
                        showToast('Please select at least one specific student.');
                        return;
                    }
                }
            }

            if (editingCircularId) {
                await api.put(`/tpo/broadcasts/${editingCircularId}`, {
                    title: commForm.subject,
                    message: commForm.message,
                    urgency: commForm.urgency,
                    category: commForm.category,
                    customRegarding: commForm.customRegarding,
                    targetRoles: circularTargetRoles,
                    studentTargetMode: circularStudentMode,
                    selectedStudentColleges: circularStudentColleges,
                    selectedStudentEmails: circularStudentEmails
                });
                showToast('Circular updated successfully!');
            } else if (activeTab === 'broadcasts') {
                const res = await api.post('/tpo/broadcasts', {
                    title: commForm.subject,
                    message: commForm.message,
                    urgency: commForm.urgency,
                    category: commForm.category,
                    customRegarding: commForm.customRegarding,
                    targetRoles: circularTargetRoles,
                    studentTargetMode: circularStudentMode,
                    selectedStudentColleges: circularStudentColleges,
                    selectedStudentEmails: circularStudentEmails
                });
                showToast(res.data?.message || 'Circular successfully dispatched!');
            } else {
                const hasActiveFilters =
                    noticeTargetMode === 'filtered' ||
                    noticeStatusFilter !== 'all' ||
                    noticeDomainFilter !== 'all' ||
                    noticeLocationFilter !== 'all' ||
                    noticeSearch.trim() !== '';

                const targetIds = selectedNoticeRecruiters.length > 0
                    ? selectedNoticeRecruiters
                    : hasActiveFilters
                    ? filteredNoticeRecipients.map(c => c.id)
                    : [];

                if (hasActiveFilters && targetIds.length === 0) {
                    showToast('No matching recruiters found for the selected filter.');
                    return;
                }

                const res = await api.post('/tpo/communicate', {
                    ...commForm,
                    recipientMode: hasActiveFilters ? 'filtered' : 'all',
                    recipientIds: targetIds,
                    statusFilter: noticeStatusFilter,
                    domainFilter: noticeDomainFilter,
                    locationFilter: noticeLocationFilter,
                    searchQuery: noticeSearch
                });
                showToast(res.data?.message || 'Notice successfully dispatched and logged!');
            }
            resetNoticeModal();
            fetchTabSpecificData('broadcasts');
            fetchTpoNotifs();
        } catch (err) {
            showToast(err.response?.data?.error || 'Failed to dispatch notice.');
        }
    };

    // Export Analytics Report (UC-27)
    const handleExportReport = async () => {
        let ana = analyticsData;
        let sri = readinessData;
        if (!ana || !sri) {
            try {
                const [anaRes, sriRes] = await Promise.all([
                    api.get('/tpo/analytics'),
                    api.get('/tpo/skill-readiness')
                ]);
                if (anaRes.data?.success) {
                    ana = anaRes.data.data;
                    setAnalyticsData(ana);
                }
                if (sriRes.data?.success) {
                    sri = sriRes.data.data;
                    setReadinessData(sri);
                }
            } catch (_) {}
        }
        if (!ana) {
            showToast('Unable to fetch placement report data.');
            return;
        }
        const csvRows = [
            ['CareerSync Institutional Placement & Analytics Report'],
            [`Generated Date: ${new Date().toLocaleDateString()}`],
            [`Institution: ${user?.college || 'CareerSync Institution'} (TPO Cell)`],
            [''],
            ['--- BRANCH-WISE PLACEMENT SUMMARY ---'],
            ['Branch', 'Total Students', 'Placed Students', 'Placement Rate (%)', 'Average CTC (LPA)', 'Highest CTC (LPA)'],
            ...(ana.branchWise || []).map(b => [b.branch, b.total, b.placed, `${b.rate}%`, `${b.avgCtc} LPA`, `${b.highestCtc} LPA`]),
            [''],
            ['--- SALARY BANDS DISTRIBUTION ---'],
            ['Salary Band', 'Number of Students', 'Percentage (%)'],
            ...(ana.salaryBands || []).map(s => [s.band, s.students, `${s.percentage}%`]),
            [''],
            ['--- SKILL READINESS INDEX (SRI) SUMMARY ---'],
            ['Department', 'Students Count', 'Aggregate SRI Score', 'Readiness Status', 'Identified Gaps'],
            ...(sri?.departmentIndices || []).map(d => [d.department, d.studentsCount, `${d.aggregateScore}%`, d.status, d.identifiedGaps?.join('; ')])
        ];

        const csvContent = "data:text/csv;charset=utf-8," + csvRows.map(e => e.join(",")).join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `CareerSync_Placement_Report_${new Date().getFullYear()}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast('Institutional placement report downloaded successfully.');
    };

    if (maintenanceInfo.isMaintenance && user?.role !== 'admin') {
        return (
            <div className="min-h-screen w-full bg-[#0a0f1d] flex flex-col items-center justify-center p-6 text-center text-white font-sans">
                <div className="max-w-md w-full bg-[#111827] border border-amber-500/30 p-8 rounded-2xl shadow-2xl space-y-5">
                    <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto text-amber-400">
                        <ShieldAlert className="w-8 h-8 animate-bounce" />
                    </div>
                    <div>
                        <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase bg-amber-500/15 text-amber-400 border border-amber-500/30 inline-block mb-3">
                            Scheduled Maintenance
                        </span>
                        <h2 className="text-2xl font-bold text-white">TPO Portal Offline</h2>
                        <p className="text-xs text-gray-300 mt-3 p-3.5 rounded-xl bg-black/40 border border-gray-800">
                            {maintenanceInfo.message}
                        </p>
                    </div>
                    <button onClick={fetchMaintenance} className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-black font-bold text-xs flex items-center justify-center space-x-2">
                        <RefreshCw className="w-4 h-4" />
                        <span>Check Status Again</span>
                    </button>
                </div>
            </div>
        );
    }

    const metrics = overviewData?.metrics || {
        totalStudents: 0,
        eligibleStudents: 0,
        totalApplications: 0,
        totalInternships: 0,
        totalOffers: 0,
        totalCompanies: 0,
        activeCampusDrives: 0,
        placementRate: 0,
        highestPackage: "0.0 LPA",
        averagePackage: "0.0 LPA",
        medianPackage: "0.0 LPA",
        averageSkillReadiness: "0.0%"
    };

    const drives = overviewData?.upcomingDrives || [];
    const companies = companyData.companies || [];
    const opportunities = companyData.opportunities || [];
    const analytics = analyticsData || {};
    const readiness = readinessData || {};

    const filteredCompanies = companies.filter(c => {
        const q = companySearch.toLowerCase();
        const matchesSearch = (c.companyName || '').toLowerCase().includes(q) ||
                              (c.recruiterName || '').toLowerCase().includes(q) ||
                              (c.location || '').toLowerCase().includes(q) ||
                              (c.corporateEmail || '').toLowerCase().includes(q) ||
                              (c.industryType || '').toLowerCase().includes(q);
        const matchesStatus = companyStatusFilter === 'all' || c.verificationStatus === companyStatusFilter;
        return matchesSearch && matchesStatus;
    });

    const filteredNoticeRecipients = companies.filter(c => {
        const q = noticeSearch.toLowerCase().trim();
        const matchesSearch = !q ||
                              (c.companyName || '').toLowerCase().includes(q) ||
                              (c.recruiterName || '').toLowerCase().includes(q) ||
                              (c.location || '').toLowerCase().includes(q) ||
                              (c.industryType || '').toLowerCase().includes(q) ||
                              (c.corporateEmail || '').toLowerCase().includes(q);
        const status = c.verificationStatus || 'pending';
        const matchesStatus = noticeStatusFilter === 'all' || status === noticeStatusFilter;
        const matchesDomain = noticeDomainFilter === 'all' || (c.industryType || 'Not Specified') === noticeDomainFilter;
        const matchesLocation = noticeLocationFilter === 'all' || (c.location || 'Not Specified') === noticeLocationFilter;
        return matchesSearch && matchesStatus && matchesDomain && matchesLocation;
    });

    const filteredOpportunities = opportunities.filter(o => {
        const q = oppSearch.toLowerCase();
        const matchesSearch = (o.title || '').toLowerCase().includes(q) ||
                              (o.companyName || o.company?.companyName || '').toLowerCase().includes(q) ||
                              (o.location || '').toLowerCase().includes(q) ||
                              (o.type || '').toLowerCase().includes(q) ||
                              (o.industryDomain || '').toLowerCase().includes(q);
        const matchesStatus = oppStatusFilter === 'all' || o.moderationStatus === oppStatusFilter;
        return matchesSearch && matchesStatus;
    });

    const matchesStudentEligibilityCriteria = (s, {
        search = '',
        branch = 'all',
        maxBacklogs = 'all',
        minTenth = '',
        minTwelfth = '',
        gradMetric = 'CGPA',
        minGrad = '',
        status = 'all',
        allowMissingScores = false
    }) => {
        const q = search.toLowerCase().trim();
        const matchSearch = !q ||
            (s.name || '').toLowerCase().includes(q) ||
            (s.rollNo || '').toLowerCase().includes(q) ||
            (s.email || '').toLowerCase().includes(q);
        const matchBranch = branch === 'all' || (s.branch || '').includes(branch);
        const matchBacklogs = maxBacklogs === 'all' || maxBacklogs === 'Any' || Number(s.backlogs ?? 0) <= Number(maxBacklogs);
        const hasTenth = s.tenthPercent !== null && s.tenthPercent !== undefined && s.tenthPercent !== '' && !Number.isNaN(Number(s.tenthPercent));
        const matchTenth = String(minTenth).trim() === ''
            ? true
            : hasTenth ? Number(s.tenthPercent) >= Number(minTenth) : allowMissingScores;
        const hasTwelfth = s.twelfthPercent !== null && s.twelfthPercent !== undefined && s.twelfthPercent !== '' && !Number.isNaN(Number(s.twelfthPercent));
        const matchTwelfth = String(minTwelfth).trim() === ''
            ? true
            : hasTwelfth ? Number(s.twelfthPercent) >= Number(minTwelfth) : allowMissingScores;

        let matchGrad = true;
        const minGradStr = String(minGrad).trim();
        if (minGradStr !== '') {
            const numericMin = Number.parseFloat(minGradStr);
            if (!Number.isNaN(numericMin)) {
                if (gradMetric === 'CGPA') {
                    const hasCgpa = s.cgpa !== 'N/A' && s.cgpa !== null && s.cgpa !== undefined && s.cgpa !== '' && !Number.isNaN(Number(s.cgpa));
                    matchGrad = hasCgpa ? Number(s.cgpa) >= numericMin : allowMissingScores;
                } else {
                    const hasGradPct = s.graduationPercent !== null && s.graduationPercent !== undefined && s.graduationPercent !== '' && !Number.isNaN(Number(s.graduationPercent));
                    matchGrad = hasGradPct ? Number(s.graduationPercent) >= numericMin : allowMissingScores;
                }
            }
        }

        const eligStatus = s.eligibilityStatus || (s.isActive === false ? 'inactive' : s.eligible ? 'approved' : 'disqualified');
        let matchStatus = true;
        if (status === 'eligible') {
            matchStatus = s.eligible && eligStatus === 'approved' && s.isActive !== false;
        } else if (status === 'drive_eligible') {
            // Exclude administratively restricted students; drive academic cutoffs determine per-drive eligibility
            matchStatus = s.isActive !== false && !['blocked', 'blacklisted', 'hold', 'inactive'].includes(eligStatus);
        } else if (status === 'blocked') {
            matchStatus = eligStatus === 'blocked';
        } else if (status === 'disqualified') {
            matchStatus = eligStatus === 'disqualified';
        } else if (status === 'active') {
            matchStatus = s.isActive !== false && eligStatus !== 'inactive';
        } else if (status === 'inactive') {
            matchStatus = s.isActive === false || eligStatus === 'inactive';
        } else if (status === 'hold') {
            matchStatus = eligStatus === 'hold';
        } else if (status === 'blacklisted') {
            matchStatus = eligStatus === 'blacklisted';
        }

        return matchSearch && matchBranch && matchBacklogs && matchTenth && matchTwelfth && matchGrad && matchStatus;
    };

    const PERCENT_FILTER_PRESETS = ['50', '60', '70', '75', '85'];
    const CGPA_FILTER_PRESETS = ['5.5', '6.0', '6.5', '7.5', '8.5'];

    const resolveFilterThreshold = (mode, customVal) => (
        mode === 'all' ? '' : mode === 'custom' ? customVal : mode
    );

    const renderThresholdSelect = ({
        label,
        mode,
        onModeChange,
        customValue,
        onCustomChange,
        isCgpa = false,
        allLabel = 'All',
        customPlaceholder = 'Enter custom value'
    }) => {
        const presets = isCgpa ? CGPA_FILTER_PRESETS : PERCENT_FILTER_PRESETS;
        return (
            <div className="space-y-1">
                {label && <label className="block text-[10px] font-bold uppercase text-gray-500">{label}</label>}
                <select
                    value={mode}
                    onChange={(e) => onModeChange(e.target.value)}
                    className="w-full py-1.5 px-2.5 bg-white border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                >
                    <option value="all">{allLabel}</option>
                    {presets.map((p) => (
                        <option key={p} value={p}>
                            Greater than {p}{isCgpa ? ' CGPA' : '%'}
                        </option>
                    ))}
                    <option value="custom">Custom</option>
                </select>
                {mode === 'custom' && (
                    <input
                        type="number"
                        min="0"
                        max={isCgpa ? '10' : '100'}
                        step="0.1"
                        placeholder={customPlaceholder}
                        value={customValue}
                        onChange={(e) => onCustomChange(e.target.value)}
                        className="w-full py-1 px-2.5 bg-white border border-blue-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                )}
            </div>
        );
    };

    const resolvedStudentTenth = resolveFilterThreshold(studentTenthMode, studentMinTenth);
    const resolvedStudentTwelfth = resolveFilterThreshold(studentTwelfthMode, studentMinTwelfth);
    const resolvedStudentGrad = resolveFilterThreshold(studentGradMode, studentMinGrad);

    const hasActiveDriveFilters =
        driveVisibilityMode === 'filtered' ||
        driveVisibilityStatus !== 'all' ||
        driveVisibilityBranch !== 'all' ||
        driveVisibilityBacklogs !== 'all' ||
        driveVisibilityTenthMode !== 'all' ||
        driveVisibilityTwelfthMode !== 'all' ||
        driveVisibilityGradMode !== 'all' ||
        Boolean(driveVisibilitySearch.trim());

    const resolvedDriveTenth = driveVisibilityTenthMode !== 'all'
        ? resolveFilterThreshold(driveVisibilityTenthMode, driveVisibilityTenthCustom)
        : (hasActiveDriveFilters ? scheduleForm.tenthPercent : '');
    const resolvedDriveTwelfth = driveVisibilityTwelfthMode !== 'all'
        ? resolveFilterThreshold(driveVisibilityTwelfthMode, driveVisibilityTwelfthCustom)
        : (hasActiveDriveFilters ? scheduleForm.twelfthPercent : '');
    const resolvedDriveGradMetric = driveVisibilityGradMode !== 'all'
        ? driveVisibilityGradMetric
        : scheduleForm.graduationMetric;
    const resolvedDriveGrad = driveVisibilityGradMode !== 'all'
        ? resolveFilterThreshold(driveVisibilityGradMode, driveVisibilityGradCustom)
        : (hasActiveDriveFilters ? scheduleForm.graduationScore : '');
    const resolvedDriveBacklogs = driveVisibilityBacklogs !== 'all'
        ? driveVisibilityBacklogs
        : (hasActiveDriveFilters ? scheduleForm.maxBacklogs : 'all');

    const filteredDriveVisibleStudents = hasActiveDriveFilters
        ? (studentsData.students || []).filter(s =>
            matchesStudentEligibilityCriteria(s, {
                search: driveVisibilitySearch,
                branch: driveVisibilityBranch,
                maxBacklogs: resolvedDriveBacklogs,
                minTenth: resolvedDriveTenth,
                minTwelfth: resolvedDriveTwelfth,
                gradMetric: resolvedDriveGradMetric,
                minGrad: resolvedDriveGrad,
                status: driveVisibilityStatus
            })
        )
        : (studentsData.students || []);

    const filteredDepartments = (readiness.departmentIndices || []).filter(d => {
        return departmentFilter === 'all' || String(d?.department || '').toLowerCase().includes(departmentFilter.toLowerCase());
    });

    return (
        <div className="flex flex-col h-screen w-full max-w-[100vw] overflow-hidden bg-gray-50 font-sans">
            {/* Maintenance Banner */}
            {maintenanceInfo.isMaintenance && (
                <div className="bg-amber-500 text-black font-semibold text-xs px-4 py-2 flex items-center justify-between z-50 shadow-md shrink-0">
                    <div className="flex items-center space-x-2">
                        <ShieldAlert className="w-4 h-4 shrink-0" />
                        <span>MAINTENANCE MODE ACTIVE: TPO portal is currently undergoing scheduled maintenance.</span>
                    </div>
                </div>
            )}

            {/* TOAST ALERT */}
            {toastMessage && (
                <div className="fixed bottom-6 right-6 z-50 bg-[#0f172a] text-white px-5 py-3 rounded-xl shadow-2xl border border-blue-500/30 flex items-center space-x-3 text-sm animate-slide-up">
                    <Sparkles className="w-5 h-5 text-blue-400 shrink-0" />
                    <span>{toastMessage}</span>
                </div>
            )}

            <div className="flex flex-1 overflow-hidden">
                {/* SIDEBAR */}
                <aside
                    className={`fixed md:relative h-full bg-[#1e3a8a] flex flex-col z-30 shadow-2xl transition-[width,transform] duration-200 ${
                        sidebarCollapsed ? 'w-64 md:w-20' : 'w-64'
                    } ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
                >
                    <div className="absolute inset-0 bg-gradient-to-b from-[#1e3a8a]/90 via-[#1e3a8a]/80 to-[#172554] z-0"></div>

                    {/* Brand */}
                    <div className={`h-20 flex items-center border-b border-blue-900/50 relative z-10 bg-black/30 shadow-inner ${
                        sidebarCollapsed ? 'md:justify-center md:px-2 px-6' : 'px-6'
                    }`}>
                        <div className={`w-8 h-8 bg-gradient-to-br from-amber-400 to-orange-500 rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(245,158,11,0.4)] shrink-0 ${
                            sidebarCollapsed ? 'mr-3 md:mr-0' : 'mr-3'
                        }`}>
                            <span className="text-white font-bold text-lg">C</span>
                        </div>
                        <div className={sidebarCollapsed ? 'md:hidden' : ''}>
                            <h2 className="text-xl font-bold tracking-tight text-white">Career<span className="text-amber-400">Sync</span></h2>
                            <span className="text-[10px] uppercase tracking-widest text-blue-300 font-semibold">TPO Portal</span>
                        </div>
                    </div>

                    {/* Institution Code badge & Sidebar Collapse Toggle */}
                    <div className={`py-3.5 border-b border-blue-900/40 relative z-10 bg-black/10 ${
                        sidebarCollapsed ? 'px-5 md:px-2' : 'px-5'
                    }`}>
                        <div className={`flex items-center gap-2 ${sidebarCollapsed ? 'justify-between md:justify-center' : 'justify-between'}`}>
                            {!user && authLoading ? (
                                <div className={`h-4 w-32 rounded bg-white/15 animate-pulse ${sidebarCollapsed ? 'md:hidden' : ''}`} />
                            ) : (
                                <p className={`text-xs font-bold text-white truncate ${sidebarCollapsed ? 'md:hidden' : ''}`} title={user?.college || 'Institution Portal'}>
                                    {user?.college || 'Institution Portal'}
                                </p>
                            )}
                            <button
                                type="button"
                                onClick={() => {
                                    if (typeof window !== 'undefined' && window.innerWidth < 768) {
                                        setMobileMenuOpen(false);
                                    } else {
                                        setSidebarCollapsed(prev => !prev);
                                    }
                                }}
                                className="p-1.5 rounded-lg text-blue-200 hover:text-white hover:bg-white/15 border border-white/10 transition-colors cursor-pointer shrink-0"
                                title={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
                                aria-label={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
                            >
                                <Menu className="w-4 h-4" />
                            </button>
                        </div>
                        <div className={`flex items-center space-x-1.5 mt-1.5 ${sidebarCollapsed ? 'md:hidden' : ''}`}>
                            {!user && authLoading ? (
                                <div className="h-5 w-24 rounded-md bg-amber-400/15 animate-pulse" />
                            ) : (
                                <span className="text-[10px] font-semibold text-amber-300 bg-amber-400/10 px-2 py-0.5 rounded-md border border-amber-400/20">
                                    {user?.institutionCode ? `Code: ${user.institutionCode}` : 'Placement Cell'}
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Navigation */}
                    <nav className={`flex-1 overflow-y-auto slim-scrollbar py-4 space-y-1 relative z-10 ${sidebarCollapsed ? 'px-3 md:px-2' : 'px-3'}`}>
                        <button
                            type="button"
                            onClick={() => { setMobileMenuOpen(false); navigate('/'); }}
                            title="Homepage"
                            className={`w-full flex items-center py-2.5 rounded-lg text-xs font-semibold transition-all duration-200 active:scale-95 text-left cursor-pointer text-white bg-white/10 hover:bg-white/20 border border-white/15 mb-2 ${
                                sidebarCollapsed ? 'px-3 md:justify-center md:px-2' : 'px-3'
                            }`}
                        >
                            <Home className={`w-4 h-4 shrink-0 text-amber-300 ${sidebarCollapsed ? 'mr-3 md:mr-0' : 'mr-3'}`} />
                            <span className={`truncate ${sidebarCollapsed ? 'md:hidden' : ''}`}>Homepage</span>
                        </button>
                        <div className="border-b border-blue-800/60 pb-2 mb-2" />
                        {sidebarItems.map(item => (
                            <button
                                key={item.id}
                                onClick={() => { setActiveTab(item.id); setMobileMenuOpen(false); }}
                                title={item.label}
                                className={`w-full flex items-center py-2.5 rounded-lg text-xs font-semibold transition-all duration-200 active:scale-95 text-left cursor-pointer ${
                                    sidebarCollapsed ? 'px-3 md:justify-center md:px-2' : 'px-3'
                                } ${
                                    activeTab === item.id
                                        ? 'bg-white text-blue-900 shadow-md font-bold'
                                        : 'text-blue-100 hover:bg-white/10 hover:text-white'
                                }`}
                            >
                                <item.icon className={`w-4 h-4 shrink-0 ${sidebarCollapsed ? 'mr-3 md:mr-0' : 'mr-3'} ${activeTab === item.id ? 'text-blue-600' : 'text-blue-200'}`} />
                                <span className={`truncate ${sidebarCollapsed ? 'md:hidden' : ''}`}>{item.label}</span>
                            </button>
                        ))}
                    </nav>

                    {/* Officer Profile & Sign Out */}
                    <div className={`p-4 border-t border-blue-900/50 relative z-10 bg-black/20 space-y-3 ${sidebarCollapsed ? 'md:px-2' : ''}`}>
                        <button
                            type="button"
                            onClick={() => { setActiveTab('profile'); setMobileMenuOpen(false); }}
                            title="Open TPO Profile"
                            className={`w-full flex items-center space-x-3 text-left rounded-lg p-1.5 -m-1.5 hover:bg-white/10 transition-colors cursor-pointer ${sidebarCollapsed ? 'md:justify-center md:space-x-0' : ''}`}
                        >
                            <div className="w-8 h-8 rounded-full bg-blue-500/30 border border-blue-400/40 flex items-center justify-center text-white font-bold text-xs shrink-0" title={user?.name || 'Placement Officer'}>
                                {user?.name ? user.name.charAt(0).toUpperCase() : (!authLoading ? 'T' : '')}
                            </div>
                            <div className={`overflow-hidden ${sidebarCollapsed ? 'md:hidden' : ''}`}>
                                {!user && authLoading ? (
                                    <div className="space-y-1.5 py-0.5">
                                        <div className="h-3.5 w-28 rounded bg-white/15 animate-pulse" />
                                        <div className="h-2.5 w-24 rounded bg-blue-300/20 animate-pulse" />
                                    </div>
                                ) : (
                                    <>
                                        <p className="text-xs font-bold text-white truncate">{user?.name || 'Placement Officer'}</p>
                                        <p className="text-[10px] text-blue-300 truncate">{user?.designation || 'Placement Cell Head'}</p>
                                    </>
                                )}
                            </div>
                        </button>
                        <button 
                            onClick={handleLogout}
                            title="Sign Out"
                            className={`w-full flex items-center justify-center py-2 px-3 bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white rounded-lg transition-all duration-200 active:scale-95 text-xs font-semibold border border-red-500/20 hover:border-red-500 hover:shadow-[0_0_12px_rgba(239,68,68,0.4)] group cursor-pointer ${
                                sidebarCollapsed ? 'md:px-2' : ''
                            }`}
                        >
                            <LogOut className={`w-4 h-4 group-hover:-translate-x-1 transition-transform ${sidebarCollapsed ? 'mr-2 md:mr-0' : 'mr-2'}`} />
                            <span className={sidebarCollapsed ? 'md:hidden' : ''}>Sign Out</span>
                        </button>
                    </div>
                </aside>

                {/* Mobile Overlay */}
                {mobileMenuOpen && (
                    <div 
                        className="fixed inset-0 bg-black/50 z-20 md:hidden" 
                        onClick={() => setMobileMenuOpen(false)}
                    />
                )}

                {/* Main Content Area */}
                <div className="flex-1 flex flex-col relative z-10 overflow-hidden bg-[#f8fafc]">
                    {/* Top Bar */}
                    <header className="h-16 md:h-20 bg-white border-b border-gray-200 flex items-center justify-between px-4 md:px-8 z-20 shadow-sm shrink-0">
                        <div className="flex items-center space-x-3">
                            <button 
                                onClick={() => setMobileMenuOpen(true)} 
                                className="md:hidden p-2 -ml-2 text-gray-500 hover:text-gray-800 rounded-lg hover:bg-gray-100 cursor-pointer"
                            >
                                <Menu className="w-6 h-6" />
                            </button>
                            <div>
                                <h1 className="text-base font-bold text-gray-900 leading-tight">
                                    {activeTab === 'overview' && 'Placement Dashboard'}
                                    {activeTab === 'companies' && 'Company Management'}
                                    {activeTab === 'analytics' && 'Placement Analytics'}
                                    {activeTab === 'readiness' && 'Skill Readiness Index'}
                                    {activeTab === 'students' && 'Student Directory & Eligibility Matrix'}
                                    {activeTab === 'drives' && 'Campus Recruitment Drives & Calendar'}
                                    {activeTab === 'approvals' && 'Job & Internship Moderation Hub'}
                                    {activeTab === 'applications' && 'Live Student Applications Tracker'}
                                    {activeTab === 'offers' && 'Offer Letters & Verification Hub'}
                                    {activeTab === 'interviews' && 'Drive Attendance'}
                                    {activeTab === 'training' && 'Pre-Placement Bootcamps & Drills'}
                                    {activeTab === 'alumni' && 'Alumni Network & Referrals'}
                                    {activeTab === 'reports' && 'NAAC & NIRF Institutional Reports'}
                                    {activeTab === 'broadcasts' && 'Circulars & Notice Broadcast'}
                                    {activeTab === 'policies' && 'Placement Policies'}
                                    {activeTab === 'settings' && 'Institutional Settings'}
                                    {activeTab === 'support' && 'Help & TPO Support Desk'}
                                    {activeTab === 'igrs' && 'Integrated Grievance Redressal System (IGRS)'}
                                    {activeTab === 'profile' && 'TPO Profile & Security'}
                                </h1>
                            </div>
                        </div>

                        {/* Top Right Quick Actions */}
                        <div className="flex items-center space-x-2 md:space-x-3">
                            <button
                                onClick={() => setIsLiveSync(prev => !prev)}
                                className={`hidden lg:flex items-center space-x-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                                    isLiveSync
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : 'bg-gray-100 text-gray-500 border-gray-200'
                                }`}
                                title={isLiveSync ? 'Real-time 5s sync active (click to pause)' : 'Real-time sync paused (click to resume)'}
                            >
                                <span className={`w-2 h-2 rounded-full ${isLiveSync ? 'bg-emerald-500 animate-ping' : 'bg-gray-400'}`}></span>
                                <span>{isLiveSync ? 'LIVE' : 'PAUSED'}</span>
                                <span className="text-[10px] font-normal opacity-80">
                                    • {lastSyncedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                </span>
                            </button>
                            {/* TPO Notification Bell beside Schedule Drive (left side) */}
                            <div ref={tpoNotifRef} className="relative">
                                <button
                                    type="button"
                                    onClick={() => setIsTpoNotifOpen(prev => !prev)}
                                    className="relative p-2 bg-white hover:bg-gray-100 text-gray-700 border border-gray-200 rounded-xl transition-all cursor-pointer shadow-sm active:scale-95"
                                    title="Notifications & Campus Alerts"
                                    aria-label="Notifications"
                                >
                                    <Bell className="w-4 h-4 text-blue-900" />
                                    {tpoUnreadCount > 0 && (
                                        <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 bg-red-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-white shadow-sm">
                                            {tpoUnreadCount > 9 ? '9+' : tpoUnreadCount}
                                        </span>
                                    )}
                                </button>

                                <AnimatePresence>
                                    {isTpoNotifOpen && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 8, scale: 0.96 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={{ opacity: 0, y: 8, scale: 0.96 }}
                                            transition={{ duration: 0.15 }}
                                            className="absolute top-full mt-2.5 right-0 w-[320px] sm:w-[390px] bg-white border border-gray-200 rounded-2xl shadow-2xl overflow-hidden z-50 text-left"
                                        >
                                            <div className="p-3.5 border-b border-gray-100 bg-slate-50 flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <Bell className="w-4 h-4 text-blue-900" />
                                                    <h3 className="font-bold text-xs sm:text-sm text-gray-900">TPO Notifications</h3>
                                                    {tpoUnreadCount > 0 && (
                                                        <span className="text-[10px] bg-red-50 text-red-600 border border-red-200 px-2 py-0.5 rounded-full font-bold">
                                                            {tpoUnreadCount} unread
                                                        </span>
                                                    )}
                                                </div>
                                                {tpoUnreadCount > 0 && (
                                                    <button
                                                        type="button"
                                                        onClick={markAllTpoNotifsRead}
                                                        className="text-xs text-blue-700 hover:text-blue-900 font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                                                    >
                                                        <CheckCheck className="w-3.5 h-3.5" />
                                                        <span>Mark all read</span>
                                                    </button>
                                                )}
                                            </div>

                                            <div className="max-h-[340px] overflow-y-auto divide-y divide-gray-100 slim-scrollbar">
                                                {tpoNotifs.length === 0 ? (
                                                    <div className="py-10 px-4 text-center text-gray-400">
                                                        <Bell className="w-7 h-7 mx-auto mb-2 text-gray-300 stroke-1" />
                                                        <p className="text-xs font-medium text-gray-500">No notifications yet</p>
                                                        <p className="text-[11px] text-gray-400 mt-0.5">Real-time drive, circular & grievance alerts appear here.</p>
                                                    </div>
                                                ) : (
                                                    tpoNotifs.map(notif => {
                                                        const isRead = isTpoNotifRead(notif);
                                                        return (
                                                            <div
                                                                key={notif._id}
                                                                onClick={() => handleTpoNotifClick(notif)}
                                                                className={`p-3.5 hover:bg-slate-50 transition-colors cursor-pointer flex gap-3 items-start ${!isRead ? 'bg-red-50/40' : 'bg-white'}`}
                                                            >
                                                                <div className={`w-8 h-8 rounded-lg shrink-0 flex items-center justify-center ${
                                                                    !isRead
                                                                        ? 'bg-red-100 text-red-600 border border-red-200'
                                                                        : 'bg-slate-100 text-slate-500 border border-slate-200'
                                                                }`}>
                                                                    <Bell className="w-4 h-4" />
                                                                </div>
                                                                <div className="flex-1 min-w-0">
                                                                    <div className="flex items-center justify-between gap-1.5 mb-0.5">
                                                                        <span className={`text-xs truncate ${!isRead ? 'font-bold text-gray-900' : 'font-medium text-gray-600'}`}>
                                                                            {notif.title}
                                                                        </span>
                                                                        {!isRead && (
                                                                            <span className="w-2 h-2 rounded-full bg-red-600 shrink-0" title="Unread"></span>
                                                                        )}
                                                                    </div>
                                                                    <p className="text-[11px] text-gray-500 line-clamp-2 leading-relaxed">
                                                                        {notif.description}
                                                                    </p>
                                                                    <div className="flex items-center justify-between mt-1 text-[10px] text-gray-400">
                                                                        <span>{notif.sender || 'System Alert'}</span>
                                                                        <span>
                                                                            {notif.createdAt ? new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recent'}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        );
                                                    })
                                                )}
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                            <button
                                onClick={() => setShowScheduleModal(true)}
                                className="px-3 py-1.5 md:px-4 md:py-2 bg-blue-900 hover:bg-blue-950 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-md shadow-blue-900/20 transition-all cursor-pointer"
                            >
                                <Plus className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Schedule Drive</span>
                            </button>
                            <button
                                onClick={() => setShowCommunicateModal(true)}
                                className="px-3 py-1.5 md:px-4 md:py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold flex items-center justify-center transition-all cursor-pointer"
                            >
                                <span>Broadcast</span>
                            </button>
                            <button
                                onClick={handleExportReport}
                                className="p-2 md:px-3.5 md:py-2 bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-all cursor-pointer shadow-sm active:scale-95"
                                title="Export CSV Report"
                            >
                                <Download className="w-4 h-4 text-blue-600" />
                                <span className="hidden md:inline">Export</span>
                            </button>
                        </div>
                    </header>

                    {/* Scrollable Content Container */}
                    <main className="flex-1 overflow-y-auto p-4 md:p-8 space-y-8 slim-scrollbar relative">
                        <AnimatePresence mode="wait">
                            {/* ============================================================ */}
                            {/* UC-25: PLACEMENT DASHBOARD */}
                            {/* ============================================================ */}
                            {activeTab === 'overview' && (
                                <motion.div
                                    key="overview"
                                    initial={{ opacity: 0, y: 15, scale: 0.99 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -10, scale: 0.99 }}
                                    transition={{ duration: 0.25, ease: "easeOut" }}
                                    className="space-y-8"
                                >
                        {/* Section Header */}
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                            <div>
                                <h2 className="inline-flex items-center justify-center px-3 py-1.5 md:px-4 md:py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold">
                                    Placement Executive Monitor
                                </h2>
                            </div>
                            <div className="flex items-center space-x-3">
                                <button
                                    onClick={() => setShowScheduleModal(true)}
                                    className="px-4 py-2 bg-blue-900 hover:bg-blue-950 text-white rounded-xl text-xs font-bold flex items-center space-x-2 shadow-md shadow-blue-900/20 transition-all cursor-pointer"
                                >
                                    <Plus className="w-4 h-4" />
                                    <span>Schedule Drive / Interview</span>
                                </button>
                                <button
                                    onClick={() => setShowCommunicateModal(true)}
                                    className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold flex items-center justify-center transition-all cursor-pointer"
                                >
                                    <span>Broadcast to Recruiters</span>
                                </button>
                            </div>
                        </div>

                        {/* 8 UC-25 MONITORED METRICS */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {/* 1. Total Students */}
                            <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-sm hover:shadow-md transition-shadow">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Students</span>
                                    <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
                                        <Users className="w-5 h-5" />
                                    </div>
                                </div>
                                <div className="mt-3">
                                    <span className="text-2xl font-black text-gray-900">{metrics.totalStudents}</span>
                                    <span className="text-[11px] text-gray-400 ml-2 font-medium">Registered</span>
                                </div>
                            </div>

                            {/* 2. Eligible Students */}
                            <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-sm hover:shadow-md transition-shadow">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Eligible Students</span>
                                    <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
                                        <CheckCircle2 className="w-5 h-5" />
                                    </div>
                                </div>
                                <div className="mt-3">
                                    <span className="text-2xl font-black text-gray-900">{metrics.eligibleStudents}</span>
                                    <span className="text-[11px] text-gray-400 ml-2 font-medium">({metrics.totalStudents > 0 ? ((metrics.eligibleStudents/metrics.totalStudents)*100).toFixed(0) : 0}%)</span>
                                </div>
                            </div>

                            {/* 3. Applications */}
                            <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-sm hover:shadow-md transition-shadow">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Applications</span>
                                    <div className="p-2.5 bg-purple-50 text-purple-600 rounded-xl">
                                        <Layers className="w-5 h-5" />
                                    </div>
                                </div>
                                <div className="mt-3">
                                    <span className="text-2xl font-black text-gray-900">{metrics.totalApplications}</span>
                                    <span className="text-[11px] text-gray-400 ml-2 font-medium">Total submissions</span>
                                </div>
                            </div>

                            {/* 4. Internships */}
                            <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-sm hover:shadow-md transition-shadow">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Internships</span>
                                    <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl">
                                        <Briefcase className="w-5 h-5" />
                                    </div>
                                </div>
                                <div className="mt-3">
                                    <span className="text-2xl font-black text-gray-900">{metrics.totalInternships}</span>
                                    <span className="text-[11px] text-gray-400 ml-2 font-medium">Summer & Pre-final</span>
                                </div>
                            </div>

                            {/* 5. Offers Released */}
                            <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-sm hover:shadow-md transition-shadow">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Offers Released</span>
                                    <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
                                        <Award className="w-5 h-5" />
                                    </div>
                                </div>
                                <div className="mt-3">
                                    <span className="text-2xl font-black text-gray-900">{metrics.totalOffers}</span>
                                    <span className="text-[11px] text-gray-400 ml-2 font-medium">Verified letters</span>
                                </div>
                            </div>

                            {/* 6. Placement Statistics */}
                            <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-sm hover:shadow-md transition-shadow">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Placement Rate</span>
                                    <div className="p-2.5 bg-green-50 text-green-600 rounded-xl">
                                        <TrendingUp className="w-5 h-5" />
                                    </div>
                                </div>
                                <div className="mt-3">
                                    <span className="text-2xl font-black text-gray-900">{metrics.placementRate}%</span>
                                    <span className="text-[11px] text-gray-400 ml-2 font-medium">Eligible base</span>
                                </div>
                            </div>

                            {/* 7. Company Participation */}
                            <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-sm hover:shadow-md transition-shadow">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Companies</span>
                                    <div className="p-2.5 bg-cyan-50 text-cyan-600 rounded-xl">
                                        <Building2 className="w-5 h-5" />
                                    </div>
                                </div>
                                <div className="mt-3">
                                    <span className="text-2xl font-black text-gray-900">{metrics.totalCompanies}</span>
                                    <span className="text-[11px] text-gray-400 ml-2 font-medium">Active Partners</span>
                                </div>
                            </div>

                            {/* 8. Skill Readiness */}
                            <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-sm hover:shadow-md transition-shadow">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Skill Readiness</span>
                                    <div className="p-2.5 bg-rose-50 text-rose-600 rounded-xl">
                                        <Sparkles className="w-5 h-5" />
                                    </div>
                                </div>
                                <div className="mt-3">
                                    <span className="text-2xl font-black text-gray-900">{metrics.averageSkillReadiness}</span>
                                    <span className="text-[11px] text-gray-400 ml-2 font-medium">Campus SRI</span>
                                </div>
                            </div>
                        </div>

                        {/* CTC PACKAGES BANNER */}
                        <div className="bg-gradient-to-r from-blue-900 to-indigo-900 rounded-2xl p-6 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
                            <div>
                                <span className="bg-white/10 text-blue-200 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest border border-white/15">
                                    Annual CTC Statistics ({new Date().getFullYear()} Cycle)
                                </span>
                                <h3 className="text-xl font-bold mt-2">Institutional Compensation Benchmarks</h3>
                                <p className="text-xs text-blue-200/80 mt-1 max-w-xl">
                                    Aggregated compensation figures certified by participating recruitment partners and verified offers.
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-6">
                                <div className="text-center px-4 py-2 bg-white/5 rounded-xl border border-white/10 backdrop-blur-sm">
                                    <div className="text-xs text-blue-300 font-medium">Highest Package</div>
                                    <div className="text-2xl font-black text-amber-300">{metrics.highestPackage}</div>
                                </div>
                                <div className="text-center px-4 py-2 bg-white/5 rounded-xl border border-white/10 backdrop-blur-sm">
                                    <div className="text-xs text-blue-300 font-medium">Average Package</div>
                                    <div className="text-2xl font-black text-white">{metrics.averagePackage}</div>
                                </div>
                                <div className="text-center px-4 py-2 bg-white/5 rounded-xl border border-white/10 backdrop-blur-sm">
                                    <div className="text-xs text-blue-300 font-medium">Median Package</div>
                                    <div className="text-2xl font-black text-emerald-300">{metrics.medianPackage}</div>
                                </div>
                            </div>
                        </div>

                        {/* UPCOMING RECRUITMENT DRIVES TABLE */}
                        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm overflow-hidden">
                            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                                <div className="flex items-center space-x-2">
                                    <Calendar className="w-5 h-5 text-blue-600" />
                                    <h3 className="font-bold text-gray-900 text-base">Campus Recruitment Drives & Interview Slots</h3>
                                </div>
                                <span className="text-xs font-semibold text-gray-500">{drives.length} Scheduled Drives</span>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse text-xs">
                                    <thead>
                                        <tr className="bg-gray-50/70 border-b border-gray-100 text-gray-500 font-semibold">
                                            <th className="py-3 px-6">Company / Organization</th>
                                            <th className="py-3 px-6">Hiring Role / Profile</th>
                                            <th className="py-3 px-6">Drive Date</th>
                                            <th className="py-3 px-6">Mode & Venue</th>
                                            <th className="py-3 px-6">Drive Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {drives.map((d, idx) => (
                                            <tr key={idx} className="hover:bg-blue-50/30 transition-colors">
                                                <td className="py-3.5 px-6 font-bold text-gray-900 flex items-center space-x-2">
                                                    <Building2 className="w-4 h-4 text-gray-400" />
                                                    <span>{d.company || d.organizer}</span>
                                                </td>
                                                <td className="py-3.5 px-6 font-medium text-gray-700">{d.role || d.title}</td>
                                                <td className="py-3.5 px-6 text-gray-600">{d.date || d.eventDate}</td>
                                                <td className="py-3.5 px-6">
                                                    <span className="font-medium text-gray-700">{d.format}</span>
                                                    <span className="text-gray-400 block text-[11px]">{d.venue || d.location}</span>
                                                </td>
                                                <td className="py-3.5 px-6">
                                                    {(() => {
                                                        const st = d.status || 'Upcoming';
                                                        const norm = st.toLowerCase();
                                                        if (norm === 'ongoing') {
                                                            return (
                                                                <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-green-50 text-green-700 border border-green-200">
                                                                    <Activity className="w-3 h-3 text-green-600" />
                                                                    <span>{st}</span>
                                                                </span>
                                                            );
                                                        }
                                                        if (norm === 'upcoming') {
                                                            return (
                                                                <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-yellow-50 text-yellow-700 border border-yellow-300">
                                                                    <Clock className="w-3 h-3 text-yellow-600" />
                                                                    <span>{st}</span>
                                                                </span>
                                                            );
                                                        }
                                                        if (norm === 'completed') {
                                                            return (
                                                                <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-red-50 text-red-700 border border-red-200">
                                                                    <CheckCircle2 className="w-3 h-3 text-red-600" />
                                                                    <span>{st}</span>
                                                                </span>
                                                            );
                                                        }
                                                        const fallbackStyle = norm === 'postponed'
                                                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                                                            : norm === 'cancelled'
                                                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                                                : 'bg-blue-50 text-blue-700 border-blue-200';
                                                        return (
                                                            <span className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${fallbackStyle}`}>
                                                                <Calendar className="w-3 h-3" />
                                                                <span>{st}</span>
                                                            </span>
                                                        );
                                                    })()}
                                                </td>
                                            </tr>
                                        ))}
                                        {drives.length === 0 && (
                                            <tr>
                                                <td colSpan="5" className="py-8 text-center text-gray-400 font-medium">
                                                    No campus recruitment drives scheduled yet.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                                </motion.div>
                            )}

                            {/* ============================================================ */}
                            {/* UC-26: COMPANY MANAGEMENT */}
                            {/* ============================================================ */}
                            {activeTab === 'companies' && (
                                <motion.div
                                    key="companies"
                                    initial={{ opacity: 0, y: 15, scale: 0.99 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -10, scale: 0.99 }}
                                    transition={{ duration: 0.25, ease: "easeOut" }}
                                    className="space-y-8"
                                >
                        {/* Section Header */}
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                            <div>
                                <h2 className="inline-flex items-center justify-center px-3 py-1.5 md:px-4 md:py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold">Corporate & Opportunity Administration</h2>
                            </div>
                            <div className="flex items-center space-x-3">
                                <button
                                    onClick={() => setShowScheduleModal(true)}
                                    className="px-3.5 py-2 bg-blue-900 hover:bg-blue-950 text-white rounded-xl text-xs font-bold flex items-center space-x-2 shadow-sm transition-all cursor-pointer"
                                >
                                    <Plus className="w-4 h-4" />
                                    <span>New Recruitment Drive</span>
                                </button>
                                <button
                                    onClick={() => setShowCommunicateModal(true)}
                                    className="px-3.5 py-2 bg-blue-900 hover:bg-blue-950 text-white rounded-xl text-xs font-bold flex items-center justify-center shadow-sm transition-all cursor-pointer"
                                >
                                    <span>Send Recruiter Notice</span>
                                </button>
                            </div>
                        </div>

                        {/* COMPANY VERIFICATION TABLE */}
                        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm overflow-hidden">
                            <div className="px-6 py-4 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-gray-50/50">
                                <div>
                                    <h3 className="font-bold text-gray-900 text-base flex items-center space-x-2">
                                        <Building2 className="w-5 h-5 text-blue-600" />
                                        <span>Company Verification & Compliance (CIN / Registration)</span>
                                    </h3>
                                </div>

                                <div className="flex items-center space-x-2">
                                    {/* Search input */}
                                    <div className="relative">
                                        <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                                        <input
                                            type="text"
                                            placeholder="Search company or email..."
                                            value={companySearch}
                                            onChange={(e) => setCompanySearch(e.target.value)}
                                            className="pl-9 pr-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 w-52"
                                        />
                                    </div>
                                    {/* Filter status */}
                                    <select
                                        value={companyStatusFilter}
                                        onChange={(e) => setCompanyStatusFilter(e.target.value)}
                                        className="py-1.5 px-3 bg-white border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                                    >
                                        <option value="all">All Verification</option>
                                        <option value="approved">Approved</option>
                                        <option value="pending">Pending Review</option>
                                        <option value="rejected">Rejected</option>
                                        <option value="blacklisted">Blacklisted</option>
                                        <option value="blocked">Blocked</option>
                                    </select>
                                </div>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse text-xs">
                                    <thead>
                                        <tr className="bg-gray-50 border-b border-gray-200/80 text-gray-600 font-bold">
                                            <th className="py-3 px-6">Company Name</th>
                                            <th className="py-3 px-6">Recruiter Name</th>
                                            <th className="py-3 px-6">Company Location</th>
                                            <th className="py-3 px-6">Profile</th>
                                            <th className="py-3 px-6">Verification Status</th>
                                            <th className="py-3 px-6 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {filteredCompanies.map((c, idx) => {
                                            const status = c.verificationStatus || 'pending';
                                            const statusBadgeClass =
                                                status === 'approved'
                                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                    : status === 'pending'
                                                    ? 'bg-amber-50 text-amber-700 border-amber-200 animate-pulse'
                                                    : status === 'blacklisted'
                                                    ? 'bg-gray-900 text-red-300 border-gray-700'
                                                    : status === 'blocked'
                                                    ? 'bg-orange-50 text-orange-800 border-orange-300'
                                                    : 'bg-red-50 text-red-700 border-red-200';
                                            return (
                                                <tr key={idx} className="hover:bg-blue-50/20 transition-colors">
                                                    <td className="py-4 px-6 font-bold text-gray-900 text-xs">
                                                        {c.companyName}
                                                    </td>
                                                    <td className="py-4 px-6 font-medium text-gray-800">
                                                        {c.recruiterName || 'N/A'}
                                                    </td>
                                                    <td className="py-4 px-6 text-gray-600">
                                                        {c.location || 'Not Specified'}
                                                    </td>
                                                    <td className="py-4 px-6">
                                                        <button
                                                            type="button"
                                                            onClick={() => setSelectedCompanyProfile(c)}
                                                            className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-semibold inline-flex items-center space-x-1.5 transition-all cursor-pointer"
                                                        >
                                                            <Eye className="w-3.5 h-3.5" />
                                                            <span>View Profile</span>
                                                        </button>
                                                    </td>
                                                    <td className="py-4 px-6">
                                                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${statusBadgeClass}`}>
                                                            {status}
                                                        </span>
                                                    </td>
                                                    <td className="py-4 px-6 text-right">
                                                        <select
                                                            value={['approved', 'rejected', 'blacklisted', 'blocked'].includes(status) ? status : ''}
                                                            onChange={(e) => handleVerifyCompany(c.id, e.target.value)}
                                                            className="py-1.5 px-3 bg-white border border-gray-200 hover:border-blue-400 rounded-lg text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                                                            aria-label={`Action for ${c.companyName}`}
                                                        >
                                                            <option value="" disabled>Select Action</option>
                                                            <option value="approved">Approve</option>
                                                            <option value="rejected">Reject</option>
                                                            <option value="blacklisted">Blacklist</option>
                                                            <option value="blocked">Block</option>
                                                        </select>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                        {filteredCompanies.length === 0 && (
                                            <tr>
                                                <td colSpan="6" className="py-8 text-center text-gray-400">
                                                    No companies match the current filter criteria.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* OPPORTUNITY APPROVAL QUEUE */}
                        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm overflow-hidden">
                            <div className="px-6 py-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3 bg-gray-50/50">
                                <div>
                                    <h3 className="font-bold text-gray-900 text-base flex items-center space-x-2">
                                        <Briefcase className="w-5 h-5 text-indigo-600" />
                                        <span>Opportunity Moderation & Campus Approval</span>
                                    </h3>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <div className="relative">
                                        <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                                        <input
                                            type="text"
                                            placeholder="Search role or company..."
                                            value={oppSearch}
                                            onChange={(e) => setOppSearch(e.target.value)}
                                            className="pl-9 pr-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 w-52"
                                        />
                                    </div>
                                    <select
                                        value={oppStatusFilter}
                                        onChange={(e) => setOppStatusFilter(e.target.value)}
                                        className="py-1.5 px-3 bg-white border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                                    >
                                        <option value="all">All Opportunities</option>
                                        <option value="approved">Approved & Live</option>
                                        <option value="pending">Pending TPO Review</option>
                                        <option value="rejected">Rejected</option>
                                        <option value="revoked">Revoked</option>
                                        <option value="blacklisted">Blacklisted</option>
                                        <option value="blocked">Blocked</option>
                                    </select>
                                </div>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse text-xs">
                                    <thead>
                                        <tr className="bg-gray-50 border-b border-gray-200/80 text-gray-600 font-bold">
                                            <th className="py-3 px-6">Opportunity Role</th>
                                            <th className="py-3 px-6">Company / Organization</th>
                                            <th className="py-3 px-6">Location</th>
                                            <th className="py-3 px-6">Profile</th>
                                            <th className="py-3 px-6">Approval Status</th>
                                            <th className="py-3 px-6 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {filteredOpportunities.map((o, idx) => {
                                            const oppStatus = o.moderationStatus || 'pending';
                                            const oppBadgeClass =
                                                oppStatus === 'approved'
                                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                    : oppStatus === 'pending'
                                                    ? 'bg-amber-50 text-amber-700 border-amber-200 animate-pulse'
                                                    : oppStatus === 'revoked'
                                                    ? 'bg-purple-50 text-purple-700 border-purple-200'
                                                    : oppStatus === 'blacklisted'
                                                    ? 'bg-gray-900 text-red-300 border-gray-700'
                                                    : oppStatus === 'blocked'
                                                    ? 'bg-orange-50 text-orange-800 border-orange-300'
                                                    : 'bg-red-50 text-red-700 border-red-200';
                                            return (
                                                <tr key={idx} className="hover:bg-indigo-50/20 transition-colors">
                                                    <td className="py-4 px-6 font-bold text-gray-900 text-xs">
                                                        {o.title}
                                                    </td>
                                                    <td className="py-4 px-6 font-medium text-gray-800">
                                                        {o.companyName || o.company?.companyName || 'Corporate Partner'}
                                                    </td>
                                                    <td className="py-4 px-6 text-gray-600">
                                                        {o.location || 'Not Specified'}
                                                    </td>
                                                    <td className="py-4 px-6">
                                                        <button
                                                            type="button"
                                                            onClick={() => setSelectedOpportunityProfile(o)}
                                                            className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-semibold inline-flex items-center space-x-1.5 transition-all cursor-pointer"
                                                        >
                                                            <Eye className="w-3.5 h-3.5" />
                                                            <span>View Details</span>
                                                        </button>
                                                    </td>
                                                    <td className="py-4 px-6">
                                                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${oppBadgeClass}`}>
                                                            {oppStatus}
                                                        </span>
                                                    </td>
                                                    <td className="py-4 px-6 text-right">
                                                        <select
                                                            value={['approved', 'rejected', 'revoked', 'blacklisted', 'blocked'].includes(oppStatus) ? oppStatus : ''}
                                                            onChange={(e) => handleModerateOpportunity(o.id || o._id, e.target.value)}
                                                            className="py-1.5 px-3 bg-white border border-gray-200 hover:border-indigo-400 rounded-lg text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                                                            aria-label={`Action for ${o.title}`}
                                                        >
                                                            <option value="" disabled>Select Action</option>
                                                            <option value="approved">Approve</option>
                                                            <option value="rejected">Reject</option>
                                                            <option value="revoked">Revoke</option>
                                                            <option value="blacklisted">Blacklist</option>
                                                            <option value="blocked">Block</option>
                                                        </select>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                        {filteredOpportunities.length === 0 && (
                                            <tr>
                                                <td colSpan="6" className="py-8 text-center text-gray-400">
                                                    No opportunities match the current filter criteria.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                                </motion.div>
                            )}

                            {/* ============================================================ */}
                            {/* UC-27: PLACEMENT ANALYTICS */}
                            {/* ============================================================ */}
                            {activeTab === 'analytics' && (
                                <motion.div
                                    key="analytics"
                                    initial={{ opacity: 0, y: 15, scale: 0.99 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -10, scale: 0.99 }}
                                    transition={{ duration: 0.25, ease: "easeOut" }}
                                    className="space-y-8"
                                >
                        {/* Section Header */}
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                            <div>
                                <h2 className="inline-flex items-center justify-center px-3 py-1.5 md:px-4 md:py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold">Institutional Placement Analytics</h2>
                            </div>
                        </div>

                        {/* 1. BRANCH-WISE PLACEMENT TABLE */}
                        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm overflow-hidden">
                            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                                <h3 className="font-bold text-gray-900 text-base flex items-center space-x-2">
                                    <BarChart3 className="w-5 h-5 text-blue-600" />
                                    <span>Branch-Wise Placement Performance</span>
                                </h3>
                                <span className="text-xs text-gray-500 font-semibold">Engineering & Tech Departments</span>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse text-xs">
                                    <thead>
                                        <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-bold">
                                            <th className="py-3 px-6">Department / Branch</th>
                                            <th className="py-3 px-6">Batch Size</th>
                                            <th className="py-3 px-6">Placed Count</th>
                                            <th className="py-3 px-6">Placement Rate</th>
                                            <th className="py-3 px-6">Average Package</th>
                                            <th className="py-3 px-6">Highest Package</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {(analytics.branchWise || []).map((b, idx) => (
                                            <tr key={idx} className="hover:bg-blue-50/20 transition-colors">
                                                <td className="py-3.5 px-6 font-bold text-gray-900">{b.branch}</td>
                                                <td className="py-3.5 px-6 text-gray-600 font-medium">{b.total} students</td>
                                                <td className="py-3.5 px-6 font-bold text-emerald-700">{b.placed}</td>
                                                <td className="py-3.5 px-6">
                                                    <div className="flex items-center space-x-3">
                                                        <div className="w-24 bg-gray-200 rounded-full h-2">
                                                            <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${b.rate}%` }}></div>
                                                        </div>
                                                        <span className="font-bold text-gray-800">{b.rate}%</span>
                                                    </div>
                                                </td>
                                                <td className="py-3.5 px-6 font-semibold text-gray-800">{b.avgCtc} LPA</td>
                                                <td className="py-3.5 px-6 font-black text-amber-600">{b.highestCtc} LPA</td>
                                            </tr>
                                        ))}
                                        {(analytics.branchWise || []).length === 0 && (
                                            <tr>
                                                <td colSpan="6" className="py-8 text-center text-gray-400">
                                                    No branch placement data recorded yet.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* DUAL COLUMN: SALARY BANDS & SKILL-WISE PLACEMENT */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            {/* Salary Bands Distribution */}
                            <div className="bg-white p-6 rounded-2xl border border-gray-200/80 shadow-sm space-y-4">
                                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                                    <h3 className="font-bold text-gray-900 text-base flex items-center space-x-2">
                                        <TrendingUp className="w-5 h-5 text-emerald-600" />
                                        <span>Salary Bands Distribution</span>
                                    </h3>
                                    <span className="text-xs text-gray-400 font-medium">Verified CTC</span>
                                </div>

                                <div className="space-y-4 pt-2">
                                    {(analytics.salaryBands || []).map((sb, idx) => (
                                        <div key={idx}>
                                            <div className="flex justify-between text-xs mb-1">
                                                <span className="font-bold text-gray-800">{sb.band}</span>
                                                <span className="text-gray-600 font-medium">{sb.students} students ({sb.percentage}%)</span>
                                            </div>
                                            <div className="w-full bg-gray-100 rounded-full h-2.5">
                                                <div className="h-2.5 rounded-full transition-all duration-700" style={{ width: `${sb.percentage}%`, backgroundColor: sb.color }}></div>
                                            </div>
                                        </div>
                                    ))}
                                    {(analytics.salaryBands || []).length === 0 && (
                                        <div className="py-6 text-center text-gray-400 text-xs">
                                            No salary band records available yet.
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Skill-Wise Placement Correlation */}
                            <div className="bg-white p-6 rounded-2xl border border-gray-200/80 shadow-sm space-y-4">
                                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                                    <h3 className="font-bold text-gray-900 text-base flex items-center space-x-2">
                                        <Award className="w-5 h-5 text-indigo-600" />
                                        <span>Skill-Wise Placement Correlation</span>
                                    </h3>
                                    <span className="text-xs text-gray-400 font-medium">Hiring Impact</span>
                                </div>

                                <div className="space-y-3 pt-1">
                                    {(analytics.skillWise || []).map((sk, idx) => (
                                        <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl hover:bg-gray-50 border border-gray-100">
                                            <div>
                                                <div className="font-bold text-gray-900 text-base">{sk.skill}</div>
                                                <div className="text-[11px] text-gray-500">Industry Demand: {sk.demandCount} roles</div>
                                            </div>
                                            <div className="text-right">
                                                <span className="text-xs font-black text-indigo-700">{sk.correlation}%</span>
                                                <span className="text-[10px] text-gray-400 block">Placement Correlation</span>
                                            </div>
                                        </div>
                                    ))}
                                    {(analytics.skillWise || []).length === 0 && (
                                        <div className="py-6 text-center text-gray-400 text-xs">
                                            No skill correlation data available yet.
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* DUAL COLUMN: COMPANY-WISE RECRUITMENT & INTERNSHIP CONVERSION */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            {/* Company-Wise Recruitment */}
                            <div className="bg-white p-6 rounded-2xl border border-gray-200/80 shadow-sm">
                                <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-4">
                                    <h3 className="font-bold text-gray-900 text-base flex items-center space-x-2">
                                        <Building2 className="w-5 h-5 text-cyan-600" />
                                        <span>Company-Wise Recruitment Shares</span>
                                    </h3>
                                    <span className="text-xs text-gray-400">Top Recruiters</span>
                                </div>

                                <div className="divide-y divide-gray-100">
                                    {(analytics.companyWise || []).map((c, idx) => (
                                        <div key={idx} className="py-3 flex items-center justify-between">
                                            <div>
                                                <div className="font-bold text-gray-900 text-base">{c.company}</div>
                                                <span className="text-[10px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                                                    {c.tier}
                                                </span>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-xs font-black text-gray-900">{c.hires} Hires</div>
                                                <div className="text-[11px] text-emerald-600 font-semibold">{c.avgPackage}</div>
                                            </div>
                                        </div>
                                    ))}
                                    {(analytics.companyWise || []).length === 0 && (
                                        <div className="py-6 text-center text-gray-400 text-xs">
                                            No company recruitment data recorded yet.
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Internship Conversion */}
                            <div className="bg-white p-6 rounded-2xl border border-gray-200/80 shadow-sm">
                                <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-4">
                                    <h3 className="font-bold text-gray-900 text-base flex items-center space-x-2">
                                        <Briefcase className="w-5 h-5 text-amber-600" />
                                        <span>Internship-to-PPO Conversion</span>
                                    </h3>
                                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                                        {analytics.internshipConversion?.conversionRate ?? 0}% Overall Conversion
                                    </span>
                                </div>

                                <div className="space-y-4">
                                    {(analytics.internshipConversion?.conversionByDomain || []).map((dom, idx) => (
                                        <div key={idx} className="p-3 rounded-xl bg-gray-50/70 border border-gray-100">
                                            <div className="flex justify-between text-xs mb-1">
                                                <span className="font-bold text-gray-800">{dom.domain}</span>
                                                <span className="text-emerald-700 font-extrabold">{dom.rate}% PPO Rate</span>
                                            </div>
                                            <div className="flex justify-between text-[11px] text-gray-500 mb-1.5">
                                                <span>{dom.converted} PPOs offered</span>
                                                <span>out of {dom.interns} interns</span>
                                            </div>
                                            <div className="w-full bg-gray-200 rounded-full h-2">
                                                <div className="bg-emerald-500 h-2 rounded-full" style={{ width: `${dom.rate}%` }}></div>
                                            </div>
                                        </div>
                                    ))}
                                    {(analytics.internshipConversion?.conversionByDomain || []).length === 0 && (
                                        <div className="py-6 text-center text-gray-400 text-xs">
                                            No internship conversion records available yet.
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* YEAR-WISE TRENDS TABLE */}
                        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm p-6">
                            <h3 className="font-bold text-gray-900 text-base flex items-center space-x-2 mb-4">
                                <TrendingUp className="w-5 h-5 text-blue-600" />
                                <span>Year-Wise Placement Trends</span>
                            </h3>

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                {(analytics.yearWiseTrends || []).map((yt, idx) => (
                                    <div key={idx} className="p-4 rounded-xl border border-gray-100 bg-gradient-to-b from-gray-50 to-white text-center">
                                        <div className="text-xs font-bold text-blue-600">{yt.year}</div>
                                        <div className="text-2xl font-black text-gray-900 mt-1">{yt.placementRate}%</div>
                                        <div className="text-[11px] text-gray-500 mt-1">Avg CTC: {yt.avgPackage} LPA</div>
                                        <div className="text-[11px] text-emerald-600 font-semibold">Highest: {yt.highestPackage} LPA</div>
                                        <div className="text-[10px] text-gray-400 mt-1">{yt.companies} Visiting Companies</div>
                                    </div>
                                ))}
                                {(analytics.yearWiseTrends || []).length === 0 && (
                                    <div className="col-span-full py-6 text-center text-gray-400 text-xs">
                                        No yearly placement trend records available yet.
                                    </div>
                                )}
                            </div>
                        </div>
                                </motion.div>
                            )}

                            {/* ============================================================ */}
                            {/* UC-28: SKILL READINESS INDEX (SRI) */}
                            {/* ============================================================ */}
                            {activeTab === 'readiness' && (
                                <motion.div
                                    key="readiness"
                                    initial={{ opacity: 0, y: 15, scale: 0.99 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -10, scale: 0.99 }}
                                    transition={{ duration: 0.25, ease: "easeOut" }}
                                    className="space-y-8"
                                >
                        {/* Section Header */}
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                            <div>
                                <h2 className="inline-flex items-center justify-center px-3 py-1.5 md:px-4 md:py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold">Institutional Skill Readiness Index (SRI)</h2>
                            </div>

                            <select
                                value={departmentFilter}
                                onChange={(e) => setDepartmentFilter(e.target.value)}
                                className="py-2 px-3 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
                            >
                                <option value="all">All Departments</option>
                                {(readiness.departmentIndices || []).map((d, idx) => (
                                    <option key={idx} value={d.department}>{d.department}</option>
                                ))}
                            </select>
                        </div>

                        {/* SRI CALCULATION FORMULA CARD */}
                        <div className="bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#1e3a8a] text-white p-6 rounded-2xl shadow-xl space-y-4">
                            <div className="flex items-center">
                                <span className="text-xs font-bold uppercase tracking-wider text-amber-300">Verified Institutional Metric Formula</span>
                            </div>

                            <div className="bg-black/30 p-4 rounded-xl border border-white/10 font-mono text-xs text-blue-200 overflow-x-auto">
                                SRI = (Assessment × 25%) + (Skills Mastery × 20%) + (Projects × 15%) + (Certifications × 15%) + (Internship × 15%) + (Industry Requirements Match × 10%)
                            </div>

                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                                <div>
                                    <div className="text-xs text-gray-400">Campus-Wide Aggregate SRI Readiness:</div>
                                    <div className="text-3xl font-black text-emerald-400">
                                        {readiness.campusOverallScore ?? 0}%
                                        <span className={`text-xs font-normal ml-3 px-2.5 py-0.5 rounded-full border ${
                                            (readiness.campusOverallScore ?? 0) >= 75
                                                ? 'text-emerald-100 bg-emerald-500/20 border-emerald-400/30'
                                                : (readiness.campusOverallScore ?? 0) >= 65
                                                ? 'text-amber-100 bg-amber-500/20 border-amber-400/30'
                                                : (readiness.campusOverallScore ?? 0) > 0
                                                ? 'text-rose-100 bg-rose-500/20 border-rose-400/30'
                                                : 'text-gray-200 bg-white/10 border-white/20'
                                        }`}>
                                            {(readiness.campusOverallScore ?? 0) >= 75
                                                ? 'High Placement Readiness'
                                                : (readiness.campusOverallScore ?? 0) >= 65
                                                ? 'Moderate Placement Readiness'
                                                : (readiness.campusOverallScore ?? 0) > 0
                                                ? 'Needs Preparation'
                                                : 'Awaiting Student Profiles'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* DEPARTMENT SCOREBOARD & GAP ANALYSIS */}
                        <div className="space-y-6">
                            {filteredDepartments.map((dept, idx) => {
                                const isReady = dept.aggregateScore >= 75;
                                const isModerate = dept.aggregateScore >= 65 && dept.aggregateScore < 75;
                                return (
                                    <div key={idx} className="bg-white rounded-2xl border border-gray-200/80 shadow-sm p-6 hover:border-blue-300 transition-all">
                                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-gray-100 pb-4 mb-4">
                                            <div>
                                                <div className="flex items-center space-x-3">
                                                    <h3 className="font-bold text-gray-900 text-base">{dept.department}</h3>
                                                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                                                        isReady
                                                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                            : isModerate
                                                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                                                            : 'bg-rose-50 text-rose-700 border-rose-200'
                                                    }`}>
                                                        {dept.status}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-gray-500 mt-1">{dept.studentsCount} Active Final-Year Students</p>
                                            </div>

                                            <div className="text-right">
                                                <span className="text-xs text-gray-400 font-semibold">Aggregate SRI Score:</span>
                                                <div className={`text-3xl font-black ${
                                                    isReady ? 'text-emerald-600' : isModerate ? 'text-amber-600' : 'text-rose-600'
                                                }`}>
                                                    {dept.aggregateScore}%
                                                </div>
                                            </div>
                                        </div>

                                        {/* 6 FACTORS BREAKDOWN */}
                                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-5">
                                            <div className="p-2.5 rounded-xl bg-gray-50 border border-gray-100 text-center">
                                                <div className="text-[10px] text-gray-400 uppercase font-bold">Assessment (25%)</div>
                                                <div className="text-sm font-black text-gray-800 mt-1">{dept.factors?.assessment}%</div>
                                            </div>
                                            <div className="p-2.5 rounded-xl bg-gray-50 border border-gray-100 text-center">
                                                <div className="text-[10px] text-gray-400 uppercase font-bold">Skills (20%)</div>
                                                <div className="text-sm font-black text-gray-800 mt-1">{dept.factors?.skills}%</div>
                                            </div>
                                            <div className="p-2.5 rounded-xl bg-gray-50 border border-gray-100 text-center">
                                                <div className="text-[10px] text-gray-400 uppercase font-bold">Projects (15%)</div>
                                                <div className="text-sm font-black text-gray-800 mt-1">{dept.factors?.projects}%</div>
                                            </div>
                                            <div className="p-2.5 rounded-xl bg-gray-50 border border-gray-100 text-center">
                                                <div className="text-[10px] text-gray-400 uppercase font-bold">Certifications (15%)</div>
                                                <div className="text-sm font-black text-gray-800 mt-1">{dept.factors?.certifications}%</div>
                                            </div>
                                            <div className="p-2.5 rounded-xl bg-gray-50 border border-gray-100 text-center">
                                                <div className="text-[10px] text-gray-400 uppercase font-bold">Internship (15%)</div>
                                                <div className="text-sm font-black text-gray-800 mt-1">{dept.factors?.internships}%</div>
                                            </div>
                                            <div className="p-2.5 rounded-xl bg-gray-50 border border-gray-100 text-center">
                                                <div className="text-[10px] text-gray-400 uppercase font-bold">Industry Match (10%)</div>
                                                <div className="text-sm font-black text-gray-800 mt-1">{dept.factors?.industryMatch}%</div>
                                            </div>
                                        </div>

                                        {/* GAP IDENTIFICATION & REMEDIATION */}
                                        <div className="bg-amber-50/60 border border-amber-200/80 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                                            <div className="space-y-1">
                                                <div className="flex items-center space-x-1.5 text-xs font-bold text-amber-900">
                                                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                                                    <span>Identified Preparation Gaps:</span>
                                                </div>
                                                <div className="flex flex-wrap gap-2 pt-1">
                                                    {(dept.identifiedGaps || []).map((gap, gIdx) => (
                                                        <span key={gIdx} className="bg-white text-gray-800 text-[11px] font-semibold px-2.5 py-1 rounded-md border border-amber-200 shadow-2xs">
                                                            ⚠️ {gap}
                                                        </span>
                                                    ))}
                                                    {(dept.identifiedGaps || []).length === 0 && (
                                                        <span className="text-xs text-emerald-700 font-medium">No critical skill gaps detected against active roles.</span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="shrink-0">
                                                <button
                                                    onClick={() => {
                                                        setBootcampForm({
                                                            title: dept.recommendedBootcamp || `${dept.department} Readiness Bootcamp`,
                                                            trainer: '',
                                                            topicFocus: (dept.identifiedGaps || []).join(', '),
                                                            startDate: '',
                                                            endDate: '',
                                                            targetBatch: dept.department
                                                        });
                                                        setShowBootcampModal(true);
                                                    }}
                                                    className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer flex items-center space-x-1.5"
                                                >
                                                    <BookOpen className="w-3.5 h-3.5" />
                                                    <span>Schedule Bootcamp</span>
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                            {filteredDepartments.length === 0 && (
                                <div className="bg-white rounded-2xl border border-gray-200/80 p-8 text-center text-gray-400">
                                    No department readiness records found.
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}
                            {/* ============================================================ */}
                            {/* 5. STUDENT DIRECTORY & ELIGIBILITY MATRIX */}
                            {/* ============================================================ */}
                            {activeTab === 'students' && (
                                <motion.div
                                    key="students"
                                    initial={{ opacity: 0, y: 15, scale: 0.99 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -10, scale: 0.99 }}
                                    transition={{ duration: 0.25, ease: "easeOut" }}
                                    className="space-y-6"
                                >
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                        <div>
                                            <h2 className="inline-flex items-center justify-center px-3 py-1.5 md:px-4 md:py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold">Student Directory & Eligibility Matrix</h2>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <span className="px-3 py-1.5 bg-blue-50 text-blue-800 rounded-lg text-xs font-bold border border-blue-200">
                                                {studentsData.summary?.eligibleCount || 0} Eligible / {studentsData.summary?.totalCount || 0} Registered
                                            </span>
                                        </div>
                                    </div>

                                    {/* STUDENT DIRECTORY CARD (Company Management Card Style) */}
                                    <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm overflow-hidden">
                                        <div className="px-6 py-4 border-b border-gray-100 space-y-3 bg-gray-50/50">
                                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                                                <div>
                                                    <h3 className="font-bold text-gray-900 text-base flex items-center space-x-2">
                                                        <GraduationCap className="w-5 h-5 text-blue-600" />
                                                        <span>Student Profiles & Eligibility Verification</span>
                                                    </h3>
                                                </div>
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <div className="relative">
                                                        <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                                                        <input
                                                            type="text"
                                                            placeholder="Search student, roll no, or email..."
                                                            value={studentSearch}
                                                            onChange={(e) => setStudentSearch(e.target.value)}
                                                            className="pl-9 pr-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 w-56"
                                                        />
                                                    </div>
                                                    <select
                                                        value={studentBranchFilter}
                                                        onChange={(e) => setStudentBranchFilter(e.target.value)}
                                                        className="py-1.5 px-3 bg-white border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                                                    >
                                                        <option value="all">All Departments / Branches</option>
                                                        {Array.from(new Set((studentsData.students || []).map(s => s.branch).filter(Boolean))).map((br, idx) => (
                                                            <option key={idx} value={br}>{br}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </div>

                                            {/* Academic & Status Eligibility Filters */}
                                            <div className="pt-2.5 border-t border-gray-200/70 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 items-end text-xs">
                                                <div>
                                                    <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">Backlog Up To</label>
                                                    <select
                                                        value={studentBacklogFilter}
                                                        onChange={(e) => setStudentBacklogFilter(e.target.value)}
                                                        className="w-full py-1.5 px-2.5 bg-white border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                                                    >
                                                        <option value="all">All Backlogs</option>
                                                        <option value="0">0 (No Backlogs)</option>
                                                        <option value="1">Up to 1</option>
                                                        <option value="2">Up to 2</option>
                                                        <option value="3">Up to 3</option>
                                                        <option value="5">Up to 5</option>
                                                    </select>
                                                </div>

                                                <div>
                                                    {renderThresholdSelect({
                                                        label: '10th Percentage',
                                                        mode: studentTenthMode,
                                                        onModeChange: setStudentTenthMode,
                                                        customValue: studentMinTenth,
                                                        onCustomChange: setStudentMinTenth,
                                                        isCgpa: false,
                                                        allLabel: 'All 10th %',
                                                        customPlaceholder: 'Custom min 10th %'
                                                    })}
                                                </div>

                                                <div>
                                                    {renderThresholdSelect({
                                                        label: '12th Percentage',
                                                        mode: studentTwelfthMode,
                                                        onModeChange: setStudentTwelfthMode,
                                                        customValue: studentMinTwelfth,
                                                        onCustomChange: setStudentMinTwelfth,
                                                        isCgpa: false,
                                                        allLabel: 'All 12th %',
                                                        customPlaceholder: 'Custom min 12th %'
                                                    })}
                                                </div>

                                                <div className="sm:col-span-2 lg:col-span-2 space-y-1">
                                                    <label className="block text-[10px] font-bold uppercase text-gray-500">Graduation ({studentGradMetric})</label>
                                                    <div className="flex items-start gap-1.5">
                                                        <select
                                                            value={studentGradMetric}
                                                            onChange={(e) => {
                                                                setStudentGradMetric(e.target.value);
                                                                setStudentGradMode('all');
                                                                setStudentMinGrad('');
                                                            }}
                                                            className="py-1.5 px-2 bg-white border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium shrink-0"
                                                        >
                                                            <option value="CGPA">CGPA</option>
                                                            <option value="Percentage">%</option>
                                                        </select>
                                                        <div className="flex-1">
                                                            {renderThresholdSelect({
                                                                label: null,
                                                                mode: studentGradMode,
                                                                onModeChange: setStudentGradMode,
                                                                customValue: studentMinGrad,
                                                                onCustomChange: setStudentMinGrad,
                                                                isCgpa: studentGradMetric === 'CGPA',
                                                                allLabel: studentGradMetric === 'CGPA' ? 'All CGPA' : 'All %',
                                                                customPlaceholder: studentGradMetric === 'CGPA' ? 'Custom CGPA (e.g. 7.2)' : 'Custom % (e.g. 68)'
                                                            })}
                                                        </div>
                                                    </div>
                                                </div>

                                                <div>
                                                    <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">Student Status</label>
                                                    <select
                                                        value={studentStatusFilter}
                                                        onChange={(e) => setStudentStatusFilter(e.target.value)}
                                                        className="w-full py-1.5 px-2.5 bg-white border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                                                    >
                                                        <option value="all">All Status</option>
                                                        <option value="eligible">Eligible</option>
                                                        <option value="blocked">Blocked</option>
                                                        <option value="disqualified">Disqualified</option>
                                                        <option value="active">Active</option>
                                                        <option value="inactive">Inactive</option>
                                                        <option value="hold">On Hold</option>
                                                        <option value="blacklisted">Blacklisted</option>
                                                    </select>
                                                </div>
                                            </div>

                                            {(studentBacklogFilter !== 'all' ||
                                                studentTenthMode !== 'all' ||
                                                studentTwelfthMode !== 'all' ||
                                                studentGradMode !== 'all' ||
                                                studentStatusFilter !== 'all' ||
                                                studentBranchFilter !== 'all' ||
                                                studentSearch.trim() !== '') && (
                                                <div className="flex items-center justify-between text-[11px] text-gray-500 pt-1">
                                                    <span>
                                                        Showing filtered student list based on active eligibility criteria.
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setStudentSearch('');
                                                            setStudentBranchFilter('all');
                                                            setStudentBacklogFilter('all');
                                                            setStudentTenthMode('all');
                                                            setStudentMinTenth('');
                                                            setStudentTwelfthMode('all');
                                                            setStudentMinTwelfth('');
                                                            setStudentGradMode('all');
                                                            setStudentMinGrad('');
                                                            setStudentStatusFilter('all');
                                                        }}
                                                        className="text-blue-700 hover:underline font-semibold cursor-pointer"
                                                    >
                                                        Reset Filters
                                                    </button>
                                                </div>
                                            )}
                                        </div>

                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left border-collapse text-xs">
                                                <thead>
                                                    <tr className="bg-gray-50 border-b border-gray-200/80 text-gray-600 font-bold">
                                                        <th className="py-3 px-6">Student Name</th>
                                                        <th className="py-3 px-6">Roll No</th>
                                                        <th className="py-3 px-6">Department</th>
                                                        <th className="py-3 px-6">Profile</th>
                                                        <th className="py-3 px-6">Eligibility Status</th>
                                                        <th className="py-3 px-6 text-right">Actions</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-gray-100">
                                                    {(() => {
                                                        const filtered = (studentsData.students || []).filter(s =>
                                                            matchesStudentEligibilityCriteria(s, {
                                                                search: studentSearch,
                                                                branch: studentBranchFilter,
                                                                maxBacklogs: studentBacklogFilter,
                                                                minTenth: resolvedStudentTenth,
                                                                minTwelfth: resolvedStudentTwelfth,
                                                                gradMetric: studentGradMetric,
                                                                minGrad: resolvedStudentGrad,
                                                                status: studentStatusFilter
                                                            })
                                                        );
                                                        if (filtered.length === 0) {
                                                            return (
                                                                <tr>
                                                                    <td colSpan="6" className="py-8 text-center text-gray-400">
                                                                        No student records found matching the criteria.
                                                                    </td>
                                                                </tr>
                                                            );
                                                        }
                                                        return filtered.map((s, idx) => {
                                                            const eligStatus = s.eligibilityStatus || (s.isActive === false ? 'inactive' : s.eligible ? 'approved' : 'disqualified');
                                                            const eligBadgeClass =
                                                                eligStatus === 'approved'
                                                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                                    : eligStatus === 'hold'
                                                                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                                                                    : eligStatus === 'blacklisted'
                                                                    ? 'bg-gray-900 text-red-300 border-gray-700'
                                                                    : eligStatus === 'blocked'
                                                                    ? 'bg-orange-50 text-orange-800 border-orange-300'
                                                                    : eligStatus === 'inactive'
                                                                    ? 'bg-gray-100 text-gray-600 border-gray-300'
                                                                    : 'bg-red-50 text-red-700 border-red-200';
                                                            const eligLabel =
                                                                eligStatus === 'approved'
                                                                    ? 'Eligible'
                                                                    : eligStatus === 'hold'
                                                                    ? 'On Hold'
                                                                    : eligStatus === 'blacklisted'
                                                                    ? 'Blacklisted'
                                                                    : eligStatus === 'blocked'
                                                                    ? 'Blocked'
                                                                    : eligStatus === 'inactive'
                                                                    ? 'Inactive'
                                                                    : 'Disqualified';
                                                            return (
                                                            <tr key={s.id || idx} className="hover:bg-blue-50/20 transition-colors">
                                                                <td className="py-4 px-6 font-bold text-gray-900 text-xs">
                                                                    {s.name}
                                                                </td>
                                                                <td className="py-4 px-6 font-medium text-gray-800">
                                                                    {s.rollNo || 'Not Assigned'}
                                                                </td>
                                                                <td className="py-4 px-6 text-gray-600">
                                                                    {s.branch || 'Not Specified'}
                                                                </td>
                                                                <td className="py-4 px-6">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setSelectedStudentProfile(s)}
                                                                        className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-semibold inline-flex items-center space-x-1.5 transition-all cursor-pointer"
                                                                    >
                                                                        <Eye className="w-3.5 h-3.5" />
                                                                        <span>View Profile</span>
                                                                    </button>
                                                                </td>
                                                                <td className="py-4 px-6">
                                                                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${eligBadgeClass}`}>
                                                                        {eligLabel}
                                                                    </span>
                                                                </td>
                                                                <td className="py-4 px-6 text-right">
                                                                    <select
                                                                        value={eligStatus}
                                                                        onChange={(e) => handleToggleStudentEligibility(s.id, e.target.value)}
                                                                        className="py-1.5 px-3 bg-white border border-gray-200 hover:border-blue-400 rounded-lg text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                                                                        aria-label={`Action for ${s.name}`}
                                                                    >
                                                                        <option value="approved">Approve (Active)</option>
                                                                        <option value="disqualified">Disqualify</option>
                                                                        <option value="hold">Put on Hold</option>
                                                                        <option value="blacklisted">Blacklist</option>
                                                                        <option value="blocked">Block</option>
                                                                        <option value="inactive">Mark Inactive</option>
                                                                    </select>
                                                                </td>
                                                            </tr>
                                                            );
                                                        });
                                                    })()}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </motion.div>
                            )}

                            {/* ============================================================ */}
                            {/* 6. CAMPUS DRIVES & CALENDAR */}
                            {/* ============================================================ */}
                            {activeTab === 'drives' && (
                                <motion.div
                                    key="drives"
                                    initial={{ opacity: 0, y: 15, scale: 0.99 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -10, scale: 0.99 }}
                                    transition={{ duration: 0.25, ease: "easeOut" }}
                                    className="space-y-6"
                                >
                                    {(() => {
                                        const allRoundNames = Array.from(new Set([
                                            ...(driveRoundCatalog || DRIVE_ROUND_OPTIONS),
                                            ...drivesData.flatMap(d => [...(d.customRounds || []), d.currentRound || 'Registration']).filter(Boolean)
                                        ]));
                                        const customDriveStatuses = Array.from(new Set(
                                            drivesData.map(d => d.status).filter(st => st && !['Scheduled', 'Ongoing', 'Completed', 'Postponed', 'Cancelled'].includes(st))
                                        ));
                                        const allStatusChoices = Array.from(new Set([
                                            ...DRIVE_STATUS_OPTIONS,
                                            ...drivesData.map(d => d.status).filter(Boolean)
                                        ]));
                                        const filteredDrives = drivesData.filter(d => {
                                            const dRound = (d.currentRound || 'Registration').toLowerCase();
                                            let matchStatus = true;
                                            if (driveStatusFilter === 'custom') {
                                                const q = (driveCustomFilter.search || '').toLowerCase().trim();
                                                const matchKw = !q ||
                                                    (d.company || '').toLowerCase().includes(q) ||
                                                    (d.role || '').toLowerCase().includes(q) ||
                                                    (d.venue || '').toLowerCase().includes(q) ||
                                                    (d.description || '').toLowerCase().includes(q);
                                                const matchCustStatus = driveCustomFilter.status === 'all' || d.status === driveCustomFilter.status;
                                                const matchFormat = driveCustomFilter.format === 'all' || d.format === driveCustomFilter.format;
                                                const matchEmp = driveCustomFilter.employmentType === 'all' || (d.employmentType || 'Full Time') === driveCustomFilter.employmentType;
                                                const rq = (driveCustomFilter.roundQuery || '').toLowerCase().trim();
                                                const matchCustRound = !rq || dRound.includes(rq);
                                                const matchFrom = !driveCustomFilter.dateFrom || (d.date && d.date >= driveCustomFilter.dateFrom);
                                                const matchTo = !driveCustomFilter.dateTo || (d.date && d.date <= driveCustomFilter.dateTo);
                                                const minRegNum = driveCustomFilter.minRegistered !== '' ? Number(driveCustomFilter.minRegistered) : null;
                                                const matchMinReg = minRegNum === null || Number.isNaN(minRegNum) || Number(d.registeredStudents || 0) >= minRegNum;
                                                matchStatus = matchKw && matchCustStatus && matchFormat && matchEmp && matchCustRound && matchFrom && matchTo && matchMinReg;
                                            } else {
                                                matchStatus = driveStatusFilter === 'all' || d.status === driveStatusFilter;
                                            }

                                            let matchRound = true;
                                            if (driveRoundFilter === '__custom__') {
                                                const crq = (driveCustomRoundFilter || '').toLowerCase().trim();
                                                matchRound = !crq || dRound.includes(crq);
                                            } else if (driveRoundFilter !== 'all') {
                                                matchRound = (d.currentRound || 'Registration') === driveRoundFilter;
                                            }
                                            return matchStatus && matchRound;
                                        });
                                        return (
                                            <>
                                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                                    <div>
                                                        <h2 className="inline-flex items-center justify-center px-3 py-1.5 md:px-4 md:py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold">Campus Recruitment Drives & Calendar</h2>
                                                    </div>
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <select
                                                            value={driveStatusFilter}
                                                            onChange={(e) => setDriveStatusFilter(e.target.value)}
                                                            className="py-2 px-3 bg-white border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                        >
                                                            <option value="all">All Statuses ({drivesData.length})</option>
                                                            <option value="Scheduled">Scheduled ({drivesData.filter(d => d.status === 'Scheduled').length})</option>
                                                            <option value="Ongoing">Ongoing ({drivesData.filter(d => d.status === 'Ongoing').length})</option>
                                                            <option value="Completed">Completed ({drivesData.filter(d => d.status === 'Completed').length})</option>
                                                            <option value="Postponed">Postponed ({drivesData.filter(d => d.status === 'Postponed').length})</option>
                                                            <option value="Cancelled">Cancelled ({drivesData.filter(d => d.status === 'Cancelled').length})</option>
                                                            {customDriveStatuses.map((st) => (
                                                                <option key={st} value={st}>
                                                                    {st} ({drivesData.filter(d => d.status === st).length})
                                                                </option>
                                                            ))}
                                                            <option value="custom">Custom Filter...</option>
                                                        </select>
                                                        <select
                                                            value={driveRoundFilter}
                                                            onChange={(e) => setDriveRoundFilter(e.target.value)}
                                                            className="py-2 px-3 bg-white border border-indigo-200 rounded-xl text-xs font-semibold text-indigo-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                        >
                                                            <option value="all">All Rounds ({drivesData.length})</option>
                                                            {allRoundNames.map((rn) => (
                                                                <option key={rn} value={rn}>
                                                                    {rn} ({drivesData.filter(d => (d.currentRound || 'Registration') === rn).length})
                                                                </option>
                                                            ))}
                                                            <option value="__custom__">Custom Round Filter...</option>
                                                        </select>
                                                        <button
                                                            onClick={() => setShowScheduleModal(true)}
                                                            className="px-4 py-2 bg-blue-900 hover:bg-blue-950 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-md shadow-blue-900/20 transition-all cursor-pointer"
                                                        >
                                                            <Plus className="w-3.5 h-3.5" />
                                                            <span>Schedule New Drive</span>
                                                        </button>
                                                    </div>
                                                </div>

                                                {/* Drive Status Summary Filter Pills */}
                                                <div className="space-y-2.5 bg-white p-3.5 rounded-2xl border border-gray-200/80 shadow-sm text-xs">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="text-[11px] font-bold uppercase text-gray-400 mr-1">Status:</span>
                                                        {[
                                                            { key: 'all', label: 'All', count: drivesData.length },
                                                            { key: 'Scheduled', label: 'Scheduled', count: drivesData.filter(d => d.status === 'Scheduled').length },
                                                            { key: 'Ongoing', label: 'Ongoing', count: drivesData.filter(d => d.status === 'Ongoing').length },
                                                            { key: 'Completed', label: 'Completed', count: drivesData.filter(d => d.status === 'Completed').length },
                                                            { key: 'Postponed', label: 'Postponed', count: drivesData.filter(d => d.status === 'Postponed').length },
                                                            { key: 'Cancelled', label: 'Cancelled', count: drivesData.filter(d => d.status === 'Cancelled').length }
                                                        ].map((item) => (
                                                            <button
                                                                key={item.key}
                                                                type="button"
                                                                onClick={() => setDriveStatusFilter(item.key)}
                                                                className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer inline-flex items-center space-x-1.5 border ${
                                                                    driveStatusFilter === item.key
                                                                        ? 'bg-blue-900 text-white border-blue-900 shadow-sm'
                                                                        : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-blue-50 hover:text-blue-700'
                                                                }`}
                                                            >
                                                                <span>{item.label}</span>
                                                                <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                                                                    driveStatusFilter === item.key ? 'bg-white/20 text-white' : 'bg-white text-gray-600 border border-gray-200'
                                                                }`}>
                                                                    {item.count}
                                                                </span>
                                                            </button>
                                                        ))}
                                                        <button
                                                            type="button"
                                                            onClick={() => setDriveStatusFilter(prev => (prev === 'custom' ? 'all' : 'custom'))}
                                                            className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer inline-flex items-center space-x-1.5 border ${
                                                                driveStatusFilter === 'custom'
                                                                    ? 'bg-indigo-700 text-white border-indigo-700 shadow-sm'
                                                                    : 'bg-indigo-50 text-indigo-800 border-indigo-200 hover:bg-indigo-100'
                                                            }`}
                                                        >
                                                            <Sliders className="w-3.5 h-3.5" />
                                                            <span>Custom</span>
                                                        </button>
                                                    </div>

                                                    {/* Round Filter Pills */}
                                                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-100">
                                                        <span className="text-[11px] font-bold uppercase text-indigo-500 mr-1 inline-flex items-center space-x-1">
                                                            <Layers className="w-3.5 h-3.5" />
                                                            <span>Round Filter:</span>
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={() => setDriveRoundFilter('all')}
                                                            className={`px-2.5 py-1 rounded-xl font-bold transition-all cursor-pointer inline-flex items-center space-x-1.5 border ${
                                                                driveRoundFilter === 'all'
                                                                    ? 'bg-indigo-700 text-white border-indigo-700 shadow-sm'
                                                                    : 'bg-indigo-50/50 text-indigo-800 border-indigo-100 hover:bg-indigo-100'
                                                            }`}
                                                        >
                                                            <span>All Rounds</span>
                                                            <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                                                                driveRoundFilter === 'all' ? 'bg-white/20 text-white' : 'bg-white text-indigo-700 border border-indigo-200'
                                                            }`}>
                                                                {drivesData.length}
                                                            </span>
                                                        </button>
                                                        {allRoundNames.map((rn) => {
                                                            const count = drivesData.filter(d => (d.currentRound || 'Registration') === rn).length;
                                                            return (
                                                                <div
                                                                    key={rn}
                                                                    className={`inline-flex items-center rounded-xl border transition-all ${
                                                                        driveRoundFilter === rn
                                                                            ? 'bg-indigo-700 text-white border-indigo-700 shadow-sm'
                                                                            : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-indigo-50 hover:text-indigo-700'
                                                                    }`}
                                                                >
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setDriveRoundFilter(rn)}
                                                                        className="pl-2.5 pr-1.5 py-1 font-semibold inline-flex items-center space-x-1.5 cursor-pointer"
                                                                    >
                                                                        <span>{rn}</span>
                                                                        <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                                                                            driveRoundFilter === rn ? 'bg-white/20 text-white' : 'bg-white text-gray-600 border border-gray-200'
                                                                        }`}>
                                                                            {count}
                                                                        </span>
                                                                    </button>
                                                                    {rn !== 'Registration' && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                handleRemoveGlobalRound(rn);
                                                                            }}
                                                                            title={`Remove "${rn}" round`}
                                                                            className={`pr-2 pl-1 py-1 rounded-r-xl transition-colors cursor-pointer ${
                                                                                driveRoundFilter === rn
                                                                                    ? 'text-white/80 hover:text-rose-200'
                                                                                    : 'text-gray-400 hover:text-rose-600'
                                                                            }`}
                                                                        >
                                                                            <Trash2 className="w-3 h-3" />
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            );
                                                        })}
                                                        <button
                                                            type="button"
                                                            onClick={() => setDriveRoundFilter(prev => (prev === '__custom__' ? 'all' : '__custom__'))}
                                                            className={`px-2.5 py-1 rounded-xl font-bold transition-all cursor-pointer inline-flex items-center space-x-1 border ${
                                                                driveRoundFilter === '__custom__'
                                                                    ? 'bg-purple-700 text-white border-purple-700 shadow-sm'
                                                                    : 'bg-purple-50 text-purple-800 border-purple-200 hover:bg-purple-100'
                                                            }`}
                                                        >
                                                            <span>Custom</span>
                                                        </button>
                                                        {driveRoundFilter === '__custom__' && (
                                                            <input
                                                                type="text"
                                                                placeholder="Type custom round keyword (e.g. Coding, Tech)..."
                                                                value={driveCustomRoundFilter}
                                                                onChange={(e) => setDriveCustomRoundFilter(e.target.value)}
                                                                className="px-3 py-1 bg-purple-50/40 border border-purple-200 rounded-xl text-xs font-medium text-gray-800 focus:outline-none focus:ring-2 focus:ring-purple-500 min-w-[220px]"
                                                            />
                                                        )}
                                                    </div>

                                                    {/* Expandable Custom Drive Filter & TPO Control Panel */}
                                                    {driveStatusFilter === 'custom' && (
                                                        <div className="pt-3 mt-1 border-t border-indigo-100 bg-indigo-50/40 p-3.5 rounded-xl space-y-3">
                                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                                <span className="font-bold text-indigo-900 inline-flex items-center space-x-1.5">
                                                                    <Sliders className="w-3.5 h-3.5 text-indigo-600" />
                                                                    <span>Custom Drive Filter & Bulk TPO Controls ({filteredDrives.length} matched)</span>
                                                                </span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setDriveCustomFilter({
                                                                        search: '',
                                                                        status: 'all',
                                                                        format: 'all',
                                                                        employmentType: 'all',
                                                                        roundQuery: '',
                                                                        dateFrom: '',
                                                                        dateTo: '',
                                                                        minRegistered: '',
                                                                        hideActions: false,
                                                                        bulkStatus: '',
                                                                        bulkRound: ''
                                                                    })}
                                                                    className="px-2.5 py-1 bg-white hover:bg-gray-100 text-gray-700 border border-gray-200 rounded-lg text-[11px] font-bold cursor-pointer"
                                                                >
                                                                    Reset Custom Filters
                                                                </button>
                                                            </div>
                                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                                                                <input
                                                                    type="text"
                                                                    placeholder="Company, Role, or Venue..."
                                                                    value={driveCustomFilter.search}
                                                                    onChange={(e) => setDriveCustomFilter(prev => ({ ...prev, search: e.target.value }))}
                                                                    className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                                />
                                                                <select
                                                                    value={driveCustomFilter.status}
                                                                    onChange={(e) => setDriveCustomFilter(prev => ({ ...prev, status: e.target.value }))}
                                                                    className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                                >
                                                                    <option value="all">Custom Status: Any</option>
                                                                    {allStatusChoices.map((st) => (
                                                                        <option key={st} value={st}>{st}</option>
                                                                    ))}
                                                                </select>
                                                                <select
                                                                    value={driveCustomFilter.format}
                                                                    onChange={(e) => setDriveCustomFilter(prev => ({ ...prev, format: e.target.value }))}
                                                                    className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                                >
                                                                    <option value="all">Format: Any</option>
                                                                    <option value="In-Person">In-Person</option>
                                                                    <option value="Online">Online</option>
                                                                    <option value="Hybrid">Hybrid</option>
                                                                </select>
                                                                <select
                                                                    value={driveCustomFilter.employmentType}
                                                                    onChange={(e) => setDriveCustomFilter(prev => ({ ...prev, employmentType: e.target.value }))}
                                                                    className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                                >
                                                                    <option value="all">Employment: Any</option>
                                                                    <option value="Full Time">Full Time</option>
                                                                    <option value="Internship">Internship</option>
                                                                    <option value="Part Time">Part Time</option>
                                                                </select>
                                                                <input
                                                                    type="text"
                                                                    placeholder="Custom Round Keyword..."
                                                                    value={driveCustomFilter.roundQuery}
                                                                    onChange={(e) => setDriveCustomFilter(prev => ({ ...prev, roundQuery: e.target.value }))}
                                                                    className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                                />
                                                                <div className="flex items-center space-x-1.5">
                                                                    <span className="text-[11px] font-semibold text-gray-500 shrink-0">From:</span>
                                                                    <input
                                                                        type="date"
                                                                        value={driveCustomFilter.dateFrom}
                                                                        onChange={(e) => setDriveCustomFilter(prev => ({ ...prev, dateFrom: e.target.value }))}
                                                                        className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                                    />
                                                                </div>
                                                                <div className="flex items-center space-x-1.5">
                                                                    <span className="text-[11px] font-semibold text-gray-500 shrink-0">To:</span>
                                                                    <input
                                                                        type="date"
                                                                        value={driveCustomFilter.dateTo}
                                                                        onChange={(e) => setDriveCustomFilter(prev => ({ ...prev, dateTo: e.target.value }))}
                                                                        className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                                    />
                                                                </div>
                                                                <input
                                                                    type="number"
                                                                    min="0"
                                                                    placeholder="Min Registered Students..."
                                                                    value={driveCustomFilter.minRegistered}
                                                                    onChange={(e) => setDriveCustomFilter(prev => ({ ...prev, minRegistered: e.target.value }))}
                                                                    className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                                />
                                                            </div>
                                                            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-indigo-100">
                                                                <label className="inline-flex items-center space-x-1.5 text-xs font-semibold text-indigo-900 cursor-pointer">
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={driveCustomFilter.hideActions}
                                                                        onChange={(e) => setDriveCustomFilter(prev => ({ ...prev, hideActions: e.target.checked }))}
                                                                        className="rounded border-indigo-300 text-indigo-700"
                                                                    />
                                                                    <span>Hide Card Action Icons & Details Buttons</span>
                                                                </label>
                                                                <div className="flex flex-wrap items-center gap-2">
                                                                    <select
                                                                        value={driveCustomFilter.bulkStatus}
                                                                        onChange={async (e) => {
                                                                            const targetStatus = e.target.value;
                                                                            if (!targetStatus || filteredDrives.length === 0) return;
                                                                            await Promise.allSettled(
                                                                                filteredDrives.map(d => api.patch(`/tpo/drives/${d.id}/status`, { status: targetStatus }))
                                                                            );
                                                                            setDriveCustomFilter(prev => ({ ...prev, bulkStatus: '' }));
                                                                            showToast(`Updated ${filteredDrives.length} drive(s) to ${targetStatus}.`);
                                                                            fetchTabSpecificData('drives');
                                                                        }}
                                                                        className="px-2.5 py-1 bg-white border border-indigo-200 rounded-lg text-[11px] font-bold text-indigo-900 cursor-pointer"
                                                                    >
                                                                        <option value="">Bulk Change Status ({filteredDrives.length})...</option>
                                                                        <option value="Scheduled">Set All Scheduled</option>
                                                                        <option value="Ongoing">Set All Ongoing</option>
                                                                        <option value="Completed">Set All Completed</option>
                                                                        <option value="Postponed">Set All Postponed</option>
                                                                        <option value="Cancelled">Set All Cancelled</option>
                                                                    </select>
                                                                    <select
                                                                        value={driveCustomFilter.bulkRound}
                                                                        onChange={async (e) => {
                                                                            const targetRound = e.target.value;
                                                                            if (!targetRound || filteredDrives.length === 0) return;
                                                                            const resList = await Promise.allSettled(
                                                                                filteredDrives.map(d => api.patch(`/tpo/drives/${d.id}/round`, { currentRound: targetRound }))
                                                                            );
                                                                            resList.forEach(r => {
                                                                                if (r.status === 'fulfilled' && r.value?.data?.data) {
                                                                                    syncUpdatedDrive(r.value.data.data);
                                                                                }
                                                                            });
                                                                            setDriveCustomFilter(prev => ({ ...prev, bulkRound: '' }));
                                                                            showToast(`Updated round to "${targetRound}" for ${filteredDrives.length} drive(s).`);
                                                                        }}
                                                                        className="px-2.5 py-1 bg-white border border-purple-200 rounded-lg text-[11px] font-bold text-purple-900 cursor-pointer"
                                                                    >
                                                                        <option value="">Bulk Set Round ({filteredDrives.length})...</option>
                                                                        {allRoundNames.map((rn) => (
                                                                            <option key={rn} value={rn}>{rn}</option>
                                                                        ))}
                                                                    </select>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                    {filteredDrives.map((drv, idx) => {
                                                        const hideCardActionsAndIcons =
                                                            drv.status === 'Cancelled' ||
                                                            drv.status === 'Postponed' ||
                                                            driveStatusFilter === 'Cancelled' ||
                                                            driveStatusFilter === 'Postponed' ||
                                                            (driveStatusFilter === 'custom' && driveCustomFilter.hideActions);
                                                        return (
                                                        <div key={drv.id || idx} className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-sm space-y-3">
                                                            <div className="flex items-start justify-between gap-2">
                                                                <div>
                                                                    {!hideCardActionsAndIcons && (
                                                                        <div className="flex flex-wrap items-center gap-1.5">
                                                                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                                                                                {drv.format}
                                                                            </span>
                                                                            {drv.employmentType && (
                                                                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                                                                                    {drv.employmentType}
                                                                                </span>
                                                                            )}
                                                                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 inline-flex items-center space-x-1">
                                                                                <Layers className="w-3 h-3" />
                                                                                <span>{drv.currentRound || 'Registration'}</span>
                                                                            </span>
                                                                        </div>
                                                                    )}
                                                                    <h3 className={`text-base font-bold text-gray-900 ${hideCardActionsAndIcons ? '' : 'mt-1.5'}`}>{drv.company}</h3>
                                                                    <p className="text-xs text-gray-600 font-medium">{drv.role}</p>
                                                                </div>
                                                                <div className="text-right space-y-1 shrink-0">
                                                                    {drv.ctc && (
                                                                        <div className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md">
                                                                            CTC: {drv.ctc}
                                                                        </div>
                                                                    )}
                                                                    {drv.stipend && (
                                                                        <div className="text-[11px] font-semibold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-md">
                                                                            Stipend: {drv.stipend}
                                                                        </div>
                                                                    )}
                                                                    {!drv.ctc && !drv.stipend && (
                                                                        <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-md">
                                                                            {drv.package}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </div>

                                                            {!hideCardActionsAndIcons ? (
                                                                <>
                                                                    <div className="space-y-1.5 text-xs text-gray-500 border-t border-gray-50 pt-2.5">
                                                                        <div className="flex items-center space-x-2">
                                                                            <Calendar className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                                                                            <span>
                                                                                Drive Date: <strong className="text-gray-700 font-semibold">{drv.date || 'TBD'}</strong>
                                                                                {(drv.dateDay || getDayLabelFromDate(drv.date)) ? (
                                                                                    <span className="text-gray-500 font-medium"> ({drv.dateDay || getDayLabelFromDate(drv.date)})</span>
                                                                                ) : null}
                                                                            </span>
                                                                        </div>
                                                                        <div className="flex items-center space-x-2">
                                                                            <Building2 className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                                                                            <span>Venue: <strong className="text-gray-700 font-semibold">{drv.venue}</strong></span>
                                                                        </div>
                                                                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                                                            <Users className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                                                                            <span>
                                                                                Total Registered:{' '}
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => handleOpenDriveShortlistModal(drv, 'registered')}
                                                                                    className="text-blue-700 hover:text-blue-900 hover:underline font-bold cursor-pointer"
                                                                                >
                                                                                    {drv.registeredStudents} Candidate(s)
                                                                                </button>
                                                                                {drv.shortlistedCount > 0 && (
                                                                                    <span className="ml-1.5 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px]">
                                                                                        {drv.shortlistedCount} Shortlisted
                                                                                    </span>
                                                                                )}
                                                                                {' • '}
                                                                                Visibility:{' '}
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => handleOpenDriveEligibleStudents(drv)}
                                                                                    className="text-blue-700 hover:text-blue-900 hover:underline font-bold cursor-pointer"
                                                                                >
                                                                                    {drv.visibilityMode === 'filtered' ? `${drv.visibleStudentsCount} Filtered Student(s)` : 'All Students'}
                                                                                </button>
                                                                            </span>
                                                                        </div>
                                                                        {drv.latestRegistration && (
                                                                            <div className="flex items-center space-x-2 text-[11px] text-gray-500">
                                                                                <Clock className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                                                                                <span>
                                                                                    Latest Reg: <strong className="text-gray-700">{drv.latestRegistration.date}</strong> ({drv.latestRegistration.day}) at <strong className="text-gray-700">{drv.latestRegistration.time}</strong>
                                                                                </span>
                                                                            </div>
                                                                        )}
                                                                    </div>

                                                                    {drv.nextProcess && (drv.nextProcess.roundName || drv.nextProcess.scheduledDate) && (
                                                                        <div className="p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-200 text-xs space-y-0.5">
                                                                            <div className="flex items-center justify-between gap-2">
                                                                                <span className="font-bold text-indigo-900">
                                                                                    Next Process: {drv.nextProcess.roundName || 'Upcoming Round'}
                                                                                </span>
                                                                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white text-indigo-700 border border-indigo-200">
                                                                                    {drv.nextProcess.scheduledDate} {drv.nextProcess.scheduledDay ? `(${drv.nextProcess.scheduledDay})` : ''}
                                                                                </span>
                                                                            </div>
                                                                            <div className="text-[11px] text-indigo-700 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                                                                                {(drv.nextProcess.scheduledTimeDisplay || drv.nextProcess.scheduledTime) && (
                                                                                    <span>Time: <strong>{drv.nextProcess.scheduledTimeDisplay || format12HourTime(drv.nextProcess.scheduledTime)}</strong></span>
                                                                                )}
                                                                                {drv.nextProcess.venue && (
                                                                                    <span>Venue: <strong>{drv.nextProcess.venue}</strong></span>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    )}

                                                                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100">
                                                                        <div className="flex flex-wrap items-center gap-1.5">
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => setSelectedDriveDetails(drv)}
                                                                                className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-semibold inline-flex items-center space-x-1 transition-all cursor-pointer"
                                                                            >
                                                                                <Eye className="w-3.5 h-3.5" />
                                                                                <span>View Details</span>
                                                                            </button>
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => handleOpenDriveShortlistModal(drv, 'registered')}
                                                                                className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-semibold inline-flex items-center space-x-1 transition-all cursor-pointer"
                                                                            >
                                                                                <CheckCheck className="w-3.5 h-3.5" />
                                                                                <span>Shortlist ({drv.shortlistedCount || 0})</span>
                                                                            </button>
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => handleOpenNextProcessModal(drv)}
                                                                                className="px-2.5 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 rounded-lg text-xs font-semibold inline-flex items-center space-x-1 transition-all cursor-pointer"
                                                                            >
                                                                                <Calendar className="w-3.5 h-3.5" />
                                                                                <span>Next Process</span>
                                                                            </button>
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => handleOpenEditDriveModal(drv)}
                                                                                className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-xs font-semibold inline-flex items-center space-x-1 transition-all cursor-pointer"
                                                                            >
                                                                                <Pencil className="w-3.5 h-3.5" />
                                                                                <span>Edit</span>
                                                                            </button>
                                                                            {drv.jdFileName && (
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => openJdFile(drv)}
                                                                                    className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-semibold inline-flex items-center space-x-1 transition-all cursor-pointer"
                                                                                >
                                                                                    <FileText className="w-3.5 h-3.5" />
                                                                                    <span>Open JD PDF</span>
                                                                                </button>
                                                                            )}
                                                                        </div>
                                                                        <div className="flex flex-wrap items-center gap-2">
                                                                            {(() => {
                                                                                const cardRounds = Array.from(new Set([
                                                                                    ...(driveRoundCatalog || DRIVE_ROUND_OPTIONS),
                                                                                    ...(drv.customRounds || []),
                                                                                    drv.currentRound || 'Registration'
                                                                                ].filter(Boolean))).filter(rn => rn === (drv.currentRound || 'Registration') || !(drv.removedRounds || []).includes(rn));
                                                                                const showAllChips = expandedCardRoundsId === drv.id;
                                                                                const visibleChips = showAllChips
                                                                                    ? cardRounds.filter(rn => rn !== 'Registration')
                                                                                    : (drv.customRounds || []).filter(rn => !(drv.removedRounds || []).includes(rn));
                                                                                return (
                                                                                    <div className="flex flex-col items-end gap-1.5">
                                                                                        <div className="flex items-center gap-1.5">
                                                                                            <select
                                                                                                value={drv.currentRound || 'Registration'}
                                                                                                onChange={(e) => {
                                                                                                    if (e.target.value === '__custom__') {
                                                                                                        setCustomDriveRoundModal({ driveId: drv.id, company: drv.company, value: '' });
                                                                                                    } else {
                                                                                                        handleUpdateDriveRound(drv.id, e.target.value);
                                                                                                    }
                                                                                                }}
                                                                                                title="Active Round"
                                                                                                className="px-2 py-1 text-[11px] font-semibold border border-purple-200 rounded-lg text-purple-800 bg-purple-50/70 focus:outline-none cursor-pointer"
                                                                                            >
                                                                                                {cardRounds.map((rn) => (
                                                                                                    <option key={rn} value={rn}>{rn}</option>
                                                                                                ))}
                                                                                                <option value="__custom__" className="font-bold text-purple-700">+ Custom Round...</option>
                                                                                            </select>
                                                                                            {(drv.currentRound || 'Registration') !== 'Registration' && (
                                                                                                <button
                                                                                                    type="button"
                                                                                                    onClick={() => handleRemoveDriveRound(drv.id, drv.currentRound)}
                                                                                                    title={`Remove active round "${drv.currentRound}"`}
                                                                                                    className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-lg transition-colors cursor-pointer"
                                                                                                >
                                                                                                    <Trash2 className="w-3.5 h-3.5" />
                                                                                                </button>
                                                                                            )}
                                                                                            <button
                                                                                                type="button"
                                                                                                onClick={() => setExpandedCardRoundsId(prev => (prev === drv.id ? null : drv.id))}
                                                                                                title="Manage & remove rounds on this card"
                                                                                                className={`px-2 py-1 text-[10px] font-bold border rounded-lg cursor-pointer transition-colors ${
                                                                                                    showAllChips
                                                                                                        ? 'bg-purple-700 text-white border-purple-700'
                                                                                                        : 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100'
                                                                                                }`}
                                                                                            >
                                                                                                {showAllChips ? 'Hide Rounds' : 'Rounds'}
                                                                                            </button>
                                                                                        </div>
                                                                                        {visibleChips.length > 0 && (
                                                                                            <div className="flex flex-wrap justify-end gap-1 max-w-xs">
                                                                                                {visibleChips.map((rn) => (
                                                                                                    <span
                                                                                                        key={rn}
                                                                                                        className={`inline-flex items-center rounded-md border text-[10px] font-semibold ${
                                                                                                            (drv.currentRound || 'Registration') === rn
                                                                                                                ? 'bg-purple-100 text-purple-900 border-purple-300'
                                                                                                                : 'bg-gray-50 text-gray-700 border-gray-200'
                                                                                                        }`}
                                                                                                    >
                                                                                                        <button
                                                                                                            type="button"
                                                                                                            onClick={() => handleUpdateDriveRound(drv.id, rn)}
                                                                                                            className="px-1.5 py-0.5 hover:underline cursor-pointer"
                                                                                                        >
                                                                                                            {rn}
                                                                                                        </button>
                                                                                                        <button
                                                                                                            type="button"
                                                                                                            onClick={() => handleRemoveDriveRound(drv.id, rn)}
                                                                                                            title={`Remove "${rn}"`}
                                                                                                            className="pr-1.5 pl-0.5 py-0.5 text-gray-400 hover:text-rose-600 cursor-pointer"
                                                                                                        >
                                                                                                            <Trash2 className="w-3 h-3" />
                                                                                                        </button>
                                                                                                    </span>
                                                                                                ))}
                                                                                            </div>
                                                                                        )}
                                                                                    </div>
                                                                                );
                                                                            })()}
                                                                            {renderDriveStatusSelectControl(drv, true)}
                                                                        </div>
                                                                    </div>
                                                                </>
                                                            ) : (
                                                                <div className="flex flex-wrap items-center justify-end gap-2 pt-2.5 border-t border-gray-100">
                                                                    {renderDriveStatusSelectControl(drv, true)}
                                                                </div>
                                                            )}
                                                        </div>
                                                        );
                                                    })}
                                                    {filteredDrives.length === 0 && (
                                                        <div className="col-span-full bg-white rounded-2xl border border-gray-100 p-8 text-center text-gray-400 text-xs">
                                                            {drivesData.length === 0
                                                                ? 'No campus recruitment drives scheduled yet. Click "Schedule New Drive" to create one.'
                                                                : `No campus drives match Status "${driveStatusFilter}" and Round "${driveRoundFilter}".`}
                                                        </div>
                                                    )}
                                                </div>
                                            </>
                                        );
                                    })()}
                                </motion.div>
                            )}

                            {/* ============================================================ */}
                            {/* 7. JOB & INTERNSHIP MODERATION HUB */}
                            {/* ============================================================ */}
                            {activeTab === 'approvals' && (
                                <motion.div
                                    key="approvals"
                                    initial={{ opacity: 0, y: 15, scale: 0.99 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -10, scale: 0.99 }}
                                    transition={{ duration: 0.25, ease: "easeOut" }}
                                    className="space-y-6"
                                >
                                    <div>
                                        <h2 className="inline-flex items-center justify-center px-3 py-1.5 md:px-4 md:py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold">Job & Internship Moderation Hub</h2>
                                    </div>

                                    <div className="space-y-4">
                                        {approvalsData.map((opp, idx) => (
                                            <div key={idx} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                                                <div className="space-y-2 flex-1">
                                                    <div className="flex items-center space-x-2">
                                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                                                            {opp.type}
                                                        </span>
                                                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                                            opp.status === 'Approved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                                                        }`}>
                                                            {opp.status}
                                                        </span>
                                                    </div>
                                                    <h3 className="text-base font-bold text-gray-900">{opp.title}</h3>
                                                    <p className="text-xs text-gray-500">
                                                        Company: <strong className="text-gray-800 font-semibold">{opp.company}</strong> • Package: <strong className="text-emerald-600 font-bold">{opp.stipend}</strong> • Min CGPA: <strong className="text-gray-700">{opp.minCgpa}</strong>
                                                    </p>
                                                    <div className="flex flex-wrap gap-1.5 pt-1">
                                                        {(Array.isArray(opp.skills) ? opp.skills : []).map((sk, sIdx) => (
                                                            <span key={sIdx} className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                                                                {sk}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>

                                                <div className="flex items-center space-x-2 shrink-0">
                                                    {opp.status !== 'Approved' && (
                                                        <button
                                                            onClick={() => handleModerateOpportunity(opp.id, 'approved')}
                                                            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center space-x-1 cursor-pointer"
                                                        >
                                                            <Check className="w-3.5 h-3.5" />
                                                            <span>Approve</span>
                                                        </button>
                                                    )}
                                                    {opp.status !== 'Rejected' && (
                                                        <button
                                                            onClick={() => handleModerateOpportunity(opp.id, 'rejected')}
                                                            className="px-3.5 py-1.5 border border-rose-200 text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-semibold flex items-center space-x-1 cursor-pointer"
                                                        >
                                                            <X className="w-3.5 h-3.5" />
                                                            <span>Reject</span>
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                        {approvalsData.length === 0 && (
                                            <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center text-gray-400 text-xs">
                                                No job or internship opportunities awaiting moderation.
                                            </div>
                                        )}
                                    </div>
                                </motion.div>
                            )}

                            {/* ============================================================ */}
                            {/* 8. LIVE APPLICATIONS TRACKER */}
                            {/* ============================================================ */}
                            {activeTab === 'applications' && (
                                <motion.div
                                    key="applications"
                                    initial={{ opacity: 0, y: 15, scale: 0.99 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -10, scale: 0.99 }}
                                    transition={{ duration: 0.25, ease: "easeOut" }}
                                    className="space-y-6"
                                >
                                    {(() => {
                                        const appCompanies = Array.from(new Set(applicationsData.map(a => a.company).filter(Boolean)));
                                        const appRounds = Array.from(new Set(applicationsData.map(a => a.round || a.stage).filter(Boolean)));
                                        const q = applicationSearch.toLowerCase().trim();
                                        const filteredApps = applicationsData.filter(app => {
                                            const matchSearch = !q ||
                                                (app.studentName || '').toLowerCase().includes(q) ||
                                                (app.rollNo || '').toLowerCase().includes(q) ||
                                                (app.branch || '').toLowerCase().includes(q) ||
                                                (app.company || '').toLowerCase().includes(q) ||
                                                (app.role || '').toLowerCase().includes(q);
                                            const matchCompany = applicationCompanyFilter === 'all' || app.company === applicationCompanyFilter;
                                            const matchRound = applicationRoundFilter === 'all' || (app.round || app.stage) === applicationRoundFilter;
                                            const matchStatus = applicationStatusFilter === 'all' || app.status === applicationStatusFilter;
                                            const matchSource = applicationSourceFilter === 'all' || (app.sourceType || 'application') === applicationSourceFilter;
                                            return matchSearch && matchCompany && matchRound && matchStatus && matchSource;
                                        });
                                        return (
                                            <>
                                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                                    <div>
                                                        <h2 className="inline-flex items-center justify-center px-3 py-1.5 md:px-4 md:py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold">Live Student Applications & Drive Registration Tracker</h2>
                                                    </div>
                                                    <div className="text-xs font-semibold text-gray-600 bg-white px-3 py-1.5 rounded-xl border border-gray-200 shadow-xs">
                                                        Showing <strong className="text-blue-900">{filteredApps.length}</strong> of <strong>{applicationsData.length}</strong> candidate entries
                                                    </div>
                                                </div>

                                                {/* KPI Summary */}
                                                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                                                    <div className="bg-white p-4 rounded-2xl border border-gray-200/80 shadow-sm">
                                                        <div className="text-[11px] font-bold text-gray-500 uppercase">Total Registered / Applied</div>
                                                        <div className="text-2xl font-extrabold text-gray-900 mt-1">{applicationsData.length}</div>
                                                    </div>
                                                    <div className="bg-white p-4 rounded-2xl border border-gray-200/80 shadow-sm">
                                                        <div className="text-[11px] font-bold text-blue-600 uppercase">Drive Registrations</div>
                                                        <div className="text-2xl font-extrabold text-gray-900 mt-1">{applicationsData.filter(a => a.sourceType === 'drive').length}</div>
                                                    </div>
                                                    <div className="bg-white p-4 rounded-2xl border border-gray-200/80 shadow-sm">
                                                        <div className="text-[11px] font-bold text-emerald-600 uppercase">Shortlisted / Interview</div>
                                                        <div className="text-2xl font-extrabold text-gray-900 mt-1">{applicationsData.filter(a => ['Shortlisted', 'Interview'].includes(a.status)).length}</div>
                                                    </div>
                                                    <div className="bg-white p-4 rounded-2xl border border-gray-200/80 shadow-sm">
                                                        <div className="text-[11px] font-bold text-teal-700 uppercase">Selected Offers</div>
                                                        <div className="text-2xl font-extrabold text-gray-900 mt-1">{applicationsData.filter(a => a.status === 'Selected').length}</div>
                                                    </div>
                                                </div>

                                                {/* Search & Multi-Filter Bar */}
                                                <div className="bg-white p-3.5 rounded-2xl border border-gray-200/80 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
                                                    <div className="relative">
                                                        <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2" />
                                                        <input
                                                            type="text"
                                                            placeholder="Search student, roll, company..."
                                                            value={applicationSearch}
                                                            onChange={(e) => setApplicationSearch(e.target.value)}
                                                            className="w-full pl-9 pr-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                        />
                                                    </div>
                                                    <select
                                                        value={applicationCompanyFilter}
                                                        onChange={(e) => setApplicationCompanyFilter(e.target.value)}
                                                        className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold text-gray-700 focus:outline-none"
                                                    >
                                                        <option value="all">All Companies / Drives ({appCompanies.length})</option>
                                                        {appCompanies.map((c) => <option key={c} value={c}>{c}</option>)}
                                                    </select>
                                                    <select
                                                        value={applicationRoundFilter}
                                                        onChange={(e) => setApplicationRoundFilter(e.target.value)}
                                                        className="px-3 py-1.5 bg-gray-50 border border-purple-200 rounded-xl font-semibold text-purple-800 focus:outline-none"
                                                    >
                                                        <option value="all">All Rounds / Stages</option>
                                                        {appRounds.map((r) => <option key={r} value={r}>{r}</option>)}
                                                    </select>
                                                    <select
                                                        value={applicationStatusFilter}
                                                        onChange={(e) => setApplicationStatusFilter(e.target.value)}
                                                        className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold text-gray-700 focus:outline-none"
                                                    >
                                                        <option value="all">All Statuses</option>
                                                        <option value="Registered">Registered</option>
                                                        <option value="Applied">Applied</option>
                                                        <option value="Shortlisted">Shortlisted</option>
                                                        <option value="Interview">Interview</option>
                                                        <option value="Selected">Selected</option>
                                                        <option value="On Hold">On Hold</option>
                                                        <option value="Rejected">Rejected</option>
                                                        <option value="Not Selected">Not Selected</option>
                                                    </select>
                                                    <select
                                                        value={applicationSourceFilter}
                                                        onChange={(e) => setApplicationSourceFilter(e.target.value)}
                                                        className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold text-gray-700 focus:outline-none"
                                                    >
                                                        <option value="all">All Sources</option>
                                                        <option value="drive">Campus Drives Only</option>
                                                        <option value="application">Job Applications Only</option>
                                                    </select>
                                                </div>

                                                <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm overflow-hidden">
                                                    <div className="overflow-x-auto">
                                                        <table className="w-full text-left text-xs">
                                                            <thead className="bg-gray-50/70 text-gray-500 font-semibold border-b border-gray-100">
                                                                <tr>
                                                                    <th className="py-3 px-4">Student & Academics</th>
                                                                    <th className="py-3 px-4">Drive / Company & Role</th>
                                                                    <th className="py-3 px-4">Registered Date, Day & Time</th>
                                                                    <th className="py-3 px-4">Round & Status</th>
                                                                    <th className="py-3 px-4">Attendance</th>
                                                                    <th className="py-3 px-4 text-right">Update Stage / Profile</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody className="divide-y divide-gray-50">
                                                                {filteredApps.map((app, idx) => {
                                                                    const studentObj = (studentsData.students || []).find(s => String(s.id) === String(app.studentId));
                                                                    const statusBadge = app.status === 'Shortlisted'
                                                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                                        : app.status === 'Selected'
                                                                            ? 'bg-teal-50 text-teal-800 border-teal-200'
                                                                            : app.status === 'On Hold'
                                                                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                                                                : app.status === 'Rejected' || app.status === 'Not Selected'
                                                                                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                                                                                    : 'bg-blue-50 text-blue-700 border-blue-200';
                                                                    const attBadge = app.attendance === 'Present'
                                                                        ? 'bg-emerald-100 text-emerald-800'
                                                                        : app.attendance === 'Absent'
                                                                            ? 'bg-rose-100 text-rose-800'
                                                                            : 'bg-gray-100 text-gray-700';
                                                                    return (
                                                                        <tr key={app.id || idx} className="hover:bg-blue-50/30 transition-colors">
                                                                            <td className="py-3 px-4">
                                                                                <div className="font-bold text-gray-900">{app.studentName}</div>
                                                                                <div className="text-[11px] text-gray-500">
                                                                                    {app.rollNo} • {app.branch || 'Unspecified'} • CGPA: {app.cgpa ?? 'N/A'}
                                                                                </div>
                                                                            </td>
                                                                            <td className="py-3 px-4 text-gray-700">
                                                                                <div className="flex items-center gap-1.5">
                                                                                    <span className="font-bold text-gray-900">{app.company}</span>
                                                                                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${app.sourceType === 'drive' ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' : 'bg-cyan-50 text-cyan-700 border border-cyan-200'}`}>
                                                                                        {app.sourceType === 'drive' ? 'Campus Drive' : 'Job App'}
                                                                                    </span>
                                                                                </div>
                                                                                <div className="text-[11px] text-gray-500">{app.role}</div>
                                                                            </td>
                                                                            <td className="py-3 px-4 text-gray-600">
                                                                                <div className="font-semibold text-gray-800">{app.appliedDate || 'N/A'} {app.appliedDay ? `(${app.appliedDay})` : ''}</div>
                                                                                {app.appliedTime && (
                                                                                    <div className="text-[11px] text-indigo-600 font-medium">{app.appliedTime}</div>
                                                                                )}
                                                                            </td>
                                                                            <td className="py-3 px-4 space-y-1">
                                                                                <div>
                                                                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">
                                                                                        {app.round || app.stage}
                                                                                    </span>
                                                                                </div>
                                                                                <div>
                                                                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusBadge}`}>
                                                                                        {app.status}
                                                                                    </span>
                                                                                </div>
                                                                            </td>
                                                                            <td className="py-3 px-4">
                                                                                <span className={`text-[10px] font-bold px-2.5 py-1 rounded-md ${attBadge}`}>
                                                                                    {app.attendance || 'Scheduled'}
                                                                                </span>
                                                                            </td>
                                                                            <td className="py-3 px-4 text-right">
                                                                                <div className="inline-flex items-center space-x-1.5">
                                                                                    <select
                                                                                        value={app.status || 'Registered'}
                                                                                        onChange={(e) => handleAdvanceApplicationStage(app.id, e.target.value)}
                                                                                        className="px-2 py-1 bg-blue-50 text-blue-800 border border-blue-200 rounded-lg text-[11px] font-semibold cursor-pointer focus:outline-none"
                                                                                    >
                                                                                        {app.sourceType === 'drive' ? (
                                                                                            <>
                                                                                                <option value="Registered">Registered</option>
                                                                                                <option value="Shortlisted">Shortlisted</option>
                                                                                                <option value="Selected">Selected</option>
                                                                                                <option value="On Hold">On Hold</option>
                                                                                                <option value="Rejected">Rejected</option>
                                                                                            </>
                                                                                        ) : (
                                                                                            <>
                                                                                                <option value="Applied">Applied</option>
                                                                                                <option value="Shortlisted">Shortlisted</option>
                                                                                                <option value="Interview">Interview</option>
                                                                                                <option value="Selected">Selected (Offer)</option>
                                                                                                <option value="Not Selected">Not Selected</option>
                                                                                            </>
                                                                                        )}
                                                                                    </select>
                                                                                    {studentObj && (
                                                                                        <button
                                                                                            type="button"
                                                                                            onClick={() => setSelectedStudentProfile(studentObj)}
                                                                                            className="p-1.5 bg-gray-50 hover:bg-blue-50 text-gray-600 hover:text-blue-700 border border-gray-200 rounded-lg cursor-pointer"
                                                                                            title="View Student Profile"
                                                                                        >
                                                                                            <Eye className="w-3.5 h-3.5" />
                                                                                        </button>
                                                                                    )}
                                                                                </div>
                                                                            </td>
                                                                        </tr>
                                                                    );
                                                                })}
                                                                {filteredApps.length === 0 && (
                                                                    <tr>
                                                                        <td colSpan="6" className="py-8 text-center text-gray-400">
                                                                            No registered drive candidates or student applications match your filters.
                                                                        </td>
                                                                    </tr>
                                                                )}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                </div>
                                            </>
                                        );
                                    })()}
                                </motion.div>
                            )}

                            {/* ============================================================ */}
                            {/* 9. OFFER LETTERS & CTC VERIFICATION */}
                            {/* ============================================================ */}
                            {activeTab === 'offers' && (
                                <motion.div
                                    key="offers"
                                    initial={{ opacity: 0, y: 15, scale: 0.99 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -10, scale: 0.99 }}
                                    transition={{ duration: 0.25, ease: "easeOut" }}
                                    className="space-y-6"
                                >
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                        <div>
                                            <h2 className="inline-flex items-center justify-center px-3 py-1.5 md:px-4 md:py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold">Offer Letters & CTC Verification Hub</h2>
                                        </div>
                                        <div className="text-xs font-semibold text-gray-600 bg-white px-3 py-1.5 rounded-xl border border-gray-100 shadow-sm">
                                            Average Verified CTC: <strong className="text-indigo-600">{offersData.metrics?.avgCtc || '0.00 LPA'}</strong>
                                        </div>
                                    </div>

                                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left text-xs">
                                                <thead className="bg-gray-50/70 text-gray-500 font-semibold border-b border-gray-100">
                                                    <tr>
                                                        <th className="py-3 px-4">Student & Roll No</th>
                                                        <th className="py-3 px-4">Company & Role</th>
                                                        <th className="py-3 px-4">CTC Package</th>
                                                        <th className="py-3 px-4">Joining Date</th>
                                                        <th className="py-3 px-4">Audit Status</th>
                                                        <th className="py-3 px-4 text-right">Verification Action</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-gray-50">
                                                    {(offersData.offers || []).map((ofr, idx) => (
                                                        <tr key={idx} className="hover:bg-blue-50/30 transition-colors">
                                                            <td className="py-3 px-4 font-semibold text-gray-900">
                                                                <div>{ofr.studentName}</div>
                                                                <div className="text-[10px] text-gray-400 font-normal">{ofr.rollNo} • Ref: {ofr.letterRef}</div>
                                                            </td>
                                                            <td className="py-3 px-4 text-gray-700">
                                                                <div className="font-semibold text-blue-600">{ofr.company}</div>
                                                                <div className="text-[10px] text-gray-500">{ofr.role}</div>
                                                            </td>
                                                            <td className="py-3 px-4 font-bold text-emerald-600">{ofr.ctc}</td>
                                                            <td className="py-3 px-4 text-gray-600">{ofr.joiningDate}</td>
                                                            <td className="py-3 px-4">
                                                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                                                    ofr.verified ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                                                                }`}>
                                                                    {ofr.verified ? 'Verified by Cell' : 'Pending Audit'}
                                                                </span>
                                                            </td>
                                                            <td className="py-3 px-4 text-right">
                                                                {!ofr.verified ? (
                                                                    <button
                                                                        onClick={() => handleVerifyOffer(ofr.id)}
                                                                        className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-semibold cursor-pointer shadow-xs"
                                                                    >
                                                                        Verify CTC
                                                                    </button>
                                                                ) : (
                                                                    <span className="text-gray-400 text-[11px] font-medium">Logged</span>
                                                                )}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                    {(offersData.offers || []).length === 0 && (
                                                        <tr>
                                                            <td colSpan="6" className="py-8 text-center text-gray-400">
                                                                No selected offer letters recorded yet.
                                                            </td>
                                                        </tr>
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </motion.div>
                            )}

                            {/* ============================================================ */}
                            {/* 10. DRIVE ATTENDANCE */}
                            {/* ============================================================ */}
                            {activeTab === 'interviews' && (
                                <motion.div
                                    key="interviews"
                                    initial={{ opacity: 0, y: 15, scale: 0.99 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -10, scale: 0.99 }}
                                    transition={{ duration: 0.25, ease: "easeOut" }}
                                    className="space-y-6"
                                >
                                    {(() => {
                                        const attCompanies = Array.from(new Set(interviewsData.map(s => s.company).filter(Boolean)));
                                        const attRounds = Array.from(new Set(interviewsData.map(s => s.round).filter(Boolean)));
                                        const q = attendanceSearch.toLowerCase().trim();
                                        const filteredSlots = interviewsData.filter(slot => {
                                            const matchSearch = !q ||
                                                (slot.studentName || '').toLowerCase().includes(q) ||
                                                (slot.rollNo || '').toLowerCase().includes(q) ||
                                                (slot.branch || '').toLowerCase().includes(q) ||
                                                (slot.company || '').toLowerCase().includes(q) ||
                                                (slot.role || '').toLowerCase().includes(q);
                                            const matchCompany = attendanceCompanyFilter === 'all' || slot.company === attendanceCompanyFilter;
                                            const matchRound = attendanceRoundFilter === 'all' || slot.round === attendanceRoundFilter;
                                            const matchStatus = attendanceStatusFilter === 'all' || (slot.attendance || 'Scheduled') === attendanceStatusFilter;
                                            return matchSearch && matchCompany && matchRound && matchStatus;
                                        });
                                        const visibleIds = filteredSlots.map(s => s.id);
                                        const selectedSet = new Set(selectedAttendanceIds);
                                        const allVisibleChecked = visibleIds.length > 0 && visibleIds.every(id => selectedSet.has(id));
                                        const presentCount = interviewsData.filter(s => s.attendance === 'Present').length;
                                        const absentCount = interviewsData.filter(s => s.attendance === 'Absent').length;
                                        const pendingCount = interviewsData.filter(s => !s.attendance || s.attendance === 'Scheduled').length;

                                        return (
                                            <>
                                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                                    <div>
                                                        <h2 className="inline-flex items-center justify-center px-3 py-1.5 md:px-4 md:py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold">Drive Attendance & Registered Candidates Roll Call</h2>
                                                    </div>
                                                    <div className="text-xs font-semibold text-gray-600 bg-white px-3 py-1.5 rounded-xl border border-gray-200 shadow-xs">
                                                        Showing <strong className="text-blue-900">{filteredSlots.length}</strong> of <strong>{interviewsData.length}</strong> candidates
                                                    </div>
                                                </div>

                                                {/* Attendance KPI Cards */}
                                                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                                                    <div className="bg-white p-4 rounded-2xl border border-gray-200/80 shadow-sm">
                                                        <div className="text-[11px] font-bold text-gray-500 uppercase">Total Registered</div>
                                                        <div className="text-2xl font-extrabold text-gray-900 mt-1">{interviewsData.length}</div>
                                                    </div>
                                                    <div className="bg-white p-4 rounded-2xl border border-emerald-200/80 shadow-sm">
                                                        <div className="text-[11px] font-bold text-emerald-700 uppercase">Present</div>
                                                        <div className="text-2xl font-extrabold text-gray-900 mt-1">{presentCount}</div>
                                                    </div>
                                                    <div className="bg-white p-4 rounded-2xl border border-rose-200/80 shadow-sm">
                                                        <div className="text-[11px] font-bold text-rose-700 uppercase">Absent</div>
                                                        <div className="text-2xl font-extrabold text-gray-900 mt-1">{absentCount}</div>
                                                    </div>
                                                    <div className="bg-white p-4 rounded-2xl border border-blue-200/80 shadow-sm">
                                                        <div className="text-[11px] font-bold text-blue-700 uppercase">Pending Roll Call</div>
                                                        <div className="text-2xl font-extrabold text-gray-900 mt-1">{pendingCount}</div>
                                                    </div>
                                                </div>

                                                {/* Filter & Bulk Attendance Bar */}
                                                <div className="bg-white p-3.5 rounded-2xl border border-gray-200/80 shadow-sm space-y-3 text-xs">
                                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                                                        <div className="relative">
                                                            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2" />
                                                            <input
                                                                type="text"
                                                                placeholder="Search student, roll, company..."
                                                                value={attendanceSearch}
                                                                onChange={(e) => setAttendanceSearch(e.target.value)}
                                                                className="w-full pl-9 pr-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                            />
                                                        </div>
                                                        <select
                                                            value={attendanceCompanyFilter}
                                                            onChange={(e) => setAttendanceCompanyFilter(e.target.value)}
                                                            className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold text-gray-700 focus:outline-none"
                                                        >
                                                            <option value="all">All Companies / Drives ({attCompanies.length})</option>
                                                            {attCompanies.map((c) => <option key={c} value={c}>{c}</option>)}
                                                        </select>
                                                        <select
                                                            value={attendanceRoundFilter}
                                                            onChange={(e) => setAttendanceRoundFilter(e.target.value)}
                                                            className="px-3 py-1.5 bg-gray-50 border border-purple-200 rounded-xl font-semibold text-purple-800 focus:outline-none"
                                                        >
                                                            <option value="all">All Rounds</option>
                                                            {attRounds.map((r) => <option key={r} value={r}>{r}</option>)}
                                                        </select>
                                                        <select
                                                            value={attendanceStatusFilter}
                                                            onChange={(e) => setAttendanceStatusFilter(e.target.value)}
                                                            className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold text-gray-700 focus:outline-none"
                                                        >
                                                            <option value="all">All Attendance Statuses</option>
                                                            <option value="Scheduled">Scheduled / Pending</option>
                                                            <option value="Present">Present</option>
                                                            <option value="Absent">Absent</option>
                                                        </select>
                                                    </div>

                                                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100">
                                                        <div className="flex items-center gap-2">
                                                            <button
                                                                type="button"
                                                                disabled={visibleIds.length === 0}
                                                                onClick={() => setSelectedAttendanceIds(allVisibleChecked ? [] : visibleIds)}
                                                                className="px-3 py-1.5 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-lg font-semibold text-gray-700 cursor-pointer disabled:opacity-50"
                                                            >
                                                                {allVisibleChecked ? 'Deselect All Visible' : `Select All Visible (${visibleIds.length})`}
                                                            </button>
                                                            <span className="text-[11px] font-bold text-indigo-700">
                                                                {selectedAttendanceIds.length} selected
                                                            </span>
                                                        </div>
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <button
                                                                type="button"
                                                                disabled={selectedAttendanceIds.length === 0}
                                                                onClick={() => handleBulkMarkAttendance('Present')}
                                                                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg font-bold cursor-pointer"
                                                            >
                                                                Mark Selected Present
                                                            </button>
                                                            <button
                                                                type="button"
                                                                disabled={selectedAttendanceIds.length === 0}
                                                                onClick={() => handleBulkMarkAttendance('Absent')}
                                                                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white rounded-lg font-bold cursor-pointer"
                                                            >
                                                                Mark Selected Absent
                                                            </button>
                                                            <button
                                                                type="button"
                                                                disabled={selectedAttendanceIds.length === 0}
                                                                onClick={() => handleBulkMarkAttendance('Scheduled')}
                                                                className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 disabled:opacity-50 text-gray-800 rounded-lg font-bold cursor-pointer"
                                                            >
                                                                Reset
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm overflow-hidden">
                                                    <div className="overflow-x-auto">
                                                        <table className="w-full text-left text-xs">
                                                            <thead className="bg-gray-50/70 text-gray-500 font-semibold border-b border-gray-100">
                                                                <tr>
                                                                    <th className="py-3 px-4 w-8">
                                                                        <input
                                                                            type="checkbox"
                                                                            checked={allVisibleChecked}
                                                                            onChange={() => setSelectedAttendanceIds(allVisibleChecked ? [] : visibleIds)}
                                                                            className="rounded border-gray-300 text-blue-900 cursor-pointer"
                                                                        />
                                                                    </th>
                                                                    <th className="py-3 px-4">Registered Candidate</th>
                                                                    <th className="py-3 px-4">Company, Role & Round</th>
                                                                    <th className="py-3 px-4">Drive / Registered Date, Day & Time</th>
                                                                    <th className="py-3 px-4">Venue & Coordinator</th>
                                                                    <th className="py-3 px-4">Attendance Status</th>
                                                                    <th className="py-3 px-4 text-right">Mark Attendance</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody className="divide-y divide-gray-50">
                                                                {filteredSlots.map((slot, idx) => {
                                                                    const studentObj = (studentsData.students || []).find(s => String(s.id) === String(slot.studentId));
                                                                    const isChecked = selectedSet.has(slot.id);
                                                                    return (
                                                                        <tr key={slot.id || idx} className="hover:bg-blue-50/30 transition-colors">
                                                                            <td className="py-3 px-4">
                                                                                <input
                                                                                    type="checkbox"
                                                                                    checked={isChecked}
                                                                                    onChange={() => setSelectedAttendanceIds(prev => (
                                                                                        prev.includes(slot.id)
                                                                                            ? prev.filter(x => x !== slot.id)
                                                                                            : [...prev, slot.id]
                                                                                    ))}
                                                                                    className="rounded border-gray-300 text-blue-900 cursor-pointer"
                                                                                />
                                                                            </td>
                                                                            <td className="py-3 px-4">
                                                                                <div className="font-bold text-gray-900">{slot.studentName}</div>
                                                                                <div className="text-[11px] text-gray-500">
                                                                                    {slot.rollNo} • {slot.branch || 'Unspecified'} • CGPA: {slot.cgpa ?? 'N/A'}
                                                                                </div>
                                                                            </td>
                                                                            <td className="py-3 px-4 text-gray-700 space-y-1">
                                                                                <div className="font-bold text-blue-700">{slot.company}</div>
                                                                                {slot.role && <div className="text-[11px] text-gray-600">{slot.role}</div>}
                                                                                <div className="flex flex-wrap gap-1">
                                                                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">
                                                                                        {slot.round}
                                                                                    </span>
                                                                                    {slot.shortlistStatus && (
                                                                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                                                                                            {slot.shortlistStatus}
                                                                                        </span>
                                                                                    )}
                                                                                </div>
                                                                            </td>
                                                                            <td className="py-3 px-4 text-gray-600 space-y-0.5">
                                                                                <div className="font-semibold text-gray-800">
                                                                                    Slot: {slot.date || 'TBD'} {slot.day ? `(${slot.day})` : ''} {slot.time ? `• ${slot.time}` : ''}
                                                                                </div>
                                                                                {slot.registeredDate && (
                                                                                    <div className="text-[11px] text-gray-500">
                                                                                        Reg: {slot.registeredDate} ({slot.registeredDay}) at {slot.registeredTime}
                                                                                    </div>
                                                                                )}
                                                                            </td>
                                                                            <td className="py-3 px-4 text-gray-600">
                                                                                <div className="font-semibold text-gray-800">{slot.venue}</div>
                                                                                <div className="text-[11px] text-gray-400">{slot.panelName}</div>
                                                                            </td>
                                                                            <td className="py-3 px-4 space-y-0.5">
                                                                                <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-md inline-block ${
                                                                                    slot.attendance === 'Present' ? 'bg-emerald-100 text-emerald-800' :
                                                                                    slot.attendance === 'Absent' ? 'bg-rose-100 text-rose-800' : 'bg-blue-100 text-blue-800'
                                                                                }`}>
                                                                                    {slot.attendance || 'Scheduled'}
                                                                                </span>
                                                                                {slot.attendanceMarkedTime && (
                                                                                    <div className="text-[10px] text-gray-400">{slot.attendanceMarkedTime}</div>
                                                                                )}
                                                                            </td>
                                                                            <td className="py-3 px-4 text-right">
                                                                                <div className="inline-flex items-center space-x-1">
                                                                                    <button
                                                                                        type="button"
                                                                                        onClick={() => handleMarkAttendance(slot.id, 'Present')}
                                                                                        className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${slot.attendance === 'Present' ? 'bg-emerald-700 text-white' : 'bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200'}`}
                                                                                    >
                                                                                        Present
                                                                                    </button>
                                                                                    <button
                                                                                        type="button"
                                                                                        onClick={() => handleMarkAttendance(slot.id, 'Absent')}
                                                                                        className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${slot.attendance === 'Absent' ? 'bg-rose-600 text-white' : 'border border-rose-200 text-rose-600 hover:bg-rose-50'}`}
                                                                                    >
                                                                                        Absent
                                                                                    </button>
                                                                                    {studentObj && (
                                                                                        <button
                                                                                            type="button"
                                                                                            onClick={() => setSelectedStudentProfile(studentObj)}
                                                                                            className="p-1 bg-gray-50 hover:bg-blue-50 text-gray-600 hover:text-blue-700 border border-gray-200 rounded cursor-pointer"
                                                                                            title="View Student Profile"
                                                                                        >
                                                                                            <Eye className="w-3.5 h-3.5" />
                                                                                        </button>
                                                                                    )}
                                                                                </div>
                                                                            </td>
                                                                        </tr>
                                                                    );
                                                                })}
                                                                {filteredSlots.length === 0 && (
                                                                    <tr>
                                                                        <td colSpan="7" className="py-8 text-center text-gray-400">
                                                                            No registered candidates or interview rounds match your filters.
                                                                        </td>
                                                                    </tr>
                                                                )}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                </div>
                                            </>
                                        );
                                    })()}
                                </motion.div>
                            )}

                            {/* ============================================================ */}
                            {/* 11. PRE-PLACEMENT BOOTCAMPS & DRILLS */}
                            {/* ============================================================ */}
                            {activeTab === 'training' && (
                                <motion.div
                                    key="training"
                                    initial={{ opacity: 0, y: 15, scale: 0.99 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -10, scale: 0.99 }}
                                    transition={{ duration: 0.25, ease: "easeOut" }}
                                    className="space-y-6"
                                >
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                        <div>
                                            <h2 className="inline-flex items-center justify-center px-3 py-1.5 md:px-4 md:py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold">Pre-Placement Training & Industry Bootcamps</h2>
                                        </div>
                                        <button
                                            onClick={() => setShowBootcampModal(true)}
                                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-md shadow-blue-600/20 transition-all cursor-pointer"
                                        >
                                            <Plus className="w-3.5 h-3.5" />
                                            <span>Launch Bootcamp</span>
                                        </button>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        {trainingData.map((boot, idx) => (
                                            <div key={idx} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-3">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                                                        {boot.status}
                                                    </span>
                                                    <select
                                                        value={boot.status}
                                                        onChange={(e) => handleUpdateBootcampStatus(boot.id, e.target.value)}
                                                        className="px-2 py-0.5 text-[11px] border border-gray-200 rounded bg-gray-50 text-gray-700 focus:outline-none cursor-pointer"
                                                    >
                                                        <option value="Scheduled">Scheduled</option>
                                                        <option value="Ongoing">Ongoing</option>
                                                        <option value="Active Drills">Active Drills</option>
                                                        <option value="Completed">Completed</option>
                                                    </select>
                                                </div>
                                                <h3 className="text-base font-bold text-gray-900 mt-1">{boot.title}</h3>
                                                <p className="text-xs text-gray-500 leading-relaxed">{boot.topicFocus}</p>

                                                <div className="space-y-1 text-xs text-gray-500 border-t border-gray-50 pt-2.5">
                                                    <div>Instructor: <strong className="text-gray-700 font-semibold">{boot.trainer}</strong></div>
                                                    <div>Enrolled: <strong className="text-blue-600 font-bold">{boot.enrolledStudents} Students</strong></div>
                                                    <div>Timeline: <strong className="text-gray-700">{boot.startDate} to {boot.endDate}</strong></div>
                                                </div>
                                            </div>
                                        ))}
                                        {trainingData.length === 0 && (
                                            <div className="col-span-full bg-white rounded-2xl border border-gray-100 p-8 text-center text-gray-400 text-xs">
                                                No pre-placement bootcamps scheduled yet. Click "Launch Bootcamp" to create one.
                                            </div>
                                        )}
                                    </div>
                                </motion.div>
                            )}

                            {/* ============================================================ */}
                            {/* 12. ALUMNI NETWORK & REFERRALS */}
                            {/* ============================================================ */}
                            {activeTab === 'alumni' && (
                                <motion.div
                                    key="alumni"
                                    initial={{ opacity: 0, y: 15, scale: 0.99 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -10, scale: 0.99 }}
                                    transition={{ duration: 0.25, ease: "easeOut" }}
                                    className="space-y-6"
                                >
                                    <div>
                                        <h2 className="inline-flex items-center justify-center px-3 py-1.5 md:px-4 md:py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold">Alumni Mentors & Corporate Referral Pipeline</h2>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {alumniData.map((alm, idx) => (
                                            <div key={idx} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-start justify-between gap-3">
                                                <div className="space-y-1.5">
                                                    <h3 className="text-base font-bold text-gray-900">{alm.name}</h3>
                                                    <p className="text-xs font-semibold text-blue-600">{alm.role} • {alm.currentCompany}</p>
                                                    <p className="text-xs text-gray-400">Class of {alm.batch} • {alm.domain}</p>
                                                    <div className="flex items-center space-x-3 text-xs text-gray-600 pt-1">
                                                        <span>Active Mentees: <strong className="text-gray-800">{alm.activeMenteeCount}</strong></span>
                                                        <span>Referrals: <strong className="text-emerald-600 font-bold">{alm.referralsCount}</strong></span>
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={() => handleConnectAlumni(alm)}
                                                    className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-semibold border border-blue-200 transition-all cursor-pointer shrink-0"
                                                >
                                                    Connect
                                                </button>
                                            </div>
                                        ))}
                                        {alumniData.length === 0 && (
                                            <div className="col-span-full bg-white rounded-2xl border border-gray-100 p-8 text-center text-gray-400 text-xs">
                                                No alumni mentor records found in the database yet.
                                            </div>
                                        )}
                                    </div>
                                </motion.div>
                            )}

                            {/* ============================================================ */}
                            {/* 13. NAAC & NIRF AUDIT REPORTS */}
                            {/* ============================================================ */}
                            {activeTab === 'reports' && (
                                <motion.div
                                    key="reports"
                                    initial={{ opacity: 0, y: 15, scale: 0.99 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -10, scale: 0.99 }}
                                    transition={{ duration: 0.25, ease: "easeOut" }}
                                    className="space-y-6"
                                >
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                        <div>
                                            <h2 className="inline-flex items-center justify-center px-3 py-1.5 md:px-4 md:py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold">Institutional Reports & NAAC/NIRF Audit</h2>
                                        </div>
                                        <button
                                            onClick={handleExportReport}
                                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-md shadow-blue-600/20 transition-all cursor-pointer"
                                        >
                                            <Download className="w-3.5 h-3.5" />
                                            <span>Export Official CSV Report</span>
                                        </button>
                                    </div>

                                    {/* NAAC 5.2.1 Section */}
                                    <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-4">
                                        <h3 className="font-bold text-base text-gray-900">NAAC Criteria 5.2.1: Student Placement & Progression</h3>
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                                            <div className="p-3 bg-gray-50 rounded-xl">
                                                <span className="text-xs text-gray-500">Graduating Batch</span>
                                                <p className="text-2xl font-bold text-gray-900 mt-1">{reportsData?.naacCriteria521?.graduatingBatchCount ?? 0}</p>
                                            </div>
                                            <div className="p-3 bg-blue-50 rounded-xl">
                                                <span className="text-xs text-blue-600">Placed Students</span>
                                                <p className="text-2xl font-bold text-blue-600 mt-1">{reportsData?.naacCriteria521?.placedStudentsCount ?? 0}</p>
                                            </div>
                                            <div className="p-3 bg-indigo-50 rounded-xl">
                                                <span className="text-xs text-indigo-600">Higher Studies</span>
                                                <p className="text-2xl font-bold text-indigo-600 mt-1">{reportsData?.naacCriteria521?.higherStudiesProgression ?? 0}</p>
                                            </div>
                                            <div className="p-3 bg-emerald-50 rounded-xl">
                                                <span className="text-xs text-emerald-600">Official Placement %</span>
                                                <p className="text-2xl font-bold text-emerald-600 mt-1">{reportsData?.naacCriteria521?.naacPlacementPercentage ?? 0}%</p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* NIRF Metrics */}
                                    <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-4">
                                        <h3 className="font-bold text-base text-gray-900">NIRF Ranking Placement Metric (TLR / GO)</h3>
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                                            <div className="p-3 bg-gray-50 rounded-xl">
                                                <span className="text-xs text-gray-500">Median Salary</span>
                                                <p className="text-xl font-bold text-gray-900 mt-1">{reportsData?.nirfMetric?.medianSalaryOffered || '0.00 LPA'}</p>
                                            </div>
                                            <div className="p-3 bg-indigo-50 rounded-xl">
                                                <span className="text-xs text-indigo-600">Mean Package</span>
                                                <p className="text-xl font-bold text-indigo-600 mt-1">{reportsData?.nirfMetric?.meanSalaryOffered || '0.00 LPA'}</p>
                                            </div>
                                            <div className="p-3 bg-rose-50 rounded-xl">
                                                <span className="text-xs text-rose-600">Female Placement Ratio</span>
                                                <p className="text-xl font-bold text-rose-600 mt-1">{reportsData?.nirfMetric?.genderDiversity?.femalePlacedRatio || 'N/A'}</p>
                                            </div>
                                            <div className="p-3 bg-gray-50 rounded-xl">
                                                <span className="text-xs text-gray-500">Recruiting Companies</span>
                                                <p className="text-xl font-bold text-gray-900 mt-1">{reportsData?.nirfMetric?.campusRecruitingCompaniesCount ?? 0}</p>
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            )}

                            {/* ============================================================ */}
                            {/* 14. CIRCULARS & NOTICE BROADCAST */}
                            {/* ============================================================ */}
                            {activeTab === 'broadcasts' && (() => {
                                const tpoUserIdStr = String(user?._id || user?.id || '').trim();
                                const mySentCount = broadcastsData.filter(item => Boolean(tpoUserIdStr && item.createdById === tpoUserIdStr)).length;
                                const todayIso = new Date().toISOString().split('T')[0];
                                const nowMs = Date.now();
                                const q = broadcastSearch.trim().toLowerCase();

                                const filteredBroadcasts = broadcastsData.filter((item) => {
                                    if (broadcastViewMode === 'mine' && !(tpoUserIdStr && item.createdById === tpoUserIdStr)) {
                                        return false;
                                    }

                                    if (q) {
                                        const haystack = [
                                            item.title,
                                            item.description,
                                            item.dispatchedBy,
                                            item.senderName,
                                            item.senderId,
                                            item.category,
                                            item.date
                                        ]
                                            .filter(Boolean)
                                            .join(' ')
                                            .toLowerCase();
                                        if (!haystack.includes(q)) return false;
                                    }

                                    if (broadcastDateFilter && item.date !== broadcastDateFilter) {
                                        return false;
                                    }

                                    if (broadcastCategoryFilter !== 'all' && (item.category || '').toLowerCase() !== broadcastCategoryFilter) {
                                        return false;
                                    }

                                    if (broadcastHistoryFilter === 'today' && item.date !== todayIso) {
                                        return false;
                                    }
                                    if (broadcastHistoryFilter === '7d') {
                                        const itemMs = item.createdAt ? new Date(item.createdAt).getTime() : (item.date ? new Date(item.date).getTime() : 0);
                                        if (!itemMs || nowMs - itemMs > 7 * 24 * 60 * 60 * 1000) return false;
                                    }
                                    if (broadcastHistoryFilter === '30d') {
                                        const itemMs = item.createdAt ? new Date(item.createdAt).getTime() : (item.date ? new Date(item.date).getTime() : 0);
                                        if (!itemMs || nowMs - itemMs > 30 * 24 * 60 * 60 * 1000) return false;
                                    }
                                    if (broadcastHistoryFilter === 'published' && item.status !== 'Published') {
                                        return false;
                                    }
                                    if (broadcastHistoryFilter === 'archived' && item.status !== 'Archived') {
                                        return false;
                                    }

                                    return true;
                                });

                                const hasActiveFilter = Boolean(
                                    broadcastSearch ||
                                    broadcastDateFilter ||
                                    broadcastHistoryFilter !== 'all' ||
                                    broadcastCategoryFilter !== 'all' ||
                                    broadcastViewMode !== 'all'
                                );

                                return (
                                    <motion.div
                                        key="broadcasts"
                                        initial={{ opacity: 0, y: 15, scale: 0.99 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        exit={{ opacity: 0, y: -10, scale: 0.99 }}
                                        transition={{ duration: 0.25, ease: "easeOut" }}
                                        className="space-y-6"
                                    >
                                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                            <div>
                                                <h2 className="inline-flex items-center justify-center px-3 py-1.5 md:px-4 md:py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold">Notice Board & Official Circular Broadcasts</h2>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-2.5">
                                                <button
                                                    type="button"
                                                    onClick={() => setBroadcastViewMode(prev => prev === 'mine' ? 'all' : 'mine')}
                                                    className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center space-x-2 border transition-all cursor-pointer shadow-xs ${
                                                        broadcastViewMode === 'mine'
                                                            ? 'bg-blue-900 text-white border-blue-950 shadow-md shadow-blue-900/20'
                                                            : 'bg-white text-blue-900 border-blue-200 hover:bg-blue-50'
                                                    }`}
                                                    title="View only circulars dispatched by you"
                                                >
                                                    <Send className="w-3.5 h-3.5" />
                                                    <span>My Sent</span>
                                                    <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                                                        broadcastViewMode === 'mine'
                                                            ? 'bg-white text-blue-900'
                                                            : 'bg-blue-900 text-white'
                                                    }`}>
                                                        {mySentCount}
                                                    </span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setEditingCircularId(null);
                                                        setCommForm({ subject: '', message: '', urgency: 'Normal', category: 'drives', customRegarding: '' });
                                                        setCircularTargetRoles(['student', 'recruiter']);
                                                        setCircularStudentMode('all');
                                                        setCircularStudentColleges([]);
                                                        setCircularStudentEmails([]);
                                                        setCircularStudentSearch('');
                                                        setShowCommunicateModal(true);
                                                    }}
                                                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
                                                >
                                                    <Plus className="w-3.5 h-3.5" />
                                                    <span>Dispatch New Circular</span>
                                                </button>
                                            </div>
                                        </div>

                                        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm p-4 space-y-3">
                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                                <div className="relative lg:col-span-2">
                                                    <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                                    <input
                                                        type="text"
                                                        value={broadcastSearch}
                                                        onChange={(e) => setBroadcastSearch(e.target.value)}
                                                        placeholder="Search by title, message, sender, or date (YYYY-MM-DD)..."
                                                        className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-gray-200 rounded-xl text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:bg-white transition-all"
                                                    />
                                                    {broadcastSearch && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setBroadcastSearch('')}
                                                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                                                            title="Clear search"
                                                        >
                                                            <X className="w-3.5 h-3.5" />
                                                        </button>
                                                    )}
                                                </div>

                                                <div className="relative">
                                                    <Calendar className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                                    <input
                                                        type="date"
                                                        value={broadcastDateFilter}
                                                        onChange={(e) => setBroadcastDateFilter(e.target.value)}
                                                        className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-gray-200 rounded-xl text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:bg-white transition-all"
                                                        title="Filter circulars by exact date"
                                                    />
                                                </div>

                                                <div className="flex items-center gap-2">
                                                    <select
                                                        value={broadcastHistoryFilter}
                                                        onChange={(e) => setBroadcastHistoryFilter(e.target.value)}
                                                        className="w-full px-3 py-2 bg-slate-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:bg-white transition-all cursor-pointer"
                                                        title="Filter by history window or archive status"
                                                    >
                                                        <option value="all">All History ({broadcastsData.length})</option>
                                                        <option value="today">Today</option>
                                                        <option value="7d">Last 7 Days</option>
                                                        <option value="30d">Last 30 Days</option>
                                                        <option value="published">Active / Published</option>
                                                        <option value="archived">Archived History</option>
                                                    </select>
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-gray-100">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    {['all', 'notices', 'drives', 'events', 'academic', 'igrs', 'message'].map(cat => (
                                                        <button
                                                            key={cat}
                                                            type="button"
                                                            onClick={() => setBroadcastCategoryFilter(cat)}
                                                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize transition-all cursor-pointer ${
                                                                broadcastCategoryFilter === cat
                                                                    ? 'bg-indigo-600 text-white shadow-xs'
                                                                    : 'bg-slate-100 text-gray-600 hover:bg-slate-200'
                                                            }`}
                                                        >
                                                            {cat === 'all' ? 'All Categories' : cat === 'igrs' ? 'IGRS' : cat}
                                                        </button>
                                                    ))}
                                                </div>

                                                <div className="flex items-center gap-2 text-[11px] text-gray-500">
                                                    <span>
                                                        Showing <strong className="text-gray-800">{filteredBroadcasts.length}</strong> of <strong className="text-gray-800">{broadcastsData.length}</strong> messages
                                                    </span>
                                                    {hasActiveFilter && (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setBroadcastSearch('');
                                                                setBroadcastDateFilter('');
                                                                setBroadcastHistoryFilter('all');
                                                                setBroadcastCategoryFilter('all');
                                                                setBroadcastViewMode('all');
                                                            }}
                                                            className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 font-semibold cursor-pointer"
                                                        >
                                                            Reset Filters
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="space-y-4">
                                            {filteredBroadcasts.map((item, idx) => {
                                                const isSelected = selectedNotice?.id === item.id;
                                                const isOwnCircular = Boolean(tpoUserIdStr && item.createdById === tpoUserIdStr);
                                                return (
                                                    <div
                                                        key={item.id || idx}
                                                        id={item.id ? `tpo-notice-card-${item.id}` : undefined}
                                                        onClick={() => setSelectedNotice(prev => prev?.id === item.id ? null : item)}
                                                        className={`bg-white rounded-2xl border shadow-sm p-5 transition-all flex flex-col gap-3 cursor-pointer ${
                                                            isSelected
                                                                ? 'border-blue-400 bg-blue-50/50 ring-2 ring-blue-500/20 shadow-md'
                                                                : 'border-gray-200/80 hover:border-blue-300 hover:shadow-md'
                                                        }`}
                                                    >
                                                        <div className="flex items-start justify-between gap-3">
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                <span className="text-[11px] font-semibold text-white bg-blue-900 border border-blue-950 px-2.5 py-0.5 rounded-lg shadow-xs">
                                                                    {item.dispatchedBy}
                                                                </span>
                                                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                                                    item.urgency === 'High' ? 'bg-rose-100 text-rose-800' : 'bg-blue-100 text-blue-800'
                                                                }`}>
                                                                    {item.urgency === 'High' ? 'High Priority' : 'Official Circular'}
                                                                </span>
                                                                {isOwnCircular && (
                                                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                                        Sent by You
                                                                    </span>
                                                                )}
                                                                <span className="text-[11px] text-gray-400 font-semibold">{item.date}{item.time ? ` • ${item.time}` : ''}</span>
                                                            </div>
                                                            <div className="flex items-center gap-2 shrink-0">
                                                                <span className="text-xs font-bold text-indigo-600 bg-indigo-50 border border-indigo-100 px-3 py-1 rounded-lg">
                                                                    {item.regardingLabel
                                                                        ? item.regardingLabel
                                                                        : (item.category || 'notices').toLowerCase() === 'igrs'
                                                                        ? 'IGRS'
                                                                        : (item.category || 'Notices').replace(/^\w/, c => c.toUpperCase())}
                                                                </span>
                                                                {isOwnCircular && (
                                                                    <>
                                                                        <button
                                                                            type="button"
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                handleEditCircular(item);
                                                                            }}
                                                                            className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 transition-colors cursor-pointer"
                                                                            title="Edit your circular"
                                                                        >
                                                                            <Pencil className="w-3.5 h-3.5" />
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                handleDeleteCircular(item);
                                                                            }}
                                                                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition-colors cursor-pointer"
                                                                            title="Delete your circular"
                                                                        >
                                                                            <Trash2 className="w-3.5 h-3.5" />
                                                                        </button>
                                                                    </>
                                                                )}
                                                            </div>
                                                        </div>
                                                        <div className="space-y-1.5 min-w-0">
                                                            <h4 className="text-sm font-semibold text-blue-900 tracking-tight">{item.title}</h4>
                                                            {item.description && (
                                                                <p className="text-xs sm:text-sm text-gray-600 leading-relaxed whitespace-pre-line">{item.description}</p>
                                                            )}
                                                        </div>
                                                        <div className="pt-1 flex items-center justify-start">
                                                            <span className="inline-flex items-center gap-1.5 text-xs bg-slate-100 border border-slate-200 px-3 py-1 rounded-lg">
                                                                <span className="text-gray-500 font-medium">Sender:</span>
                                                                <strong className="text-gray-900">{item.senderName || item.dispatchedBy}</strong>
                                                                <span className="text-gray-400">•</span>
                                                                <span className="font-mono text-[11px] text-blue-900 font-semibold">
                                                                    ID: {item.senderId || `NTF-${String(item.id || '').slice(-6).toUpperCase()}`}
                                                                </span>
                                                            </span>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                            {filteredBroadcasts.length === 0 && (
                                                <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm p-8 text-center text-gray-400 text-xs">
                                                    {broadcastViewMode === 'mine'
                                                        ? 'You have not dispatched any circulars matching the current filter yet.'
                                                        : broadcastsData.length === 0
                                                        ? 'No circulars or official notices published yet.'
                                                        : 'No notices match your current search, date, or history filter.'}
                                                </div>
                                            )}
                                        </div>
                                    </motion.div>
                                );
                            })()}
                            {/* ============================================================ */}
                            {/* 15. SETTINGS & PLACEMENT POLICIES */}
                            {/* ============================================================ */}
                            {/* ============================================================ */}
                            {/* 15A. PLACEMENT POLICIES */}
                            {/* ============================================================ */}
                            {activeTab === 'policies' && (
                                <motion.div
                                    key="policies"
                                    initial={{ opacity: 0, y: 15, scale: 0.99 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -10, scale: 0.99 }}
                                    transition={{ duration: 0.25, ease: "easeOut" }}
                                    className="space-y-6"
                                >
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                        <div>
                                            <h2 className="inline-flex items-center justify-center px-3 py-1.5 md:px-4 md:py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold">Institutional Placement Policies</h2>
                                        </div>
                                        <button
                                            onClick={handleSaveSettings}
                                            className="px-4 py-2 bg-blue-900 hover:bg-blue-950 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer flex items-center justify-center space-x-2"
                                        >
                                            <Check className="w-4 h-4" />
                                            <span>Save Placement Policies</span>
                                        </button>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        {/* Card 1: Academic Eligibility Criteria */}
                                        <div className="bg-white p-6 rounded-2xl border border-gray-200/80 shadow-sm space-y-4">
                                            <div className="flex items-center space-x-2 border-b border-gray-100 pb-3">
                                                <Sliders className="w-5 h-5 text-blue-600" />
                                                <h3 className="font-bold text-gray-900 text-base">Academic Placement Eligibility Criteria</h3>
                                            </div>

                                            <div className="space-y-3 text-xs">
                                                <div>
                                                    <label className="font-semibold text-gray-700 block mb-1">
                                                        Minimum CGPA Placement Cutoff: <span className="text-blue-600 font-bold">{settingsData.minCgpaCutoff}</span>
                                                    </label>
                                                    <input 
                                                        type="range" 
                                                        min="5.0" 
                                                        max="8.5" 
                                                        step="0.1" 
                                                        value={settingsData.minCgpaCutoff} 
                                                        onChange={(e) => setSettingsData({ ...settingsData, minCgpaCutoff: parseFloat(e.target.value) })}
                                                        className="w-full cursor-pointer accent-blue-600"
                                                    />
                                                    <span className="text-[11px] text-gray-400">Students with CGPA below this threshold require HOD special endorsement.</span>
                                                </div>

                                                <div>
                                                    <label className="font-semibold text-gray-700 block mb-1">Maximum Permitted Active Backlogs</label>
                                                    <select
                                                        value={settingsData.maxActiveBacklogs}
                                                        onChange={(e) => setSettingsData({ ...settingsData, maxActiveBacklogs: parseInt(e.target.value) })}
                                                        className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                                                    >
                                                        <option value={0}>0 Active Backlogs (Strict Zero Arrears Policy)</option>
                                                        <option value={1}>1 Active Backlog Permitted</option>
                                                        <option value={2}>Up to 2 Backlogs Permitted with Undertaking</option>
                                                    </select>
                                                </div>

                                                <div className="flex items-center justify-between pt-2">
                                                    <div>
                                                        <div className="font-semibold text-gray-800">Student Voluntary Opt-Out</div>
                                                        <div className="text-[11px] text-gray-500">Allow candidates to opt for Higher Studies or Entrepreneurship</div>
                                                    </div>
                                                    <input 
                                                        type="checkbox" 
                                                        checked={settingsData.allowStudentDirectOptOut} 
                                                        onChange={(e) => setSettingsData({ ...settingsData, allowStudentDirectOptOut: e.target.checked })}
                                                        className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        {/* Card 2: Offer Caps & Dream Policy */}
                                        <div className="bg-white p-6 rounded-2xl border border-gray-200/80 shadow-sm space-y-4">
                                            <div className="flex items-center space-x-2 border-b border-gray-100 pb-3">
                                                <Award className="w-5 h-5 text-indigo-600" />
                                                <h3 className="font-bold text-gray-900 text-base">Offer Caps & Dream Category Rules</h3>
                                            </div>

                                            <div className="space-y-3 text-xs">
                                                <div>
                                                    <label className="font-semibold text-gray-700 block mb-1">Maximum Offers per Candidate</label>
                                                    <select
                                                        value={settingsData.maxOffersPerStudent}
                                                        onChange={(e) => setSettingsData({ ...settingsData, maxOffersPerStudent: parseInt(e.target.value) })}
                                                        className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                                                    >
                                                        <option value={1}>1 Offer Max (One Student One Job Policy)</option>
                                                        <option value={2}>2 Offers Max (1 Standard + 1 Dream Offer Upgrade)</option>
                                                        <option value={3}>3 Offers Max (Standard + Dream + Super Dream)</option>
                                                    </select>
                                                </div>

                                                <div>
                                                    <label className="font-semibold text-gray-700 block mb-1">
                                                        Dream / Super Dream Threshold (LPA): <span className="text-emerald-700 font-bold">{settingsData.dreamOfferThreshold} LPA</span>
                                                    </label>
                                                    <input 
                                                        type="number" 
                                                        min="6.0" 
                                                        max="30.0" 
                                                        step="0.5" 
                                                        value={settingsData.dreamOfferThreshold} 
                                                        onChange={(e) => setSettingsData({ ...settingsData, dreamOfferThreshold: parseFloat(e.target.value) })}
                                                        className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                                                    />
                                                    <span className="text-[11px] text-gray-400">Packages equal or above this allow placed students one second chance.</span>
                                                </div>

                                                <div>
                                                    <label className="font-semibold text-gray-700 block mb-1">Placement Season Operational Cycle</label>
                                                    <select
                                                        value={settingsData.placementSeasonStatus}
                                                        onChange={(e) => setSettingsData({ ...settingsData, placementSeasonStatus: e.target.value })}
                                                        className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                                                    >
                                                        <option value="Active - Open Campus">Active - Open Campus Placement Season</option>
                                                        <option value="Pre-Placement Preparation">Pre-Placement Preparation Phase Only</option>
                                                        <option value="Mid-Season Audit">Mid-Season Audit & Verification</option>
                                                        <option value="Concluded">Concluded (Final Institutional Sign-off)</option>
                                                    </select>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            )}

                            {/* ============================================================ */}
                            {/* 15B. INSTITUTIONAL SETTINGS */}
                            {/* ============================================================ */}
                            {activeTab === 'settings' && (
                                <motion.div
                                    key="settings"
                                    initial={{ opacity: 0, y: 15, scale: 0.99 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -10, scale: 0.99 }}
                                    transition={{ duration: 0.25, ease: "easeOut" }}
                                    className="space-y-6"
                                >
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                        <div>
                                            <h2 className="inline-flex items-center justify-center px-3 py-1.5 md:px-4 md:py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold">Institutional Placement Settings</h2>
                                        </div>
                                        <button
                                            onClick={handleSaveSettings}
                                            className="px-4 py-2 bg-blue-900 hover:bg-blue-950 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer flex items-center justify-center space-x-2"
                                        >
                                            <Check className="w-4 h-4" />
                                            <span>Save Settings</span>
                                        </button>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        {/* Card 3: Recruiter Verification Rules */}
                                        <div className="bg-white p-6 rounded-2xl border border-gray-200/80 shadow-sm space-y-4">
                                            <div className="flex items-center space-x-2 border-b border-gray-100 pb-3">
                                                <Building2 className="w-5 h-5 text-cyan-600" />
                                                <h3 className="font-bold text-gray-900 text-base">Recruiter Verification & Access Control</h3>
                                            </div>

                                            <div className="space-y-3 text-xs">
                                                <div className="flex items-center justify-between">
                                                    <div>
                                                        <div className="font-semibold text-gray-800">Enforce Official Corporate Email</div>
                                                        <div className="text-[11px] text-gray-500">Block public email providers (@gmail, @yahoo) during company registration</div>
                                                    </div>
                                                    <input 
                                                        type="checkbox" 
                                                        checked={settingsData.enforceCorporateEmail} 
                                                        onChange={(e) => setSettingsData({ ...settingsData, enforceCorporateEmail: e.target.checked })}
                                                        className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                                                    />
                                                </div>

                                                <div className="flex items-center justify-between pt-2">
                                                    <div>
                                                        <div className="font-semibold text-gray-800">Auto-Approve Accredited Corporate Partners</div>
                                                        <div className="text-[11px] text-gray-500">Fast-track job postings for verified Fortune 500 or MoUs</div>
                                                    </div>
                                                    <input 
                                                        type="checkbox" 
                                                        checked={settingsData.autoApproveVerifiedRecruiters} 
                                                        onChange={(e) => setSettingsData({ ...settingsData, autoApproveVerifiedRecruiters: e.target.checked })}
                                                        className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                                                    />
                                                </div>

                                                <div className="pt-2">
                                                    <label className="font-semibold text-gray-700 block mb-1">Academic Year Reporting Tag</label>
                                                    <input 
                                                        type="text" 
                                                        value={settingsData.academicYear} 
                                                        onChange={(e) => setSettingsData({ ...settingsData, academicYear: e.target.value })}
                                                        className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                                                    />
                                                </div>

                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-gray-100">
                                                    <div>
                                                        <label className="font-semibold text-gray-700 block mb-1">Helpdesk Phone</label>
                                                        <input 
                                                            type="text" 
                                                            placeholder="Enter helpline number"
                                                            value={settingsData.helplinePhone || ''} 
                                                            onChange={(e) => setSettingsData({ ...settingsData, helplinePhone: e.target.value })}
                                                            className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="font-semibold text-gray-700 block mb-1">Support Email</label>
                                                        <input 
                                                            type="email" 
                                                            placeholder="Enter support email"
                                                            value={settingsData.supportEmail || ''} 
                                                            onChange={(e) => setSettingsData({ ...settingsData, supportEmail: e.target.value })}
                                                            className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="font-semibold text-gray-700 block mb-1">Office Hours</label>
                                                        <input 
                                                            type="text" 
                                                            placeholder="e.g. Mon - Fri, 9:00 AM - 6:00 PM"
                                                            value={settingsData.officeHours || ''} 
                                                            onChange={(e) => setSettingsData({ ...settingsData, officeHours: e.target.value })}
                                                            className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="font-semibold text-gray-700 block mb-1">Placement Cell Office</label>
                                                        <input 
                                                            type="text" 
                                                            placeholder="Enter cell location"
                                                            value={settingsData.officeLocation || ''} 
                                                            onChange={(e) => setSettingsData({ ...settingsData, officeLocation: e.target.value })}
                                                            className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Card 4: Automated Communications & Dispatches */}
                                        <div className="bg-white p-6 rounded-2xl border border-gray-200/80 shadow-sm space-y-4">
                                            <div className="flex items-center space-x-2 border-b border-gray-100 pb-3">
                                                <Bell className="w-5 h-5 text-amber-600" />
                                                <h3 className="font-bold text-gray-900 text-base">Automated Alerts & Digest Settings</h3>
                                            </div>

                                            <div className="space-y-3 text-xs">
                                                <div className="flex items-center justify-between">
                                                    <div>
                                                        <div className="font-semibold text-gray-800">Live Drive Registration Alerts</div>
                                                        <div className="text-[11px] text-gray-500">Notify placement coordinators whenever candidate applications spike</div>
                                                    </div>
                                                    <input 
                                                        type="checkbox" 
                                                        checked={settingsData.emailAlerts} 
                                                        onChange={(e) => setSettingsData({ ...settingsData, emailAlerts: e.target.checked })}
                                                        className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                                                    />
                                                </div>

                                                <div className="flex items-center justify-between pt-2">
                                                    <div>
                                                        <div className="font-semibold text-gray-800">Daily Placement Cell Digest</div>
                                                        <div className="text-[11px] text-gray-500">Dispatch daily morning briefing of upcoming interviews and rounds</div>
                                                    </div>
                                                    <input 
                                                        type="checkbox" 
                                                        checked={settingsData.dailyDigest} 
                                                        onChange={(e) => setSettingsData({ ...settingsData, dailyDigest: e.target.checked })}
                                                        className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                                                    />
                                                </div>

                                                <div className="p-3 bg-blue-50 rounded-xl border border-blue-100 text-blue-800 text-[11px] flex items-center space-x-2 mt-3">
                                                    <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
                                                    <span>All policy modifications are cryptographically logged for institutional audit trails.</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            )}

                            {/* ============================================================ */}
                            {/* 16. HELP & SUPPORT DESK */}
                            {/* ============================================================ */}
                            {activeTab === 'support' && (
                                <motion.div
                                    key="support"
                                    initial={{ opacity: 0, y: 15, scale: 0.99 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -10, scale: 0.99 }}
                                    transition={{ duration: 0.25, ease: "easeOut" }}
                                    className="space-y-6"
                                >
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                        <div>
                                            <h2 className="inline-flex items-center justify-center px-3 py-1.5 md:px-4 md:py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold">TPO Help & Support Desk</h2>
                                        </div>
                                        <button
                                            onClick={() => setShowSupportModal(true)}
                                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer flex items-center justify-center space-x-2"
                                        >
                                            <Plus className="w-4 h-4" />
                                            <span>Submit Support Ticket</span>
                                        </button>
                                    </div>

                                    {/* Helpline Contact Cards */}
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-sm flex items-center space-x-4">
                                            <div className="p-3 rounded-xl bg-blue-50 text-blue-600">
                                                <Headphones className="w-6 h-6" />
                                            </div>
                                            <div>
                                                <div className="text-[11px] font-semibold text-gray-400 uppercase">TPO Helpline</div>
                                                <div className="text-base font-bold text-gray-900">{supportData.contactInfo?.helplinePhone || 'Not Configured'}</div>
                                                <div className="text-[11px] text-gray-500">{supportData.contactInfo?.officeHours || 'Office hours not configured'}</div>
                                            </div>
                                        </div>

                                        <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-sm flex items-center space-x-4">
                                            <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600">
                                                <MessageSquare className="w-6 h-6" />
                                            </div>
                                            <div>
                                                <div className="text-[11px] font-semibold text-gray-400 uppercase">Official Support Email</div>
                                                <div className="text-base font-bold text-gray-900">{supportData.contactInfo?.supportEmail || 'Not Configured'}</div>
                                                <div className="text-[11px] text-gray-500">Institutional helpdesk contact</div>
                                            </div>
                                        </div>

                                        <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-sm flex items-center space-x-4">
                                            <div className="p-3 rounded-xl bg-purple-50 text-purple-600">
                                                <Building2 className="w-6 h-6" />
                                            </div>
                                            <div>
                                                <div className="text-[11px] font-semibold text-gray-400 uppercase">Central Cell Location</div>
                                                <div className="text-base font-bold text-gray-900">{supportData.contactInfo?.officeLocation || 'Not Configured'}</div>
                                                <div className="text-[11px] text-gray-500">Placement Cell Office</div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Active Support Tickets */}
                                    <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm overflow-hidden">
                                        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                                            <h3 className="font-bold text-gray-900 text-base">Active Support Tickets & Queries</h3>
                                            <span className="text-xs text-gray-500 font-semibold">{supportData.tickets?.length || 0} Open / Logged Queries</span>
                                        </div>

                                        <div className="divide-y divide-gray-100">
                                            {(supportData.tickets || []).map((tkt, idx) => (
                                                <div key={idx} className="p-5 hover:bg-gray-50/50 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4">
                                                    <div className="space-y-1">
                                                        <div className="flex items-center space-x-2">
                                                            <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">{tkt.ticketId}</span>
                                                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                                                tkt.status === 'Resolved' ? 'bg-emerald-100 text-emerald-800' :
                                                                tkt.status === 'In Progress' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                                                            }`}>
                                                                {tkt.status}
                                                            </span>
                                                            <span className="text-[11px] text-gray-400 font-medium">Logged on {tkt.createdAt}</span>
                                                        </div>
                                                        <h4 className="font-bold text-base text-gray-900">{tkt.subject}</h4>
                                                        <div className="text-xs text-gray-600 mt-1 p-2.5 bg-gray-50 rounded-lg border border-gray-100">
                                                            <strong className="text-gray-800 font-semibold">Response: </strong>
                                                            {tkt.response || 'Under evaluation by engineering team.'}
                                                        </div>
                                                    </div>
                                                    <span className="text-xs font-bold text-gray-700 bg-gray-100 px-3 py-1 rounded-lg shrink-0">
                                                        {tkt.category}
                                                    </span>
                                                </div>
                                            ))}
                                            {(supportData.tickets || []).length === 0 && (
                                                <div className="p-8 text-center text-gray-400 text-xs">
                                                    No support tickets currently logged.
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Operational Guidelines & FAQs */}
                                    {(supportData.faqs || []).length > 0 && (
                                        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm p-6 space-y-4">
                                            <div className="flex items-center space-x-2 border-b border-gray-100 pb-3">
                                                <FileQuestion className="w-5 h-5 text-indigo-600" />
                                                <h3 className="font-bold text-gray-900 text-base">Institutional SOP Guidelines & FAQs</h3>
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                                                {(supportData.faqs || []).map((faq, idx) => (
                                                    <div key={idx} className="p-4 rounded-xl bg-gray-50/70 border border-gray-200/80 space-y-1.5">
                                                        <h4 className="font-bold text-gray-900 text-base flex items-start space-x-1.5">
                                                            <span className="text-blue-600 font-black">Q.</span>
                                                            <span>{faq.q}</span>
                                                        </h4>
                                                        <p className="text-gray-600 leading-relaxed pl-4">{faq.a}</p>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </motion.div>
                            )}

                            {/* ============================================================ */}
                            {/* 17. IGRS - INTEGRATED GRIEVANCE REDRESSAL SYSTEM */}
                            {/* ============================================================ */}
                            {activeTab === 'igrs' && (
                                <motion.div
                                    key="igrs"
                                    initial={{ opacity: 0, y: 15, scale: 0.99 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -10, scale: 0.99 }}
                                    transition={{ duration: 0.25, ease: "easeOut" }}
                                    className="space-y-6"
                                >
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                        <div>
                                            <h2 className="inline-flex items-center justify-center px-3 py-1.5 md:px-4 md:py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold">Integrated Grievance Redressal System (IGRS)</h2>
                                        </div>
                                        <button
                                            onClick={() => setShowGrievanceModal(true)}
                                            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer flex items-center justify-center space-x-2"
                                        >
                                            <Plus className="w-4 h-4" />
                                            <span>File Formal Grievance</span>
                                        </button>
                                    </div>

                                    {/* 4 IGRS Stat Cards */}
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                        <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-sm text-center">
                                            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">Total Filed</span>
                                            <span className="text-2xl font-bold text-gray-900 mt-2 block">{igrsData.summary?.total || 0}</span>
                                            <span className="text-[11px] text-gray-400 font-medium">Logged cases</span>
                                        </div>

                                        <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-sm text-center">
                                            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">Under Review</span>
                                            <span className="text-2xl font-bold text-amber-600 mt-2 block">{igrsData.summary?.underReview || 0}</span>
                                            <span className="text-[11px] text-amber-600 font-medium">Ombudsman scrutiny</span>
                                        </div>

                                        <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-sm text-center">
                                            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">Hearings Scheduled</span>
                                            <span className="text-2xl font-bold text-indigo-600 mt-2 block">{igrsData.summary?.hearingScheduled || 0}</span>
                                            <span className="text-[11px] text-indigo-600 font-medium">Committee dates set</span>
                                        </div>

                                        <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-sm text-center">
                                            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">Disposed / Resolved</span>
                                            <span className="text-2xl font-bold text-emerald-600 mt-2 block">{igrsData.summary?.resolved || 0}</span>
                                            <span className="text-[11px] text-emerald-600 font-medium">Settled amicably</span>
                                        </div>
                                    </div>

                                    {/* Grievance Roster Table */}
                                    <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm overflow-hidden">
                                        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                                            <div className="flex items-center space-x-2">
                                                <Scale className="w-5 h-5 text-rose-600" />
                                                <h3 className="font-bold text-gray-900 text-base">Official Grievance Docket & Redressal Register</h3>
                                            </div>
                                            <span className="text-xs text-gray-500 font-semibold">{igrsData.grievances?.length || 0} Registered Inquiries</span>
                                        </div>

                                        <div className="divide-y divide-gray-100">
                                            {(igrsData.grievances || []).map((item, idx) => (
                                                <div key={idx} className="p-6 hover:bg-gray-50/50 transition-colors space-y-3">
                                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                                        <div className="flex items-center space-x-2">
                                                            <span className="font-mono text-xs font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">{item.ticketNo}</span>
                                                            <span className="text-xs font-semibold text-gray-800">• {item.complainantName} ({item.complainantRole})</span>
                                                            <span className="text-[11px] text-gray-400">Filed {item.filedDate}</span>
                                                        </div>
                                                        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider border ${
                                                            item.status === 'Resolved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                                                            item.status === 'Hearing Scheduled' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' :
                                                            'bg-amber-50 text-amber-700 border-amber-200'
                                                        }`}>
                                                            {item.status}
                                                        </span>
                                                    </div>

                                                    <div>
                                                        <h4 className="font-bold text-base text-gray-900">{item.subject}</h4>
                                                        <span className="inline-block mt-1 text-[11px] font-semibold text-gray-500 bg-gray-100 px-2 py-0.5 rounded">Category: {item.category}</span>
                                                    </div>

                                                    <div className="bg-gray-50/80 p-3.5 rounded-xl border border-gray-100 text-xs space-y-1">
                                                        <div className="flex items-center justify-between text-gray-700">
                                                            <span className="font-bold">Hearing / Review Schedule:</span>
                                                            <span className="text-blue-700 font-medium">{item.hearingDate || 'Pending Assignment'}</span>
                                                        </div>
                                                        <div className="text-gray-600 pt-1">
                                                            <strong className="text-gray-800">Committee Action & Findings: </strong>
                                                            {item.resolutionRemarks || 'Grievance docket dispatched to Ombudsperson for preliminary evaluation.'}
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center justify-end space-x-2 pt-1">
                                                        {item.status !== 'Hearing Scheduled' && item.status !== 'Resolved' && (
                                                            <button
                                                                onClick={() => handleUpdateGrievanceStatusAction(item.id, 'Hearing Scheduled', 'Hearing scheduled with Placement Committee.')}
                                                                className="px-3 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-semibold transition-all cursor-pointer"
                                                            >
                                                                Schedule Hearing
                                                            </button>
                                                        )}
                                                        {item.status !== 'Resolved' && (
                                                            <button
                                                                onClick={() => handleUpdateGrievanceStatusAction(item.id, 'Resolved', 'Matter resolved amicably as per UGC placement guidelines.')}
                                                                className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-all cursor-pointer"
                                                            >
                                                                Resolve & Close Docket
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                            {(igrsData.grievances || []).length === 0 && (
                                                <div className="p-8 text-center text-gray-400 text-xs">
                                                    No grievance dockets registered currently.
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </motion.div>
                            )}

                            {/* ============================================================ */}
                            {/* 18. TPO PROFILE & PASSWORD MANAGEMENT */}
                            {/* ============================================================ */}
                            {activeTab === 'profile' && (
                                <motion.div
                                    key="profile"
                                    initial={{ opacity: 0, y: 15, scale: 0.99 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -10, scale: 0.99 }}
                                    transition={{ duration: 0.25, ease: "easeOut" }}
                                    className="space-y-6"
                                >
                                    {/* Top Profile Banner */}
                                    <div className="bg-gradient-to-r from-[#1e3a8a] via-[#1d4ed8] to-[#172554] rounded-2xl p-6 text-white shadow-md flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                                        <div className="flex items-center gap-4">
                                            <div className="w-16 h-16 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center text-2xl font-bold text-white shadow-inner shrink-0">
                                                {(profileForm.name || user?.name || 'T').charAt(0).toUpperCase()}
                                            </div>
                                            <div className="space-y-1 min-w-0">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <h2 className="text-lg font-bold text-white truncate">
                                                        {profileForm.name || user?.name || 'Training & Placement Officer'}
                                                    </h2>
                                                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-400/20 text-emerald-200 border border-emerald-400/30">
                                                        {profileForm.verificationStatus || 'verified'}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-blue-100">
                                                    {profileForm.designation || 'Placement Cell Head'}
                                                    {profileForm.college ? ` • ${profileForm.college}` : ''}
                                                </p>
                                                <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                                                    <span className="px-2.5 py-0.5 rounded-md bg-white/10 border border-white/15 font-mono text-amber-200">
                                                        TPO ID: {profileForm.tpoId || 'Not Assigned'}
                                                    </span>
                                                    <span className="px-2.5 py-0.5 rounded-md bg-white/10 border border-white/15 font-mono text-blue-100">
                                                        Institution Code: {profileForm.institutionCode || 'DEFAULT'}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="text-left md:text-right text-xs text-blue-100 space-y-1 shrink-0">
                                            <div className="text-[11px] text-blue-200">Official Email</div>
                                            <div className="font-semibold text-white">{profileForm.email || user?.email || '—'}</div>
                                            {profileForm.lastLogin && (
                                                <div className="text-[11px] text-blue-200 pt-1">
                                                    Last Login: {new Date(profileForm.lastLogin).toLocaleString()}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                        {/* Personal & Institutional Details Form */}
                                        <form
                                            onSubmit={handleSaveProfile}
                                            className="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-200/80 shadow-sm space-y-5"
                                        >
                                            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                                                <div className="flex items-center gap-2">
                                                    <User className="w-5 h-5 text-blue-700" />
                                                    <div>
                                                        <h3 className="font-bold text-gray-900 text-base">TPO Personal & Institution Details</h3>
                                                        <p className="text-[11px] text-gray-500">Update your profile details directly in the CareerSync database</p>
                                                    </div>
                                                </div>
                                                {profileLoading && (
                                                    <span className="text-[11px] text-blue-600 font-semibold flex items-center gap-1">
                                                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                                        Syncing...
                                                    </span>
                                                )}
                                            </div>

                                            {profileFeedback && (
                                                <div className={`px-4 py-2.5 rounded-xl text-xs font-semibold border flex items-center gap-2 ${
                                                    profileFeedback.type === 'success'
                                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                        : 'bg-rose-50 text-rose-700 border-rose-200'
                                                }`}>
                                                    {profileFeedback.type === 'success' ? (
                                                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                                                    ) : (
                                                        <AlertTriangle className="w-4 h-4 shrink-0" />
                                                    )}
                                                    <span>{profileFeedback.text}</span>
                                                </div>
                                            )}

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                                                <div>
                                                    <label className="font-semibold text-gray-700 block mb-1.5">Full Name *</label>
                                                    <input
                                                        type="text"
                                                        required
                                                        value={profileForm.name}
                                                        onChange={(e) => handleProfileFieldChange('name', e.target.value)}
                                                        placeholder="Enter your full name"
                                                        className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white font-medium"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="font-semibold text-gray-700 block mb-1.5">Official Email *</label>
                                                    <input
                                                        type="email"
                                                        required
                                                        value={profileForm.email}
                                                        onChange={(e) => handleProfileFieldChange('email', e.target.value)}
                                                        placeholder="Enter official TPO email"
                                                        className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white font-medium"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="font-semibold text-gray-700 block mb-1.5">Phone Number</label>
                                                    <input
                                                        type="text"
                                                        value={profileForm.phone}
                                                        onChange={(e) => handleProfileFieldChange('phone', e.target.value)}
                                                        placeholder="Enter contact number"
                                                        className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white font-medium"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="font-semibold text-gray-700 block mb-1.5">Designation</label>
                                                    <input
                                                        type="text"
                                                        value={profileForm.designation}
                                                        onChange={(e) => handleProfileFieldChange('designation', e.target.value)}
                                                        placeholder="e.g. Training & Placement Officer"
                                                        className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white font-medium"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="font-semibold text-gray-700 block mb-1.5">Department / Cell</label>
                                                    <input
                                                        type="text"
                                                        value={profileForm.department}
                                                        onChange={(e) => handleProfileFieldChange('department', e.target.value)}
                                                        placeholder="e.g. Training & Placement Cell"
                                                        className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white font-medium"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="font-semibold text-gray-700 block mb-1.5">Gender</label>
                                                    <select
                                                        value={profileForm.gender || 'Unspecified'}
                                                        onChange={(e) => handleProfileFieldChange('gender', e.target.value)}
                                                        className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white font-medium"
                                                    >
                                                        <option value="Unspecified">Prefer not to say</option>
                                                        <option value="Male">Male</option>
                                                        <option value="Female">Female</option>
                                                        <option value="Other">Other</option>
                                                    </select>
                                                </div>
                                                <div className="sm:col-span-2">
                                                    <label className="font-semibold text-gray-700 block mb-1.5">College / Institution Name</label>
                                                    <input
                                                        type="text"
                                                        value={profileForm.college}
                                                        onChange={(e) => handleProfileFieldChange('college', e.target.value)}
                                                        placeholder="Enter your institution or college name"
                                                        className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white font-medium"
                                                    />
                                                </div>
                                                <div className="sm:col-span-2">
                                                    <label className="font-semibold text-gray-700 block mb-1.5">Campus Location / City</label>
                                                    <input
                                                        type="text"
                                                        value={profileForm.location}
                                                        onChange={(e) => handleProfileFieldChange('location', e.target.value)}
                                                        placeholder="e.g. Greater Noida, Uttar Pradesh"
                                                        className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white font-medium"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="font-semibold text-gray-500 block mb-1.5">TPO ID (System Assigned)</label>
                                                    <input
                                                        type="text"
                                                        readOnly
                                                        value={profileForm.tpoId || 'Not Assigned'}
                                                        className="w-full px-3 py-2.5 bg-slate-100 border border-gray-200 rounded-xl text-gray-500 font-mono cursor-not-allowed"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="font-semibold text-gray-500 block mb-1.5">Institution Code (System Assigned)</label>
                                                    <input
                                                        type="text"
                                                        readOnly
                                                        value={profileForm.institutionCode || 'DEFAULT'}
                                                        className="w-full px-3 py-2.5 bg-slate-100 border border-gray-200 rounded-xl text-gray-500 font-mono cursor-not-allowed"
                                                    />
                                                </div>
                                            </div>

                                            <div className="pt-2 flex items-center justify-end">
                                                <button
                                                    type="submit"
                                                    disabled={savingProfile}
                                                    className="px-5 py-2.5 bg-blue-900 hover:bg-blue-950 disabled:opacity-60 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer flex items-center gap-2"
                                                >
                                                    <Save className="w-4 h-4" />
                                                    <span>{savingProfile ? 'Saving Changes...' : 'Save Profile Changes'}</span>
                                                </button>
                                            </div>
                                        </form>

                                        {/* Change Password Form */}
                                        <form
                                            onSubmit={handleUpdatePassword}
                                            className="bg-white p-6 rounded-2xl border border-gray-200/80 shadow-sm space-y-5 flex flex-col justify-between"
                                        >
                                            <div className="space-y-4">
                                                <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
                                                    <KeyRound className="w-5 h-5 text-amber-600" />
                                                    <div>
                                                        <h3 className="font-bold text-gray-900 text-base">Change Password</h3>
                                                        <p className="text-[11px] text-gray-500">Secure your TPO account credentials</p>
                                                    </div>
                                                </div>

                                                {passwordFeedback && (
                                                    <div className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold border flex items-center gap-2 ${
                                                        passwordFeedback.type === 'success'
                                                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                            : 'bg-rose-50 text-rose-700 border-rose-200'
                                                    }`}>
                                                        {passwordFeedback.type === 'success' ? (
                                                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                                                        ) : (
                                                            <AlertTriangle className="w-4 h-4 shrink-0" />
                                                        )}
                                                        <span>{passwordFeedback.text}</span>
                                                    </div>
                                                )}

                                                <div className="space-y-3.5 text-xs">
                                                    <div>
                                                        <label className="font-semibold text-gray-700 block mb-1.5">Current Password *</label>
                                                        <div className="relative">
                                                            <input
                                                                type={showPasswords.current ? 'text' : 'password'}
                                                                required
                                                                value={passwordForm.currentPassword}
                                                                onChange={(e) => {
                                                                    setPasswordFeedback(null);
                                                                    setPasswordForm((prev) => ({ ...prev, currentPassword: e.target.value }));
                                                                }}
                                                                placeholder="Enter current password"
                                                                className="w-full pl-3 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white font-medium"
                                                            />
                                                            <button
                                                                type="button"
                                                                onClick={() => setShowPasswords((prev) => ({ ...prev, current: !prev.current }))}
                                                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                                                                aria-label="Toggle current password visibility"
                                                            >
                                                                {showPasswords.current ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                                            </button>
                                                        </div>
                                                    </div>

                                                    <div>
                                                        <label className="font-semibold text-gray-700 block mb-1.5">New Password *</label>
                                                        <div className="relative">
                                                            <input
                                                                type={showPasswords.next ? 'text' : 'password'}
                                                                required
                                                                minLength={6}
                                                                value={passwordForm.newPassword}
                                                                onChange={(e) => {
                                                                    setPasswordFeedback(null);
                                                                    setPasswordForm((prev) => ({ ...prev, newPassword: e.target.value }));
                                                                }}
                                                                placeholder="Minimum 6 characters"
                                                                className="w-full pl-3 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white font-medium"
                                                            />
                                                            <button
                                                                type="button"
                                                                onClick={() => setShowPasswords((prev) => ({ ...prev, next: !prev.next }))}
                                                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                                                                aria-label="Toggle new password visibility"
                                                            >
                                                                {showPasswords.next ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                                            </button>
                                                        </div>
                                                    </div>

                                                    <div>
                                                        <label className="font-semibold text-gray-700 block mb-1.5">Confirm New Password *</label>
                                                        <div className="relative">
                                                            <input
                                                                type={showPasswords.confirm ? 'text' : 'password'}
                                                                required
                                                                minLength={6}
                                                                value={passwordForm.confirmPassword}
                                                                onChange={(e) => {
                                                                    setPasswordFeedback(null);
                                                                    setPasswordForm((prev) => ({ ...prev, confirmPassword: e.target.value }));
                                                                }}
                                                                placeholder="Re-enter new password"
                                                                className="w-full pl-3 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white font-medium"
                                                            />
                                                            <button
                                                                type="button"
                                                                onClick={() => setShowPasswords((prev) => ({ ...prev, confirm: !prev.confirm }))}
                                                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                                                                aria-label="Toggle confirm password visibility"
                                                            >
                                                                {showPasswords.confirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                                            </button>
                                                        </div>
                                                    </div>

                                                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] text-gray-600 space-y-1">
                                                        <div className="flex items-center gap-1.5">
                                                            <Lock className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                                                            <span>Password is securely hashed with bcrypt before saving to MongoDB.</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            <button
                                                type="submit"
                                                disabled={savingPassword}
                                                className="w-full py-2.5 px-4 bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2"
                                            >
                                                <ShieldCheck className="w-4 h-4" />
                                                <span>{savingPassword ? 'Updating Password...' : 'Update Password'}</span>
                                            </button>
                                        </form>
                                    </div>
                                </motion.div>
                            )}

                            {activeTab === 'eligibility' && <TpoEligibilityShortlistModule />}
                            {activeTab === 'resumes' && <TpoResumeRepositoryModule />}
                            {activeTab === 'mock-interviews' && <TpoMockInterviewModule />}
                            {activeTab === 'crm' && <TpoCompanyCrmModule />}
                            {activeTab === 'placement-stats' && <TpoPlacementStatsModule />}
                            {activeTab === 'surveys' && <TpoFeedbackSurveyModule />}
                            {activeTab === 'ppo-conversions' && <TpoPpoConversionModule />}
                            {activeTab === 'task-calendar' && <TpoTaskCalendarModule />}
                        </AnimatePresence>
                    </main>
                </div>
            </div>

            {/* ============================================================ */}
            {/* MODAL 1: SCHEDULE CAMPUS DRIVE (UC-26) */}
            {/* ============================================================ */}
            <AnimatePresence>
                {showScheduleModal && (
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
                    >
                        <motion.div 
                            initial={{ opacity: 0, scale: 0.95, y: 15 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 15 }}
                            transition={{ duration: 0.2 }}
                            className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4"
                        >
                            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                                <h3 className="font-bold text-gray-900 text-base flex items-center space-x-2">
                                    <Calendar className="w-5 h-5 text-blue-900" />
                                    <span>{editingDriveId ? 'Edit Campus Drive & JD Details' : 'Schedule Recruitment Drive / Interview'}</span>
                                </h3>
                                <button type="button" onClick={resetScheduleModal} className="text-gray-400 hover:text-gray-600 cursor-pointer">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <form onSubmit={handleScheduleDriveSubmit} className="space-y-3.5 text-xs">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label className="block font-bold text-gray-700 mb-1">Company / Recruiter Name</label>
                                        <input
                                            type="text"
                                            required
                                            placeholder="e.g. Amazon Web Services, Google"
                                            value={scheduleForm.company}
                                            onChange={(e) => setScheduleForm({ ...scheduleForm, company: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block font-bold text-gray-700 mb-1">Drive Title / Role Profile</label>
                                        <input
                                            type="text"
                                            required
                                            placeholder="e.g. Cloud Engineer Campus Drive"
                                            value={scheduleForm.title}
                                            onChange={(e) => setScheduleForm({ ...scheduleForm, title: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label className="block font-bold text-gray-700 mb-1">Drive Date</label>
                                        <input
                                            type="date"
                                            required
                                            value={scheduleForm.eventDate}
                                            onChange={(e) => setScheduleForm({ ...scheduleForm, eventDate: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block font-bold text-gray-700 mb-1">Registration Deadline</label>
                                        <input
                                            type="date"
                                            value={scheduleForm.registrationDeadline}
                                            onChange={(e) => setScheduleForm({ ...scheduleForm, registrationDeadline: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block font-bold text-gray-700 mb-1">Mode</label>
                                        <select
                                            value={scheduleForm.format}
                                            onChange={(e) => setScheduleForm({ ...scheduleForm, format: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        >
                                            <option value="In-Person">In-Person (On-Campus)</option>
                                            <option value="Hybrid">Hybrid</option>
                                            <option value="Online">Online / Virtual</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block font-bold text-gray-700 mb-1">Employment Type</label>
                                        <select
                                            value={scheduleForm.employmentType}
                                            onChange={(e) => setScheduleForm({ ...scheduleForm, employmentType: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        >
                                            <option value="Full Time">Full Time</option>
                                            <option value="Internship">Internship</option>
                                            <option value="Part Time">Part Time</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label className="block font-bold text-gray-700 mb-1">Stipend (if applicable)</label>
                                        <input
                                            type="text"
                                            placeholder="e.g. ₹25,000 / month"
                                            value={scheduleForm.stipend}
                                            onChange={(e) => setScheduleForm({ ...scheduleForm, stipend: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block font-bold text-gray-700 mb-1">CTC / Package</label>
                                        <input
                                            type="text"
                                            placeholder="e.g. 12 LPA"
                                            value={scheduleForm.ctc}
                                            onChange={(e) => setScheduleForm({ ...scheduleForm, ctc: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label className="block font-bold text-gray-700 mb-1">Company Location</label>
                                        <input
                                            type="text"
                                            placeholder="e.g. Bengaluru / Pune / Hyderabad"
                                            value={scheduleForm.companyLocation}
                                            onChange={(e) => setScheduleForm({ ...scheduleForm, companyLocation: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block font-bold text-gray-700 mb-1">Venue / Drive Location</label>
                                        <input
                                            type="text"
                                            placeholder="e.g. Auditorium Hall A or Meet link"
                                            value={scheduleForm.location}
                                            onChange={(e) => setScheduleForm({ ...scheduleForm, location: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                </div>

                                {/* Eligibility Criteria */}
                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-200/80 space-y-2.5">
                                    <div className="font-bold text-gray-800">Eligibility Criteria</div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                                        <div>
                                            <label className="block font-semibold text-gray-600 mb-1">10th Percentage (%)</label>
                                            <input
                                                type="text"
                                                placeholder="e.g. 60"
                                                value={scheduleForm.tenthPercent}
                                                onChange={(e) => setScheduleForm({ ...scheduleForm, tenthPercent: e.target.value })}
                                                className="w-full px-2.5 py-1.5 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            />
                                        </div>
                                        <div>
                                            <label className="block font-semibold text-gray-600 mb-1">12th Percentage (%)</label>
                                            <input
                                                type="text"
                                                placeholder="e.g. 60"
                                                value={scheduleForm.twelfthPercent}
                                                onChange={(e) => setScheduleForm({ ...scheduleForm, twelfthPercent: e.target.value })}
                                                className="w-full px-2.5 py-1.5 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            />
                                        </div>
                                        <div>
                                            <label className="block font-semibold text-gray-600 mb-1">Graduation Metric</label>
                                            <select
                                                value={scheduleForm.graduationMetric}
                                                onChange={(e) => setScheduleForm({ ...scheduleForm, graduationMetric: e.target.value })}
                                                className="w-full px-2.5 py-1.5 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            >
                                                <option value="CGPA">CGPA</option>
                                                <option value="Percentage">Percentage (%)</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block font-semibold text-gray-600 mb-1">
                                                Min Grad {scheduleForm.graduationMetric === 'Percentage' ? '%' : 'CGPA'}
                                            </label>
                                            <input
                                                type="text"
                                                placeholder={scheduleForm.graduationMetric === 'Percentage' ? 'e.g. 65%' : 'e.g. 7.0'}
                                                value={scheduleForm.graduationScore}
                                                onChange={(e) => setScheduleForm({ ...scheduleForm, graduationScore: e.target.value })}
                                                className="w-full px-2.5 py-1.5 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            />
                                        </div>
                                        <div>
                                            <label className="block font-semibold text-gray-600 mb-1">Backlogs Allowed</label>
                                            <select
                                                value={scheduleForm.maxBacklogs}
                                                onChange={(e) => setScheduleForm({ ...scheduleForm, maxBacklogs: e.target.value })}
                                                className="w-full px-2.5 py-1.5 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            >
                                                <option value="0">0 (No Backlogs)</option>
                                                <option value="1">Up to 1 Backlog</option>
                                                <option value="2">Up to 2 Backlogs</option>
                                                <option value="3">Up to 3 Backlogs</option>
                                                <option value="Any">Any Allowed</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label className="block font-bold text-gray-700 mb-1">Company Link (Website / Careers)</label>
                                        <input
                                            type="text"
                                            placeholder="e.g. https://careers.company.com"
                                            value={scheduleForm.externalLink}
                                            onChange={(e) => setScheduleForm({ ...scheduleForm, externalLink: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block font-bold text-gray-700 mb-1">Bond Details</label>
                                        <input
                                            type="text"
                                            placeholder="e.g. No Bond or 2 Years Service Agreement"
                                            value={scheduleForm.bondDetails}
                                            onChange={(e) => setScheduleForm({ ...scheduleForm, bondDetails: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                </div>

                                {/* Assigned TPO Contact Option */}
                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-200/80 space-y-2.5">
                                    <div className="font-bold text-gray-800">Assigned TPO Contact Details</div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                        <div>
                                            <label className="block font-semibold text-gray-600 mb-1">Assigned TPO Name</label>
                                            <input
                                                type="text"
                                                placeholder="e.g. Prof. R. Sharma"
                                                value={scheduleForm.assignedTpoName}
                                                onChange={(e) => setScheduleForm({ ...scheduleForm, assignedTpoName: e.target.value })}
                                                className="w-full px-2.5 py-1.5 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            />
                                        </div>
                                        <div>
                                            <label className="block font-semibold text-gray-600 mb-1">TPO Contact (Phone / Email)</label>
                                            <input
                                                type="text"
                                                placeholder="e.g. +91 9876543210 / tpo@college.edu"
                                                value={scheduleForm.assignedTpoContact}
                                                onChange={(e) => setScheduleForm({ ...scheduleForm, assignedTpoContact: e.target.value })}
                                                className="w-full px-2.5 py-1.5 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Job Description: Upload OR Type */}
                                <div className="space-y-2">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <label className="block font-bold text-gray-700">Job Description (Type or Upload)</label>
                                        <div className="flex items-center space-x-2">
                                            <label className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-[11px] font-semibold cursor-pointer inline-flex items-center space-x-1">
                                                <FileText className="w-3 h-3" />
                                                <span>{scheduleForm.jdFileName ? 'Change JD File' : 'Upload JD File'}</span>
                                                <input
                                                    type="file"
                                                    accept=".txt,.md,.pdf,.doc,.docx"
                                                    onChange={handleJdFileUpload}
                                                    className="hidden"
                                                />
                                            </label>
                                            {scheduleForm.jdFileName && (
                                                <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md inline-flex items-center space-x-1">
                                                    <span>{scheduleForm.jdFileName}</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => setScheduleForm(prev => ({ ...prev, jdFileName: '', jdFileData: '', jdFileType: '' }))}
                                                        className="text-gray-400 hover:text-red-600 cursor-pointer"
                                                    >
                                                        <X className="w-3 h-3" />
                                                    </button>
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <textarea
                                        rows="3"
                                        placeholder="Type job description, key responsibilities, selection rounds, or upload a JD file..."
                                        value={scheduleForm.description}
                                        onChange={(e) => setScheduleForm({ ...scheduleForm, description: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>

                                {/* Drive Student Visibility Filter */}
                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-200/80 space-y-2.5">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="font-bold text-gray-800">Drive Visibility (Filter Eligible Students)</span>
                                        <div className="inline-flex rounded-lg border border-gray-200 bg-white p-0.5">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setDriveVisibilityMode('all');
                                                    setDriveVisibilitySearch('');
                                                    setDriveVisibilityBranch('all');
                                                    setDriveVisibilityBacklogs('all');
                                                    setDriveVisibilityTenthMode('all');
                                                    setDriveVisibilityTenthCustom('');
                                                    setDriveVisibilityTwelfthMode('all');
                                                    setDriveVisibilityTwelfthCustom('');
                                                    setDriveVisibilityGradMode('all');
                                                    setDriveVisibilityGradCustom('');
                                                    setDriveVisibilityStatus('all');
                                                    setSelectedDriveStudentIds([]);
                                                }}
                                                className={`px-3 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                                                    driveVisibilityMode === 'all' &&
                                                    driveVisibilityStatus === 'all' &&
                                                    driveVisibilityBranch === 'all' &&
                                                    driveVisibilityBacklogs === 'all' &&
                                                    driveVisibilityTenthMode === 'all' &&
                                                    driveVisibilityTwelfthMode === 'all' &&
                                                    driveVisibilityGradMode === 'all' &&
                                                    !driveVisibilitySearch.trim() &&
                                                    selectedDriveStudentIds.length === 0
                                                        ? 'bg-blue-900 text-white'
                                                        : 'text-gray-600 hover:bg-gray-100'
                                                }`}
                                            >
                                                All Students ({(studentsData.students || []).length})
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setDriveVisibilityMode('filtered')}
                                                className={`px-3 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                                                    driveVisibilityMode === 'filtered' ||
                                                    driveVisibilityStatus !== 'all' ||
                                                    driveVisibilityBranch !== 'all' ||
                                                    driveVisibilityBacklogs !== 'all' ||
                                                    driveVisibilityTenthMode !== 'all' ||
                                                    driveVisibilityTwelfthMode !== 'all' ||
                                                    driveVisibilityGradMode !== 'all' ||
                                                    Boolean(driveVisibilitySearch.trim()) ||
                                                    selectedDriveStudentIds.length > 0
                                                        ? 'bg-blue-900 text-white'
                                                        : 'text-gray-600 hover:bg-gray-100'
                                                }`}
                                            >
                                                Filter Target Students
                                            </button>
                                        </div>
                                    </div>

                                    {(driveVisibilityMode === 'filtered' ||
                                        driveVisibilityStatus !== 'all' ||
                                        driveVisibilityBranch !== 'all' ||
                                        driveVisibilityBacklogs !== 'all' ||
                                        driveVisibilityTenthMode !== 'all' ||
                                        driveVisibilityTwelfthMode !== 'all' ||
                                        driveVisibilityGradMode !== 'all' ||
                                        Boolean(driveVisibilitySearch.trim()) ||
                                        selectedDriveStudentIds.length > 0) && (
                                        <div className="space-y-2.5">
                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                                <div className="relative">
                                                    <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
                                                    <input
                                                        type="text"
                                                        placeholder="Search student or roll no..."
                                                        value={driveVisibilitySearch}
                                                        onChange={(e) => setDriveVisibilitySearch(e.target.value)}
                                                        className="w-full pl-8 pr-2.5 py-1.5 bg-white border border-gray-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                    />
                                                </div>
                                                <select
                                                    value={driveVisibilityBranch}
                                                    onChange={(e) => setDriveVisibilityBranch(e.target.value)}
                                                    className="py-1.5 px-2.5 bg-white border border-gray-300 rounded-lg text-xs font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                >
                                                    <option value="all">All Departments</option>
                                                    {Array.from(new Set((studentsData.students || []).map(s => s.branch).filter(Boolean))).map((br, idx) => (
                                                        <option key={idx} value={br}>{br}</option>
                                                    ))}
                                                </select>
                                                <select
                                                    value={driveVisibilityBacklogs}
                                                    onChange={(e) => setDriveVisibilityBacklogs(e.target.value)}
                                                    className="py-1.5 px-2.5 bg-white border border-gray-300 rounded-lg text-xs font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                >
                                                    <option value="all">All Backlogs (Use Criteria)</option>
                                                    <option value="0">0 (No Backlogs)</option>
                                                    <option value="1">Up to 1 Backlog</option>
                                                    <option value="2">Up to 2 Backlogs</option>
                                                    <option value="3">Up to 3 Backlogs</option>
                                                    <option value="5">Up to 5 Backlogs</option>
                                                </select>
                                            </div>

                                            {/* 3 Academic Preset + Custom Filters + Status Filter */}
                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                                                {renderThresholdSelect({
                                                    label: '10th Percentage Filter',
                                                    mode: driveVisibilityTenthMode,
                                                    onModeChange: setDriveVisibilityTenthMode,
                                                    customValue: driveVisibilityTenthCustom,
                                                    onCustomChange: setDriveVisibilityTenthCustom,
                                                    isCgpa: false,
                                                    allLabel: 'All 10th %',
                                                    customPlaceholder: 'Custom min 10th %'
                                                })}

                                                {renderThresholdSelect({
                                                    label: '12th Percentage Filter',
                                                    mode: driveVisibilityTwelfthMode,
                                                    onModeChange: setDriveVisibilityTwelfthMode,
                                                    customValue: driveVisibilityTwelfthCustom,
                                                    onCustomChange: setDriveVisibilityTwelfthCustom,
                                                    isCgpa: false,
                                                    allLabel: 'All 12th %',
                                                    customPlaceholder: 'Custom min 12th %'
                                                })}

                                                <div className="space-y-1">
                                                    <label className="block text-[10px] font-bold uppercase text-gray-500">
                                                        Graduation ({driveVisibilityGradMetric})
                                                    </label>
                                                    <div className="flex items-start gap-1">
                                                        <select
                                                            value={driveVisibilityGradMetric}
                                                            onChange={(e) => {
                                                                setDriveVisibilityGradMetric(e.target.value);
                                                                setDriveVisibilityGradMode('all');
                                                                setDriveVisibilityGradCustom('');
                                                            }}
                                                            className="py-1.5 px-1.5 bg-white border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium shrink-0"
                                                        >
                                                            <option value="CGPA">CGPA</option>
                                                            <option value="Percentage">%</option>
                                                        </select>
                                                        <div className="flex-1">
                                                            {renderThresholdSelect({
                                                                label: null,
                                                                mode: driveVisibilityGradMode,
                                                                onModeChange: setDriveVisibilityGradMode,
                                                                customValue: driveVisibilityGradCustom,
                                                                onCustomChange: setDriveVisibilityGradCustom,
                                                                isCgpa: driveVisibilityGradMetric === 'CGPA',
                                                                allLabel: driveVisibilityGradMetric === 'CGPA' ? 'All CGPA' : 'All %',
                                                                customPlaceholder: driveVisibilityGradMetric === 'CGPA' ? 'Custom CGPA' : 'Custom %'
                                                            })}
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="space-y-1">
                                                    <label className="block text-[10px] font-bold uppercase text-gray-500">Student Status</label>
                                                    <select
                                                        value={driveVisibilityStatus}
                                                        onChange={(e) => setDriveVisibilityStatus(e.target.value)}
                                                        className="w-full py-1.5 px-2.5 bg-white border border-gray-200 rounded-lg text-xs font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                    >
                                                        <option value="all">All Status</option>
                                                        <option value="eligible">Eligible</option>
                                                        <option value="blocked">Blocked</option>
                                                        <option value="disqualified">Disqualified</option>
                                                        <option value="active">Active</option>
                                                        <option value="inactive">Inactive</option>
                                                        <option value="hold">On Hold</option>
                                                        <option value="blacklisted">Blacklisted</option>
                                                    </select>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between text-[11px] text-gray-600">
                                            <span>
                                                Students: <strong className="text-gray-900">{filteredDriveVisibleStudents.length}</strong> • Visible To:{' '}
                                                <strong className="text-blue-700">
                                                    {selectedDriveStudentIds.length > 0
                                                        ? selectedDriveStudentIds.length
                                                        : filteredDriveVisibleStudents.length}
                                                </strong>
                                            </span>
                                            <div className="flex items-center space-x-2">
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedDriveStudentIds(filteredDriveVisibleStudents.map(s => s.id))}
                                                    className="text-blue-700 hover:underline font-semibold cursor-pointer"
                                                >
                                                    Select All
                                                </button>
                                                {selectedDriveStudentIds.length > 0 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedDriveStudentIds([])}
                                                        className="text-gray-500 hover:underline font-semibold cursor-pointer"
                                                    >
                                                        Reset Selection
                                                    </button>
                                                )}
                                            </div>
                                        </div>

                                        <div className="max-h-36 overflow-y-auto bg-white border border-gray-200 rounded-lg divide-y divide-gray-100">
                                            {filteredDriveVisibleStudents.map((s) => {
                                                const isChecked =
                                                    selectedDriveStudentIds.length === 0 ||
                                                    selectedDriveStudentIds.includes(s.id);
                                                const stLabel = s.eligibilityStatus === 'hold'
                                                    ? 'On Hold'
                                                    : s.eligibilityStatus === 'blacklisted'
                                                    ? 'Blacklisted'
                                                    : s.eligibilityStatus === 'blocked'
                                                    ? 'Blocked'
                                                    : s.eligibilityStatus === 'inactive' || s.isActive === false
                                                    ? 'Inactive'
                                                    : s.eligible
                                                    ? 'Eligible'
                                                    : 'Disqualified';
                                                return (
                                                    <label
                                                        key={s.id}
                                                        className="flex items-center justify-between gap-2 px-3 py-2 hover:bg-blue-50/40 cursor-pointer"
                                                    >
                                                        <div className="flex items-center space-x-2.5 min-w-0">
                                                            <input
                                                                type="checkbox"
                                                                checked={isChecked}
                                                                onChange={() => {
                                                                    setSelectedDriveStudentIds(prev => {
                                                                        const base = prev.length === 0
                                                                            ? filteredDriveVisibleStudents.map(item => item.id)
                                                                            : prev;
                                                                        return base.includes(s.id)
                                                                            ? base.filter(idItem => idItem !== s.id)
                                                                            : [...base, s.id];
                                                                    });
                                                                }}
                                                                className="rounded border-gray-300 text-blue-900 focus:ring-blue-500"
                                                            />
                                                            <div className="min-w-0">
                                                                <div className="font-bold text-gray-900 truncate">{s.name}</div>
                                                                <div className="text-[10px] text-gray-500 truncate">
                                                                    {s.rollNo} • {s.branch} • CGPA {s.cgpa} • Backlogs {s.backlogs}
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-gray-100 text-gray-700 shrink-0">
                                                            {stLabel}
                                                        </span>
                                                    </label>
                                                );
                                            })}
                                            {filteredDriveVisibleStudents.length === 0 && (
                                                <div className="py-4 text-center text-gray-400 text-xs">
                                                    No students match the selected eligibility & status criteria.
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="pt-2 flex justify-end space-x-2">
                                    <button
                                        type="button"
                                        onClick={resetScheduleModal}
                                        className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-blue-900 hover:bg-blue-950 text-white rounded-lg font-bold shadow-sm cursor-pointer"
                                    >
                                        {(driveVisibilityMode === 'filtered' ||
                                            driveVisibilityStatus !== 'all' ||
                                            driveVisibilityBranch !== 'all' ||
                                            driveVisibilityBacklogs !== 'all' ||
                                            driveVisibilityTenthMode !== 'all' ||
                                            driveVisibilityTwelfthMode !== 'all' ||
                                            driveVisibilityGradMode !== 'all' ||
                                            Boolean(driveVisibilitySearch.trim()) ||
                                            selectedDriveStudentIds.length > 0)
                                            ? `${editingDriveId ? 'Save Changes' : 'Confirm Drive'} (${selectedDriveStudentIds.length > 0 ? selectedDriveStudentIds.length : filteredDriveVisibleStudents.length} Students)`
                                            : (editingDriveId ? 'Save Changes' : 'Confirm Drive')}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ============================================================ */}
            {/* MODAL 2: COMMUNICATE WITH RECRUITERS (UC-26) */}
            {/* ============================================================ */}
            <AnimatePresence>
                {showCommunicateModal && (
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
                    >
                        <motion.div 
                            initial={{ opacity: 0, scale: 0.95, y: 15 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 15 }}
                            transition={{ duration: 0.2 }}
                            className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4"
                        >
                            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                                <h3 className="font-bold text-gray-900 text-base flex items-center space-x-2">
                                    <Send className="w-5 h-5 text-blue-900" />
                                    <span>{editingCircularId ? 'Update Dispatched Circular' : activeTab === 'broadcasts' ? 'Dispatch New Circular / Notice' : 'Broadcast Notice to Corporate Recruiters'}</span>
                                </h3>
                                <button type="button" onClick={resetNoticeModal} className="text-gray-400 hover:text-gray-600 cursor-pointer">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <form onSubmit={handleCommunicateSubmit} className="space-y-3.5 text-xs">
                                {activeTab !== 'broadcasts' && !editingCircularId && (
                                    <div className="p-3.5 bg-gray-50 rounded-xl border border-gray-200/80 space-y-3">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <label className="font-bold text-gray-800">Target Recruiter Filter</label>
                                            <div className="inline-flex rounded-lg border border-gray-200 bg-white p-0.5">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setNoticeTargetMode('all');
                                                        setNoticeSearch('');
                                                        setNoticeStatusFilter('all');
                                                        setNoticeDomainFilter('all');
                                                        setNoticeLocationFilter('all');
                                                        setSelectedNoticeRecruiters([]);
                                                    }}
                                                    className={`px-3 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                                                        noticeTargetMode === 'all' &&
                                                        noticeStatusFilter === 'all' &&
                                                        noticeDomainFilter === 'all' &&
                                                        noticeLocationFilter === 'all' &&
                                                        !noticeSearch.trim()
                                                            ? 'bg-blue-900 text-white'
                                                            : 'text-gray-600 hover:bg-gray-100'
                                                    }`}
                                                >
                                                    All Recruiters ({companies.length})
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setNoticeTargetMode('filtered')}
                                                    className={`px-3 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                                                        noticeTargetMode === 'filtered' ||
                                                        noticeStatusFilter !== 'all' ||
                                                        noticeDomainFilter !== 'all' ||
                                                        noticeLocationFilter !== 'all' ||
                                                        Boolean(noticeSearch.trim())
                                                            ? 'bg-blue-900 text-white'
                                                            : 'text-gray-600 hover:bg-gray-100'
                                                    }`}
                                                >
                                                    Filter / Select Specific
                                                </button>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                            <div className="relative sm:col-span-2">
                                                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
                                                <input
                                                    type="text"
                                                    placeholder="Search by company name, recruiter name, location, or hiring domain..."
                                                    value={noticeSearch}
                                                    onChange={(e) => {
                                                        setNoticeSearch(e.target.value);
                                                        setNoticeTargetMode('filtered');
                                                    }}
                                                    className="w-full pl-8 pr-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                />
                                            </div>

                                            <select
                                                value={noticeStatusFilter}
                                                onChange={(e) => {
                                                    setNoticeStatusFilter(e.target.value);
                                                    setNoticeTargetMode('filtered');
                                                }}
                                                className="py-1.5 px-2.5 bg-white border border-gray-200 rounded-lg text-xs font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            >
                                                <option value="all">All Verification Status</option>
                                                <option value="approved">Approved</option>
                                                <option value="pending">Pending Review</option>
                                                <option value="rejected">Rejected</option>
                                                <option value="blacklisted">Blacklisted</option>
                                                <option value="blocked">Blocked</option>
                                            </select>

                                            <div className="grid grid-cols-2 gap-2">
                                                <select
                                                    value={noticeDomainFilter}
                                                    onChange={(e) => {
                                                        setNoticeDomainFilter(e.target.value);
                                                        setNoticeTargetMode('filtered');
                                                    }}
                                                    className="py-1.5 px-2.5 bg-white border border-gray-200 rounded-lg text-xs font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                >
                                                    <option value="all">All Domains</option>
                                                    {Array.from(new Set(companies.map(c => c.industryType || 'Not Specified'))).map((dom, idx) => (
                                                        <option key={idx} value={dom}>{dom}</option>
                                                    ))}
                                                </select>

                                                <select
                                                    value={noticeLocationFilter}
                                                    onChange={(e) => {
                                                        setNoticeLocationFilter(e.target.value);
                                                        setNoticeTargetMode('filtered');
                                                    }}
                                                    className="py-1.5 px-2.5 bg-white border border-gray-200 rounded-lg text-xs font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                >
                                                    <option value="all">All Locations</option>
                                                    {Array.from(new Set(companies.map(c => c.location || 'Not Specified'))).map((loc, idx) => (
                                                        <option key={idx} value={loc}>{loc}</option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>

                                        {(noticeTargetMode === 'filtered' ||
                                            noticeStatusFilter !== 'all' ||
                                            noticeDomainFilter !== 'all' ||
                                            noticeLocationFilter !== 'all' ||
                                            Boolean(noticeSearch.trim())) && (
                                            <div className="space-y-2">
                                                <div className="flex items-center justify-between text-[11px] text-gray-600">
                                                    <span>
                                                        Matching: <strong className="text-gray-900">{filteredNoticeRecipients.length}</strong> • Selected:{' '}
                                                        <strong className="text-blue-700">
                                                            {selectedNoticeRecruiters.length > 0
                                                                ? selectedNoticeRecruiters.length
                                                                : filteredNoticeRecipients.length}
                                                        </strong>
                                                    </span>
                                                    <div className="flex items-center space-x-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => setSelectedNoticeRecruiters(filteredNoticeRecipients.map(c => c.id))}
                                                            className="text-blue-700 hover:underline font-semibold cursor-pointer"
                                                        >
                                                            Select All
                                                        </button>
                                                        {selectedNoticeRecruiters.length > 0 && (
                                                            <button
                                                                type="button"
                                                                onClick={() => setSelectedNoticeRecruiters([])}
                                                                className="text-gray-500 hover:underline font-semibold cursor-pointer"
                                                            >
                                                                Reset Selection
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="max-h-36 overflow-y-auto bg-white border border-gray-200 rounded-lg divide-y divide-gray-100">
                                                    {filteredNoticeRecipients.map((c) => {
                                                        const isChecked =
                                                            selectedNoticeRecruiters.length === 0 ||
                                                            selectedNoticeRecruiters.includes(c.id);
                                                        return (
                                                            <label
                                                                key={c.id}
                                                                className="flex items-center justify-between gap-2 px-3 py-2 hover:bg-blue-50/40 cursor-pointer"
                                                            >
                                                                <div className="flex items-center space-x-2.5 min-w-0">
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={isChecked}
                                                                        onChange={() => {
                                                                            setSelectedNoticeRecruiters(prev => {
                                                                                const base = prev.length === 0
                                                                                    ? filteredNoticeRecipients.map(item => item.id)
                                                                                    : prev;
                                                                                return base.includes(c.id)
                                                                                    ? base.filter(itemId => itemId !== c.id)
                                                                                    : [...base, c.id];
                                                                            });
                                                                        }}
                                                                        className="rounded border-gray-300 text-blue-900 focus:ring-blue-500"
                                                                    />
                                                                    <div className="min-w-0">
                                                                        <div className="font-bold text-gray-900 truncate">{c.companyName}</div>
                                                                        <div className="text-[10px] text-gray-500 truncate">
                                                                            {c.recruiterName || 'N/A'} • {c.location || 'Not Specified'} • {c.industryType || 'Not Specified'}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-gray-100 text-gray-700 shrink-0">
                                                                    {c.verificationStatus || 'pending'}
                                                                </span>
                                                            </label>
                                                        );
                                                    })}
                                                    {filteredNoticeRecipients.length === 0 && (
                                                        <div className="py-4 text-center text-gray-400 text-xs">
                                                            No recruiters match the current filter.
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                <div>
                                    <label className="block font-bold text-gray-700 mb-1">Subject / Header</label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="e.g. Guidelines for Upcoming Campus Placement Week 2026"
                                        value={commForm.subject}
                                        onChange={(e) => setCommForm({ ...commForm, subject: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>

                                {(activeTab === 'broadcasts' || editingCircularId) && (() => {
                                    const allCircularStudents = Array.isArray(studentsData?.students) ? studentsData.students : [];
                                    const availableColleges = Array.from(
                                        new Set(
                                            allCircularStudents
                                                .map(s => String(s.college || '').trim())
                                                .filter(Boolean)
                                        )
                                    ).sort();
                                    const sq = circularStudentSearch.trim().toLowerCase();
                                    const filteredModalStudents = allCircularStudents.filter(s => {
                                        if (!sq) return true;
                                        return [s.name, s.email, s.studentId, s.college, s.branch]
                                            .filter(Boolean)
                                            .join(' ')
                                            .toLowerCase()
                                            .includes(sq);
                                    });

                                    const toggleRole = (roleKey) => {
                                        setCircularTargetRoles(prev =>
                                            prev.includes(roleKey)
                                                ? prev.filter(r => r !== roleKey)
                                                : [...prev, roleKey]
                                        );
                                    };

                                    return (
                                        <>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                <div>
                                                    <label className="block font-bold text-gray-700 mb-1">Regarding / Message Topic</label>
                                                    <select
                                                        value={commForm.category}
                                                        onChange={(e) => setCommForm({ ...commForm, category: e.target.value })}
                                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                    >
                                                        <option value="drives">Campus Placement Drive</option>
                                                        <option value="events">Events / Workshops / Fair</option>
                                                        <option value="notices">Official Notice / Circular</option>
                                                        <option value="academic">Academic / Skill Assessment</option>
                                                        <option value="igrs">IGRS / Grievance Redressal</option>
                                                        <option value="other">Other (Specify Topic)</option>
                                                    </select>
                                                </div>
                                                <div>
                                                    <label className="block font-bold text-gray-700 mb-1">Urgency Level</label>
                                                    <select
                                                        value={commForm.urgency}
                                                        onChange={(e) => setCommForm({ ...commForm, urgency: e.target.value })}
                                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                    >
                                                        <option value="Normal">Normal Notification</option>
                                                        <option value="High">High Priority / Urgent Circular</option>
                                                    </select>
                                                </div>
                                            </div>

                                            {commForm.category === 'other' && (
                                                <div>
                                                    <label className="block font-bold text-gray-700 mb-1">Specify Topic (Regarding What?)</label>
                                                    <input
                                                        type="text"
                                                        required
                                                        placeholder="e.g. Mock Interview Schedule, Document Verification, Alumni Talk..."
                                                        value={commForm.customRegarding}
                                                        onChange={(e) => setCommForm({ ...commForm, customRegarding: e.target.value })}
                                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                    />
                                                </div>
                                            )}

                                            <div className="p-3.5 bg-slate-50 rounded-xl border border-gray-200/80 space-y-3">
                                                <label className="block font-bold text-gray-800">Send To (Select Recipients)</label>
                                                <div className="flex flex-wrap gap-2">
                                                    {[
                                                        { key: 'admin', label: 'Admin' },
                                                        { key: 'student', label: 'Students' },
                                                        { key: 'recruiter', label: 'Recruiters' }
                                                    ].map(r => {
                                                        const active = circularTargetRoles.includes(r.key);
                                                        return (
                                                            <button
                                                                key={r.key}
                                                                type="button"
                                                                onClick={() => toggleRole(r.key)}
                                                                className={`px-3 py-1.5 rounded-lg font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                                                                    active
                                                                        ? 'bg-blue-900 text-white border-blue-950 shadow-xs'
                                                                        : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-100'
                                                                }`}
                                                            >
                                                                {active && <Check className="w-3.5 h-3.5" />}
                                                                <span>{r.label}</span>
                                                            </button>
                                                        );
                                                    })}
                                                </div>

                                                {circularTargetRoles.includes('student') && (
                                                    <div className="pt-2 border-t border-gray-200 space-y-2.5">
                                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                                            <span className="font-semibold text-gray-700">Student Targeting:</span>
                                                            <div className="inline-flex rounded-lg border border-gray-200 bg-white p-0.5">
                                                                {[
                                                                    { id: 'all', label: `All College Students (${allCircularStudents.length})` },
                                                                    { id: 'college', label: 'By College' },
                                                                    { id: 'specific', label: 'Specific Student(s)' }
                                                                ].map(mode => (
                                                                    <button
                                                                        key={mode.id}
                                                                        type="button"
                                                                        onClick={() => setCircularStudentMode(mode.id)}
                                                                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                                                                            circularStudentMode === mode.id
                                                                                ? 'bg-indigo-600 text-white shadow-xs'
                                                                                : 'text-gray-600 hover:bg-gray-100'
                                                                        }`}
                                                                    >
                                                                        {mode.label}
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        </div>

                                                        {circularStudentMode === 'college' && (
                                                            <div className="bg-white rounded-lg border border-gray-200 p-2.5 space-y-2">
                                                                <p className="text-[11px] text-gray-500 font-medium">
                                                                    Select college(s) ({circularStudentColleges.length} selected):
                                                                </p>
                                                                {availableColleges.length > 0 ? (
                                                                    <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto slim-scrollbar">
                                                                        {availableColleges.map(col => {
                                                                            const checked = circularStudentColleges.includes(col);
                                                                            return (
                                                                                <button
                                                                                    key={col}
                                                                                    type="button"
                                                                                    onClick={() =>
                                                                                        setCircularStudentColleges(prev =>
                                                                                            prev.includes(col) ? prev.filter(c => c !== col) : [...prev, col]
                                                                                        )
                                                                                    }
                                                                                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer transition-all ${
                                                                                        checked
                                                                                            ? 'bg-blue-600 text-white border-blue-700'
                                                                                            : 'bg-slate-50 text-gray-700 border-gray-200 hover:bg-slate-100'
                                                                                    }`}
                                                                                >
                                                                                    {col}
                                                                                </button>
                                                                            );
                                                                        })}
                                                                    </div>
                                                                ) : (
                                                                    <p className="text-[11px] text-gray-400">No college metadata found on student profiles yet.</p>
                                                                )}
                                                            </div>
                                                        )}

                                                        {circularStudentMode === 'specific' && (
                                                            <div className="bg-white rounded-lg border border-gray-200 p-2.5 space-y-2">
                                                                <div className="flex items-center justify-between gap-2">
                                                                    <div className="relative flex-1">
                                                                        <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                                                                        <input
                                                                            type="text"
                                                                            value={circularStudentSearch}
                                                                            onChange={(e) => setCircularStudentSearch(e.target.value)}
                                                                            placeholder="Search student by name, ID, email, or college..."
                                                                            className="w-full pl-8 pr-2.5 py-1.5 bg-slate-50 border border-gray-200 rounded-lg text-[11px] focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                                        />
                                                                    </div>
                                                                    <div className="flex items-center gap-1.5 shrink-0 text-[11px]">
                                                                        <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                                setCircularStudentEmails(
                                                                                    Array.from(new Set(filteredModalStudents.map(s => String(s.email || '').toLowerCase()).filter(Boolean)))
                                                                                )
                                                                            }
                                                                            className="px-2 py-1 rounded bg-blue-50 text-blue-700 font-semibold hover:bg-blue-100 cursor-pointer"
                                                                        >
                                                                            Select All
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => setCircularStudentEmails([])}
                                                                            className="px-2 py-1 rounded bg-gray-100 text-gray-600 font-semibold hover:bg-gray-200 cursor-pointer"
                                                                        >
                                                                            Clear ({circularStudentEmails.length})
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                                <div className="max-h-36 overflow-y-auto divide-y divide-gray-100 slim-scrollbar">
                                                                    {filteredModalStudents.map((stu, sIdx) => {
                                                                        const stuEmail = String(stu.email || '').toLowerCase().trim();
                                                                        const isChecked = Boolean(stuEmail && circularStudentEmails.includes(stuEmail));
                                                                        return (
                                                                            <label
                                                                                key={stu.id || stuEmail || sIdx}
                                                                                className="flex items-center justify-between gap-2 py-1.5 px-1.5 hover:bg-slate-50 rounded cursor-pointer"
                                                                            >
                                                                                <div className="flex items-center gap-2 min-w-0">
                                                                                    <input
                                                                                        type="checkbox"
                                                                                        checked={isChecked}
                                                                                        onChange={() => {
                                                                                            if (!stuEmail) return;
                                                                                            setCircularStudentEmails(prev =>
                                                                                                prev.includes(stuEmail) ? prev.filter(e => e !== stuEmail) : [...prev, stuEmail]
                                                                                            );
                                                                                        }}
                                                                                        className="rounded border-gray-300 text-blue-900 focus:ring-blue-500"
                                                                                    />
                                                                                    <div className="min-w-0">
                                                                                        <div className="font-semibold text-gray-900 truncate">{stu.name || 'Student'}</div>
                                                                                        <div className="text-[10px] text-gray-500 truncate">
                                                                                            {stu.email} {stu.college ? `• ${stu.college}` : ''} {stu.branch ? `• ${stu.branch}` : ''}
                                                                                        </div>
                                                                                    </div>
                                                                                </div>
                                                                                {stu.studentId && (
                                                                                    <span className="text-[10px] font-mono text-gray-500 bg-slate-100 px-1.5 py-0.5 rounded shrink-0">
                                                                                        {stu.studentId}
                                                                                    </span>
                                                                                )}
                                                                            </label>
                                                                        );
                                                                    })}
                                                                    {filteredModalStudents.length === 0 && (
                                                                        <p className="py-3 text-center text-[11px] text-gray-400">No students match your search.</p>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </>
                                    );
                                })()}

                                {activeTab !== 'broadcasts' && !editingCircularId && (
                                    <div>
                                        <label className="block font-bold text-gray-700 mb-1">Urgency Level</label>
                                        <select
                                            value={commForm.urgency}
                                            onChange={(e) => setCommForm({ ...commForm, urgency: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        >
                                            <option value="Normal">Normal Notification</option>
                                            <option value="High">High Priority / Urgent Circular</option>
                                        </select>
                                    </div>
                                )}

                                <div>
                                    <label className="block font-bold text-gray-700 mb-1">Detailed Message / Circular Content</label>
                                    <textarea
                                        rows="4"
                                        required
                                        placeholder="Type official communication, interview instructions, or student shortlists..."
                                        value={commForm.message}
                                        onChange={(e) => setCommForm({ ...commForm, message: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    ></textarea>
                                </div>

                                <div className="pt-2 flex justify-end space-x-2">
                                    <button
                                        type="button"
                                        onClick={resetNoticeModal}
                                        className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-blue-900 hover:bg-blue-950 text-white rounded-lg font-bold shadow-sm cursor-pointer"
                                    >
                                        {editingCircularId
                                            ? 'Update Circular'
                                            : activeTab !== 'broadcasts' &&
                                              (noticeTargetMode === 'filtered' ||
                                                  noticeStatusFilter !== 'all' ||
                                                  noticeDomainFilter !== 'all' ||
                                                  noticeLocationFilter !== 'all' ||
                                                  Boolean(noticeSearch.trim()))
                                            ? `Dispatch to ${selectedNoticeRecruiters.length > 0 ? selectedNoticeRecruiters.length : filteredNoticeRecipients.length} Recruiter(s)`
                                            : 'Dispatch Circular'}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ============================================================ */}
            {/* MODAL 2B: IN-SCREEN DELETE CIRCULAR CONFIRMATION */}
            {/* ============================================================ */}
            <AnimatePresence>
                {deleteCircularTarget && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
                        onClick={() => !deletingCircular && setDeleteCircularTarget(null)}
                    >
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 12 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 12 }}
                            transition={{ duration: 0.18 }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 space-y-4"
                        >
                            <div className="flex items-start gap-3">
                                <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                                    <Trash2 className="w-5 h-5" />
                                </div>
                                <div className="min-w-0">
                                    <h3 className="text-base font-bold text-gray-900">Delete Circular?</h3>
                                    <p className="text-xs text-gray-500 mt-0.5">
                                        This notice will be permanently deleted for all recipients.
                                    </p>
                                </div>
                            </div>

                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                                <p className="font-bold text-gray-900 line-clamp-2">{deleteCircularTarget.title}</p>
                            </div>

                            <div className="flex items-center justify-end gap-2.5 pt-1">
                                <button
                                    type="button"
                                    disabled={deletingCircular}
                                    onClick={() => setDeleteCircularTarget(null)}
                                    className="px-4 py-2 rounded-xl border border-gray-300 text-gray-700 text-xs font-semibold hover:bg-gray-50 transition-colors cursor-pointer disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    disabled={deletingCircular}
                                    onClick={confirmDeleteCircular}
                                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>{deletingCircular ? 'Deleting...' : 'Delete Circular'}</span>
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ============================================================ */}
            {/* MODAL 3: INITIATE TRAINING BOOTCAMP */}
            {/* ============================================================ */}
            <AnimatePresence>
                {showBootcampModal && (
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
                    >
                        <motion.div 
                            initial={{ opacity: 0, scale: 0.95, y: 15 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 15 }}
                            transition={{ duration: 0.2 }}
                            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4"
                        >
                            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                                <h3 className="font-bold text-gray-900 text-base flex items-center space-x-2">
                                    <BookOpen className="w-5 h-5 text-blue-600" />
                                    <span>Initiate Pre-Placement Training Bootcamp</span>
                                </h3>
                                <button onClick={() => setShowBootcampModal(false)} className="text-gray-400 hover:text-gray-600 cursor-pointer">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <form onSubmit={handleCreateBootcampSubmit} className="space-y-3.5 text-xs">
                                <div>
                                    <label className="block font-bold text-gray-700 mb-1">Bootcamp Workshop Title</label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="e.g. Advanced Distributed Systems & Cloud Microservices"
                                        value={bootcampForm.title}
                                        onChange={(e) => setBootcampForm({ ...bootcampForm, title: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block font-bold text-gray-700 mb-1">Target Batch</label>
                                        <select
                                            value={bootcampForm.targetBatch}
                                            onChange={(e) => setBootcampForm({ ...bootcampForm, targetBatch: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        >
                                            <option value="All Batches">All Engineering Batches</option>
                                            <option value="Final Year Placement Candidates">Final Year Students</option>
                                            <option value="Pre-Final Year Students">Pre-Final Year Students</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block font-bold text-gray-700 mb-1">Trainer / Instructor</label>
                                        <input
                                            type="text"
                                            required
                                            placeholder="e.g. Senior Solution Architect"
                                            value={bootcampForm.trainer}
                                            onChange={(e) => setBootcampForm({ ...bootcampForm, trainer: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block font-bold text-gray-700 mb-1">Start Date</label>
                                        <input
                                            type="date"
                                            required
                                            value={bootcampForm.startDate}
                                            onChange={(e) => setBootcampForm({ ...bootcampForm, startDate: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block font-bold text-gray-700 mb-1">End Date</label>
                                        <input
                                            type="date"
                                            required
                                            value={bootcampForm.endDate}
                                            onChange={(e) => setBootcampForm({ ...bootcampForm, endDate: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block font-bold text-gray-700 mb-1">Topics & Drills Focus</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. System Design, Docker, Kubernetes, AWS SQS"
                                        value={bootcampForm.topicFocus}
                                        onChange={(e) => setBootcampForm({ ...bootcampForm, topicFocus: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>

                                <div className="pt-2 flex justify-end space-x-2">
                                    <button
                                        type="button"
                                        onClick={() => setShowBootcampModal(false)}
                                        className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-sm cursor-pointer"
                                    >
                                        Launch Bootcamp
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
            {/* MODAL 6: SUBMIT SUPPORT TICKET */}
            <AnimatePresence>
                {showSupportModal && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
                        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
                            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                                <h3 className="font-bold text-gray-900 text-base flex items-center space-x-2">
                                    <HelpCircle className="w-5 h-5 text-blue-600" />
                                    <span>Log TPO Support Ticket</span>
                                </h3>
                                <button onClick={() => setShowSupportModal(false)} className="text-gray-400 hover:text-gray-600 cursor-pointer"><X className="w-5 h-5" /></button>
                            </div>
                            <form onSubmit={handleCreateSupportTicket} className="space-y-3 text-xs">
                                <div>
                                    <label className="font-semibold text-gray-700 block mb-1">Subject / Issue Title</label>
                                    <input required type="text" placeholder="e.g. Audit format query or recruiter accreditation" value={supportForm.subject} onChange={(e) => setSupportForm({ ...supportForm, subject: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="font-semibold text-gray-700 block mb-1">Issue Category</label>
                                        <select value={supportForm.category} onChange={(e) => setSupportForm({ ...supportForm, category: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg">
                                            <option value="Compliance & Audit">Compliance & Audit</option>
                                            <option value="Recruiter Management">Recruiter Management</option>
                                            <option value="Student Eligibility">Student Eligibility</option>
                                            <option value="Technical Bug">Technical Bug</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="font-semibold text-gray-700 block mb-1">Urgency Level</label>
                                        <select value={supportForm.priority} onChange={(e) => setSupportForm({ ...supportForm, priority: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg">
                                            <option value="Low">Low</option>
                                            <option value="Medium">Medium</option>
                                            <option value="High">High (Impacting Drive)</option>
                                        </select>
                                    </div>
                                </div>
                                <div>
                                    <label className="font-semibold text-gray-700 block mb-1">Detailed Description</label>
                                    <textarea required rows={4} placeholder="Describe the operational challenge or inquiry..." value={supportForm.description} onChange={(e) => setSupportForm({ ...supportForm, description: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                                </div>
                                <div className="pt-2 flex justify-end space-x-2">
                                    <button type="button" onClick={() => setShowSupportModal(false)} className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 cursor-pointer">Cancel</button>
                                    <button type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-sm cursor-pointer">Submit Ticket</button>
                                </div>
                            </form>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* MODAL 7: FILE IGRS GRIEVANCE */}
            <AnimatePresence>
                {showGrievanceModal && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
                        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
                            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                                <h3 className="font-bold text-gray-900 text-base flex items-center space-x-2">
                                    <Scale className="w-5 h-5 text-rose-600" />
                                    <span>Register Formal IGRS Grievance</span>
                                </h3>
                                <button onClick={() => setShowGrievanceModal(false)} className="text-gray-400 hover:text-gray-600 cursor-pointer"><X className="w-5 h-5" /></button>
                            </div>
                            <form onSubmit={handleCreateGrievance} className="space-y-3 text-xs">
                                <div>
                                    <label className="font-semibold text-gray-700 block mb-1">Complainant Full Name & Identifier</label>
                                    <input required type="text" placeholder="e.g. Rahul Sharma (CS2023014)" value={grievanceForm.complainantName} onChange={(e) => setGrievanceForm({ ...grievanceForm, complainantName: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500" />
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="font-semibold text-gray-700 block mb-1">Complainant Affiliation</label>
                                        <select value={grievanceForm.complainantRole} onChange={(e) => setGrievanceForm({ ...grievanceForm, complainantRole: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg">
                                            <option value="Student">Student Candidate</option>
                                            <option value="Department Faculty">Department Faculty</option>
                                            <option value="Recruiter Partner">Recruiter Partner</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="font-semibold text-gray-700 block mb-1">Dispute Category</label>
                                        <select value={grievanceForm.category} onChange={(e) => setGrievanceForm({ ...grievanceForm, category: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg">
                                            <option value="Offer Terms Alteration">Offer Terms Alteration</option>
                                            <option value="CGPA Calculation Dispute">CGPA Calculation Dispute</option>
                                            <option value="Drive Attendance Discrepancy">Drive Attendance Discrepancy</option>
                                            <option value="Delayed Joining / Onboarding">Delayed Joining / Onboarding</option>
                                            <option value="Student Compliance & Conduct">Student Compliance & Conduct</option>
                                        </select>
                                    </div>
                                </div>
                                <div>
                                    <label className="font-semibold text-gray-700 block mb-1">Subject of Grievance</label>
                                    <input required type="text" placeholder="Brief summary of dispute..." value={grievanceForm.subject} onChange={(e) => setGrievanceForm({ ...grievanceForm, subject: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500" />
                                </div>
                                <div>
                                    <label className="font-semibold text-gray-700 block mb-1">Facts & Context</label>
                                    <textarea required rows={3} placeholder="Provide verified chronology of the incident..." value={grievanceForm.description} onChange={(e) => setGrievanceForm({ ...grievanceForm, description: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500" />
                                </div>
                                <div className="pt-2 flex justify-end space-x-2">
                                    <button type="button" onClick={() => setShowGrievanceModal(false)} className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 cursor-pointer">Cancel</button>
                                    <button type="submit" className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold shadow-sm cursor-pointer">File Docket</button>
                                </div>
                            </form>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* MODAL 8: COMPANY PROFILE DETAILS */}
            <AnimatePresence>
                {selectedCompanyProfile && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setSelectedCompanyProfile(null)}
                        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
                    >
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 15 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 15 }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-5"
                        >
                            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                                <div className="flex items-center space-x-2.5">
                                    <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
                                        <Building2 className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-gray-900 text-base">{selectedCompanyProfile.companyName}</h3>
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
                                            Status: {selectedCompanyProfile.verificationStatus || 'pending'}
                                        </span>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setSelectedCompanyProfile(null)}
                                    className="p-1 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100 cursor-pointer"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Company Registration Number / CIN</div>
                                    <div className="font-mono font-bold text-gray-900 mt-1">{selectedCompanyProfile.registrationInfo || 'Not Provided'}</div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Recruiter Name</div>
                                    <div className="font-bold text-gray-900 mt-1 flex items-center space-x-1.5">
                                        <Users className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                                        <span>{selectedCompanyProfile.recruiterName || 'N/A'}</span>
                                    </div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Company Size</div>
                                    <div className="font-bold text-gray-900 mt-1">{selectedCompanyProfile.companySize || 'Not Specified'}</div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Location</div>
                                    <div className="font-bold text-gray-900 mt-1 flex items-center space-x-1.5">
                                        <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                                        <span>{selectedCompanyProfile.location || 'Not Specified'}</span>
                                    </div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Recruiter Email</div>
                                    <div className="font-semibold text-gray-900 mt-1 flex items-center space-x-1.5 break-all">
                                        <Mail className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                        <span>{selectedCompanyProfile.corporateEmail || 'Not Provided'}</span>
                                    </div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Contact Number</div>
                                    <div className="font-bold text-gray-900 mt-1 flex items-center space-x-1.5">
                                        <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                        <span>{selectedCompanyProfile.phone || 'Not Provided'}</span>
                                    </div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Company Link</div>
                                    <div className="mt-1 flex items-center space-x-1.5">
                                        <Globe className="w-3.5 h-3.5 text-cyan-600 shrink-0" />
                                        {selectedCompanyProfile.website ? (
                                            <a
                                                href={selectedCompanyProfile.website.startsWith('http') ? selectedCompanyProfile.website : `https://${selectedCompanyProfile.website}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="font-semibold text-blue-600 hover:underline inline-flex items-center space-x-1 break-all"
                                            >
                                                <span>{selectedCompanyProfile.website}</span>
                                                <ExternalLink className="w-3 h-3 shrink-0" />
                                            </a>
                                        ) : (
                                            <span className="text-gray-500 font-medium">Not Provided</span>
                                        )}
                                    </div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Hiring Domain</div>
                                    <div className="font-bold text-gray-900 mt-1 flex items-center space-x-1.5">
                                        <Briefcase className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                        <span>{selectedCompanyProfile.industryType || 'Not Specified'}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-3">
                                <div className="flex items-center space-x-2">
                                    <span className="text-xs font-semibold text-gray-600">Action:</span>
                                    <select
                                        value={['approved', 'rejected', 'blacklisted', 'blocked'].includes(selectedCompanyProfile.verificationStatus) ? selectedCompanyProfile.verificationStatus : ''}
                                        onChange={(e) => handleVerifyCompany(selectedCompanyProfile.id, e.target.value)}
                                        className="py-1.5 px-3 bg-white border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                                    >
                                        <option value="" disabled>Select Action</option>
                                        <option value="approved">Approve</option>
                                        <option value="rejected">Reject</option>
                                        <option value="blacklisted">Blacklist</option>
                                        <option value="blocked">Block</option>
                                    </select>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setSelectedCompanyProfile(null)}
                                    className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl text-xs font-bold cursor-pointer"
                                >
                                    Close
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* MODAL 9: OPPORTUNITY PROFILE DETAILS */}
            <AnimatePresence>
                {selectedOpportunityProfile && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setSelectedOpportunityProfile(null)}
                        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
                    >
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 15 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 15 }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-5"
                        >
                            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                                <div className="flex items-center space-x-2.5">
                                    <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                                        <Briefcase className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-gray-900 text-base">{selectedOpportunityProfile.title}</h3>
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">
                                            Status: {selectedOpportunityProfile.moderationStatus || 'pending'}
                                        </span>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setSelectedOpportunityProfile(null)}
                                    className="p-1 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100 cursor-pointer"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Company / Organization</div>
                                    <div className="font-bold text-gray-900 mt-1 flex items-center space-x-1.5">
                                        <Building2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                        <span>{selectedOpportunityProfile.companyName || selectedOpportunityProfile.company?.companyName || 'Corporate Partner'}</span>
                                    </div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Type & Work Mode</div>
                                    <div className="font-bold text-gray-900 mt-1">
                                        {selectedOpportunityProfile.type || 'N/A'} • {selectedOpportunityProfile.workMode || 'On-site'}
                                    </div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">CTC / Stipend</div>
                                    <div className="font-bold text-emerald-700 mt-1">{selectedOpportunityProfile.stipendOrSalary || 'Not Disclosed'}</div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Location & Duration</div>
                                    <div className="font-bold text-gray-900 mt-1 flex items-center space-x-1.5">
                                        <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                                        <span>{selectedOpportunityProfile.location || 'Not Specified'}{selectedOpportunityProfile.duration && selectedOpportunityProfile.duration !== 'Not Specified' ? ` (${selectedOpportunityProfile.duration})` : ''}</span>
                                    </div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Min CGPA & Grad Year</div>
                                    <div className="font-bold text-gray-900 mt-1 flex items-center space-x-1.5">
                                        <GraduationCap className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                                        <span>
                                            CGPA: {selectedOpportunityProfile.minCgpa ?? selectedOpportunityProfile.eligibilityCriteria?.minCgpa ?? 'N/A'}
                                            {(selectedOpportunityProfile.gradYear?.length > 0) ? ` • Batch: ${selectedOpportunityProfile.gradYear.join(', ')}` : ''}
                                        </span>
                                    </div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Eligible Branches</div>
                                    <div className="font-bold text-gray-900 mt-1">
                                        {((selectedOpportunityProfile.branches && selectedOpportunityProfile.branches.length > 0
                                            ? selectedOpportunityProfile.branches
                                            : selectedOpportunityProfile.eligibilityCriteria?.branches) || []).join(', ') || 'All Branches'}
                                    </div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Hiring Domain</div>
                                    <div className="font-bold text-gray-900 mt-1">{selectedOpportunityProfile.industryDomain || 'Not Specified'}</div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Contact Email & Link</div>
                                    <div className="mt-1 space-y-1">
                                        <div className="font-semibold text-gray-900 flex items-center space-x-1.5 break-all">
                                            <Mail className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                            <span>{selectedOpportunityProfile.contactEmail || 'Not Provided'}</span>
                                        </div>
                                        {selectedOpportunityProfile.companyWebsite && (
                                            <a
                                                href={selectedOpportunityProfile.companyWebsite.startsWith('http') ? selectedOpportunityProfile.companyWebsite : `https://${selectedOpportunityProfile.companyWebsite}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="font-semibold text-blue-600 hover:underline inline-flex items-center space-x-1 break-all"
                                            >
                                                <Globe className="w-3 h-3 shrink-0" />
                                                <span>{selectedOpportunityProfile.companyWebsite}</span>
                                                <ExternalLink className="w-3 h-3 shrink-0" />
                                            </a>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {selectedOpportunityProfile.requiredSkills && selectedOpportunityProfile.requiredSkills.length > 0 && (
                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 text-xs">
                                    <div className="text-[10px] font-bold uppercase text-gray-400 mb-1.5">Required Skills</div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {selectedOpportunityProfile.requiredSkills.map((sk, sIdx) => (
                                            <span key={sIdx} className="px-2 py-0.5 bg-white border border-gray-200 rounded-md text-[11px] font-medium text-gray-700">
                                                {sk}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {selectedOpportunityProfile.description && (
                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 text-xs">
                                    <div className="text-[10px] font-bold uppercase text-gray-400 mb-1">Role Description</div>
                                    <p className="text-gray-700 leading-relaxed whitespace-pre-line">{selectedOpportunityProfile.description}</p>
                                </div>
                            )}

                            <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-3">
                                <div className="flex items-center space-x-2">
                                    <span className="text-xs font-semibold text-gray-600">Action:</span>
                                    <select
                                        value={['approved', 'rejected', 'revoked', 'blacklisted', 'blocked'].includes(selectedOpportunityProfile.moderationStatus) ? selectedOpportunityProfile.moderationStatus : ''}
                                        onChange={(e) => handleModerateOpportunity(selectedOpportunityProfile.id || selectedOpportunityProfile._id, e.target.value)}
                                        className="py-1.5 px-3 bg-white border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                                    >
                                        <option value="" disabled>Select Action</option>
                                        <option value="approved">Approve</option>
                                        <option value="rejected">Reject</option>
                                        <option value="revoked">Revoke</option>
                                        <option value="blacklisted">Blacklist</option>
                                        <option value="blocked">Block</option>
                                    </select>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setSelectedOpportunityProfile(null)}
                                    className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl text-xs font-bold cursor-pointer"
                                >
                                    Close
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* MODAL 10: STUDENT PROFILE DETAILS */}
            <AnimatePresence>
                {selectedStudentProfile && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setSelectedStudentProfile(null)}
                        className="fixed inset-0 z-[65] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
                    >
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 15 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 15 }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-5"
                        >
                            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                                <div className="flex items-center space-x-2.5">
                                    <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
                                        <GraduationCap className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-gray-900 text-base">{selectedStudentProfile.name}</h3>
                                        <span className="text-[11px] font-semibold text-gray-500">
                                            {selectedStudentProfile.rollNo} • {(selectedStudentProfile.eligibilityStatus === 'hold' ? 'On Hold' : selectedStudentProfile.eligibilityStatus === 'blacklisted' ? 'Blacklisted' : selectedStudentProfile.eligibilityStatus === 'blocked' ? 'Blocked' : selectedStudentProfile.eligibilityStatus === 'inactive' ? 'Inactive' : selectedStudentProfile.eligible ? 'Eligible' : 'Disqualified')}
                                        </span>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setSelectedStudentProfile(null)}
                                    className="p-1 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100 cursor-pointer"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Student Email</div>
                                    <div className="font-semibold text-gray-900 mt-1 flex items-center space-x-1.5 break-all">
                                        <Mail className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                        <span>{selectedStudentProfile.email || 'Not Provided'}</span>
                                    </div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Contact Number</div>
                                    <div className="font-bold text-gray-900 mt-1 flex items-center space-x-1.5">
                                        <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                        <span>{selectedStudentProfile.phone || 'Not Provided'}</span>
                                    </div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Department / Branch</div>
                                    <div className="font-bold text-gray-900 mt-1">{selectedStudentProfile.branch || 'Not Specified'}</div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">College / Institution</div>
                                    <div className="font-bold text-gray-900 mt-1 flex items-center space-x-1.5">
                                        <Building2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                                        <span>{selectedStudentProfile.college || 'Not Specified'}</span>
                                    </div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">10th Percentage</div>
                                    <div className="font-bold text-gray-900 mt-1">
                                        {selectedStudentProfile.tenthPercent !== null && selectedStudentProfile.tenthPercent !== undefined
                                            ? `${selectedStudentProfile.tenthPercent}%`
                                            : 'Not Provided'}
                                    </div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">12th Percentage</div>
                                    <div className="font-bold text-gray-900 mt-1">
                                        {selectedStudentProfile.twelfthPercent !== null && selectedStudentProfile.twelfthPercent !== undefined
                                            ? `${selectedStudentProfile.twelfthPercent}%`
                                            : 'Not Provided'}
                                    </div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">CGPA</div>
                                    <div className="font-bold text-gray-900 mt-1">
                                        {selectedStudentProfile.cgpa}
                                        {selectedStudentProfile.graduationPercent ? ` (${selectedStudentProfile.graduationPercent}%)` : ''}
                                    </div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Backlogs</div>
                                    <div className="font-bold text-gray-900 mt-1">{selectedStudentProfile.backlogs}</div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Semester</div>
                                    <div className="font-bold text-gray-900 mt-1">{selectedStudentProfile.semester || 'N/A'}</div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Graduating Year</div>
                                    <div className="font-bold text-gray-900 mt-1">{selectedStudentProfile.graduationYear || 'N/A'}</div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Placement Status</div>
                                    <div className="font-bold text-gray-900 mt-1 flex items-center space-x-1.5">
                                        <Award className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                        <span>
                                            {selectedStudentProfile.placementStatus}
                                            {selectedStudentProfile.company && selectedStudentProfile.company !== 'None'
                                                ? ` • ${selectedStudentProfile.company} (${selectedStudentProfile.package})`
                                                : ''}
                                        </span>
                                    </div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Applications & Activity</div>
                                    <div className="font-bold text-gray-900 mt-1">
                                        {selectedStudentProfile.applicationsCount ?? 0} Applications • {selectedStudentProfile.projectsCount ?? 0} Projects • {selectedStudentProfile.certificationsCount ?? 0} Certs
                                    </div>
                                </div>
                            </div>

                            {selectedStudentProfile.skills && selectedStudentProfile.skills.length > 0 && (
                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 text-xs">
                                    <div className="text-[10px] font-bold uppercase text-gray-400 mb-1.5">Skills</div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {selectedStudentProfile.skills.map((sk, sIdx) => (
                                            <span key={sIdx} className="px-2 py-0.5 bg-white border border-gray-200 rounded-md text-[11px] font-medium text-gray-700">
                                                {sk.name}{sk.level ? ` (${sk.level})` : ''}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {(selectedStudentProfile.githubUrl || selectedStudentProfile.linkedinUrl || selectedStudentProfile.portfolioUrl) && (
                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 text-xs">
                                    <div className="text-[10px] font-bold uppercase text-gray-400 mb-1.5">Profile Links</div>
                                    <div className="flex flex-wrap gap-3">
                                        {selectedStudentProfile.githubUrl && (
                                            <a
                                                href={selectedStudentProfile.githubUrl.startsWith('http') ? selectedStudentProfile.githubUrl : `https://${selectedStudentProfile.githubUrl}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="font-semibold text-blue-600 hover:underline inline-flex items-center space-x-1"
                                            >
                                                <Globe className="w-3 h-3" />
                                                <span>GitHub</span>
                                                <ExternalLink className="w-3 h-3" />
                                            </a>
                                        )}
                                        {selectedStudentProfile.linkedinUrl && (
                                            <a
                                                href={selectedStudentProfile.linkedinUrl.startsWith('http') ? selectedStudentProfile.linkedinUrl : `https://${selectedStudentProfile.linkedinUrl}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="font-semibold text-blue-600 hover:underline inline-flex items-center space-x-1"
                                            >
                                                <Globe className="w-3 h-3" />
                                                <span>LinkedIn</span>
                                                <ExternalLink className="w-3 h-3" />
                                            </a>
                                        )}
                                        {selectedStudentProfile.portfolioUrl && (
                                            <a
                                                href={selectedStudentProfile.portfolioUrl.startsWith('http') ? selectedStudentProfile.portfolioUrl : `https://${selectedStudentProfile.portfolioUrl}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="font-semibold text-blue-600 hover:underline inline-flex items-center space-x-1"
                                            >
                                                <Globe className="w-3 h-3" />
                                                <span>Portfolio</span>
                                                <ExternalLink className="w-3 h-3" />
                                            </a>
                                        )}
                                    </div>
                                </div>
                            )}

                            <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-3">
                                <div className="flex items-center space-x-2">
                                    <span className="text-xs font-semibold text-gray-600">Action:</span>
                                    <select
                                        value={selectedStudentProfile.eligibilityStatus || (selectedStudentProfile.isActive === false ? 'inactive' : selectedStudentProfile.eligible ? 'approved' : 'disqualified')}
                                        onChange={(e) => handleToggleStudentEligibility(selectedStudentProfile.id, e.target.value)}
                                        className="py-1.5 px-3 bg-white border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                                    >
                                        <option value="approved">Approve (Active)</option>
                                        <option value="disqualified">Disqualify</option>
                                        <option value="hold">Put on Hold</option>
                                        <option value="blacklisted">Blacklist</option>
                                        <option value="blocked">Block</option>
                                        <option value="inactive">Mark Inactive</option>
                                    </select>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setSelectedStudentProfile(null)}
                                    className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl text-xs font-bold cursor-pointer"
                                >
                                    Close
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* MODAL 11: COMPLETE DRIVE DETAILS */}
            <AnimatePresence>
                {selectedDriveDetails && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setSelectedDriveDetails(null)}
                        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
                    >
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 15 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 15 }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-5"
                        >
                            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                                <div className="flex items-center space-x-2.5">
                                    <div className="p-2 rounded-xl bg-blue-50 text-blue-900">
                                        <Calendar className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-gray-900 text-base">{selectedDriveDetails.company} — {selectedDriveDetails.role}</h3>
                                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                                                {selectedDriveDetails.format}
                                            </span>
                                            {selectedDriveDetails.employmentType && (
                                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                                                    {selectedDriveDetails.employmentType}
                                                </span>
                                            )}
                                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">
                                                Round: {selectedDriveDetails.currentRound || 'Registration'}
                                            </span>
                                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-gray-100 text-gray-700">
                                                Status: {selectedDriveDetails.status}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setSelectedDriveDetails(null)}
                                    className="p-1 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100 cursor-pointer"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">CTC / Package</div>
                                    <div className="font-bold text-emerald-700 mt-1">{selectedDriveDetails.ctc || selectedDriveDetails.package || 'Not Disclosed'}</div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Stipend</div>
                                    <div className="font-bold text-blue-700 mt-1">{selectedDriveDetails.stipend || 'Not Applicable'}</div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Drive Date</div>
                                    <div className="font-bold text-gray-900 mt-1">{selectedDriveDetails.date || 'TBD'}</div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Registration Deadline</div>
                                    <div className="font-bold text-gray-900 mt-1">{selectedDriveDetails.registrationDeadline || 'Not Specified'}</div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Venue / Drive Location</div>
                                    <div className="font-bold text-gray-900 mt-1">{selectedDriveDetails.venue || 'Campus Venue'}</div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Company Location</div>
                                    <div className="font-bold text-gray-900 mt-1">{selectedDriveDetails.companyLocation || 'Not Specified'}</div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">10th & 12th Percentage</div>
                                    <div className="font-bold text-gray-900 mt-1">
                                        10th: {selectedDriveDetails.eligibility?.tenthPercent ? `${selectedDriveDetails.eligibility.tenthPercent}%` : 'Any'} • 12th: {selectedDriveDetails.eligibility?.twelfthPercent ? `${selectedDriveDetails.eligibility.twelfthPercent}%` : 'Any'}
                                    </div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Graduation & Backlogs</div>
                                    <div className="font-bold text-gray-900 mt-1">
                                        {selectedDriveDetails.eligibility?.graduationScore
                                            ? `${selectedDriveDetails.eligibility.graduationMetric || 'CGPA'}: ${selectedDriveDetails.eligibility.graduationScore}`
                                            : 'Any'} • Backlogs:{' '}
                                        {selectedDriveDetails.eligibility?.maxBacklogs === 'Any'
                                            ? 'Any Allowed'
                                            : selectedDriveDetails.eligibility?.maxBacklogs === '0'
                                            ? '0 (None)'
                                            : `Up to ${selectedDriveDetails.eligibility?.maxBacklogs || 0}`}
                                    </div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Bond Details</div>
                                    <div className="font-bold text-gray-900 mt-1">{selectedDriveDetails.bondDetails || 'No Bond'}</div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Assigned TPO Contact</div>
                                    <div className="font-bold text-gray-900 mt-1">
                                        {[selectedDriveDetails.assignedTpoName, selectedDriveDetails.assignedTpoContact].filter(Boolean).join(' — ') || 'Not Assigned'}
                                    </div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Company Link</div>
                                    <div className="mt-1">
                                        {selectedDriveDetails.externalLink ? (
                                            <a
                                                href={selectedDriveDetails.externalLink.startsWith('http') ? selectedDriveDetails.externalLink : `https://${selectedDriveDetails.externalLink}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="font-semibold text-blue-600 hover:underline inline-flex items-center space-x-1 break-all"
                                            >
                                                <span>{selectedDriveDetails.externalLink}</span>
                                                <ExternalLink className="w-3 h-3 shrink-0" />
                                            </a>
                                        ) : (
                                            <span className="text-gray-500 font-medium">Not Provided</span>
                                        )}
                                    </div>
                                </div>

                                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Visibility & Registrations</div>
                                    <div className="font-bold text-gray-900 mt-1 space-y-0.5">
                                        <div>
                                            <button
                                                type="button"
                                                onClick={() => handleOpenDriveEligibleStudents(selectedDriveDetails)}
                                                className="text-blue-700 hover:underline font-bold cursor-pointer"
                                            >
                                                {selectedDriveDetails.visibilityMode === 'filtered'
                                                    ? `${selectedDriveDetails.visibleStudentsCount} Filtered Student(s)`
                                                    : 'All Students'}
                                            </button>
                                            {' • '}
                                            <button
                                                type="button"
                                                onClick={() => handleOpenDriveShortlistModal(selectedDriveDetails, 'registered')}
                                                className="text-emerald-700 hover:underline font-bold cursor-pointer"
                                            >
                                                {selectedDriveDetails.registeredStudents} Registered ({selectedDriveDetails.shortlistedCount || 0} Shortlisted)
                                            </button>
                                        </div>
                                        {selectedDriveDetails.latestRegistration && (
                                            <div className="text-[11px] font-normal text-gray-500">
                                                Latest Reg: {selectedDriveDetails.latestRegistration.date} ({selectedDriveDetails.latestRegistration.day}) • {selectedDriveDetails.latestRegistration.time}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {selectedDriveDetails.nextProcess && (selectedDriveDetails.nextProcess.roundName || selectedDriveDetails.nextProcess.scheduledDate) && (
                                <div className="p-3.5 bg-indigo-50/70 rounded-xl border border-indigo-200 text-xs space-y-1">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="text-[10px] font-bold uppercase text-indigo-600">Scheduled Next Process</span>
                                        <span className="px-2 py-0.5 rounded bg-white text-indigo-800 border border-indigo-200 text-[11px] font-bold">
                                            {selectedDriveDetails.nextProcess.roundName}
                                        </span>
                                    </div>
                                    <div className="text-indigo-900 font-semibold flex flex-wrap gap-x-4 gap-y-1">
                                        <span>Date: {selectedDriveDetails.nextProcess.scheduledDate} {selectedDriveDetails.nextProcess.scheduledDay ? `(${selectedDriveDetails.nextProcess.scheduledDay})` : ''}</span>
                                        {(selectedDriveDetails.nextProcess.scheduledTimeDisplay || selectedDriveDetails.nextProcess.scheduledTime) && (
                                            <span>Time: {selectedDriveDetails.nextProcess.scheduledTimeDisplay || format12HourTime(selectedDriveDetails.nextProcess.scheduledTime)}</span>
                                        )}
                                        {selectedDriveDetails.nextProcess.venue && (
                                            <span>Venue: {selectedDriveDetails.nextProcess.venue}</span>
                                        )}
                                    </div>
                                    {selectedDriveDetails.nextProcess.instructions && (
                                        <p className="text-[11px] text-indigo-700">{selectedDriveDetails.nextProcess.instructions}</p>
                                    )}
                                </div>
                            )}

                            <div className="p-3.5 bg-gray-50 rounded-xl border border-gray-100 text-xs space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="text-[10px] font-bold uppercase text-gray-400">Job Description & Attachment</div>
                                    {selectedDriveDetails.jdFileName && (
                                        <button
                                            type="button"
                                            onClick={() => openJdFile(selectedDriveDetails)}
                                            className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold inline-flex items-center space-x-1.5 cursor-pointer"
                                        >
                                            <FileText className="w-3.5 h-3.5" />
                                            <span>Open {selectedDriveDetails.jdFileName}</span>
                                        </button>
                                    )}
                                </div>
                                <p className="text-gray-700 leading-relaxed whitespace-pre-line">
                                    {selectedDriveDetails.description || 'No job description provided.'}
                                </p>
                            </div>

                            <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center space-x-2">
                                    <span className="text-xs font-semibold text-gray-600">Status:</span>
                                    {renderDriveStatusSelectControl(selectedDriveDetails, false)}
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => handleOpenDriveShortlistModal(selectedDriveDetails, 'registered')}
                                        className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold inline-flex items-center space-x-1.5 cursor-pointer"
                                    >
                                        <CheckCheck className="w-3.5 h-3.5" />
                                        <span>Shortlist ({selectedDriveDetails.shortlistedCount || 0})</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleOpenNextProcessModal(selectedDriveDetails)}
                                        className="px-3 py-2 bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 rounded-xl text-xs font-bold inline-flex items-center space-x-1.5 cursor-pointer"
                                    >
                                        <Calendar className="w-3.5 h-3.5" />
                                        <span>Next Process</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleOpenEditDriveModal(selectedDriveDetails)}
                                        className="px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-xs font-bold inline-flex items-center space-x-1.5 cursor-pointer"
                                    >
                                        <Pencil className="w-3.5 h-3.5" />
                                        <span>Edit Drive</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedDriveDetails(null)}
                                        className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl text-xs font-bold cursor-pointer"
                                    >
                                        Close
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* MODAL 12: JD PDF & ATTACHMENT VIEWER */}
            <AnimatePresence>
                {jdPreviewModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={closeJdPreviewModal}
                        className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
                    >
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 15 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 15 }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] overflow-y-auto p-6 shadow-2xl space-y-4"
                        >
                            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                                <div className="flex items-center space-x-2.5">
                                    <div className="p-2 rounded-xl bg-indigo-50 text-indigo-700">
                                        <FileText className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-gray-900 text-base">{jdPreviewModal.fileName}</h3>
                                        <p className="text-xs text-gray-500">
                                            {jdPreviewModal.company} — {jdPreviewModal.role}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={closeJdPreviewModal}
                                    className="p-1 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100 cursor-pointer"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            {jdPreviewModal.hasAttachment ? (
                                (jdPreviewModal.fileType?.includes('pdf') || jdPreviewModal.fileName?.toLowerCase().endsWith('.pdf')) ? (
                                    <iframe
                                        src={jdPreviewModal.blobUrl}
                                        title={jdPreviewModal.fileName}
                                        className="w-full h-[65vh] rounded-xl border border-gray-200 bg-gray-100"
                                    />
                                ) : (
                                    <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 text-xs space-y-2 max-h-[55vh] overflow-y-auto">
                                        <div className="font-bold text-gray-700">Job Description Preview:</div>
                                        <p className="text-gray-700 whitespace-pre-line leading-relaxed">
                                            {jdPreviewModal.textContent || 'Use the Download or Open in New Tab button below to view this document.'}
                                        </p>
                                    </div>
                                )
                            ) : (
                                <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs space-y-3">
                                    <div className="font-bold text-amber-900">
                                        PDF file data was not saved for this earlier drive ({jdPreviewModal.fileName}).
                                    </div>
                                    <p className="text-amber-800">
                                        Attach the PDF now to preview it immediately and save it to this drive:
                                    </p>
                                    <label className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-blue-900 hover:bg-blue-950 text-white rounded-lg font-semibold cursor-pointer">
                                        <FileText className="w-3.5 h-3.5" />
                                        <span>Attach & Open JD PDF</span>
                                        <input
                                            type="file"
                                            accept=".pdf,.txt,.md,.doc,.docx"
                                            onChange={(e) => handleAttachJdToExistingDrive(jdPreviewModal.driveId, e)}
                                            className="hidden"
                                        />
                                    </label>
                                    {jdPreviewModal.textContent && (
                                        <div className="p-3 bg-white rounded-lg border border-amber-100 text-gray-700 whitespace-pre-line">
                                            {jdPreviewModal.textContent}
                                        </div>
                                    )}
                                </div>
                            )}

                            <div className="pt-2 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                    {jdPreviewModal.hasAttachment && (
                                        <>
                                            <a
                                                href={jdPreviewModal.blobUrl}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="px-3.5 py-2 bg-blue-900 hover:bg-blue-950 text-white rounded-xl text-xs font-bold inline-flex items-center space-x-1.5"
                                            >
                                                <ExternalLink className="w-3.5 h-3.5" />
                                                <span>Open in New Tab</span>
                                            </a>
                                            <a
                                                href={jdPreviewModal.blobUrl}
                                                download={jdPreviewModal.fileName}
                                                className="px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold inline-flex items-center space-x-1.5"
                                            >
                                                <Download className="w-3.5 h-3.5" />
                                                <span>Download</span>
                                            </a>
                                        </>
                                    )}
                                </div>
                                <button
                                    type="button"
                                    onClick={closeJdPreviewModal}
                                    className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl text-xs font-bold cursor-pointer"
                                >
                                    Close
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* MODAL 13: CONFIRM REMOVE DRIVE */}
            <AnimatePresence>
                {confirmRemoveDrive && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setConfirmRemoveDrive(null)}
                        className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
                    >
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 12 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 12 }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
                        >
                            <div className="flex items-center space-x-3">
                                <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600 shrink-0">
                                    <AlertTriangle className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-gray-900 text-base">Remove Complete Drive?</h3>
                                    <p className="text-xs text-gray-500 mt-0.5">
                                        This action permanently deletes the drive from Drive Management.
                                    </p>
                                </div>
                            </div>

                            <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 text-xs space-y-1">
                                <div className="font-bold text-gray-900">{confirmRemoveDrive.company}</div>
                                {confirmRemoveDrive.role && (
                                    <div className="text-gray-600">{confirmRemoveDrive.role}</div>
                                )}
                            </div>

                            <div className="pt-2 flex justify-end space-x-2">
                                <button
                                    type="button"
                                    onClick={() => setConfirmRemoveDrive(null)}
                                    className="px-4 py-2 border border-gray-200 text-gray-700 rounded-xl text-xs font-semibold hover:bg-gray-50 cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleConfirmRemoveDrive}
                                    className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-sm cursor-pointer"
                                >
                                    Remove Complete Drive
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* MODAL 14: ELIGIBLE STUDENTS FOR DRIVE */}
            <AnimatePresence>
                {driveVisibleStudentsModal && (() => {
                    const modalDrive = driveVisibleStudentsModal.drive;
                    const viewMode = driveVisibleStudentsModal.viewMode || 'eligible';
                    const eligibleOnlyList = getEligibleStudentsForDrive(modalDrive, driveVisibleStudentsModal.search, 'eligible');
                    const allStudentsList = getEligibleStudentsForDrive(modalDrive, driveVisibleStudentsModal.search, 'all');
                    const displayedList = viewMode === 'all' ? allStudentsList : eligibleOnlyList;
                    return (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setDriveVisibleStudentsModal(null)}
                            className="fixed inset-0 z-[55] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
                        >
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                                onClick={(e) => e.stopPropagation()}
                                className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4"
                            >
                                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                                    <div className="flex items-center space-x-2.5">
                                        <div className="p-2 rounded-xl bg-blue-50 text-blue-700">
                                            <Users className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-gray-900 text-base">
                                                Eligible Students — {modalDrive.company} ({modalDrive.role})
                                            </h3>
                                            <p className="text-[11px] text-gray-500 mt-0.5">
                                                {[
                                                    modalDrive.eligibility?.tenthPercent ? `10th >= ${modalDrive.eligibility.tenthPercent}%` : null,
                                                    modalDrive.eligibility?.twelfthPercent ? `12th >= ${modalDrive.eligibility.twelfthPercent}%` : null,
                                                    modalDrive.eligibility?.graduationScore ? `Grad ${modalDrive.eligibility.graduationMetric || 'CGPA'} >= ${modalDrive.eligibility.graduationScore}` : null,
                                                    `Backlogs: ${modalDrive.eligibility?.maxBacklogs === 'Any' ? 'Any Allowed' : `<= ${modalDrive.eligibility?.maxBacklogs ?? 0}`}`
                                                ].filter(Boolean).join(' • ')}
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setDriveVisibleStudentsModal(null)}
                                        className="p-1 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100 cursor-pointer"
                                    >
                                        <X className="w-5 h-5" />
                                    </button>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                    <div className="relative flex-1 min-w-[200px]">
                                        <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                                        <input
                                            type="text"
                                            placeholder="Search students by name, roll no, branch..."
                                            value={driveVisibleStudentsModal.search}
                                            onChange={(e) => setDriveVisibleStudentsModal(prev => ({ ...prev, search: e.target.value }))}
                                            className="w-full pl-9 pr-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                    <div className="inline-flex items-center bg-gray-100 p-1 rounded-lg border border-gray-200">
                                        <button
                                            type="button"
                                            onClick={() => setDriveVisibleStudentsModal(prev => ({ ...prev, viewMode: 'eligible' }))}
                                            className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer ${viewMode === 'eligible' ? 'bg-blue-900 text-white shadow-xs' : 'text-gray-600 hover:text-gray-900'}`}
                                        >
                                            Drive Eligible ({eligibleOnlyList.length})
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setDriveVisibleStudentsModal(prev => ({ ...prev, viewMode: 'all' }))}
                                            className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer ${viewMode === 'all' ? 'bg-blue-900 text-white shadow-xs' : 'text-gray-600 hover:text-gray-900'}`}
                                        >
                                            All Students ({allStudentsList.length})
                                        </button>
                                    </div>
                                </div>

                                <div className="border border-gray-200 rounded-xl overflow-hidden">
                                    <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">
                                        {driveVisibleStudentsModal.loading && displayedList.length === 0 ? (
                                            <div className="py-8 text-center text-gray-500 text-xs font-medium">
                                                Loading students...
                                            </div>
                                        ) : displayedList.length > 0 ? (
                                            displayedList.map((s) => {
                                                const statusLabel = s.eligibilityStatus === 'hold'
                                                    ? 'On Hold'
                                                    : s.eligibilityStatus === 'blacklisted'
                                                        ? 'Blacklisted'
                                                        : s.eligibilityStatus === 'blocked'
                                                            ? 'Blocked'
                                                            : s.eligibilityStatus === 'inactive' || s.isActive === false
                                                                ? 'Inactive'
                                                                : s.eligible
                                                                    ? 'Eligible'
                                                                    : 'Disqualified';
                                                const badgeStyle = statusLabel === 'Eligible'
                                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                    : statusLabel === 'On Hold'
                                                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                                                        : 'bg-rose-50 text-rose-700 border-rose-200';
                                                return (
                                                    <div key={s.id} className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-blue-50/30 transition-colors text-xs">
                                                        <div className="min-w-0">
                                                            <div className="font-bold text-gray-900 truncate">{s.name}</div>
                                                            <div className="text-[11px] text-gray-500 mt-0.5 truncate">
                                                                {s.rollNo} • {s.branch} • CGPA: {s.cgpa} • Backlogs: {s.backlogs}
                                                                {s.tenthPercent !== null && s.tenthPercent !== undefined ? ` • 10th: ${s.tenthPercent}%` : ''}
                                                                {s.twelfthPercent !== null && s.twelfthPercent !== undefined ? ` • 12th: ${s.twelfthPercent}%` : ''}
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center space-x-2 shrink-0">
                                                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${badgeStyle}`}>
                                                                {statusLabel}
                                                            </span>
                                                            <button
                                                                type="button"
                                                                onClick={() => setSelectedStudentProfile(s)}
                                                                className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-[11px] font-semibold inline-flex items-center space-x-1 cursor-pointer"
                                                            >
                                                                <Eye className="w-3 h-3" />
                                                                <span>Profile</span>
                                                            </button>
                                                        </div>
                                                    </div>
                                                );
                                            })
                                        ) : (
                                            <div className="py-8 text-center text-gray-400 text-xs">
                                                {viewMode === 'eligible'
                                                    ? 'No students currently match the eligibility criteria for this drive. Switch to "All Students" to view everyone.'
                                                    : 'No students found matching your search.'}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="pt-2 border-t border-gray-100 flex justify-end">
                                    <button
                                        type="button"
                                        onClick={() => setDriveVisibleStudentsModal(null)}
                                        className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl text-xs font-bold cursor-pointer"
                                    >
                                        Close
                                    </button>
                                </div>
                            </motion.div>
                        </motion.div>
                    );
                })()}
            </AnimatePresence>

            {/* MODAL 15: DRIVE REGISTERED CANDIDATES & SHORTLISTING HUB */}
            <AnimatePresence>
                {driveShortlistModal && (() => {
                    const modalDrive = driveShortlistModal.drive;
                    const registeredList = Array.isArray(modalDrive.registeredCandidates) ? modalDrive.registeredCandidates : [];
                    const registeredIdsSet = new Set(registeredList.map(c => String(c.studentId)));
                    const roundChoices = Array.from(new Set([
                        ...DRIVE_ROUND_OPTIONS,
                        modalDrive.currentRound || 'Registration',
                        ...registeredList.map(c => c.round).filter(Boolean)
                    ]));

                    const q = (driveShortlistModal.search || '').toLowerCase().trim();
                    const filteredRegistered = registeredList.filter(c => {
                        const matchSearch = !q ||
                            (c.name || '').toLowerCase().includes(q) ||
                            (c.rollNo || '').toLowerCase().includes(q) ||
                            (c.branch || '').toLowerCase().includes(q) ||
                            (c.email || '').toLowerCase().includes(q);
                        const matchRound = driveShortlistModal.roundFilter === 'all' || (c.round || 'Registration') === driveShortlistModal.roundFilter;
                        const matchStatus = driveShortlistModal.statusFilter === 'all' || (c.shortlistStatus || 'Registered') === driveShortlistModal.statusFilter;
                        return matchSearch && matchRound && matchStatus;
                    });

                    const eligibleRoster = getEligibleStudentsForDrive(modalDrive, driveShortlistModal.search, 'eligible');
                    const unregisteredEligible = eligibleRoster.filter(s => !registeredIdsSet.has(String(s.id)));

                    const activeRowsIds = driveShortlistModal.subTab === 'add_eligible'
                        ? unregisteredEligible.map(s => String(s.id))
                        : filteredRegistered.map(c => String(c.studentId));
                    const selectedSet = new Set(driveShortlistModal.selectedStudentIds || []);
                    const allVisibleSelected = activeRowsIds.length > 0 && activeRowsIds.every(id => selectedSet.has(id));

                    const toggleCandidateSelection = (sid) => {
                        const idStr = String(sid);
                        setDriveShortlistModal(prev => {
                            if (!prev) return prev;
                            const exists = prev.selectedStudentIds.includes(idStr);
                            return {
                                ...prev,
                                selectedStudentIds: exists
                                    ? prev.selectedStudentIds.filter(x => x !== idStr)
                                    : [...prev.selectedStudentIds, idStr]
                            };
                        });
                    };

                    const toggleSelectAllVisible = () => {
                        setDriveShortlistModal(prev => {
                            if (!prev) return prev;
                            return {
                                ...prev,
                                selectedStudentIds: allVisibleSelected ? [] : activeRowsIds
                            };
                        });
                    };

                    return (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setDriveShortlistModal(null)}
                            className="fixed inset-0 z-[56] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
                        >
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                                onClick={(e) => e.stopPropagation()}
                                className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto p-6 shadow-2xl space-y-4"
                            >
                                <div className="flex items-start justify-between border-b border-gray-100 pb-3 gap-3">
                                    <div className="flex items-center space-x-3">
                                        <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700">
                                            <CheckCheck className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-gray-900 text-base">
                                                Registered Candidates & Shortlisting — {modalDrive.company} ({modalDrive.role})
                                            </h3>
                                            <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px]">
                                                <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-bold">
                                                    Total Registered: {registeredList.length}
                                                </span>
                                                <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                                                    Shortlisted: {registeredList.filter(c => c.shortlistStatus === 'Shortlisted').length}
                                                </span>
                                                <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200 font-bold">
                                                    Selected: {registeredList.filter(c => c.shortlistStatus === 'Selected').length}
                                                </span>
                                                <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 font-bold">
                                                    Active Round: {modalDrive.currentRound || 'Registration'}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setDriveShortlistModal(null)}
                                        className="p-1 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100 cursor-pointer"
                                    >
                                        <X className="w-5 h-5" />
                                    </button>
                                </div>

                                {/* Mode Toggle */}
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="inline-flex items-center bg-gray-100 p-1 rounded-xl border border-gray-200 text-xs">
                                        <button
                                            type="button"
                                            onClick={() => setDriveShortlistModal(prev => ({ ...prev, subTab: 'registered', selectedStudentIds: [] }))}
                                            className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${driveShortlistModal.subTab === 'registered' ? 'bg-blue-900 text-white shadow-xs' : 'text-gray-600 hover:text-gray-900'}`}
                                        >
                                            Registered Candidates ({registeredList.length})
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setDriveShortlistModal(prev => ({ ...prev, subTab: 'add_eligible', selectedStudentIds: [] }))}
                                            className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${driveShortlistModal.subTab === 'add_eligible' ? 'bg-blue-900 text-white shadow-xs' : 'text-gray-600 hover:text-gray-900'}`}
                                        >
                                            + Add & Shortlist Eligible Students ({unregisteredEligible.length})
                                        </button>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={toggleSelectAllVisible}
                                        disabled={activeRowsIds.length === 0}
                                        className="px-3 py-1.5 bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-200 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50"
                                    >
                                        {allVisibleSelected ? 'Deselect All Visible' : `Select All Visible (${activeRowsIds.length})`}
                                    </button>
                                </div>

                                {/* Filters */}
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                                    <div className="relative">
                                        <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                                        <input
                                            type="text"
                                            placeholder="Search name, roll no, branch..."
                                            value={driveShortlistModal.search}
                                            onChange={(e) => setDriveShortlistModal(prev => ({ ...prev, search: e.target.value }))}
                                            className="w-full pl-9 pr-3 py-1.5 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                    {driveShortlistModal.subTab === 'registered' && (
                                        <>
                                            <select
                                                value={driveShortlistModal.roundFilter}
                                                onChange={(e) => setDriveShortlistModal(prev => ({ ...prev, roundFilter: e.target.value }))}
                                                className="px-3 py-1.5 bg-white border border-purple-200 rounded-lg font-semibold text-purple-800 focus:outline-none focus:ring-2 focus:ring-purple-500"
                                            >
                                                <option value="all">Filter by Round: All Rounds</option>
                                                {roundChoices.map((rn) => (
                                                    <option key={rn} value={rn}>{rn}</option>
                                                ))}
                                            </select>
                                            <select
                                                value={driveShortlistModal.statusFilter}
                                                onChange={(e) => setDriveShortlistModal(prev => ({ ...prev, statusFilter: e.target.value }))}
                                                className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            >
                                                <option value="all">Status: All</option>
                                                <option value="Registered">Registered</option>
                                                <option value="Shortlisted">Shortlisted</option>
                                                <option value="Selected">Selected</option>
                                                <option value="On Hold">On Hold</option>
                                                <option value="Rejected">Rejected</option>
                                            </select>
                                        </>
                                    )}
                                </div>

                                {/* Bulk Action Bar */}
                                <div className="p-3 bg-indigo-50/70 rounded-xl border border-indigo-200 flex flex-wrap items-center justify-between gap-2.5 text-xs">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-bold text-indigo-900">
                                            Selected ({selectedSet.size}):
                                        </span>
                                        <select
                                            value={driveShortlistModal.bulkStatus}
                                            onChange={(e) => setDriveShortlistModal(prev => ({ ...prev, bulkStatus: e.target.value }))}
                                            className="px-2.5 py-1 bg-white border border-indigo-200 rounded-lg font-semibold text-gray-800 focus:outline-none"
                                        >
                                            <option value="Shortlisted">Mark Shortlisted</option>
                                            <option value="Selected">Mark Selected</option>
                                            <option value="Registered">Keep Registered</option>
                                            <option value="On Hold">Put On Hold</option>
                                            <option value="Rejected">Mark Rejected</option>
                                        </select>
                                        <select
                                            value={driveShortlistModal.bulkRound}
                                            onChange={(e) => setDriveShortlistModal(prev => ({ ...prev, bulkRound: e.target.value }))}
                                            className="px-2.5 py-1 bg-white border border-purple-200 rounded-lg font-semibold text-purple-800 focus:outline-none"
                                        >
                                            {roundChoices.map((rn) => (
                                                <option key={rn} value={rn}>{rn}</option>
                                            ))}
                                        </select>
                                        <label className="inline-flex items-center space-x-1.5 text-indigo-900 font-medium cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={driveShortlistModal.notifyStudents}
                                                onChange={(e) => setDriveShortlistModal(prev => ({ ...prev, notifyStudents: e.target.checked }))}
                                                className="rounded border-indigo-300 text-blue-900 focus:ring-blue-500"
                                            />
                                            <span>Notify Students</span>
                                        </label>
                                    </div>
                                    <button
                                        type="button"
                                        disabled={selectedSet.size === 0 || driveShortlistModal.submitting}
                                        onClick={() => handleShortlistCandidates({
                                            driveId: modalDrive.id,
                                            studentIds: driveShortlistModal.selectedStudentIds,
                                            shortlistStatus: driveShortlistModal.bulkStatus,
                                            round: driveShortlistModal.bulkRound,
                                            notifyStudents: driveShortlistModal.notifyStudents
                                        })}
                                        className="px-4 py-1.5 bg-blue-900 hover:bg-blue-950 disabled:opacity-50 text-white rounded-lg font-bold inline-flex items-center space-x-1.5 cursor-pointer"
                                    >
                                        <Check className="w-3.5 h-3.5" />
                                        <span>{driveShortlistModal.submitting ? 'Saving...' : 'Apply Action'}</span>
                                    </button>
                                </div>

                                {/* Candidate List */}
                                <div className="border border-gray-200 rounded-xl overflow-hidden">
                                    <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">
                                        {driveShortlistModal.subTab === 'registered' ? (
                                            filteredRegistered.length > 0 ? (
                                                filteredRegistered.map((c) => {
                                                    const fullProfile = (studentsData.students || []).find(s => String(s.id) === String(c.studentId));
                                                    const isChecked = selectedSet.has(String(c.studentId));
                                                    const statusBadge = c.shortlistStatus === 'Shortlisted'
                                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                        : c.shortlistStatus === 'Selected'
                                                            ? 'bg-teal-50 text-teal-800 border-teal-200'
                                                            : c.shortlistStatus === 'On Hold'
                                                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                                                : c.shortlistStatus === 'Rejected'
                                                                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                                                                    : 'bg-blue-50 text-blue-700 border-blue-200';
                                                    return (
                                                        <div key={c.studentId} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-blue-50/30 transition-colors text-xs">
                                                            <div className="flex items-start space-x-3 min-w-0">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={isChecked}
                                                                    onChange={() => toggleCandidateSelection(c.studentId)}
                                                                    className="mt-1 rounded border-gray-300 text-blue-900 focus:ring-blue-500 cursor-pointer"
                                                                />
                                                                <div className="min-w-0 space-y-1">
                                                                    <div className="flex flex-wrap items-center gap-2">
                                                                        <span className="font-bold text-gray-900">{c.name}</span>
                                                                        <span className="text-[11px] text-gray-500 font-medium">{c.rollNo} • {c.branch}</span>
                                                                    </div>
                                                                    <div className="text-[11px] text-gray-500">
                                                                        CGPA: {c.cgpa} • Backlogs: {c.backlogs}
                                                                        {c.tenthPercent !== null && c.tenthPercent !== undefined ? ` • 10th: ${c.tenthPercent}%` : ''}
                                                                        {c.twelfthPercent !== null && c.twelfthPercent !== undefined ? ` • 12th: ${c.twelfthPercent}%` : ''}
                                                                    </div>
                                                                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                                                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-gray-100 text-gray-700 font-medium">
                                                                            <Clock className="w-3 h-3 text-indigo-500" />
                                                                            <span>
                                                                                Registered: <strong>{c.registeredDate}</strong> ({c.registeredDay}) at <strong>{c.registeredTime}</strong>
                                                                            </span>
                                                                        </span>
                                                                        <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 font-semibold">
                                                                            {c.round}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            <div className="flex flex-wrap items-center gap-2 shrink-0 pl-6 sm:pl-0">
                                                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${statusBadge}`}>
                                                                    {c.shortlistStatus}
                                                                </span>
                                                                <select
                                                                    value={c.shortlistStatus}
                                                                    onChange={(e) => handleShortlistCandidates({
                                                                        driveId: modalDrive.id,
                                                                        studentIds: [c.studentId],
                                                                        shortlistStatus: e.target.value,
                                                                        round: c.round || modalDrive.currentRound || 'Registration',
                                                                        notifyStudents: driveShortlistModal.notifyStudents
                                                                    })}
                                                                    className="px-2 py-1 text-[11px] bg-white border border-gray-200 rounded-lg font-semibold text-gray-700 cursor-pointer"
                                                                >
                                                                    <option value="Registered">Registered</option>
                                                                    <option value="Shortlisted">Shortlisted</option>
                                                                    <option value="Selected">Selected</option>
                                                                    <option value="On Hold">On Hold</option>
                                                                    <option value="Rejected">Rejected</option>
                                                                </select>
                                                                {fullProfile && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setSelectedStudentProfile(fullProfile)}
                                                                        className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-[11px] font-semibold inline-flex items-center space-x-1 cursor-pointer"
                                                                    >
                                                                        <Eye className="w-3 h-3" />
                                                                        <span>Profile</span>
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </div>
                                                    );
                                                })
                                            ) : (
                                                <div className="py-8 text-center text-gray-400 text-xs space-y-2">
                                                    <div>No registered candidates match the selected round/status filters.</div>
                                                    <button
                                                        type="button"
                                                        onClick={() => setDriveShortlistModal(prev => ({ ...prev, subTab: 'add_eligible', selectedStudentIds: [] }))}
                                                        className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-bold cursor-pointer"
                                                    >
                                                        + Add & Shortlist from Eligible Students
                                                    </button>
                                                </div>
                                            )
                                        ) : unregisteredEligible.length > 0 ? (
                                            unregisteredEligible.map((s) => {
                                                const isChecked = selectedSet.has(String(s.id));
                                                return (
                                                    <div key={s.id} className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-blue-50/30 transition-colors text-xs">
                                                        <div className="flex items-center space-x-3 min-w-0">
                                                            <input
                                                                type="checkbox"
                                                                checked={isChecked}
                                                                onChange={() => toggleCandidateSelection(s.id)}
                                                                className="rounded border-gray-300 text-blue-900 focus:ring-blue-500 cursor-pointer"
                                                            />
                                                            <div className="min-w-0">
                                                                <div className="font-bold text-gray-900 truncate">{s.name}</div>
                                                                <div className="text-[11px] text-gray-500 truncate">
                                                                    {s.rollNo} • {s.branch} • CGPA: {s.cgpa} • Backlogs: {s.backlogs}
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center space-x-2 shrink-0">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleShortlistCandidates({
                                                                    driveId: modalDrive.id,
                                                                    studentIds: [s.id],
                                                                    shortlistStatus: 'Shortlisted',
                                                                    round: driveShortlistModal.bulkRound || modalDrive.currentRound || 'Registration',
                                                                    notifyStudents: driveShortlistModal.notifyStudents
                                                                })}
                                                                className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-[11px] font-bold cursor-pointer"
                                                            >
                                                                + Shortlist
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => setSelectedStudentProfile(s)}
                                                                className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-[11px] font-semibold inline-flex items-center space-x-1 cursor-pointer"
                                                            >
                                                                <Eye className="w-3 h-3" />
                                                                <span>Profile</span>
                                                            </button>
                                                        </div>
                                                    </div>
                                                );
                                            })
                                        ) : (
                                            <div className="py-8 text-center text-gray-400 text-xs">
                                                All matching eligible students are already in the registered list for this drive.
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="pt-2 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2">
                                    <button
                                        type="button"
                                        onClick={() => handleOpenNextProcessModal(modalDrive)}
                                        className="px-4 py-2 bg-purple-700 hover:bg-purple-800 text-white rounded-xl text-xs font-bold inline-flex items-center space-x-1.5 cursor-pointer"
                                    >
                                        <Calendar className="w-3.5 h-3.5" />
                                        <span>Schedule Next Process</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setDriveShortlistModal(null)}
                                        className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl text-xs font-bold cursor-pointer"
                                    >
                                        Close
                                    </button>
                                </div>
                            </motion.div>
                        </motion.div>
                    );
                })()}
            </AnimatePresence>

            {/* MODAL 16: SCHEDULE NEXT PROCESS FOR DRIVE */}
            <AnimatePresence>
                {nextProcessModal && (() => {
                    const modalDrive = nextProcessModal.drive;
                    const dayPreview = getDayLabelFromDate(nextProcessModal.scheduledDate);
                    const timePreview = format12HourTime(nextProcessModal.scheduledTime);
                    return (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setNextProcessModal(null)}
                            className="fixed inset-0 z-[58] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
                        >
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                                onClick={(e) => e.stopPropagation()}
                                className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4"
                            >
                                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                                    <div className="flex items-center space-x-2.5">
                                        <div className="p-2 rounded-xl bg-purple-50 text-purple-700">
                                            <Calendar className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-gray-900 text-base">
                                                Schedule Next Process — {modalDrive.company}
                                            </h3>
                                            <p className="text-[11px] text-gray-500">
                                                {modalDrive.role} • Current Round: <strong>{modalDrive.currentRound || 'Registration'}</strong> • {modalDrive.shortlistedCount || 0} Shortlisted
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setNextProcessModal(null)}
                                        className="p-1 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100 cursor-pointer"
                                    >
                                        <X className="w-5 h-5" />
                                    </button>
                                </div>

                                <form onSubmit={handleScheduleNextProcessSubmit} className="space-y-3.5 text-xs">
                                    <div>
                                        <label className="block font-semibold text-gray-700 mb-1">Next Round / Process *</label>
                                        <select
                                            value={nextProcessModal.roundName}
                                            onChange={(e) => setNextProcessModal(prev => ({ ...prev, roundName: e.target.value }))}
                                            className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 font-semibold"
                                        >
                                            {DRIVE_ROUND_OPTIONS.map((rn) => (
                                                <option key={rn} value={rn}>{rn}</option>
                                            ))}
                                            <option value="__custom__">+ Custom Round / Process Name...</option>
                                        </select>
                                        {nextProcessModal.roundName === '__custom__' && (
                                            <input
                                                type="text"
                                                required
                                                placeholder="Enter custom process name (e.g. System Design Interview)"
                                                value={nextProcessModal.customRoundName}
                                                onChange={(e) => setNextProcessModal(prev => ({ ...prev, customRoundName: e.target.value }))}
                                                className="mt-2 w-full px-3 py-2 bg-white border border-purple-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
                                            />
                                        )}
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div>
                                            <label className="block font-semibold text-gray-700 mb-1">Scheduled Date *</label>
                                            <input
                                                type="date"
                                                required
                                                value={nextProcessModal.scheduledDate}
                                                onChange={(e) => setNextProcessModal(prev => ({ ...prev, scheduledDate: e.target.value }))}
                                                className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
                                            />
                                            {dayPreview && (
                                                <div className="text-[11px] font-bold text-purple-700 mt-1">
                                                    Day: {dayPreview}
                                                </div>
                                            )}
                                        </div>
                                        <div>
                                            <label className="block font-semibold text-gray-700 mb-1">Scheduled Time</label>
                                            <input
                                                type="time"
                                                value={nextProcessModal.scheduledTime}
                                                onChange={(e) => setNextProcessModal(prev => ({ ...prev, scheduledTime: e.target.value }))}
                                                className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
                                            />
                                            {timePreview && (
                                                <div className="text-[11px] font-bold text-indigo-700 mt-1">
                                                    Slot: {timePreview}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block font-semibold text-gray-700 mb-1">Venue / Online Meeting Link</label>
                                        <input
                                            type="text"
                                            placeholder="e.g. Placement Seminar Hall 2 or https://meet.google.com/..."
                                            value={nextProcessModal.venue}
                                            onChange={(e) => setNextProcessModal(prev => ({ ...prev, venue: e.target.value }))}
                                            className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
                                        />
                                    </div>

                                    <div>
                                        <label className="block font-semibold text-gray-700 mb-1">Instructions / Panel Notes</label>
                                        <textarea
                                            rows={3}
                                            placeholder="Carry printed resume, college ID card, or login instructions..."
                                            value={nextProcessModal.instructions}
                                            onChange={(e) => setNextProcessModal(prev => ({ ...prev, instructions: e.target.value }))}
                                            className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
                                        />
                                    </div>

                                    <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 space-y-2">
                                        <label className="flex items-center space-x-2 text-gray-800 font-medium cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={nextProcessModal.updateCurrentRound}
                                                onChange={(e) => setNextProcessModal(prev => ({ ...prev, updateCurrentRound: e.target.checked }))}
                                                className="rounded border-gray-300 text-purple-700"
                                            />
                                            <span>Set this stage as Drive's Current Active Round</span>
                                        </label>
                                        <label className="flex items-center space-x-2 text-gray-800 font-medium cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={nextProcessModal.promoteShortlisted}
                                                onChange={(e) => setNextProcessModal(prev => ({ ...prev, promoteShortlisted: e.target.checked }))}
                                                className="rounded border-gray-300 text-purple-700"
                                            />
                                            <span>Move currently Shortlisted candidates ({modalDrive.shortlistedCount || 0}) to this round</span>
                                        </label>
                                        <label className="flex items-center space-x-2 text-gray-800 font-medium cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={nextProcessModal.notifyStudents}
                                                onChange={(e) => setNextProcessModal(prev => ({ ...prev, notifyStudents: e.target.checked }))}
                                                className="rounded border-gray-300 text-purple-700"
                                            />
                                            <span>Send circular notification to shortlisted / registered students</span>
                                        </label>
                                    </div>

                                    {Array.isArray(modalDrive.processHistory) && modalDrive.processHistory.length > 0 && (
                                        <div className="p-3 bg-purple-50/50 rounded-xl border border-purple-100 space-y-1.5">
                                            <div className="text-[10px] font-bold uppercase text-purple-700">Scheduled Process Timeline</div>
                                            <div className="max-h-28 overflow-y-auto space-y-1">
                                                {[...modalDrive.processHistory].reverse().map((ph, idx) => (
                                                    <div key={idx} className="text-[11px] text-gray-700 bg-white px-2.5 py-1.5 rounded-lg border border-purple-100 flex flex-wrap justify-between gap-2">
                                                        <span className="font-bold text-purple-900">{ph.roundName}</span>
                                                        <span>
                                                            {ph.scheduledDate} {ph.scheduledDay ? `(${ph.scheduledDay})` : ''}
                                                            {ph.scheduledTimeDisplay || ph.scheduledTime ? ` • ${ph.scheduledTimeDisplay || format12HourTime(ph.scheduledTime)}` : ''}
                                                            {ph.venue ? ` • ${ph.venue}` : ''}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    <div className="pt-2 border-t border-gray-100 flex items-center justify-end space-x-2">
                                        <button
                                            type="button"
                                            onClick={() => setNextProcessModal(null)}
                                            className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl font-bold cursor-pointer"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={nextProcessModal.submitting}
                                            className="px-4 py-2 bg-blue-900 hover:bg-blue-950 disabled:opacity-50 text-white rounded-xl font-bold cursor-pointer"
                                        >
                                            {nextProcessModal.submitting ? 'Scheduling...' : 'Confirm & Schedule Next Process'}
                                        </button>
                                    </div>
                                </form>
                            </motion.div>
                        </motion.div>
                    );
                })()}
            </AnimatePresence>

            {/* MODAL 17: CUSTOM DRIVE ROUND */}
            <AnimatePresence>
                {customDriveRoundModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setCustomDriveRoundModal(null)}
                        className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
                    >
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 15 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 15 }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl space-y-4"
                        >
                            <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
                                <h3 className="font-bold text-gray-900 text-sm">Set Custom Drive Round — {customDriveRoundModal.company}</h3>
                                <button
                                    type="button"
                                    onClick={() => setCustomDriveRoundModal(null)}
                                    className="p-1 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100 cursor-pointer"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                            <form
                                onSubmit={async (e) => {
                                    e.preventDefault();
                                    const val = (customDriveRoundModal.value || '').trim();
                                    if (!val) return;
                                    await handleUpdateDriveRound(customDriveRoundModal.driveId, val);
                                    setCustomDriveRoundModal(null);
                                }}
                                className="space-y-3 text-xs"
                            >
                                <div>
                                    <label className="block font-semibold text-gray-700 mb-1">Custom Round Name *</label>
                                    <input
                                        type="text"
                                        required
                                        autoFocus
                                        placeholder="e.g. Case Study Round / System Design"
                                        value={customDriveRoundModal.value}
                                        onChange={(e) => setCustomDriveRoundModal(prev => ({ ...prev, value: e.target.value }))}
                                        className="w-full px-3 py-2 bg-gray-50 border border-purple-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
                                    />
                                </div>
                                <div className="flex justify-end space-x-2">
                                    <button
                                        type="button"
                                        onClick={() => setCustomDriveRoundModal(null)}
                                        className="px-3.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg font-bold cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-3.5 py-1.5 bg-blue-900 hover:bg-blue-950 text-white rounded-lg font-bold cursor-pointer"
                                    >
                                        Save Custom Round
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default InstitutionDashboard;

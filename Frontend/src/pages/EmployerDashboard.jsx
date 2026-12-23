import React, { useState, useEffect, useContext, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { AuthContext, PORTAL_TAB_STORAGE_KEYS } from '../context/AuthContext';
import api from '../services/api';
import usePolling from '../hooks/usePolling';
import {
    Users, Briefcase, CheckCircle2, TrendingUp, BarChart3, ShieldAlert, Home,
    RefreshCw, Building2, Calendar, Award, AlertTriangle, XCircle,
    Send, Download, Search, Check, X, BookOpen, Layers,
    Clock, ChevronRight, PieChart, Sparkles, Plus, GraduationCap,
    Menu, LogOut, ArrowLeft, LayoutDashboard, ShieldCheck, Mail,
    MapPin, Globe, Phone, FileText, Filter, Code, Cpu,
    MessageSquare, ExternalLink, UserCheck, Star, BookmarkCheck,
    CheckSquare, Handshake, Bell, CheckCheck, User, Lock, KeyRound, Save, Eye, EyeOff, Pencil,
    Brain, CreditCard, Link2, ClipboardList, Activity, History
} from 'lucide-react';
import {
    ApplicantManagementModule,
    SmartShortlistingModule,
    HiringPipelineModule,
    InterviewManagementModule,
    AssessmentCenterModule,
    InterviewEvaluationModule,
    SelectionManagementModule,
    OfferAcceptanceModule,
    OnboardingTrackerModule
} from './recruiter/RecruiterHiringOpsModules';
import {
    AiTalentMatchingModule,
    AiResumeIntelligenceModule,
    AiInterviewAssistantModule,
    SkillGapIntelligenceModule,
    PredictiveAnalyticsModule,
    TalentRecommendationModule
} from './recruiter/RecruiterAiModules';
import {
    CampusCrmModule,
    TeamManagementModule,
    RecruitmentCalendarModule,
    CommunicationCenterModule,
    HiringFeedbackModule,
    RecruitmentHistoryModule,
    HiringAnalyticsReportsModule,
    DiversityInsightsModule,
    BudgetTrackerModule,
    DocumentVerificationModule,
    AuditTrailModule,
    IntegrationApiCenterModule
} from './recruiter/RecruiterEnterpriseModules';

const VALID_RECRUITER_TABS = [
    'overview', 'hiring-analytics', 'recruitment-calendar',
    'profile', 'campus-crm', 'collaboration', 'team-management', 'notices',
    'skills', 'opportunities', 'talent', 'applicant-management', 'smart-shortlisting',
    'ai-talent-matching', 'ai-resume-intelligence', 'skill-gap-intelligence', 'talent-recommendation',
    'hiring-pipeline', 'assessment-center', 'interview-management', 'interview-evaluation',
    'ai-interview-assistant', 'selection-management', 'offer-management', 'onboarding-tracker',
    'communication-center', 'hiring-feedback', 'recruitment-history',
    'predictive-analytics', 'diversity-insights', 'budget-tracker', 'document-verification', 'audit-trail', 'integrations-api'
];

const EmployerDashboard = () => {
    const { logout, user, updateUser, loading: authLoading } = useContext(AuthContext);
    const navigate = useNavigate();

    // Active Navigation Tab — persisted across refresh via URL ?tab= & sessionStorage
    // 'overview' | 'profile' | 'skills' | 'opportunities' | 'talent' | 'collaboration' | 'notices'
    const [activeTab, setActiveTab] = useState(() => {
        if (typeof window !== 'undefined') {
            try {
                const urlTab = new URLSearchParams(window.location.search).get('tab');
                if (urlTab && VALID_RECRUITER_TABS.includes(urlTab)) return urlTab;
                const savedTab = sessionStorage.getItem(PORTAL_TAB_STORAGE_KEYS.recruiter);
                if (savedTab && VALID_RECRUITER_TABS.includes(savedTab)) return savedTab;
            } catch {}
        }
        return 'overview';
    });
    const [collabSubTab, setCollabSubTab] = useState('partnerships'); // 'partnerships' | 'mentorship' | 'curriculum' | 'problems'
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [toastMessage, setToastMessage] = useState('');

    // Dashboard Data States
    const [overviewData, setOverviewData] = useState(null);
    const [profileData, setProfileData] = useState(null);
    const [skillMappings, setSkillMappings] = useState([]);
    const [opportunities, setOpportunities] = useState([]);
    const [talentPool, setTalentPool] = useState([]);
    const [partnerships, setPartnerships] = useState([]);
    const [mentorships, setMentorships] = useState([]);
    const [curriculumFeedbacks, setCurriculumFeedbacks] = useState([]);
    const [problemStatements, setProblemStatements] = useState([]);

    // Filter States
    const [oppFilterType, setOppFilterType] = useState('all'); // 'all' | 'Internship' | 'Placement'
    const [talentSkillFilter, setTalentSkillFilter] = useState('all');
    const [talentBranchFilter, setTalentBranchFilter] = useState('all');
    const [talentMinCgpa, setTalentMinCgpa] = useState('');

    // Modals States
    const [showPostModal, setShowPostModal] = useState(false);
    const [showSkillModal, setShowSkillModal] = useState(false);
    const [showProblemModal, setShowProblemModal] = useState(false);
    const [showPartnershipModal, setShowPartnershipModal] = useState(false);
    const [showMentorFeedbackModal, setShowMentorFeedbackModal] = useState(false);
    const [showCurriculumModal, setShowCurriculumModal] = useState(false);

    // Form States
    const [postForm, setPostForm] = useState({
        title: '', type: 'Internship', location: 'Bangalore, India', workMode: 'Hybrid', duration: '6 Months', stipendOrSalary: '₹35,000 / month', openings: 5, skillsStr: 'Python, SQL, Power BI', minCgpa: 7.0, branches: 'CSE, IT, ECE', selectionProcess: 'Online Assessment -> Technical Interview -> HR'
    });

    const [skillForm, setSkillForm] = useState({
        role: 'Data Analyst', department: 'Computer Science / IT', experienceLevel: 'Fresher', skillsStr: 'Python:Intermediate, SQL:Advanced, Power BI:Intermediate, Excel:Intermediate'
    });

    const [problemForm, setProblemForm] = useState({
        title: '', domain: 'Enterprise AI & Cloud', difficulty: 'Intermediate', description: '', providedResources: 'Sample API and test dataset', deadline: '2027-02-15', incentive: 'Pre-Placement Interview (PPI) for Top 2 Teams + Cash Prize'
    });

    const [partnerForm, setPartnerForm] = useState({
        collegeName: '', partnershipType: 'Comprehensive Hiring & Capstone MoU', areas: 'Internships, Training, Recruitment Drives', contactPerson: ''
    });

    const [mentorForm, setMentorForm] = useState({
        teamId: '', readinessScore: 85, feedback: '', milestoneStatus: 'On Track'
    });

    const [curriculumForm, setCurriculumForm] = useState({
        industryDomain: 'Cloud & AI Infrastructure', skillsDemanded: 'Kubernetes, FastAPI, Vector Databases, Docker', currentStudentProficiency: 'Low', marketUrgency: 'High', collegeTarget: 'All Partner Institutions', feedbackDetails: ''
    });

    // Maintenance & Real-Time Notifications & Profile Edit State
    const [maintenanceInfo, setMaintenanceInfo] = useState({ isMaintenance: false, message: '' });
    const recruiterReaderKey = String(user?._id || user?.id || user?.email || '').trim();
    const recruiterReadStorageKey = recruiterReaderKey ? `careersync_recruiter_read_notifs_${recruiterReaderKey}` : '';
    const [recruiterNotifs, setRecruiterNotifs] = useState([]);
    const [recruiterReadIds, setRecruiterReadIds] = useState([]);
    const [isRecruiterNotifOpen, setIsRecruiterNotifOpen] = useState(false);
    const [noticeSearch, setNoticeSearch] = useState('');
    const [noticeDateFilter, setNoticeDateFilter] = useState('');
    const [noticeHistoryFilter, setNoticeHistoryFilter] = useState('all');
    const recruiterNotifRef = useRef(null);
    const pendingScrollNoticeIdRef = useRef(null);

    const [isEditingProfile, setIsEditingProfile] = useState(false);
    const [savingProfile, setSavingProfile] = useState(false);
    const [profileFeedback, setProfileFeedback] = useState(null);
    const [accountForm, setAccountForm] = useState({
        name: user?.name || '',
        email: user?.email || '',
        phone: user?.phone || '',
        designation: user?.designation || '',
        companyName: user?.companyName || '',
        industryDomain: user?.industryType || '',
        website: user?.website || '',
        corporatePhone: '',
        headquarters: user?.location || '',
        companySize: user?.companySize || '',
        description: ''
    });
    const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
    const [showPasswords, setShowPasswords] = useState({ current: false, next: false, confirm: false });
    const [savingPassword, setSavingPassword] = useState(false);
    const [passwordFeedback, setPasswordFeedback] = useState(null);

    useEffect(() => {
        if (!user && !profileData) return;
        setAccountForm(prev => ({
            ...prev,
            name: user?.name ?? prev.name,
            email: user?.email ?? prev.email,
            phone: user?.phone ?? prev.phone,
            designation: user?.designation ?? prev.designation,
            companyName: profileData?.companyName || user?.companyName || prev.companyName || '',
            industryDomain: profileData?.industryDomain || user?.industryType || prev.industryDomain || '',
            website: profileData?.website || user?.website || prev.website || '',
            corporatePhone: profileData?.corporatePhone || user?.phone || prev.corporatePhone || '',
            headquarters: profileData?.headquarters || user?.location || prev.headquarters || '',
            companySize: profileData?.companySize || user?.companySize || prev.companySize || '',
            description: profileData?.description || prev.description || ''
        }));
    }, [user, profileData]);

    useEffect(() => {
        if (typeof window === 'undefined' || !VALID_RECRUITER_TABS.includes(activeTab)) return;
        try {
            sessionStorage.setItem(PORTAL_TAB_STORAGE_KEYS.recruiter, activeTab);
            const url = new URL(window.location.href);
            if (url.searchParams.get('tab') !== activeTab) {
                url.searchParams.set('tab', activeTab);
                window.history.replaceState(null, '', url.pathname + url.search + url.hash);
            }
        } catch {}
    }, [activeTab]);

    useEffect(() => {
        if (!recruiterReadStorageKey) {
            setRecruiterReadIds([]);
            return;
        }
        try {
            const cached = JSON.parse(localStorage.getItem(recruiterReadStorageKey));
            setRecruiterReadIds(Array.isArray(cached) ? cached : []);
        } catch {
            setRecruiterReadIds([]);
        }
    }, [recruiterReadStorageKey]);

    const isRecruiterNotifRead = (notif) => {
        if (!notif) return true;
        if (recruiterReadIds.includes(notif._id)) return true;
        if (recruiterReaderKey && Array.isArray(notif.readBy) && notif.readBy.includes(recruiterReaderKey)) return true;
        return false;
    };

    const fetchRecruiterNotifs = useCallback(async (signal) => {
        try {
            const params = new URLSearchParams({ audience: 'recruiter' });
            if (user?.email) params.set('email', user.email);
            const res = await api.get(`/notifications?${params.toString()}`, { signal });
            if (res.data?.success && Array.isArray(res.data.data)) {
                setRecruiterNotifs(res.data.data);
                if (recruiterReaderKey) {
                    const dbReadIds = res.data.data
                        .filter(n => Array.isArray(n.readBy) && n.readBy.includes(recruiterReaderKey))
                        .map(n => n._id);
                    if (dbReadIds.length > 0) {
                        setRecruiterReadIds(prev => {
                            const merged = Array.from(new Set([...prev, ...dbReadIds]));
                            if (merged.length !== prev.length && recruiterReadStorageKey) {
                                try {
                                    localStorage.setItem(recruiterReadStorageKey, JSON.stringify(merged));
                                } catch {}
                            }
                            return merged;
                        });
                    }
                }
            }
        } catch (err) {
            if (err?.name !== 'CanceledError' && err?.code !== 'ERR_CANCELED') {
                console.error('Failed to fetch recruiter notifications:', err);
            }
        }
    }, [user?.email, recruiterReaderKey, recruiterReadStorageKey]);

    usePolling(fetchRecruiterNotifs, 5000, true, [user?.email, recruiterReaderKey]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (recruiterNotifRef.current && !recruiterNotifRef.current.contains(event.target)) {
                setIsRecruiterNotifOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        if (activeTab !== 'notices' || !pendingScrollNoticeIdRef.current) return;
        const targetId = pendingScrollNoticeIdRef.current;
        const tryScroll = () => {
            const el = document.getElementById(`recruiter-notice-card-${targetId}`);
            if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                pendingScrollNoticeIdRef.current = null;
                return true;
            }
            return false;
        };
        if (tryScroll()) return;
        const t1 = setTimeout(tryScroll, 300);
        const t2 = setTimeout(tryScroll, 650);
        return () => {
            clearTimeout(t1);
            clearTimeout(t2);
        };
    }, [activeTab, recruiterNotifs]);

    const markSingleRecruiterNotifRead = async (id) => {
        if (!recruiterReadIds.includes(id)) {
            const updated = [...recruiterReadIds, id];
            setRecruiterReadIds(updated);
            if (recruiterReadStorageKey) {
                try {
                    localStorage.setItem(recruiterReadStorageKey, JSON.stringify(updated));
                } catch {}
            }
        }
        if (recruiterReaderKey && id) {
            try {
                await api.patch(`/notifications/${id}/read`, { reader: recruiterReaderKey });
            } catch {}
        }
    };

    const markAllRecruiterNotifsRead = async () => {
        const allIds = recruiterNotifs.map(n => n._id);
        const combined = Array.from(new Set([...recruiterReadIds, ...allIds]));
        setRecruiterReadIds(combined);
        if (recruiterReadStorageKey) {
            try {
                localStorage.setItem(recruiterReadStorageKey, JSON.stringify(combined));
            } catch {}
        }
        if (recruiterReaderKey && allIds.length > 0) {
            try {
                await api.patch('/notifications/read-all', { reader: recruiterReaderKey, ids: allIds });
            } catch {}
        }
    };

    const recruiterUnreadCount = recruiterNotifs.filter(n => !isRecruiterNotifRead(n)).length;

    const handleRecruiterNotifClick = (notif) => {
        markSingleRecruiterNotifRead(notif._id);
        setIsRecruiterNotifOpen(false);
        pendingScrollNoticeIdRef.current = notif._id;
        setNoticeSearch('');
        setNoticeDateFilter('');
        setNoticeHistoryFilter('all');
        setActiveTab('notices');
    };

    const filteredRecruiterNotices = recruiterNotifs.filter(item => {
        const q = noticeSearch.trim().toLowerCase();
        if (q) {
            const hay = [item.title, item.description, item.senderName, item.sender, item.senderId, item.regardingLabel, item.category]
                .filter(Boolean).join(' ').toLowerCase();
            if (!hay.includes(q)) return false;
        }
        if (noticeDateFilter) {
            const iso = item.createdAt ? new Date(item.createdAt).toISOString().split('T')[0] : '';
            if (iso !== noticeDateFilter) return false;
        }
        if (noticeHistoryFilter !== 'all') {
            const days = Number(noticeHistoryFilter);
            const ts = item.createdAt ? new Date(item.createdAt).getTime() : 0;
            if (!ts || (Date.now() - ts) > days * 24 * 60 * 60 * 1000) return false;
        }
        return true;
    });

    const handleSaveRecruiterProfile = async (e) => {
        e.preventDefault();
        setProfileFeedback(null);
        setSavingProfile(true);
        try {
            const [accRes, compRes] = await Promise.all([
                api.put('/profile/account', {
                    name: accountForm.name,
                    email: accountForm.email,
                    phone: accountForm.phone || accountForm.corporatePhone,
                    designation: accountForm.designation,
                    companyName: accountForm.companyName,
                    website: accountForm.website,
                    industryType: accountForm.industryDomain,
                    companySize: accountForm.companySize,
                    location: accountForm.headquarters
                }),
                api.put('/recruiter/profile', {
                    companyName: accountForm.companyName,
                    industryDomain: accountForm.industryDomain,
                    website: accountForm.website,
                    contactEmail: accountForm.email,
                    corporatePhone: accountForm.corporatePhone,
                    headquarters: accountForm.headquarters,
                    companySize: accountForm.companySize,
                    description: accountForm.description
                })
            ]);
            if (accRes.data?.success && accRes.data?.data) {
                updateUser(accRes.data.data);
            }
            if (compRes.data?.success && compRes.data?.data) {
                setProfileData(compRes.data.data);
            }
            setProfileFeedback({ type: 'success', text: 'Recruiter & company profile updated in database.' });
            showToast('Recruiter & company profile saved to database.');
            setIsEditingProfile(false);
        } catch (err) {
            const msg = err.response?.data?.error || 'Failed to update recruiter profile.';
            setProfileFeedback({ type: 'error', text: msg });
            showToast(msg);
        } finally {
            setSavingProfile(false);
        }
    };

    const handleUpdateRecruiterPassword = async (e) => {
        e.preventDefault();
        setPasswordFeedback(null);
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
            const res = await api.put('/profile/account/password', passwordForm);
            if (res.data?.success) {
                setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
                setShowPasswords({ current: false, next: false, confirm: false });
                setPasswordFeedback({ type: 'success', text: res.data.message || 'Password updated in database.' });
                showToast('Password updated successfully in database.');
            }
        } catch (err) {
            setPasswordFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to update password.' });
        } finally {
            setSavingPassword(false);
        }
    };

    const showToast = (msg) => {
        setToastMessage(msg);
        setTimeout(() => setToastMessage(''), 4500);
    };

    const handleLogout = async () => {
        await logout();
        navigate('/login?portal=Recruiter', { state: { portal: 'Recruiter' } });
    };

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token && !user) {
            navigate('/login?portal=Recruiter', { state: { portal: 'Recruiter' } });
        }
    }, [user, navigate]);

    // Load All Recruiter Data
    const loadAllRecruiterData = async () => {
        try {
            setRefreshing(true);
            const [ovRes, profRes, skRes, oppRes, talRes, partRes, mentRes, currRes, probRes] = await Promise.allSettled([
                api.get('/recruiter/overview'),
                api.get('/recruiter/profile'),
                api.get('/recruiter/skill-mapping'),
                api.get('/recruiter/opportunities'),
                api.get('/recruiter/talent-pool'),
                api.get('/recruiter/partnerships'),
                api.get('/recruiter/mentorship'),
                api.get('/recruiter/curriculum-feedback'),
                api.get('/recruiter/problem-statements')
            ]);

            if (ovRes.status === 'fulfilled' && ovRes.value?.data?.success) setOverviewData(ovRes.value.data.data);
            if (profRes.status === 'fulfilled' && profRes.value?.data?.success) setProfileData(profRes.value.data.data);
            if (skRes.status === 'fulfilled' && skRes.value?.data?.success) setSkillMappings(skRes.value.data.data);
            if (oppRes.status === 'fulfilled' && oppRes.value?.data?.success) setOpportunities(oppRes.value.data.data);
            if (talRes.status === 'fulfilled' && talRes.value?.data?.success) setTalentPool(talRes.value.data.data);
            if (partRes.status === 'fulfilled' && partRes.value?.data?.success) setPartnerships(partRes.value.data.data);
            if (mentRes.status === 'fulfilled' && mentRes.value?.data?.success) setMentorships(mentRes.value.data.data);
            if (currRes.status === 'fulfilled' && currRes.value?.data?.success) setCurriculumFeedbacks(currRes.value.data.data);
            if (probRes.status === 'fulfilled' && probRes.value?.data?.success) setProblemStatements(probRes.value.data.data);
        } catch (err) {
            console.error('Failed to load Recruiter portal data:', err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const fetchMaintenance = async () => {
        try {
            const res = await api.get('/admin/access-control/public/recruiter');
            if (res.data?.success && res.data.data) {
                setMaintenanceInfo({
                    isMaintenance: Boolean(res.data.data.isMaintenance),
                    message: res.data.data.maintenanceMessage || 'Recruiter portal is currently undergoing scheduled maintenance.'
                });
            }
        } catch (e) {}
    };

    const coreRecruiterTabs = ['overview', 'profile', 'skills', 'opportunities', 'talent', 'collaboration', 'notices'];
    const isCoreRecruiterTab = coreRecruiterTabs.includes(activeTab);

    useEffect(() => {
        loadAllRecruiterData();
        fetchMaintenance();
    }, []);

    useEffect(() => {
        if (!isCoreRecruiterTab) return undefined;
        let inFlight = false;
        const interval = setInterval(async () => {
            if (inFlight || (typeof document !== 'undefined' && document.hidden)) return;
            inFlight = true;
            try {
                await loadAllRecruiterData(true);
            } finally {
                inFlight = false;
            }
        }, 10000);
        return () => clearInterval(interval);
    }, [isCoreRecruiterTab]);

    // Action Handlers
    const handleCreateOpportunity = async (e) => {
        e.preventDefault();
        try {
            const skills = postForm.skillsStr.split(',').map(s => {
                const parts = s.trim().split(':');
                return { name: parts[0]?.trim(), level: parts[1]?.trim() || 'Intermediate' };
            }).filter(s => s.name);

            const res = await api.post('/recruiter/opportunities', {
                title: postForm.title,
                type: postForm.type,
                location: postForm.location,
                workMode: postForm.workMode,
                duration: postForm.duration,
                stipendOrSalary: postForm.stipendOrSalary,
                openings: parseInt(postForm.openings) || 1,
                requiredSkills: skills,
                eligibilityCriteria: {
                    minCgpa: parseFloat(postForm.minCgpa) || 6.5,
                    branches: postForm.branches.split(',').map(b => b.trim())
                },
                selectionProcess: postForm.selectionProcess
            });

            if (res.data?.success) {
                showToast(`Success: ${postForm.type} "${postForm.title}" published!`);
                setShowPostModal(false);
                loadAllRecruiterData();
            }
        } catch (err) {
            showToast('Failed to post opportunity. Please check parameters.');
        }
    };

    const handleSaveSkillMapping = async (e) => {
        e.preventDefault();
        try {
            const skills = skillForm.skillsStr.split(',').map(s => {
                const parts = s.trim().split(':');
                return { name: parts[0]?.trim(), level: parts[1]?.trim() || 'Intermediate', weight: '25%' };
            }).filter(s => s.name);

            const res = await api.post('/recruiter/skill-mapping', {
                role: skillForm.role,
                department: skillForm.department,
                experienceLevel: skillForm.experienceLevel,
                requiredSkills: skills
            });

            if (res.data?.success) {
                showToast(`Mapped ${skills.length} skills for "${skillForm.role}". Feeding Skill-Gap Engine!`);
                setShowSkillModal(false);
                loadAllRecruiterData();
            }
        } catch (err) {
            showToast('Failed to map skills.');
        }
    };

    const handleCreateProblemStatement = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/recruiter/problem-statements', problemForm);
            if (res.data?.success) {
                showToast(`Industrial Problem Statement "${problemForm.title}" posted to student capstone pipeline!`);
                setShowProblemModal(false);
                loadAllRecruiterData();
            }
        } catch (err) {
            showToast('Failed to post problem statement.');
        }
    };

    const handleRequestPartnership = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/recruiter/partnerships/request', {
                ...partnerForm,
                areas: partnerForm.areas.split(',').map(a => a.trim())
            });
            if (res.data?.success) {
                showToast(`Partnership proposal dispatched to ${partnerForm.collegeName}!`);
                setShowPartnershipModal(false);
                loadAllRecruiterData();
            }
        } catch (err) {
            showToast('Failed to dispatch partnership invitation.');
        }
    };

    const handleSubmitCurriculumFeedback = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/recruiter/curriculum-feedback', {
                ...curriculumForm,
                skillsDemanded: curriculumForm.skillsDemanded.split(',').map(s => s.trim())
            });
            if (res.data?.success) {
                showToast('Curriculum enhancement recommendation sent to academic councils!');
                setShowCurriculumModal(false);
                loadAllRecruiterData();
            }
        } catch (err) {
            showToast('Failed to submit curriculum feedback.');
        }
    };

    const handleMentorSubmit = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/recruiter/mentorship/feedback', mentorForm);
            if (res.data?.success) {
                showToast('Milestone review and mentorship feedback submitted successfully!');
                setShowMentorFeedbackModal(false);
                loadAllRecruiterData();
            }
        } catch (err) {
            showToast('Failed to submit mentorship review.');
        }
    };

    const handleShortlistCandidate = async (candidateId, newStatus) => {
        try {
            const res = await api.post('/recruiter/shortlist', { candidateId, status: newStatus });
            if (res.data?.success) {
                showToast(`Candidate ${candidateId} stage updated to: ${newStatus}`);
                setTalentPool(prev => prev.map(c => c.id === candidateId || c.candidateId === candidateId ? { ...c, status: newStatus } : c));
            }
        } catch (err) {
            showToast('Failed to update candidate status.');
        }
    };

    const sidebarSections = [
        {
            category: 'OVERVIEW',
            items: [
                { id: 'overview', label: 'Executive Overview', icon: LayoutDashboard },
                { id: 'hiring-analytics', label: 'Recruitment Analytics & Reports', icon: BarChart3 },
                { id: 'recruitment-calendar', label: 'Recruitment Calendar', icon: Calendar }
            ]
        },
        {
            category: 'COMPANY & COLLABORATION',
            items: [
                { id: 'profile', label: 'Profile & Company (UC-15)', icon: Building2 },
                { id: 'campus-crm', label: 'Campus Relationship CRM', icon: Handshake },
                { id: 'collaboration', label: 'Academia Collaboration (UC-21–24)', icon: GraduationCap },
                { id: 'team-management', label: 'Recruitment Team Management', icon: Users },
                { id: 'notices', label: 'Notices & Circulars', icon: Bell }
            ]
        },
        {
            category: 'TALENT & OPPORTUNITIES',
            items: [
                { id: 'skills', label: 'Skill Requirement Mapping (UC-16)', icon: Cpu },
                { id: 'opportunities', label: 'Postings Hub (UC-17 & 18)', icon: Briefcase },
                { id: 'talent', label: 'Candidate Discovery (UC-19 & 20)', icon: Search },
                { id: 'applicant-management', label: 'Applicant Management', icon: Users },
                { id: 'smart-shortlisting', label: 'Smart Shortlisting', icon: Filter },
                { id: 'ai-talent-matching', label: 'AI Talent Matching', icon: Sparkles },
                { id: 'ai-resume-intelligence', label: 'AI Resume Intelligence', icon: FileText },
                { id: 'skill-gap-intelligence', label: 'Skill Gap Intelligence', icon: Brain },
                { id: 'talent-recommendation', label: 'Talent Recommendation Engine', icon: Star }
            ]
        },
        {
            category: 'HIRING OPERATIONS',
            items: [
                { id: 'hiring-pipeline', label: 'Hiring Pipeline', icon: Layers },
                { id: 'assessment-center', label: 'Assessment Center', icon: Code },
                { id: 'interview-management', label: 'Interview Management', icon: Clock },
                { id: 'interview-evaluation', label: 'Interview Evaluation', icon: ClipboardList },
                { id: 'ai-interview-assistant', label: 'AI Interview Assistant', icon: MessageSquare },
                { id: 'selection-management', label: 'Selection Management', icon: CheckSquare },
                { id: 'offer-management', label: 'Offer & Acceptance Management', icon: Award },
                { id: 'onboarding-tracker', label: 'Onboarding Tracker', icon: UserCheck }
            ]
        },
        {
            category: 'RELATIONSHIP & COMMUNICATION',
            items: [
                { id: 'communication-center', label: 'Communication Center', icon: Mail },
                { id: 'hiring-feedback', label: 'Hiring Feedback & Surveys', icon: MessageSquare },
                { id: 'recruitment-history', label: 'Recruitment History', icon: History }
            ]
        },
        {
            category: 'ANALYTICS & ENTERPRISE',
            items: [
                { id: 'predictive-analytics', label: 'Predictive Hiring Analytics', icon: TrendingUp },
                { id: 'diversity-insights', label: 'Diversity & Inclusion Insights', icon: PieChart },
                { id: 'budget-tracker', label: 'Recruitment Budget Tracker', icon: CreditCard },
                { id: 'document-verification', label: 'Document Verification Center', icon: ShieldCheck },
                { id: 'audit-trail', label: 'Audit Trail', icon: Activity },
                { id: 'integrations-api', label: 'Integration & API Center', icon: Link2 }
            ]
        }
    ];
    const sidebarItems = sidebarSections.flatMap((sec) => sec.items);

    const metrics = overviewData?.metrics || {
        activePostings: 8,
        totalApplicants: 142,
        shortlistedCandidates: 48,
        interviewsScheduled: 19,
        offersExtended: 8,
        totalTalentPool: 390,
        averageMatchScore: '83.6%',
        partnerCollegesCount: 3,
        mentorshipTeamsCount: 2,
        activeProblemStatements: 2
    };

    const pipeline = overviewData?.pipeline || [
        { stage: 'Applied', count: 142, color: 'bg-blue-500' },
        { stage: 'Shortlisted', count: 48, color: 'bg-indigo-500' },
        { stage: 'Technical Assessment', count: 31, color: 'bg-purple-500' },
        { stage: 'Interview Round', count: 19, color: 'bg-amber-500' },
        { stage: 'Offer Extended', count: 8, color: 'bg-emerald-500' }
    ];

    const filteredOpportunities = opportunities.filter(o => {
        if (oppFilterType === 'all') return true;
        return o.type === oppFilterType;
    });

    const filteredTalent = talentPool.filter(c => {
        if (talentBranchFilter !== 'all' && !String(c.department || '').toLowerCase().includes(talentBranchFilter.toLowerCase())) return false;
        if (talentMinCgpa && c.cgpa < parseFloat(talentMinCgpa)) return false;
        if (talentSkillFilter !== 'all') {
            const hasSkill = c.skills?.some(s => String(s?.name || '').toLowerCase().includes(talentSkillFilter.toLowerCase()));
            if (!hasSkill) return false;
        }
        return true;
    });

    return (
        <div className="flex flex-col h-screen w-full max-w-[100vw] overflow-hidden bg-gray-50 font-sans">
            {/* Maintenance Banner */}
            {maintenanceInfo.isMaintenance && (
                <div className="bg-amber-500 text-black font-semibold text-xs px-4 py-2 flex items-center justify-between z-50 shadow-md shrink-0">
                    <div className="flex items-center space-x-2">
                        <ShieldAlert className="w-4 h-4 shrink-0" />
                        <span>MAINTENANCE MODE ACTIVE: Recruiter portal is currently undergoing scheduled maintenance.</span>
                    </div>
                </div>
            )}

            {/* TOAST ALERT */}
            {toastMessage && (
                <div className="fixed bottom-6 right-6 z-50 bg-[#0f172a] text-white px-5 py-3 rounded-xl shadow-2xl border border-indigo-500/30 flex items-center space-x-3 text-sm animate-slide-up">
                    <Sparkles className="w-5 h-5 text-indigo-400 shrink-0" />
                    <span>{toastMessage}</span>
                </div>
            )}

            <div className="flex flex-1 overflow-hidden">
                {/* SIDEBAR */}
                <aside
                    className={`fixed md:relative h-full bg-[#0f172a] flex flex-col z-30 shadow-2xl transition-[width,transform] duration-200 ${
                        sidebarCollapsed ? 'w-64 md:w-20' : 'w-64'
                    } ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
                >
                    <div className="absolute inset-0 bg-gradient-to-b from-[#0f172a]/95 via-[#1e1b4b]/80 to-[#0f172a] z-0"></div>

                    {/* Brand */}
                    <div className={`h-20 flex items-center border-b border-indigo-950/60 relative z-10 bg-black/40 shadow-inner ${
                        sidebarCollapsed ? 'px-6 md:justify-center md:px-2' : 'px-6'
                    }`}>
                        <div className={`w-8 h-8 bg-gradient-to-br from-amber-400 to-indigo-600 rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(99,102,241,0.4)] shrink-0 ${
                            sidebarCollapsed ? 'mr-3 md:mr-0' : 'mr-3'
                        }`}>
                            <span className="text-white font-bold text-lg">C</span>
                        </div>
                        <div className={sidebarCollapsed ? 'md:hidden' : ''}>
                            <h2 className="text-xl font-bold tracking-tight text-white">Career<span className="text-amber-400">Sync</span></h2>
                            <span className="text-[10px] uppercase tracking-widest text-indigo-300 font-semibold">Recruiter Portal</span>
                        </div>
                    </div>

                    {/* Company Verified Badge & Sidebar Collapse Toggle */}
                    <div className={`py-3.5 border-b border-indigo-950/40 relative z-10 bg-black/20 ${
                        sidebarCollapsed ? 'px-5 md:px-2' : 'px-5'
                    }`}>
                        <div className={`flex items-center gap-2 ${sidebarCollapsed ? 'justify-between md:justify-center' : 'justify-between'}`}>
                            <div className={`flex items-center space-x-1.5 min-w-0 ${sidebarCollapsed ? 'md:hidden' : ''}`}>
                                {!user && authLoading ? (
                                    <div className="h-4 w-32 rounded bg-white/15 animate-pulse" />
                                ) : (
                                    <>
                                        <p className="text-xs font-bold text-white truncate" title={profileData?.companyName || user?.companyName || 'Recruiter Portal'}>
                                            {profileData?.companyName || user?.companyName || 'Recruiter Portal'}
                                        </p>
                                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" title="Verified Recruiter" />
                                    </>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    if (typeof window !== 'undefined' && window.innerWidth < 768) {
                                        setMobileMenuOpen(false);
                                    } else {
                                        setSidebarCollapsed(prev => !prev);
                                    }
                                }}
                                className="p-1.5 rounded-lg text-indigo-200 hover:text-white hover:bg-white/10 border border-white/10 transition-colors cursor-pointer shrink-0"
                                title={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
                                aria-label={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
                            >
                                <Menu className="w-4 h-4" />
                            </button>
                        </div>
                        <div className={`flex items-center space-x-1.5 mt-1 ${sidebarCollapsed ? 'md:hidden' : ''}`}>
                            {!user && authLoading ? (
                                <div className="h-4 w-24 rounded-md bg-indigo-500/20 animate-pulse" />
                            ) : (
                                <span className="text-[10px] font-semibold text-indigo-300 bg-indigo-500/10 px-2 py-0.5 rounded-md border border-indigo-500/20 truncate">
                                    {profileData?.industryDomain || user?.industryType || 'Campus Hiring Partner'}
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Navigation */}
                    <nav className={`flex-1 overflow-y-auto slim-scrollbar py-4 space-y-4 relative z-10 ${sidebarCollapsed ? 'px-3 md:px-2' : 'px-3'}`}>
                        <div className="pb-3 border-b border-indigo-900/60">
                            <button
                                type="button"
                                onClick={() => { setMobileMenuOpen(false); navigate('/'); }}
                                title="Homepage"
                                className={`w-full flex items-center py-2 rounded-lg text-xs font-semibold transition-all duration-200 active:scale-95 text-left cursor-pointer text-white bg-white/10 hover:bg-white/20 border border-indigo-400/20 ${
                                    sidebarCollapsed ? 'px-3 md:justify-center md:px-2' : 'px-3'
                                }`}
                            >
                                <Home className={`w-4 h-4 shrink-0 text-amber-400 ${sidebarCollapsed ? 'mr-3 md:mr-0' : 'mr-3'}`} />
                                <span className={`truncate ${sidebarCollapsed ? 'md:hidden' : ''}`}>Homepage</span>
                            </button>
                        </div>
                        {sidebarSections.map((section) => (
                            <div key={section.category} className="space-y-1">
                                <div className={`px-3 pt-1 pb-1 text-[10px] font-bold tracking-widest uppercase text-indigo-400/80 ${sidebarCollapsed ? 'md:hidden' : ''}`}>
                                    {section.category}
                                </div>
                                {section.items.map(item => (
                                    <button
                                        key={item.id}
                                        onClick={() => { setActiveTab(item.id); setMobileMenuOpen(false); }}
                                        title={item.label}
                                        className={`w-full flex items-center py-2 rounded-lg text-xs font-semibold transition-all duration-200 active:scale-95 text-left cursor-pointer ${
                                            sidebarCollapsed ? 'px-3 md:justify-center md:px-2' : 'px-3'
                                        } ${
                                            activeTab === item.id
                                                ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-md font-bold'
                                                : 'text-indigo-200 hover:bg-white/10 hover:text-white'
                                        }`}
                                    >
                                        <item.icon className={`w-4 h-4 shrink-0 ${sidebarCollapsed ? 'mr-3 md:mr-0' : 'mr-3'} ${activeTab === item.id ? 'text-white' : 'text-indigo-400'}`} />
                                        <span className={`truncate ${sidebarCollapsed ? 'md:hidden' : ''}`}>{item.label}</span>
                                    </button>
                                ))}
                            </div>
                        ))}
                    </nav>

                    {/* Recruiter Profile & Sign Out */}
                    <div className={`p-4 border-t border-indigo-950/60 relative z-10 bg-black/30 space-y-3 ${sidebarCollapsed ? 'md:px-2' : ''}`}>
                        <button
                            type="button"
                            onClick={() => { setActiveTab('profile'); setMobileMenuOpen(false); }}
                            title="Open Recruiter Profile"
                            className={`w-full flex items-center space-x-3 text-left rounded-lg p-1.5 -m-1.5 hover:bg-white/10 transition-colors cursor-pointer ${sidebarCollapsed ? 'md:justify-center md:space-x-0' : ''}`}
                        >
                            <div className="w-8 h-8 rounded-full bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center text-white font-bold text-xs shrink-0" title={user?.name || 'Talent Lead'}>
                                {user?.name ? user.name.charAt(0).toUpperCase() : (!authLoading ? 'R' : '')}
                            </div>
                            <div className={`overflow-hidden ${sidebarCollapsed ? 'md:hidden' : ''}`}>
                                {!user && authLoading ? (
                                    <div className="space-y-1.5 py-0.5">
                                        <div className="h-3.5 w-24 rounded bg-white/15 animate-pulse" />
                                        <div className="h-2.5 w-28 rounded bg-indigo-300/20 animate-pulse" />
                                    </div>
                                ) : (
                                    <>
                                        <p className="text-xs font-bold text-white truncate">{user?.name || 'Talent Lead'}</p>
                                        <p className="text-[10px] text-indigo-300 truncate">{user?.designation || 'Campus Recruitment Head'}</p>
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
                                <h1 className="text-base md:text-xl font-bold text-gray-900 leading-tight">
                                    {activeTab === 'overview' && 'Executive Overview & Pipeline'}
                                    {activeTab === 'profile' && 'Profile, Company & Security (UC-15)'}
                                    {activeTab === 'skills' && 'Industry Skill Requirement Mapping (UC-16)'}
                                    {activeTab === 'opportunities' && 'Opportunity Postings Hub (UC-17 & UC-18)'}
                                    {activeTab === 'talent' && 'Candidate Discovery & Shortlisting (UC-19 & UC-20)'}
                                    {activeTab === 'collaboration' && 'Academia–Industry Collaboration (UC-21 to UC-24)'}
                                    {activeTab === 'notices' && 'Campus Notices & Circulars'}
                                    {!['overview', 'profile', 'skills', 'opportunities', 'talent', 'collaboration', 'notices'].includes(activeTab) && (sidebarItems.find((i) => i.id === activeTab)?.label || 'Recruiter Suite')}
                                </h1>
                                <p className="text-[11px] md:text-xs text-gray-500 hidden sm:block">
                                    {activeTab === 'overview' && 'Comprehensive hiring pipeline, candidate volume, and recruitment metrics'}
                                    {activeTab === 'profile' && 'Verified company profile, recruiter credentials & password settings'}
                                    {activeTab === 'skills' && 'Role skill matrices that directly feed the student Skill-Gap Engine'}
                                    {activeTab === 'opportunities' && 'Post and manage job & internship openings with eligibility criteria'}
                                    {activeTab === 'talent' && 'Active talent pool search with privacy protection & one-click shortlisting'}
                                    {activeTab === 'collaboration' && 'College partnerships, student mentorship, curriculum advisory & real-world capstones'}
                                    {activeTab === 'notices' && 'Official TPO & platform announcements for recruitment partners'}
                                    {!['overview', 'profile', 'skills', 'opportunities', 'talent', 'collaboration', 'notices'].includes(activeTab) && 'Real-time enterprise campus hiring operations & AI intelligence'}
                                </p>
                            </div>
                        </div>

                        {/* Top Right Quick Actions */}
                        <div className="flex items-center space-x-2 md:space-x-3">
                            {/* Recruiter Notification Bell beside Post Opportunity */}
                            <div ref={recruiterNotifRef} className="relative">
                                <button
                                    type="button"
                                    onClick={() => setIsRecruiterNotifOpen(prev => !prev)}
                                    className="relative p-2 bg-white hover:bg-gray-100 text-gray-700 border border-gray-200 rounded-xl transition-all cursor-pointer shadow-sm active:scale-95"
                                    title="Notifications & Campus Circulars"
                                    aria-label="Notifications"
                                >
                                    <Bell className="w-4 h-4 text-indigo-700" />
                                    {recruiterUnreadCount > 0 && (
                                        <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 bg-red-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-white shadow-sm">
                                            {recruiterUnreadCount > 9 ? '9+' : recruiterUnreadCount}
                                        </span>
                                    )}
                                </button>

                                <AnimatePresence>
                                    {isRecruiterNotifOpen && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 8, scale: 0.96 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={{ opacity: 0, y: 8, scale: 0.96 }}
                                            transition={{ duration: 0.15 }}
                                            className="absolute top-full mt-2.5 right-0 w-[320px] sm:w-[390px] bg-white border border-gray-200 rounded-2xl shadow-2xl overflow-hidden z-50 text-left"
                                        >
                                            <div className="p-3.5 border-b border-gray-100 bg-slate-50 flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <Bell className="w-4 h-4 text-indigo-700" />
                                                    <h3 className="font-bold text-xs sm:text-sm text-gray-900">Recruiter Notifications</h3>
                                                    {recruiterUnreadCount > 0 && (
                                                        <span className="text-[10px] bg-red-50 text-red-600 border border-red-200 px-2 py-0.5 rounded-full font-bold">
                                                            {recruiterUnreadCount} unread
                                                        </span>
                                                    )}
                                                </div>
                                                {recruiterUnreadCount > 0 && (
                                                    <button
                                                        type="button"
                                                        onClick={markAllRecruiterNotifsRead}
                                                        className="text-xs text-indigo-700 hover:text-indigo-900 font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                                                    >
                                                        <CheckCheck className="w-3.5 h-3.5" />
                                                        <span>Mark all read</span>
                                                    </button>
                                                )}
                                            </div>

                                            <div className="max-h-[340px] overflow-y-auto divide-y divide-gray-100 slim-scrollbar">
                                                {recruiterNotifs.length === 0 ? (
                                                    <div className="py-10 px-4 text-center text-gray-400">
                                                        <Bell className="w-7 h-7 mx-auto mb-2 text-gray-300 stroke-1" />
                                                        <p className="text-xs font-medium text-gray-500">No notifications yet</p>
                                                        <p className="text-[11px] text-gray-400 mt-0.5">Campus drive updates &amp; circulars appear here.</p>
                                                    </div>
                                                ) : (
                                                    recruiterNotifs.map(notif => {
                                                        const isRead = isRecruiterNotifRead(notif);
                                                        return (
                                                            <div
                                                                key={notif._id}
                                                                onClick={() => handleRecruiterNotifClick(notif)}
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
                                                                    <div className="flex items-center justify-between gap-2">
                                                                        <p className={`text-xs truncate ${!isRead ? 'font-bold text-gray-900' : 'font-semibold text-gray-700'}`}>
                                                                            {notif.title}
                                                                        </p>
                                                                        {!isRead && <span className="w-2 h-2 rounded-full bg-red-600 shrink-0" />}
                                                                    </div>
                                                                    <p className="text-[11px] text-gray-500 line-clamp-2 mt-0.5">{notif.description}</p>
                                                                    <p className="text-[10px] text-gray-400 mt-1">
                                                                        {notif.createdAt ? new Date(notif.createdAt).toLocaleString() : 'Recent'}
                                                                    </p>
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
                                onClick={() => setShowPostModal(true)}
                                className="px-3 py-1.5 md:px-4 md:py-2 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
                            >
                                <Plus className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Post Opportunity</span>
                            </button>
                            <button
                                onClick={() => setShowSkillModal(true)}
                                className="px-3 py-1.5 md:px-4 md:py-2 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all cursor-pointer"
                            >
                                <Cpu className="w-3.5 h-3.5" />
                                <span className="hidden md:inline">Map Skills</span>
                            </button>
                            <button
                                onClick={() => { setActiveTab('collaboration'); setCollabSubTab('problems'); setShowProblemModal(true); }}
                                className="hidden lg:flex px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-xs font-bold items-center space-x-1.5 transition-all cursor-pointer"
                            >
                                <Award className="w-3.5 h-3.5" />
                                <span>Post Capstone</span>
                            </button>
                        </div>
                    </header>

                    {/* Scrollable Content Container */}
                    <main className="flex-1 overflow-y-auto p-4 md:p-8 space-y-8 slim-scrollbar relative">
                        <AnimatePresence mode="wait">
                            {/* ============================================================ */}
                            {/* 1. EXECUTIVE OVERVIEW & HIRING PIPELINE */}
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
                                {/* Top KPI Cards */}
                                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                                    <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                                        <div className="flex items-center justify-between">
                                            <span className="text-[11px] font-semibold text-gray-500 uppercase">Active Openings</span>
                                            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><Briefcase className="w-4 h-4" /></div>
                                        </div>
                                        <div className="mt-2">
                                            <span className="text-2xl font-black text-gray-900">{metrics.activePostings}</span>
                                            <span className="text-[10px] text-emerald-600 block font-semibold mt-0.5">Live on Portal</span>
                                        </div>
                                    </div>

                                    <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                                        <div className="flex items-center justify-between">
                                            <span className="text-[11px] font-semibold text-gray-500 uppercase">Applications</span>
                                            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg"><Layers className="w-4 h-4" /></div>
                                        </div>
                                        <div className="mt-2">
                                            <span className="text-2xl font-black text-indigo-700">{metrics.totalApplicants}</span>
                                            <span className="text-[10px] text-gray-400 block font-medium mt-0.5">Received to Date</span>
                                        </div>
                                    </div>

                                    <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                                        <div className="flex items-center justify-between">
                                            <span className="text-[11px] font-semibold text-gray-500 uppercase">Shortlisted</span>
                                            <div className="p-2 bg-purple-50 text-purple-600 rounded-lg"><UserCheck className="w-4 h-4" /></div>
                                        </div>
                                        <div className="mt-2">
                                            <span className="text-2xl font-black text-purple-700">{metrics.shortlistedCandidates}</span>
                                            <span className="text-[10px] text-purple-600 block font-semibold mt-0.5">Ready for Next Round</span>
                                        </div>
                                    </div>

                                    <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                                        <div className="flex items-center justify-between">
                                            <span className="text-[11px] font-semibold text-gray-500 uppercase">Interviews</span>
                                            <div className="p-2 bg-amber-50 text-amber-600 rounded-lg"><Calendar className="w-4 h-4" /></div>
                                        </div>
                                        <div className="mt-2">
                                            <span className="text-2xl font-black text-amber-700">{metrics.interviewsScheduled}</span>
                                            <span className="text-[10px] text-amber-600 block font-semibold mt-0.5">Active Schedules</span>
                                        </div>
                                    </div>

                                    <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                                        <div className="flex items-center justify-between">
                                            <span className="text-[11px] font-semibold text-gray-500 uppercase">Offers Extended</span>
                                            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg"><CheckCircle2 className="w-4 h-4" /></div>
                                        </div>
                                        <div className="mt-2">
                                            <span className="text-2xl font-black text-emerald-700">{metrics.offersExtended}</span>
                                            <span className="text-[10px] text-emerald-600 block font-semibold mt-0.5">Pre-Placement & Full</span>
                                        </div>
                                    </div>

                                    <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                                        <div className="flex items-center justify-between">
                                            <span className="text-[11px] font-semibold text-gray-500 uppercase">Talent Reach</span>
                                            <div className="p-2 bg-rose-50 text-rose-600 rounded-lg"><Users className="w-4 h-4" /></div>
                                        </div>
                                        <div className="mt-2">
                                            <span className="text-2xl font-black text-rose-700">{metrics.totalTalentPool}+</span>
                                            <span className="text-[10px] text-rose-600 block font-semibold mt-0.5">Verified Profiles</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Pipeline Funnel & Academia Overview */}
                                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                    <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
                                        <div className="flex justify-between items-center mb-6">
                                            <div>
                                                <h3 className="text-base font-bold text-gray-900">Selection Funnel Progress</h3>
                                                <p className="text-xs text-gray-500">Live applicant throughput across stages</p>
                                            </div>
                                            <span className="px-3 py-1 bg-indigo-50 text-indigo-700 rounded-full text-xs font-bold border border-indigo-200">
                                                Match Score: {metrics.averageMatchScore}
                                            </span>
                                        </div>

                                        <div className="space-y-4">
                                            {pipeline.map((p, idx) => (
                                                <div key={idx} className="space-y-1.5">
                                                    <div className="flex justify-between text-xs font-semibold">
                                                        <span className="text-gray-700">{p.stage}</span>
                                                        <span className="text-gray-900 font-bold">{p.count} candidates</span>
                                                    </div>
                                                    <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                                                        <div 
                                                            className={`${p.color} h-3 rounded-full transition-all duration-700`}
                                                            style={{ width: `${Math.max(12, (p.count / metrics.totalApplicants) * 100)}%` }}
                                                        ></div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Academia-Industry Highlights */}
                                    <div className="bg-gradient-to-br from-[#0f172a] via-[#1e1b4b] to-[#1e3a8a] text-white p-6 rounded-2xl shadow-sm flex flex-col justify-between">
                                        <div>
                                            <div className="flex items-center space-x-2 text-indigo-300 mb-2">
                                                <Handshake className="w-5 h-5 text-amber-400" />
                                                <span className="text-xs font-bold uppercase tracking-wider">Academia Collaboration</span>
                                            </div>
                                            <h4 className="text-lg font-extrabold text-white">Active College Partnerships</h4>
                                            <p className="text-xs text-indigo-200 mt-2 leading-relaxed">
                                                Collaborating with verified universities for recruitment drives, industry-mentored capstones, and modern curriculum electives.
                                            </p>

                                            <div className="grid grid-cols-3 gap-2 mt-6">
                                                <div className="bg-white/10 p-2.5 rounded-xl text-center border border-white/10">
                                                    <span className="text-xl font-bold text-amber-400">{metrics.partnerCollegesCount}</span>
                                                    <span className="text-[10px] text-gray-300 block">MoU Colleges</span>
                                                </div>
                                                <div className="bg-white/10 p-2.5 rounded-xl text-center border border-white/10">
                                                    <span className="text-xl font-bold text-emerald-400">{metrics.mentorshipTeamsCount}</span>
                                                    <span className="text-[10px] text-gray-300 block">Mentored Teams</span>
                                                </div>
                                                <div className="bg-white/10 p-2.5 rounded-xl text-center border border-white/10">
                                                    <span className="text-xl font-bold text-blue-400">{metrics.activeProblemStatements}</span>
                                                    <span className="text-[10px] text-gray-300 block">Live Problems</span>
                                                </div>
                                            </div>
                                        </div>

                                        <button
                                            onClick={() => setActiveTab('collaboration')}
                                            className="mt-6 w-full py-2.5 bg-amber-400 hover:bg-amber-300 text-black font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center space-x-2 cursor-pointer"
                                        >
                                            <span>Manage Collaboration Hub</span>
                                            <ChevronRight className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>

                                {/* Active Postings Preview */}
                                <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
                                    <div className="flex justify-between items-center mb-4">
                                        <h3 className="text-base font-bold text-gray-900">Current Job & Internship Openings</h3>
                                        <button onClick={() => setActiveTab('opportunities')} className="text-xs font-bold text-indigo-600 hover:text-indigo-800">
                                            View All Postings →
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        {opportunities.slice(0, 3).map((opp, idx) => (
                                            <div key={idx} className="border border-gray-100 bg-gray-50/50 p-4 rounded-xl space-y-2 hover:bg-white hover:shadow-sm transition-all">
                                                <div className="flex justify-between items-start">
                                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${opp.type === 'Internship' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'}`}>
                                                        {opp.type}
                                                    </span>
                                                    <span className="text-xs font-semibold text-gray-500">{opp.applicantsCount || 0} Applicants</span>
                                                </div>
                                                <h4 className="font-bold text-sm text-gray-900 line-clamp-1">{opp.title}</h4>
                                                <p className="text-xs text-gray-500">{opp.location} • {opp.stipendOrSalary}</p>
                                                <div className="flex flex-wrap gap-1 pt-1">
                                                    {(opp.requiredSkills || []).slice(0, 3).map((sk, sIdx) => (
                                                        <span key={sIdx} className="text-[10px] bg-white border border-gray-200 px-1.5 py-0.5 rounded text-gray-600">
                                                            {sk.name || sk}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                </motion.div>
                            )}

                            {/* ============================================================ */}
                            {/* 2. COMPANY PROFILE & REGISTRATION (UC-15) */}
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
                                <div className="bg-white rounded-2xl border border-gray-200 p-6 md:p-8 shadow-sm">
                                    <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-gray-100 pb-6 gap-4">
                                        <div className="flex items-center space-x-4">
                                            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white font-extrabold text-2xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
                                                {(profileData?.companyName || user?.companyName || 'A').charAt(0)}
                                            </div>
                                            <div>
                                                <div className="flex items-center space-x-2">
                                                    <h2 className="text-2xl font-black text-gray-900">{profileData?.companyName || user?.companyName || 'Azisly Technologies'}</h2>
                                                    <span className="bg-emerald-50 text-emerald-700 text-xs font-bold px-2.5 py-0.5 rounded-full border border-emerald-200 flex items-center space-x-1">
                                                        <ShieldCheck className="w-3.5 h-3.5" />
                                                        <span>Verified Company</span>
                                                    </span>
                                                </div>
                                                <p className="text-xs text-gray-500 mt-1 flex items-center space-x-3">
                                                    <span>CIN: {profileData?.cin || 'U72900HR2021PTC098231'}</span>
                                                    <span>•</span>
                                                    <span>Domain: {profileData?.industryDomain || 'Enterprise Software & Cloud AI'}</span>
                                                    <span>•</span>
                                                    <span>{profileData?.companySize || '500-1000 employees'}</span>
                                                </p>
                                            </div>
                                        </div>

                                        <button 
                                            type="button"
                                            onClick={() => {
                                                setProfileFeedback(null);
                                                setIsEditingProfile(prev => !prev);
                                            }}
                                            className="px-4 py-2 border border-indigo-200 text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5"
                                        >
                                            <Pencil className="w-3.5 h-3.5" />
                                            <span>{isEditingProfile ? 'Close Editor' : 'Edit Profile & Account'}</span>
                                        </button>
                                    </div>

                                    {profileFeedback && (
                                        <div className={`mt-4 px-4 py-2.5 rounded-xl text-xs font-semibold border flex items-center gap-2 ${
                                            profileFeedback.type === 'success'
                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                : 'bg-rose-50 text-rose-700 border-rose-200'
                                        }`}>
                                            {profileFeedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
                                            <span>{profileFeedback.text}</span>
                                        </div>
                                    )}

                                    {isEditingProfile && (
                                        <form onSubmit={handleSaveRecruiterProfile} className="mt-6 p-5 bg-slate-50 border border-indigo-100 rounded-2xl space-y-4">
                                            <div className="flex items-center justify-between border-b border-indigo-100 pb-2.5">
                                                <h3 className="text-sm font-bold text-indigo-950 flex items-center gap-2">
                                                    <User className="w-4 h-4 text-indigo-600" />
                                                    <span>Update Recruiter &amp; Company Profile (MongoDB)</span>
                                                </h3>
                                            </div>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
                                                <div>
                                                    <label className="font-semibold text-gray-700 block mb-1">Recruiter Name *</label>
                                                    <input type="text" required value={accountForm.name} onChange={(e) => setAccountForm(p => ({ ...p, name: e.target.value }))} className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                                                </div>
                                                <div>
                                                    <label className="font-semibold text-gray-700 block mb-1">Official Email *</label>
                                                    <input type="email" required value={accountForm.email} onChange={(e) => setAccountForm(p => ({ ...p, email: e.target.value }))} className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                                                </div>
                                                <div>
                                                    <label className="font-semibold text-gray-700 block mb-1">Designation</label>
                                                    <input type="text" value={accountForm.designation} onChange={(e) => setAccountForm(p => ({ ...p, designation: e.target.value }))} placeholder="e.g. Campus Recruitment Lead" className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                                                </div>
                                                <div>
                                                    <label className="font-semibold text-gray-700 block mb-1">Company Name</label>
                                                    <input type="text" value={accountForm.companyName} onChange={(e) => setAccountForm(p => ({ ...p, companyName: e.target.value }))} className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                                                </div>
                                                <div>
                                                    <label className="font-semibold text-gray-700 block mb-1">Industry Domain</label>
                                                    <input type="text" value={accountForm.industryDomain} onChange={(e) => setAccountForm(p => ({ ...p, industryDomain: e.target.value }))} className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                                                </div>
                                                <div>
                                                    <label className="font-semibold text-gray-700 block mb-1">Corporate Phone</label>
                                                    <input type="text" value={accountForm.corporatePhone} onChange={(e) => setAccountForm(p => ({ ...p, corporatePhone: e.target.value, phone: e.target.value }))} className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                                                </div>
                                                <div>
                                                    <label className="font-semibold text-gray-700 block mb-1">Website</label>
                                                    <input type="text" value={accountForm.website} onChange={(e) => setAccountForm(p => ({ ...p, website: e.target.value }))} className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                                                </div>
                                                <div>
                                                    <label className="font-semibold text-gray-700 block mb-1">Headquarters</label>
                                                    <input type="text" value={accountForm.headquarters} onChange={(e) => setAccountForm(p => ({ ...p, headquarters: e.target.value }))} className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                                                </div>
                                                <div>
                                                    <label className="font-semibold text-gray-700 block mb-1">Company Size</label>
                                                    <input type="text" value={accountForm.companySize} onChange={(e) => setAccountForm(p => ({ ...p, companySize: e.target.value }))} className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                                                </div>
                                                <div className="sm:col-span-2 md:col-span-3">
                                                    <label className="font-semibold text-gray-700 block mb-1">About Company</label>
                                                    <textarea rows={2} value={accountForm.description} onChange={(e) => setAccountForm(p => ({ ...p, description: e.target.value }))} className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                                                </div>
                                            </div>
                                            <div className="flex justify-end gap-2">
                                                <button type="button" onClick={() => setIsEditingProfile(false)} className="px-4 py-2 rounded-xl bg-white border border-gray-200 text-gray-700 text-xs font-semibold cursor-pointer">Cancel</button>
                                                <button type="submit" disabled={savingProfile} className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60">
                                                    <Save className="w-3.5 h-3.5" />
                                                    <span>{savingProfile ? 'Saving...' : 'Save Changes'}</span>
                                                </button>
                                            </div>
                                        </form>
                                    )}

                                    {/* Company Details Grid */}
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 py-6 border-b border-gray-100">
                                        <div className="space-y-1">
                                            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Corporate Website</span>
                                            <p className="text-sm font-semibold text-indigo-600 flex items-center space-x-1">
                                                <Globe className="w-4 h-4 text-gray-400" />
                                                <a href={profileData?.website || '#'} target="_blank" rel="noreferrer" className="hover:underline">
                                                    {profileData?.website || 'https://azisly.example.com'}
                                                </a>
                                            </p>
                                        </div>

                                        <div className="space-y-1">
                                            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Contact Email & Phone</span>
                                            <p className="text-sm font-semibold text-gray-800 flex items-center space-x-1">
                                                <Mail className="w-4 h-4 text-gray-400" />
                                                <span>{profileData?.contactEmail || user?.email || 'careers@azisly.example.com'}</span>
                                            </p>
                                            <p className="text-xs text-gray-500 flex items-center space-x-1">
                                                <Phone className="w-3.5 h-3.5 text-gray-400" />
                                                <span>{profileData?.corporatePhone || '+91 (011) 4892-3000'}</span>
                                            </p>
                                        </div>

                                        <div className="space-y-1">
                                            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Headquarters & Locations</span>
                                            <p className="text-sm font-semibold text-gray-800 flex items-center space-x-1">
                                                <MapPin className="w-4 h-4 text-gray-400" />
                                                <span>{profileData?.headquarters || 'Cyber City, Gurugram, India'}</span>
                                            </p>
                                            <p className="text-xs text-gray-500">Hubs: Bangalore • Hyderabad • Pune</p>
                                        </div>
                                    </div>

                                    {/* Description */}
                                    <div className="py-6 border-b border-gray-100 space-y-2">
                                        <h3 className="text-sm font-bold text-gray-900">About Company</h3>
                                        <p className="text-xs text-gray-600 leading-relaxed max-w-4xl">
                                            {profileData?.description || 'Azisly Technologies builds enterprise-grade cloud automation, data streaming, and scalable AI infrastructure products. We partner closely with university placement cells and student developer teams to identify top-tier engineering talent early.'}
                                        </p>
                                    </div>

                                    {/* Areas of Collaboration */}
                                    <div className="py-6 space-y-3">
                                        <h3 className="text-sm font-bold text-gray-900">Active Areas of Institutional Collaboration (UC-15)</h3>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                                            {[
                                                'Campus Recruitment Drives',
                                                'Paid Summer & Winter Internships',
                                                'Student Capstone Mentorship',
                                                'Curriculum Design Advisory',
                                                'Industrial Problem Statements / Hackathons',
                                                'Guest Lectures & Tech Workshops'
                                            ].map((area, idx) => (
                                                <div key={idx} className="flex items-center space-x-2.5 p-3 rounded-xl bg-gray-50 border border-gray-200">
                                                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                                    <span className="text-xs font-semibold text-gray-800">{area}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                {/* Recruiter Account Security & Change Password */}
                                <form onSubmit={handleUpdateRecruiterPassword} className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-4">
                                    <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
                                        <KeyRound className="w-5 h-5 text-amber-600" />
                                        <div>
                                            <h3 className="text-sm font-bold text-gray-900">Recruiter Account Password &amp; Security</h3>
                                            <p className="text-[11px] text-gray-500">Update your login password directly in the CareerSync database</p>
                                        </div>
                                    </div>

                                    {passwordFeedback && (
                                        <div className={`px-4 py-2.5 rounded-xl text-xs font-semibold border flex items-center gap-2 ${
                                            passwordFeedback.type === 'success'
                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                : 'bg-rose-50 text-rose-700 border-rose-200'
                                        }`}>
                                            {passwordFeedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
                                            <span>{passwordFeedback.text}</span>
                                        </div>
                                    )}

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                                        <div>
                                            <label className="font-semibold text-gray-700 block mb-1">Current Password *</label>
                                            <div className="relative">
                                                <input type={showPasswords.current ? 'text' : 'password'} required value={passwordForm.currentPassword} onChange={(e) => setPasswordForm(p => ({ ...p, currentPassword: e.target.value }))} placeholder="Enter current password" className="w-full pl-3 pr-9 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                                                <button type="button" onClick={() => setShowPasswords(p => ({ ...p, current: !p.current }))} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 cursor-pointer">
                                                    {showPasswords.current ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                                </button>
                                            </div>
                                        </div>
                                        <div>
                                            <label className="font-semibold text-gray-700 block mb-1">New Password *</label>
                                            <div className="relative">
                                                <input type={showPasswords.next ? 'text' : 'password'} required minLength={6} value={passwordForm.newPassword} onChange={(e) => setPasswordForm(p => ({ ...p, newPassword: e.target.value }))} placeholder="Minimum 6 characters" className="w-full pl-3 pr-9 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                                                <button type="button" onClick={() => setShowPasswords(p => ({ ...p, next: !p.next }))} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 cursor-pointer">
                                                    {showPasswords.next ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                                </button>
                                            </div>
                                        </div>
                                        <div>
                                            <label className="font-semibold text-gray-700 block mb-1">Confirm New Password *</label>
                                            <div className="relative">
                                                <input type={showPasswords.confirm ? 'text' : 'password'} required minLength={6} value={passwordForm.confirmPassword} onChange={(e) => setPasswordForm(p => ({ ...p, confirmPassword: e.target.value }))} placeholder="Re-enter new password" className="w-full pl-3 pr-9 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                                                <button type="button" onClick={() => setShowPasswords(p => ({ ...p, confirm: !p.confirm }))} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 cursor-pointer">
                                                    {showPasswords.confirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex justify-end">
                                        <button type="submit" disabled={savingPassword} className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60">
                                            <ShieldCheck className="w-4 h-4" />
                                            <span>{savingPassword ? 'Updating Password...' : 'Update Password'}</span>
                                        </button>
                                    </div>
                                </form>
                                </motion.div>
                            )}

                            {/* ============================================================ */}
                            {/* 3. INDUSTRY SKILL REQUIREMENT MAPPING (UC-16) */}
                            {/* ============================================================ */}
                            {activeTab === 'skills' && (
                                <motion.div
                                    key="skills"
                                    initial={{ opacity: 0, y: 15, scale: 0.99 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -10, scale: 0.99 }}
                                    transition={{ duration: 0.25, ease: "easeOut" }}
                                    className="space-y-6"
                                >
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <div>
                                        <h2 className="text-xl font-extrabold text-gray-900">Industry Skill Requirement Mapping (UC-16)</h2>
                                        <p className="text-xs text-gray-500">
                                            Specify skills and proficiency benchmarks for roles. This data directly feeds CareerSync's Student Skill-Gap Engine!
                                        </p>
                                    </div>
                                    <button
                                        onClick={() => setShowSkillModal(true)}
                                        className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-xs font-bold flex items-center space-x-2 shadow-md shadow-purple-600/20 cursor-pointer"
                                    >
                                        <Plus className="w-4 h-4" />
                                        <span>Map New Role Skills</span>
                                    </button>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    {skillMappings.map((skm, idx) => (
                                        <div key={idx} className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-4 hover:shadow-md transition-shadow">
                                            <div className="flex justify-between items-start">
                                                <div>
                                                    <h3 className="font-extrabold text-base text-gray-900">{skm.role}</h3>
                                                    <span className="text-[11px] text-gray-500 font-medium">{skm.department} • {skm.experienceLevel}</span>
                                                </div>
                                                <span className="px-2.5 py-1 bg-purple-50 text-purple-700 rounded-lg text-xs font-bold border border-purple-200">
                                                    {skm.activeOpenings} Openings
                                                </span>
                                            </div>

                                            {/* Skill List with levels */}
                                            <div className="space-y-2 pt-2 border-t border-gray-100">
                                                <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Required Skills & Levels</span>
                                                <div className="space-y-1.5">
                                                    {skm.requiredSkills.map((sk, sIdx) => (
                                                        <div key={sIdx} className="flex justify-between items-center text-xs bg-gray-50 px-2.5 py-1.5 rounded-lg border border-gray-100">
                                                            <span className="font-bold text-gray-800">{sk.name}</span>
                                                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                                                sk.level === 'Advanced' ? 'bg-rose-100 text-rose-700' :
                                                                sk.level === 'Intermediate' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'
                                                            }`}>
                                                                {sk.level} ({sk.weight})
                                                            </span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Feed Insight */}
                                            <div className="bg-purple-50/70 p-3 rounded-xl border border-purple-200/60 text-xs text-purple-900 space-y-1">
                                                <div className="flex items-center space-x-1.5 font-bold">
                                                    <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                                                    <span>Skill-Gap Engine Connection</span>
                                                </div>
                                                <p className="text-[11px] text-purple-800">
                                                    Feeds gap benchmark for <strong className="font-bold">{skm.targetStudentsCount} students</strong>. Current cohort readiness: <strong className="font-bold">{skm.averageReadiness}</strong>.
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                </motion.div>
                            )}

                            {/* ============================================================ */}
                            {/* 4. OPPORTUNITIES HUB: JOBS & INTERNSHIPS (UC-17 & UC-18) */}
                            {/* ============================================================ */}
                            {activeTab === 'opportunities' && (
                                <motion.div
                                    key="opportunities"
                                    initial={{ opacity: 0, y: 15, scale: 0.99 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -10, scale: 0.99 }}
                                    transition={{ duration: 0.25, ease: "easeOut" }}
                                    className="space-y-6"
                                >
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <div>
                                        <h2 className="text-xl font-extrabold text-gray-900">Opportunities Hub (UC-17 & UC-18)</h2>
                                        <p className="text-xs text-gray-500">
                                            Post and manage paid internships (UC-17) and full-time placement drives (UC-18) with eligibility requirements.
                                        </p>
                                    </div>
                                    <div className="flex items-center space-x-3">
                                        <div className="flex bg-gray-200 p-1 rounded-xl">
                                            {['all', 'Internship', 'Placement'].map((type) => (
                                                <button
                                                    key={type}
                                                    onClick={() => setOppFilterType(type)}
                                                    className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                                                        oppFilterType === type ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
                                                    }`}
                                                >
                                                    {type === 'all' ? 'All Postings' : type === 'Internship' ? 'Internships (UC-17)' : 'Jobs / Placement (UC-18)'}
                                                </button>
                                            ))}
                                        </div>
                                        <button
                                            onClick={() => setShowPostModal(true)}
                                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-md shadow-indigo-600/20 cursor-pointer"
                                        >
                                            <Plus className="w-4 h-4" />
                                            <span>Post Opportunity</span>
                                        </button>
                                    </div>
                                </div>

                                <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm">
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left border-collapse text-xs">
                                            <thead>
                                                <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-bold uppercase tracking-wider">
                                                    <th className="py-3.5 px-6">Role & Type</th>
                                                    <th className="py-3.5 px-6">Location & Work Mode</th>
                                                    <th className="py-3.5 px-6">Stipend / CTC</th>
                                                    <th className="py-3.5 px-6">Eligibility & Openings</th>
                                                    <th className="py-3.5 px-6">Required Skills</th>
                                                    <th className="py-3.5 px-6">Applicants</th>
                                                    <th className="py-3.5 px-6">Status</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100">
                                                {filteredOpportunities.map((opp, idx) => (
                                                    <tr key={idx} className="hover:bg-gray-50/80 transition-colors">
                                                        <td className="py-4 px-6">
                                                            <p className="font-extrabold text-sm text-gray-900">{opp.title}</p>
                                                            <span className={`inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded ${
                                                                opp.type === 'Internship' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                                                            }`}>
                                                                {opp.type} ({opp.duration || '6 Mos'})
                                                            </span>
                                                        </td>
                                                        <td className="py-4 px-6 text-gray-700">
                                                            <p className="font-semibold">{opp.location}</p>
                                                            <span className="text-[11px] text-gray-400">{opp.workMode}</span>
                                                        </td>
                                                        <td className="py-4 px-6 font-bold text-gray-900">
                                                            {opp.stipendOrSalary}
                                                        </td>
                                                        <td className="py-4 px-6 text-gray-600">
                                                            <p className="font-semibold text-gray-800">{opp.openings || 1} Openings</p>
                                                            <span className="text-[11px] text-gray-500">Min CGPA: {opp.eligibilityCriteria?.minCgpa || 6.5}+</span>
                                                        </td>
                                                        <td className="py-4 px-6">
                                                            <div className="flex flex-wrap gap-1 max-w-xs">
                                                                {(opp.requiredSkills || []).map((sk, sIdx) => (
                                                                    <span key={sIdx} className="text-[10px] font-semibold bg-gray-100 text-gray-700 px-1.5 py-0.5 rounded">
                                                                        {sk.name || sk}
                                                                    </span>
                                                                ))}
                                                            </div>
                                                        </td>
                                                        <td className="py-4 px-6">
                                                            <span className="font-black text-sm text-indigo-700">{opp.applicantsCount || 0}</span>
                                                            <span className="text-[11px] text-gray-400 block">Submissions</span>
                                                        </td>
                                                        <td className="py-4 px-6">
                                                            <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-full font-bold text-[10px]">
                                                                {opp.status || 'Open'}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                                </motion.div>
                            )}

                            {/* ============================================================ */}
                            {/* 5. CANDIDATE DISCOVERY & SHORTLISTING (UC-19 & UC-20) */}
                            {/* ============================================================ */}
                            {activeTab === 'talent' && (
                                <motion.div
                                    key="talent"
                                    initial={{ opacity: 0, y: 15, scale: 0.99 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -10, scale: 0.99 }}
                                    transition={{ duration: 0.25, ease: "easeOut" }}
                                    className="space-y-6"
                                >
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <div>
                                        <h2 className="text-xl font-extrabold text-gray-900">Candidate Discovery & Shortlisting (UC-19 & UC-20)</h2>
                                        <p className="text-xs text-gray-500">
                                            Search institutional talent pool by skills, branch, & CGPA. Privacy protection enabled as per institutional consent policies.
                                        </p>
                                    </div>
                                    <div className="bg-indigo-50 px-3.5 py-2 rounded-xl border border-indigo-200 text-xs font-semibold text-indigo-800 flex items-center space-x-2">
                                        <Sparkles className="w-4 h-4 text-indigo-600" />
                                        <span>Criteria: Python + SQL + Power BI → <strong>47 Eligible Candidates</strong></span>
                                    </div>
                                </div>

                                {/* Filters Bar */}
                                <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm flex flex-wrap items-center gap-3">
                                    <div className="flex items-center space-x-2 text-xs font-bold text-gray-600">
                                        <Filter className="w-4 h-4 text-indigo-600" />
                                        <span>Filters:</span>
                                    </div>

                                    <select
                                        value={talentSkillFilter}
                                        onChange={(e) => setTalentSkillFilter(e.target.value)}
                                        className="text-xs border border-gray-300 rounded-lg px-3 py-1.5 bg-gray-50 font-medium"
                                    >
                                        <option value="all">All Skills</option>
                                        <option value="Python">Python</option>
                                        <option value="SQL">SQL</option>
                                        <option value="React">React.js</option>
                                        <option value="AWS">AWS</option>
                                        <option value="Power BI">Power BI</option>
                                    </select>

                                    <select
                                        value={talentBranchFilter}
                                        onChange={(e) => setTalentBranchFilter(e.target.value)}
                                        className="text-xs border border-gray-300 rounded-lg px-3 py-1.5 bg-gray-50 font-medium"
                                    >
                                        <option value="all">All Departments</option>
                                        <option value="Computer Science">Computer Science & Eng</option>
                                        <option value="Information Technology">Information Tech</option>
                                        <option value="Electronics">Electronics & Comm</option>
                                    </select>

                                    <input
                                        type="number"
                                        placeholder="Min CGPA (e.g. 8.0)"
                                        step="0.1"
                                        value={talentMinCgpa}
                                        onChange={(e) => setTalentMinCgpa(e.target.value)}
                                        className="text-xs border border-gray-300 rounded-lg px-3 py-1.5 w-36 bg-gray-50"
                                    />

                                    <button 
                                        onClick={() => { setTalentSkillFilter('all'); setTalentBranchFilter('all'); setTalentMinCgpa(''); }}
                                        className="text-xs font-bold text-gray-500 hover:text-gray-800 ml-auto"
                                    >
                                        Reset Filters
                                    </button>
                                </div>

                                {/* Candidates Grid */}
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {filteredTalent.map((cand, idx) => (
                                        <div key={idx} className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-4 hover:shadow-md transition-shadow">
                                            <div className="flex justify-between items-start">
                                                <div>
                                                    <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                                                        ID: {cand.candidateId}
                                                    </span>
                                                    {cand.name && <h4 className="font-extrabold text-sm text-gray-900 mt-1.5">{cand.name}</h4>}
                                                    <h3 className={`font-bold text-xs text-indigo-800 ${cand.name ? 'mt-0.5' : 'mt-1.5 text-sm font-extrabold text-gray-900'}`}>{cand.department}</h3>
                                                    <p className="text-[11px] text-gray-500">{cand.college} • Batch {cand.graduationYear}</p>
                                                </div>
                                                <div className="text-right">
                                                    <span className="text-sm font-black text-gray-900">{cand.cgpa}</span>
                                                    <span className="text-[10px] text-gray-400 block font-semibold">CGPA</span>
                                                </div>
                                            </div>

                                            {/* Skills Badges */}
                                            <div className="space-y-1.5">
                                                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Verified Skills</span>
                                                <div className="flex flex-wrap gap-1">
                                                    {(Array.isArray(cand.skills) ? cand.skills : []).map((sk, sIdx) => (
                                                        <span key={sIdx} className="text-[10px] bg-gray-100 text-gray-700 px-2 py-0.5 rounded font-semibold">
                                                            {sk.name} ({sk.level})
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Projects & Certs */}
                                            <div className="bg-gray-50 p-2.5 rounded-xl border border-gray-100 text-xs text-gray-700 space-y-1">
                                                <p className="font-bold text-gray-900 text-[11px]">Top Project: {cand.topProject}</p>
                                                <p className="text-[10px] text-gray-500">Certs: {cand.certifications?.join(', ') || 'None listed'}</p>
                                            </div>

                                            {/* Readiness & Shortlist Action (UC-20) */}
                                            <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                                                <div>
                                                    <span className="text-[10px] text-gray-400 uppercase font-bold block">Skill Readiness</span>
                                                    <span className="text-xs font-black text-emerald-600">{cand.skillReadinessIndex}% Index</span>
                                                </div>

                                                <div className="flex items-center space-x-1.5">
                                                    {cand.status === 'Available' ? (
                                                        <button
                                                            onClick={() => handleShortlistCandidate(cand.candidateId, 'Shortlisted')}
                                                            className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm cursor-pointer"
                                                        >
                                                            Shortlist (UC-20)
                                                        </button>
                                                    ) : (
                                                        <span className="px-2.5 py-1 bg-purple-100 text-purple-800 rounded-lg text-xs font-bold">
                                                            {cand.status}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                    {filteredTalent.length === 0 && (
                                        <div className="col-span-full bg-white rounded-2xl border border-gray-200 p-8 text-center text-gray-400 text-xs">
                                            No students are currently visible under your recruiter visibility permissions or selected filters.
                                        </div>
                                    )}
                                </div>
                                </motion.div>
                            )}

                            {/* ============================================================ */}
                            {/* 6. ACADEMIA–INDUSTRY COLLABORATION (UC-21 TO UC-24) */}
                            {/* ============================================================ */}
                            {activeTab === 'collaboration' && (
                                <motion.div
                                    key="collaboration"
                                    initial={{ opacity: 0, y: 15, scale: 0.99 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -10, scale: 0.99 }}
                                    transition={{ duration: 0.25, ease: "easeOut" }}
                                    className="space-y-6"
                                >
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                        <div>
                                            <h2 className="text-xl font-extrabold text-gray-900">Academia–Industry Collaboration Hub</h2>
                                            <p className="text-xs text-gray-500">
                                                Institutional partnerships, industry mentorship, real-world capstone problem statements, and curriculum advisory.
                                            </p>
                                        </div>

                                        {/* Sub-tab Switcher */}
                                        <div className="flex bg-gray-200 p-1 rounded-xl">
                                            {[
                                                { id: 'partnerships', label: 'College Partnerships (UC-21)' },
                                                { id: 'mentorship', label: 'Mentorship (UC-22)' },
                                                { id: 'curriculum', label: 'Curriculum Advisory (UC-23)' },
                                                { id: 'problems', label: 'Real-World Problems (UC-24)' }
                                            ].map(tab => (
                                                <button
                                                    key={tab.id}
                                                    onClick={() => setCollabSubTab(tab.id)}
                                                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                                                        collabSubTab === tab.id ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
                                                    }`}
                                                >
                                                    {tab.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <AnimatePresence mode="wait">
                                        {/* UC-21: College Partnerships */}
                                        {collabSubTab === 'partnerships' && (
                                            <motion.div
                                                key="partnerships"
                                                initial={{ opacity: 0, y: 12 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, y: -10 }}
                                                transition={{ duration: 0.2 }}
                                                className="space-y-4"
                                            >
                                        <div className="flex justify-between items-center">
                                            <h3 className="font-bold text-sm text-gray-800">Active College MoUs & Collaboration Agreements (UC-21)</h3>
                                            <button
                                                onClick={() => setShowPartnershipModal(true)}
                                                className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5"
                                            >
                                                <Plus className="w-3.5 h-3.5" />
                                                <span>Propose College Partnership</span>
                                            </button>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                            {partnerships.map((p, idx) => (
                                                <div key={idx} className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-3">
                                                    <div className="flex justify-between items-start">
                                                        <div>
                                                            <h4 className="font-bold text-sm text-gray-900">{p.collegeName}</h4>
                                                            <span className="text-[10px] text-gray-500 font-medium">Code: {p.institutionCode}</span>
                                                        </div>
                                                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                                            p.status === 'Active MoU' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                                                        }`}>
                                                            {p.status}
                                                        </span>
                                                    </div>

                                                    <p className="text-xs font-semibold text-indigo-700">{p.partnershipType}</p>
                                                    <p className="text-[11px] text-gray-500">Contact: {p.contactPerson}</p>

                                                    <div className="flex flex-wrap gap-1 pt-1">
                                                        {(p.areas || []).map((area, aIdx) => (
                                                            <span key={aIdx} className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded font-medium">
                                                                {area}
                                                            </span>
                                                        ))}
                                                    </div>

                                                    <div className="pt-2 border-t border-gray-100 flex justify-between text-xs font-semibold">
                                                        <span className="text-gray-500">Students Hired via MoU</span>
                                                        <span className="text-gray-900 font-bold">{p.hiredCount} Candidates</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </motion.div>
                                )}

                                {/* UC-22: Industry Mentorship */}
                                {collabSubTab === 'mentorship' && (
                                    <motion.div
                                        key="mentorship"
                                        initial={{ opacity: 0, y: 12 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -10 }}
                                        transition={{ duration: 0.2 }}
                                        className="space-y-4"
                                    >
                                        <div className="flex justify-between items-center">
                                            <h3 className="font-bold text-sm text-gray-800">Assigned Student Project Teams & Mentorship Reviews (UC-22)</h3>
                                            <span className="text-xs font-semibold text-indigo-600">Company → Mentor → Student Team Pipeline</span>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            {mentorships.map((m, idx) => (
                                                <div key={idx} className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-4">
                                                    <div className="flex justify-between items-start">
                                                        <div>
                                                            <h4 className="font-extrabold text-base text-gray-900">{m.teamName}</h4>
                                                            <p className="text-xs font-semibold text-indigo-600">{m.projectTitle}</p>
                                                            <span className="text-[11px] text-gray-400">{m.college} • {m.membersCount} student members</span>
                                                        </div>
                                                        <span className="px-3 py-1 bg-indigo-50 text-indigo-700 rounded-full font-bold text-xs border border-indigo-200">
                                                            Readiness: {m.readinessScore}/100
                                                        </span>
                                                    </div>

                                                    <div className="space-y-1 text-xs">
                                                        <p className="text-gray-700"><strong>Assigned Mentor:</strong> {m.mentorName}</p>
                                                        <p className="text-gray-700"><strong>Current Milestone:</strong> {m.currentMilestone}</p>
                                                        <p className="text-gray-700"><strong>Status:</strong> <span className="font-bold text-emerald-600">{m.status}</span></p>
                                                    </div>

                                                    <div className="bg-gray-50 p-3 rounded-xl border border-gray-100 text-xs text-gray-600 italic">
                                                        "{m.feedback}"
                                                    </div>

                                                    <button
                                                        onClick={() => {
                                                            setMentorForm({ teamId: m.id, readinessScore: m.readinessScore, feedback: m.feedback, milestoneStatus: m.status });
                                                            setShowMentorFeedbackModal(true);
                                                        }}
                                                        className="w-full py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold border border-indigo-200 cursor-pointer"
                                                    >
                                                        Submit Milestone Review & Feedback
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </motion.div>
                                )}

                                {/* UC-23: Curriculum Advisory Feedback */}
                                {collabSubTab === 'curriculum' && (
                                    <motion.div
                                        key="curriculum"
                                        initial={{ opacity: 0, y: 12 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -10 }}
                                        transition={{ duration: 0.2 }}
                                        className="space-y-4"
                                    >
                                        <div className="flex justify-between items-center">
                                            <div>
                                                <h3 className="font-bold text-sm text-gray-800">Industry-Defined Curriculum Feedback (UC-23)</h3>
                                                <p className="text-xs text-gray-500">Provide demand intelligence to colleges when planning electives and training</p>
                                            </div>
                                            <button
                                                onClick={() => setShowCurriculumModal(true)}
                                                className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 cursor-pointer"
                                            >
                                                <Plus className="w-3.5 h-3.5" />
                                                <span>Submit Advisory Feedback</span>
                                            </button>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            {curriculumFeedbacks.map((cf, idx) => (
                                                <div key={idx} className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-4">
                                                    <div className="flex justify-between items-start">
                                                        <div>
                                                            <h4 className="font-bold text-base text-gray-900">{cf.industryDomain}</h4>
                                                            <p className="text-[11px] text-gray-500">Target: {cf.collegeTarget}</p>
                                                        </div>
                                                        <span className="px-2.5 py-1 bg-rose-100 text-rose-800 font-bold rounded-lg text-xs">
                                                            Demand Urgency: {cf.marketUrgency}
                                                        </span>
                                                    </div>

                                                    <div className="space-y-1">
                                                        <span className="text-[10px] font-bold text-gray-400 uppercase">Skills Increasing in Industry Demand:</span>
                                                        <div className="flex flex-wrap gap-1">
                                                            {cf.skillsDemanded.map((s, sIdx) => (
                                                                <span key={sIdx} className="text-xs font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded border border-indigo-100">
                                                                    {s}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    </div>

                                                    <div className="bg-gray-50 p-3 rounded-xl border border-gray-100 text-xs text-gray-700 space-y-1">
                                                        <span className="font-bold text-gray-900 block">Advisory Recommendation:</span>
                                                        <p className="leading-relaxed">{cf.feedbackDetails}</p>
                                                    </div>

                                                    <div className="flex justify-between items-center text-[11px] text-gray-400">
                                                        <span>Submitted: {cf.submittedDate}</span>
                                                        <span className="text-emerald-600 font-bold">{cf.status}</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </motion.div>
                                )}

                                {/* UC-24: Real-World Problem Statements */}
                                {collabSubTab === 'problems' && (
                                    <motion.div
                                        key="problems"
                                        initial={{ opacity: 0, y: 12 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -10 }}
                                        transition={{ duration: 0.2 }}
                                        className="space-y-4"
                                    >
                                        <div className="flex justify-between items-center">
                                            <div>
                                                <h3 className="font-bold text-sm text-gray-800">Real-World Problem Statements & Capstone Pipeline (UC-24)</h3>
                                                <p className="text-xs text-gray-500">Industry Problem → College → Student Project / Hackathon → Industry Validation</p>
                                            </div>
                                            <button
                                                onClick={() => setShowProblemModal(true)}
                                                className="px-3.5 py-1.5 bg-gradient-to-r from-amber-500 to-indigo-600 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-md shadow-indigo-600/20 cursor-pointer"
                                            >
                                                <Plus className="w-3.5 h-3.5" />
                                                <span>Post New Problem Statement</span>
                                            </button>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            {problemStatements.map((prob, idx) => (
                                                <div key={idx} className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-4">
                                                    <div className="flex justify-between items-start">
                                                        <span className="text-xs font-bold bg-purple-50 text-purple-700 px-2 py-0.5 rounded border border-purple-100">
                                                            {prob.domain} ({prob.difficulty})
                                                        </span>
                                                        <span className="text-xs font-bold text-emerald-600">{prob.submissionsCount} Student PoCs</span>
                                                    </div>

                                                    <h4 className="font-black text-base text-gray-900 leading-snug">{prob.title}</h4>
                                                    <p className="text-xs text-gray-600 leading-relaxed">{prob.description}</p>

                                                    <div className="bg-gray-50 p-3 rounded-xl border border-gray-100 text-xs space-y-1">
                                                        <p className="text-gray-700"><strong>Provided Resources:</strong> {prob.providedResources}</p>
                                                        <p className="text-indigo-700 font-bold"><strong>Incentive:</strong> {prob.incentive}</p>
                                                        <p className="text-gray-500 text-[11px]">Submission Deadline: {prob.deadline}</p>
                                                    </div>

                                                    <button
                                                        onClick={() => showToast(`Reviewing ${prob.submissionsCount} student team submissions for "${prob.title}"`)}
                                                        className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm cursor-pointer"
                                                    >
                                                        Review Student Team Submissions ({prob.submissionsCount})
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.div>
                    )}

                    {/* ============================================================ */}
                    {/* 7. RECRUITER NOTICES & CIRCULARS */}
                    {/* ============================================================ */}
                    {activeTab === 'notices' && (
                        <motion.div
                            key="notices"
                            initial={{ opacity: 0, y: 15, scale: 0.99 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -10, scale: 0.99 }}
                            transition={{ duration: 0.25, ease: "easeOut" }}
                            className="space-y-6"
                        >
                            <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                    <div>
                                        <h3 className="text-base font-bold text-blue-900 flex items-center gap-2">
                                            <Bell className="w-5 h-5 text-indigo-600" />
                                            <span>Campus Circulars &amp; Recruiter Notice Board</span>
                                        </h3>
                                        <p className="text-xs text-gray-500 mt-0.5">Search campus drive circulars and official placement announcements by title, date, or history.</p>
                                    </div>
                                    {recruiterUnreadCount > 0 && (
                                        <button
                                            type="button"
                                            onClick={markAllRecruiterNotifsRead}
                                            className="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer self-start"
                                        >
                                            <CheckCheck className="w-4 h-4" />
                                            <span>Mark All Read ({recruiterUnreadCount})</span>
                                        </button>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                                    <div className="sm:col-span-2 relative">
                                        <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                        <input
                                            type="text"
                                            value={noticeSearch}
                                            onChange={(e) => setNoticeSearch(e.target.value)}
                                            placeholder="Search circulars by title, keyword, or sender..."
                                            className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
                                        />
                                    </div>
                                    <input
                                        type="date"
                                        value={noticeDateFilter}
                                        onChange={(e) => setNoticeDateFilter(e.target.value)}
                                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
                                    />
                                    <select
                                        value={noticeHistoryFilter}
                                        onChange={(e) => setNoticeHistoryFilter(e.target.value)}
                                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white font-medium"
                                    >
                                        <option value="all">All History</option>
                                        <option value="7">Last 7 Days</option>
                                        <option value="30">Last 30 Days</option>
                                        <option value="90">Last 90 Days</option>
                                    </select>
                                </div>
                            </div>

                            <div className="space-y-4">
                                {filteredRecruiterNotices.map((item) => {
                                    const read = isRecruiterNotifRead(item);
                                    const categoryLabel = item.regardingLabel || item.category || 'Notice';
                                    return (
                                        <div
                                            key={item._id}
                                            id={`recruiter-notice-card-${item._id}`}
                                            onClick={() => markSingleRecruiterNotifRead(item._id)}
                                            className={`bg-white p-5 rounded-2xl border shadow-sm transition-all space-y-3 cursor-pointer ${
                                                !read ? 'border-indigo-300 ring-1 ring-indigo-100' : 'border-gray-200/80 hover:border-indigo-200'
                                            }`}
                                        >
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
                                                    <span className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${
                                                        item.priority === 'high'
                                                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                                                            : 'bg-slate-100 text-slate-600 border-slate-200'
                                                    }`}>
                                                        {item.priority === 'high' ? 'High Priority' : 'Normal'}
                                                    </span>
                                                    {item.createdAt && (
                                                        <span className="inline-flex items-center gap-1 text-[11px] text-gray-400">
                                                            <Clock className="w-3 h-3" />
                                                            {new Date(item.createdAt).toLocaleString()}
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200">
                                                    {categoryLabel}
                                                </span>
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
                                                    <strong className="text-gray-900">{item.senderName || item.sender || 'Placement Office'}</strong>
                                                    <span className="text-gray-400">•</span>
                                                    <span className="font-mono text-[11px] text-blue-900 font-semibold">
                                                        ID: {item.senderId || `NTF-${String(item._id || '').slice(-6).toUpperCase()}`}
                                                    </span>
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })}
                                {filteredRecruiterNotices.length === 0 && (
                                    <div className="bg-white p-10 rounded-2xl border border-gray-200 text-center text-gray-400 text-xs">
                                        No circulars or notices match the current filters.
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    )}

                    {activeTab === 'applicant-management' && <ApplicantManagementModule />}
                    {activeTab === 'smart-shortlisting' && <SmartShortlistingModule />}
                    {activeTab === 'hiring-pipeline' && <HiringPipelineModule />}
                    {activeTab === 'interview-management' && <InterviewManagementModule />}
                    {activeTab === 'assessment-center' && <AssessmentCenterModule />}
                    {activeTab === 'interview-evaluation' && <InterviewEvaluationModule />}
                    {activeTab === 'selection-management' && <SelectionManagementModule />}
                    {activeTab === 'offer-management' && <OfferAcceptanceModule />}
                    {activeTab === 'onboarding-tracker' && <OnboardingTrackerModule />}

                    {activeTab === 'ai-talent-matching' && <AiTalentMatchingModule />}
                    {activeTab === 'ai-resume-intelligence' && <AiResumeIntelligenceModule />}
                    {activeTab === 'ai-interview-assistant' && <AiInterviewAssistantModule />}
                    {activeTab === 'skill-gap-intelligence' && <SkillGapIntelligenceModule />}
                    {activeTab === 'predictive-analytics' && <PredictiveAnalyticsModule />}
                    {activeTab === 'talent-recommendation' && <TalentRecommendationModule />}

                    {activeTab === 'campus-crm' && <CampusCrmModule />}
                    {activeTab === 'team-management' && <TeamManagementModule />}
                    {activeTab === 'recruitment-calendar' && <RecruitmentCalendarModule />}
                    {activeTab === 'communication-center' && <CommunicationCenterModule />}
                    {activeTab === 'hiring-feedback' && <HiringFeedbackModule />}
                    {activeTab === 'recruitment-history' && <RecruitmentHistoryModule />}

                    {activeTab === 'hiring-analytics' && <HiringAnalyticsReportsModule />}
                    {activeTab === 'diversity-insights' && <DiversityInsightsModule />}
                    {activeTab === 'budget-tracker' && <BudgetTrackerModule />}
                    {activeTab === 'document-verification' && <DocumentVerificationModule />}
                    {activeTab === 'audit-trail' && <AuditTrailModule />}
                    {activeTab === 'integrations-api' && <IntegrationApiCenterModule />}
                </AnimatePresence>
            </main>
        </div>
    </div>

            {/* ============================================================ */}
            {/* MODAL 1: POST OPPORTUNITY (UC-17, UC-18) */}
            {/* ============================================================ */}
            <AnimatePresence>
                {showPostModal && (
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
                            className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto slim-scrollbar"
                        >
                            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                                <h3 className="font-bold text-gray-900 text-base flex items-center space-x-2">
                                    <Briefcase className="w-5 h-5 text-indigo-600" />
                                    <span>Post Opportunity (UC-17 Internship / UC-18 Job)</span>
                                </h3>
                                <button onClick={() => setShowPostModal(false)} className="text-gray-400 hover:text-gray-600 cursor-pointer">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                        <form onSubmit={handleCreateOpportunity} className="space-y-3.5 text-xs">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block font-bold text-gray-700 mb-1">Opportunity Type</label>
                                    <select
                                        value={postForm.type}
                                        onChange={(e) => setPostForm({ ...postForm, type: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                    >
                                        <option value="Internship">Paid Internship (UC-17)</option>
                                        <option value="Placement">Job / Full-Time Placement (UC-18)</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block font-bold text-gray-700 mb-1">Total Openings</label>
                                    <input
                                        type="number"
                                        min="1"
                                        required
                                        value={postForm.openings}
                                        onChange={(e) => setPostForm({ ...postForm, openings: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block font-bold text-gray-700 mb-1">Role / Job Title</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. Data Analyst Intern or Associate Cloud Engineer"
                                    value={postForm.title}
                                    onChange={(e) => setPostForm({ ...postForm, title: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block font-bold text-gray-700 mb-1">Location</label>
                                    <input
                                        type="text"
                                        required
                                        value={postForm.location}
                                        onChange={(e) => setPostForm({ ...postForm, location: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                    />
                                </div>
                                <div>
                                    <label className="block font-bold text-gray-700 mb-1">Work Mode</label>
                                    <select
                                        value={postForm.workMode}
                                        onChange={(e) => setPostForm({ ...postForm, workMode: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                    >
                                        <option value="On-site">On-site</option>
                                        <option value="Hybrid">Hybrid</option>
                                        <option value="Remote">Remote</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block font-bold text-gray-700 mb-1">Duration</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. 6 Months or Permanent"
                                        value={postForm.duration}
                                        onChange={(e) => setPostForm({ ...postForm, duration: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                    />
                                </div>
                                <div>
                                    <label className="block font-bold text-gray-700 mb-1">Stipend / CTC</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. ₹35,000/mo or 12.5 LPA"
                                        value={postForm.stipendOrSalary}
                                        onChange={(e) => setPostForm({ ...postForm, stipendOrSalary: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block font-bold text-gray-700 mb-1">Required Skills (Comma separated with optional level)</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. Python:Intermediate, SQL:Advanced, Power BI:Intermediate"
                                    value={postForm.skillsStr}
                                    onChange={(e) => setPostForm({ ...postForm, skillsStr: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block font-bold text-gray-700 mb-1">Minimum CGPA</label>
                                    <input
                                        type="number"
                                        step="0.1"
                                        value={postForm.minCgpa}
                                        onChange={(e) => setPostForm({ ...postForm, minCgpa: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                    />
                                </div>
                                <div>
                                    <label className="block font-bold text-gray-700 mb-1">Eligible Branches</label>
                                    <input
                                        type="text"
                                        value={postForm.branches}
                                        onChange={(e) => setPostForm({ ...postForm, branches: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block font-bold text-gray-700 mb-1">Selection Process Stages</label>
                                <input
                                    type="text"
                                    value={postForm.selectionProcess}
                                    onChange={(e) => setPostForm({ ...postForm, selectionProcess: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                />
                            </div>

                            <div className="pt-2 flex justify-end space-x-2">
                                <button
                                    type="button"
                                    onClick={() => setShowPostModal(false)}
                                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-sm"
                                >
                                    Publish Opportunity
                                </button>
                            </div>
                        </form>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ============================================================ */}
            {/* MODAL 2: MAP ROLE SKILLS (UC-16) */}
            {/* ============================================================ */}
            <AnimatePresence>
                {showSkillModal && (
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
                            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
                        >
                            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                                <h3 className="font-bold text-gray-900 text-base flex items-center space-x-2">
                                    <Cpu className="w-5 h-5 text-purple-600" />
                                    <span>Skill Requirement Mapping (UC-16)</span>
                                </h3>
                                <button onClick={() => setShowSkillModal(false)} className="text-gray-400 hover:text-gray-600 cursor-pointer">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                        <form onSubmit={handleSaveSkillMapping} className="space-y-3.5 text-xs">
                            <div>
                                <label className="block font-bold text-gray-700 mb-1">Job Role</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. Data Analyst or Machine Learning Engineer"
                                    value={skillForm.role}
                                    onChange={(e) => setSkillForm({ ...skillForm, role: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block font-bold text-gray-700 mb-1">Department</label>
                                    <input
                                        type="text"
                                        value={skillForm.department}
                                        onChange={(e) => setSkillForm({ ...skillForm, department: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                    />
                                </div>
                                <div>
                                    <label className="block font-bold text-gray-700 mb-1">Experience Level</label>
                                    <select
                                        value={skillForm.experienceLevel}
                                        onChange={(e) => setSkillForm({ ...skillForm, experienceLevel: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                    >
                                        <option value="Fresher">Fresher / Trainee</option>
                                        <option value="0-1 yr">0-1 Year</option>
                                        <option value="1-3 yrs">1-3 Years</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block font-bold text-gray-700 mb-1">Required Skills with Proficiency (feeds Skill-Gap Engine)</label>
                                <textarea
                                    rows="3"
                                    required
                                    placeholder="e.g. Python:Intermediate, SQL:Advanced, Power BI:Intermediate, Statistics:Intermediate"
                                    value={skillForm.skillsStr}
                                    onChange={(e) => setSkillForm({ ...skillForm, skillsStr: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono text-[11px]"
                                />
                            </div>

                            <div className="pt-2 flex justify-end space-x-2">
                                <button
                                    type="button"
                                    onClick={() => setShowSkillModal(false)}
                                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-bold shadow-sm"
                                >
                                    Feed to Skill-Gap Engine
                                </button>
                            </div>
                        </form>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ============================================================ */}
            {/* MODAL 3: POST PROBLEM STATEMENT (UC-24) */}
            {/* ============================================================ */}
            <AnimatePresence>
                {showProblemModal && (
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
                                    <Award className="w-5 h-5 text-amber-500" />
                                    <span>Real-World Industrial Problem Statement (UC-24)</span>
                                </h3>
                                <button onClick={() => setShowProblemModal(false)} className="text-gray-400 hover:text-gray-600 cursor-pointer">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                        <form onSubmit={handleCreateProblemStatement} className="space-y-3.5 text-xs">
                            <div>
                                <label className="block font-bold text-gray-700 mb-1">Problem Title</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. Real-Time Distributed Telemetry Pipeline"
                                    value={problemForm.title}
                                    onChange={(e) => setProblemForm({ ...problemForm, title: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block font-bold text-gray-700 mb-1">Domain</label>
                                    <input
                                        type="text"
                                        value={problemForm.domain}
                                        onChange={(e) => setProblemForm({ ...problemForm, domain: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                    />
                                </div>
                                <div>
                                    <label className="block font-bold text-gray-700 mb-1">Difficulty</label>
                                    <select
                                        value={problemForm.difficulty}
                                        onChange={(e) => setProblemForm({ ...problemForm, difficulty: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                    >
                                        <option value="Beginner">Beginner</option>
                                        <option value="Intermediate">Intermediate</option>
                                        <option value="Advanced">Advanced</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block font-bold text-gray-700 mb-1">Description / Problem Context</label>
                                <textarea
                                    rows="3"
                                    required
                                    placeholder="Describe the industrial problem for student teams & capstones..."
                                    value={problemForm.description}
                                    onChange={(e) => setProblemForm({ ...problemForm, description: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                />
                            </div>

                            <div>
                                <label className="block font-bold text-gray-700 mb-1">Incentives (PPI / Cash / Recognition)</label>
                                <input
                                    type="text"
                                    value={problemForm.incentive}
                                    onChange={(e) => setProblemForm({ ...problemForm, incentive: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                />
                            </div>

                            <div className="pt-2 flex justify-end space-x-2">
                                <button
                                    type="button"
                                    onClick={() => setShowProblemModal(false)}
                                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 bg-gradient-to-r from-amber-500 to-indigo-600 text-white rounded-lg font-bold shadow-sm"
                                >
                                    Submit to Capstone Pipeline
                                </button>
                            </div>
                        </form>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ============================================================ */}
            {/* MODAL 4: PROPOSE PARTNERSHIP (UC-21) */}
            {/* ============================================================ */}
            <AnimatePresence>
                {showPartnershipModal && (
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
                            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
                        >
                            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                                <h3 className="font-bold text-gray-900 text-base flex items-center space-x-2">
                                    <Handshake className="w-5 h-5 text-indigo-600" />
                                    <span>Propose College Partnership (UC-21)</span>
                                </h3>
                                <button onClick={() => setShowPartnershipModal(false)} className="text-gray-400 hover:text-gray-600 cursor-pointer">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                        <form onSubmit={handleRequestPartnership} className="space-y-3.5 text-xs">
                            <div>
                                <label className="block font-bold text-gray-700 mb-1">University / College Name</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. Apex Institute of Engineering & Technology"
                                    value={partnerForm.collegeName}
                                    onChange={(e) => setPartnerForm({ ...partnerForm, collegeName: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                />
                            </div>

                            <div>
                                <label className="block font-bold text-gray-700 mb-1">Partnership Model</label>
                                <input
                                    type="text"
                                    value={partnerForm.partnershipType}
                                    onChange={(e) => setPartnerForm({ ...partnerForm, partnershipType: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                />
                            </div>

                            <div>
                                <label className="block font-bold text-gray-700 mb-1">Collaboration Areas (Comma separated)</label>
                                <input
                                    type="text"
                                    value={partnerForm.areas}
                                    onChange={(e) => setPartnerForm({ ...partnerForm, areas: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                />
                            </div>

                            <div className="pt-2 flex justify-end space-x-2">
                                <button
                                    type="button"
                                    onClick={() => setShowPartnershipModal(false)}
                                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-sm"
                                >
                                    Dispatch Invitation
                                </button>
                            </div>
                        </form>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ============================================================ */}
            {/* MODAL 5: SUBMIT CURRICULUM ADVISORY (UC-23) */}
            {/* ============================================================ */}
            <AnimatePresence>
                {showCurriculumModal && (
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
                                    <BookOpen className="w-5 h-5 text-indigo-600" />
                                    <span>Industry-Defined Curriculum Feedback (UC-23)</span>
                                </h3>
                                <button onClick={() => setShowCurriculumModal(false)} className="text-gray-400 hover:text-gray-600 cursor-pointer">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <form onSubmit={handleSubmitCurriculumFeedback} className="space-y-3.5 text-xs">
                                <div>
                                    <label className="block font-bold text-gray-700 mb-1">Industry Domain</label>
                                    <input
                                        type="text"
                                        required
                                        value={curriculumForm.industryDomain}
                                        onChange={(e) => setCurriculumForm({ ...curriculumForm, industryDomain: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                    />
                                </div>

                                <div>
                                    <label className="block font-bold text-gray-700 mb-1">Increasing Skills Demanded (Comma separated)</label>
                                    <input
                                        type="text"
                                        required
                                        value={curriculumForm.skillsDemanded}
                                        onChange={(e) => setCurriculumForm({ ...curriculumForm, skillsDemanded: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block font-bold text-gray-700 mb-1">Current Student Proficiency</label>
                                        <select
                                            value={curriculumForm.currentStudentProficiency}
                                            onChange={(e) => setCurriculumForm({ ...curriculumForm, currentStudentProficiency: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                        >
                                            <option value="Low">Low (Urgent training needed)</option>
                                            <option value="Moderate">Moderate</option>
                                            <option value="High">High</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block font-bold text-gray-700 mb-1">Market Urgency</label>
                                        <select
                                            value={curriculumForm.marketUrgency}
                                            onChange={(e) => setCurriculumForm({ ...curriculumForm, marketUrgency: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                        >
                                            <option value="High">High</option>
                                            <option value="Very High">Very High</option>
                                            <option value="Critical">Critical</option>
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label className="block font-bold text-gray-700 mb-1">Recommendation for Academic Planning Council</label>
                                    <textarea
                                        rows="3"
                                        required
                                        placeholder="e.g. Recommend introducing elective on Cloud-Native microservices..."
                                        value={curriculumForm.feedbackDetails}
                                        onChange={(e) => setCurriculumForm({ ...curriculumForm, feedbackDetails: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                    />
                                </div>

                                <div className="pt-2 flex justify-end space-x-2">
                                    <button
                                        type="button"
                                        onClick={() => setShowCurriculumModal(false)}
                                        className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-sm cursor-pointer"
                                    >
                                        Deliver to College Leadership
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ============================================================ */}
            {/* MODAL 6: SUBMIT MENTORSHIP REVIEW & FEEDBACK (UC-22) */}
            {/* ============================================================ */}
            <AnimatePresence>
                {showMentorFeedbackModal && (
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
                            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
                        >
                            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                                <h3 className="font-bold text-gray-900 text-base flex items-center space-x-2">
                                    <Users className="w-5 h-5 text-indigo-600" />
                                    <span>Mentorship Review & Milestone Evaluation (UC-22)</span>
                                </h3>
                                <button onClick={() => setShowMentorFeedbackModal(false)} className="text-gray-400 hover:text-gray-600 cursor-pointer">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <form onSubmit={handleMentorSubmit} className="space-y-3.5 text-xs">
                                <div>
                                    <label className="block font-bold text-gray-700 mb-1">Readiness Score (0 - 100)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        max="100"
                                        required
                                        value={mentorForm.readinessScore}
                                        onChange={(e) => setMentorForm({ ...mentorForm, readinessScore: Number(e.target.value) })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                    />
                                </div>

                                <div>
                                    <label className="block font-bold text-gray-700 mb-1">Milestone Progress Status</label>
                                    <select
                                        value={mentorForm.milestoneStatus}
                                        onChange={(e) => setMentorForm({ ...mentorForm, milestoneStatus: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                    >
                                        <option value="Sprint In Progress">Sprint In Progress</option>
                                        <option value="On Track">On Track</option>
                                        <option value="Milestone Achieved">Milestone Achieved</option>
                                        <option value="Needs Revision">Needs Revision</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block font-bold text-gray-700 mb-1">Industry Feedback & Recommendations</label>
                                    <textarea
                                        rows="3"
                                        required
                                        placeholder="Review student progress, architecture choices, deliverable quality..."
                                        value={mentorForm.feedback}
                                        onChange={(e) => setMentorForm({ ...mentorForm, feedback: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                    />
                                </div>

                                <div className="pt-2 flex justify-end space-x-2">
                                    <button
                                        type="button"
                                        onClick={() => setShowMentorFeedbackModal(false)}
                                        className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-sm cursor-pointer"
                                    >
                                        Submit Evaluation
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

export default EmployerDashboard;

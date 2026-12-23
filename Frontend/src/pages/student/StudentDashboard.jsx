import React, { useState, useContext, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import usePolling from '../../hooks/usePolling';

import { 
    GraduationCap, LogOut, User, BookOpen, Briefcase, FileText, BrainCircuit, MessageSquare, Calendar, Home, ChevronRight,
    Award, Users, Building2, Network, LayoutTemplate, Map, Bookmark, MailOpen, Settings, HelpCircle, Menu, X, ShieldAlert, AlertTriangle, RefreshCw, Power, Bell, CheckCheck, Clock, Search, Filter,
    ShieldCheck, CheckSquare, Headphones, TrendingUp, Trophy, FolderLock
} from 'lucide-react';
import { AuthContext, PORTAL_TAB_STORAGE_KEYS } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import DashboardHome from './DashboardHome';
import ProfileBuilder from './ProfileBuilder';
import SkillCenter from './SkillCenter';
import OpportunityHub from './OpportunityHub';
import ApplicationTracker from './ApplicationTracker';
import InterviewPrep from './InterviewPrep';
import EventsHub from './EventsHub';

import ResumeBuilder from './ResumeBuilder';
import Certifications from './Certifications';
import SavedJobs from './SavedJobs';
import OfferLetters from './OfferLetters';
import CompanyInsights from './CompanyInsights';
import CareerPathways from './CareerPathways';
import Mentorship from './Mentorship';
import AlumniNetwork from './AlumniNetwork';
import DashboardSettings from './Settings';
import DashboardSupport from './DashboardSupport';
import {
    StudentEligibilityModule,
    StudentAssessmentsModule,
    StudentMockInterviewsModule,
    StudentAttendanceTrainingModule,
    StudentSkillGapModule
} from './StudentPortalModules1';
import {
    StudentAchievementsModule,
    StudentDocumentVaultModule,
    StudentInterviewScheduleModule,
    StudentFeedbackSurveyModule
} from './StudentPortalModules2';

const VALID_STUDENT_TABS = [
    'home', 'profile', 'resume', 'skills', 'certifications',
    'eligibility', 'assessments', 'mock-interviews', 'attendance-training',
    'skill-gap', 'achievements', 'document-vault', 'interview-schedule', 'surveys',
    'opportunities', 'applications', 'saved', 'offers',
    'companies', 'pathways', 'interviews', 'events',
    'mentorship', 'alumni', 'notices', 'settings', 'support'
];

const StudentDashboard = () => {
    const { logout, user, loading: authLoading } = useContext(AuthContext);
    const navigate = useNavigate();

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token && !user) {
            navigate('/login?portal=Student', { state: { portal: 'Student' } });
        }
    }, [user, navigate]);
    const [activeTab, setActiveTab] = useState(() => {
        if (typeof window !== 'undefined') {
            try {
                const urlTab = new URLSearchParams(window.location.search).get('tab');
                if (urlTab && VALID_STUDENT_TABS.includes(urlTab)) return urlTab;
                const savedTab = sessionStorage.getItem(PORTAL_TAB_STORAGE_KEYS.student);
                if (savedTab && VALID_STUDENT_TABS.includes(savedTab)) return savedTab;
            } catch {}
        }
        return 'home';
    });
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [visibleItemIds, setVisibleItemIds] = useState(null);
    const [maintenanceInfo, setMaintenanceInfo] = useState({ isMaintenance: false, message: '' });
    const dropdownRef = useRef(null);
    const notifRef = useRef(null);
    const pendingScrollNoticeIdRef = useRef(null);

    // Sync activeTab to sessionStorage and URL query ?tab= so browser refresh preserves the active module
    useEffect(() => {
        if (typeof window === 'undefined' || !VALID_STUDENT_TABS.includes(activeTab)) return;
        try {
            sessionStorage.setItem(PORTAL_TAB_STORAGE_KEYS.student, activeTab);
            const url = new URL(window.location.href);
            if (url.searchParams.get('tab') !== activeTab) {
                url.searchParams.set('tab', activeTab);
                window.history.replaceState(null, '', url.pathname + url.search + url.hash);
            }
        } catch {}
    }, [activeTab]);

    // Live Notification Center State (persisted per-user in MongoDB readBy + scoped localStorage)
    const studentReaderKey = String(user?._id || user?.id || user?.email || '').trim();
    const studentReadStorageKey = studentReaderKey ? `careersync_student_read_notifs_${studentReaderKey}` : '';
    const [notifications, setNotifications] = useState([]);
    const [readNotifIds, setReadNotifIds] = useState([]);
    const [isNotifOpen, setIsNotifOpen] = useState(false);
    const [notifFilter, setNotifFilter] = useState('all');
    const [noticeSearch, setNoticeSearch] = useState('');
    const [noticeDateFilter, setNoticeDateFilter] = useState('');
    const [noticeHistoryFilter, setNoticeHistoryFilter] = useState('all');

    useEffect(() => {
        if (!studentReadStorageKey) {
            setReadNotifIds([]);
            return;
        }
        try {
            const cached = JSON.parse(localStorage.getItem(studentReadStorageKey));
            setReadNotifIds(Array.isArray(cached) ? cached : []);
        } catch {
            setReadNotifIds([]);
        }
    }, [studentReadStorageKey]);

    const isStudentNotifRead = (notif) => {
        if (!notif) return true;
        if (readNotifIds.includes(notif._id)) return true;
        if (studentReaderKey && Array.isArray(notif.readBy) && notif.readBy.includes(studentReaderKey)) return true;
        return false;
    };

    const fetchNotifications = useCallback(async (signal) => {
        try {
            const params = new URLSearchParams({ audience: 'student' });
            if (user?.email) params.set('email', user.email);
            if (user?.college) params.set('college', user.college);
            const res = await api.get(`/notifications?${params.toString()}`, { signal });
            if (res.data?.success && Array.isArray(res.data.data)) {
                setNotifications(res.data.data);
                if (studentReaderKey) {
                    const dbReadIds = res.data.data
                        .filter(n => Array.isArray(n.readBy) && n.readBy.includes(studentReaderKey))
                        .map(n => n._id);
                    if (dbReadIds.length > 0) {
                        setReadNotifIds(prev => {
                            const merged = Array.from(new Set([...prev, ...dbReadIds]));
                            if (merged.length !== prev.length && studentReadStorageKey) {
                                try {
                                    localStorage.setItem(studentReadStorageKey, JSON.stringify(merged));
                                } catch {}
                            }
                            return merged;
                        });
                    }
                }
            }
        } catch (err) {
            if (err?.name !== 'CanceledError' && err?.code !== 'ERR_CANCELED') {
                console.error('Failed to fetch student notifications:', err);
            }
        }
    }, [user?.email, user?.college, studentReaderKey, studentReadStorageKey]);

    usePolling(fetchNotifications, 4000, true, [user?.email, user?.college, studentReaderKey]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsDropdownOpen(false);
            }
            if (notifRef.current && !notifRef.current.contains(event.target)) {
                setIsNotifOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    useEffect(() => {
        if (activeTab !== 'notices' || !pendingScrollNoticeIdRef.current) return;
        const targetId = pendingScrollNoticeIdRef.current;
        const tryScroll = () => {
            const el = document.getElementById(`student-notice-card-${targetId}`);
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
    }, [activeTab, notifications]);

    const markSingleNotifRead = async (id) => {
        if (!readNotifIds.includes(id)) {
            const updated = [...readNotifIds, id];
            setReadNotifIds(updated);
            if (studentReadStorageKey) {
                try {
                    localStorage.setItem(studentReadStorageKey, JSON.stringify(updated));
                } catch {}
            }
        }
        if (studentReaderKey && id) {
            try {
                await api.patch(`/notifications/${id}/read`, { reader: studentReaderKey });
            } catch {}
        }
    };

    const markAllNotifsRead = async () => {
        const allIds = notifications.map(n => n._id);
        const combined = Array.from(new Set([...readNotifIds, ...allIds]));
        setReadNotifIds(combined);
        if (studentReadStorageKey) {
            try {
                localStorage.setItem(studentReadStorageKey, JSON.stringify(combined));
            } catch {}
        }
        if (studentReaderKey && allIds.length > 0) {
            try {
                await api.patch('/notifications/read-all', { reader: studentReaderKey, ids: allIds });
            } catch {}
        }
    };

    const unreadNotifCount = notifications.filter(n => !isStudentNotifRead(n)).length;

    const filteredNotifs = notifications.filter(n => {
        if (notifFilter === 'igrs') {
            return n.category === 'igrs' || (n.title && n.title.includes('IGRS'));
        }
        if (notifFilter === 'notices') {
            return n.category !== 'igrs' && !(n.title && n.title.includes('IGRS'));
        }
        return true;
    });

    const filteredBoardNotices = notifications.filter(item => {
        const query = noticeSearch.trim().toLowerCase();
        if (query) {
            const haystack = [
                item.title,
                item.description,
                item.senderName,
                item.sender,
                item.senderId,
                item.category,
                item.regardingLabel
            ].filter(Boolean).join(' ').toLowerCase();
            if (!haystack.includes(query)) return false;
        }
        if (noticeDateFilter) {
            const itemIsoDate = item.createdAt ? new Date(item.createdAt).toISOString().split('T')[0] : '';
            if (itemIsoDate !== noticeDateFilter) return false;
        }
        if (noticeHistoryFilter !== 'all') {
            const days = Number(noticeHistoryFilter);
            const createdTs = item.createdAt ? new Date(item.createdAt).getTime() : 0;
            if (!createdTs || (Date.now() - createdTs) > days * 24 * 60 * 60 * 1000) return false;
        }
        return true;
    });

    const formatNotifTime = (dateStr) => {
        if (!dateStr) return 'Recent';
        try {
            const diff = (Date.now() - new Date(dateStr).getTime()) / 1000;
            if (diff < 60) return 'Just now';
            if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
            if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
            return new Date(dateStr).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
        } catch {
            return 'Recent';
        }
    };

    const handleNotifClick = (notif) => {
        markSingleNotifRead(notif._id);
        setIsNotifOpen(false);
        if (notif.category === 'igrs' || notif.targetTab === 'support' || (notif.title && notif.title.includes('IGRS'))) {
            setActiveTab('support');
        } else if (notif.targetTab && VALID_STUDENT_TABS.includes(notif.targetTab)) {
            setActiveTab(notif.targetTab);
        } else {
            pendingScrollNoticeIdRef.current = notif._id;
            setNoticeSearch('');
            setNoticeDateFilter('');
            setNoticeHistoryFilter('all');
            setActiveTab('notices');
        }
    };

    const fetchNav = async () => {
        try {
            const res = await api.get('/admin/access-control/public/student');
            if (res.data?.success && res.data.data) {
                setMaintenanceInfo({
                    isMaintenance: Boolean(res.data.data.isMaintenance),
                    message: res.data.data.maintenanceMessage || 'Student portal is currently undergoing scheduled maintenance. Please check back shortly.'
                });
                if (res.data.data.sidebarItems) {
                    const ids = new Set(res.data.data.sidebarItems.map(i => i.id));
                    setVisibleItemIds(ids);
                }
            }
        } catch (e) {
            // Keep default nav items if fetch fails
        }
    };

    useEffect(() => {
        fetchNav();
    }, []);

    const handleDisableMaintenance = async () => {
        try {
            await api.put('/admin/access-control/role/student', { isMaintenance: false });
            setMaintenanceInfo(prev => ({ ...prev, isMaintenance: false }));
        } catch (err) {
            console.error('Error disabling maintenance mode:', err);
        }
    };

    const handleLogout = async () => {
        await logout();
        navigate('/login?portal=Student', { state: { portal: 'Student' } });
    };

    const defaultNavItems = [
        { id: 'home', label: 'Home Page', icon: Home, desc: 'Return to main site' },
        
        { id: 'profile', label: 'My Profile', icon: User, desc: 'Digital Resume & Details' },
        { id: 'resume', label: 'Resume Builder', icon: LayoutTemplate, desc: 'Create ATS-friendly CVs' },
        
        { id: 'skills', label: 'Skill Center', icon: BrainCircuit, desc: 'Assessments & Gaps' },
        { id: 'eligibility', label: 'Placement Eligibility', icon: ShieldCheck, desc: 'Drive criteria & clearance' },
        { id: 'assessments', label: 'My Assessments', icon: CheckSquare, desc: 'Timed quizzes & scores' },
        { id: 'mock-interviews', label: 'Mock Interviews', icon: Headphones, desc: 'Practice slots & feedback' },
        { id: 'attendance-training', label: 'Attendance & Training', icon: BookOpen, desc: 'Drive attendance & bootcamps' },
        { id: 'skill-gap', label: 'Skill Gap Analysis', icon: TrendingUp, desc: 'Role & drive readiness' },
        { id: 'achievements', label: 'My Achievements', icon: Trophy, desc: 'Hackathons, awards & honors' },
        { id: 'document-vault', label: 'Document Vault', icon: FolderLock, desc: 'Resumes & marksheets' },
        { id: 'certifications', label: 'Certifications', icon: Award, desc: 'Manage verified credentials' },
        
        { id: 'opportunities', label: 'Opportunities', icon: Briefcase, desc: 'Jobs, Internships & Projects' },
        { id: 'applications', label: 'My Applications', icon: FileText, desc: 'Track your status' },
        { id: 'interview-schedule', label: 'Interview Schedule', icon: Clock, desc: 'Upcoming interview slots' },
        { id: 'saved', label: 'Saved Jobs', icon: Bookmark, desc: 'Your bookmarked opportunities' },
        { id: 'offers', label: 'Offer Letters', icon: MailOpen, desc: 'Manage official documents' },
        
        { id: 'companies', label: 'Company Insights', icon: Building2, desc: 'Research top recruiters' },
        { id: 'pathways', label: 'Career Pathways', icon: Map, desc: 'Explore role roadmaps' },
        
        { id: 'interviews', label: 'Interview Prep', icon: MessageSquare, desc: 'AI Mocks & Practice' },
        { id: 'events', label: 'Events & Hacks', icon: Calendar, desc: 'Hackathons & Drives' },
        { id: 'surveys', label: 'Feedback & Surveys', icon: MessageSquare, desc: 'Rate drives & bootcamps' },
        
        { id: 'mentorship', label: 'Mentorship', icon: Users, desc: 'Connect with industry mentors' },
        { id: 'alumni', label: 'Alumni Network', icon: Network, desc: 'Connect with graduates' },
        
        { id: 'notices', label: 'Notices & Circulars', icon: Bell, desc: 'TPO & Admin announcements' },
        { id: 'settings', label: 'Settings', icon: Settings, desc: 'Account & password security' },
        { id: 'support', label: 'Help & Support', icon: HelpCircle, desc: 'Contact technical support' }
    ];

    const ALWAYS_VISIBLE_STUDENT_TABS = new Set([
        'notices', 'eligibility', 'assessments', 'mock-interviews',
        'attendance-training', 'skill-gap', 'achievements',
        'document-vault', 'interview-schedule', 'surveys'
    ]);

    const navItems = defaultNavItems.filter(item => {
        if (ALWAYS_VISIBLE_STUDENT_TABS.has(item.id)) return true;
        if (!visibleItemIds) return true;
        return visibleItemIds.has(item.id);
    });

    if (maintenanceInfo.isMaintenance && user?.role !== 'admin') {
        return (
            <div className="min-h-screen w-full bg-[#0a0a0a] flex flex-col items-center justify-center p-6 text-center text-white relative overflow-hidden font-sans">
                <div className="fixed inset-0 pointer-events-none">
                    <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-amber-600/10 rounded-full blur-[120px]"></div>
                </div>
                <div className="max-w-md w-full bg-[#121212]/95 border border-amber-500/30 p-8 rounded-3xl shadow-2xl relative z-10 space-y-5 backdrop-blur-xl">
                    <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto text-amber-400 shadow-[0_0_30px_rgba(245,158,11,0.2)]">
                        <ShieldAlert className="w-8 h-8 animate-bounce" />
                    </div>
                    <div>
                        <span className="px-3 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase bg-amber-500/15 text-amber-400 border border-amber-500/30 inline-block mb-3">
                            Scheduled Maintenance
                        </span>
                        <h2 className="text-2xl font-bold text-white tracking-tight">Student Portal Offline</h2>
                        <p className="text-xs text-gray-300 mt-3 leading-relaxed bg-black/40 p-3.5 rounded-xl border border-gray-800">
                            {maintenanceInfo.message}
                        </p>
                    </div>
                    <div className="pt-2 flex flex-col gap-2.5">
                        <button
                            onClick={fetchNav}
                            className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-black font-bold text-xs transition-all shadow-lg shadow-amber-500/20 active:scale-95 cursor-pointer flex items-center justify-center space-x-2"
                        >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>Check Status Again</span>
                        </button>
                        <button
                            onClick={handleLogout}
                            className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 font-semibold text-xs border border-gray-800 transition-all cursor-pointer"
                        >
                            Sign Out
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-screen w-full max-w-[100vw] bg-gradient-to-r from-white via-blue-50 to-blue-100 font-sans overflow-hidden">
            {maintenanceInfo.isMaintenance && (
                <div className="bg-amber-500 text-black font-semibold text-xs px-4 py-2 flex items-center justify-between z-50 shadow-md">
                    <div className="flex items-center space-x-2">
                        <ShieldAlert className="w-4 h-4 shrink-0" />
                        <span>MAINTENANCE MODE ACTIVE: Students are currently blocked from this dashboard. (Admin bypass active)</span>
                    </div>
                    <button
                        onClick={handleDisableMaintenance}
                        className="px-3 py-1 bg-black text-white hover:bg-gray-800 rounded-lg text-xs font-bold transition-all cursor-pointer"
                    >
                        Disable Maintenance Now
                    </button>
                </div>
            )}
            <div className="flex flex-1 overflow-hidden">
            
            {/* Sidebar */}
            <aside
                className={`fixed md:relative h-full bg-white/95 backdrop-blur-md border-r border-blue-200 flex flex-col z-30 transition-[width,transform] duration-200 ${
                    sidebarCollapsed ? 'w-72 md:w-20' : 'w-72'
                } ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
            >
                
                {/* Logo Area */}
                <div className={`p-5 border-b border-blue-200 bg-white/40 flex items-center ${
                    sidebarCollapsed ? 'justify-between md:justify-center md:px-2' : 'justify-between gap-2'
                }`}>
                    <div className={`flex items-center min-w-0 ${sidebarCollapsed ? 'md:hidden' : ''}`}>
                        <div className="w-11 h-11 bg-gradient-to-br from-green-500/20 to-blue-600/20 rounded-lg flex items-center justify-center mr-3 border border-blue-200 shrink-0">
                            <GraduationCap className="w-7 h-7 text-blue-800" />
                        </div>
                        <div className="min-w-0">
                            <h1 className="text-xl font-bold text-slate-800 tracking-tight truncate">Career<span className="text-blue-900">Sync</span></h1>
                            <p className="text-xs text-blue-900 font-medium truncate">Student Portal</p>
                        </div>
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
                        className="p-1.5 rounded-lg text-slate-500 hover:text-blue-900 hover:bg-blue-50 border border-blue-200/70 transition-colors cursor-pointer shrink-0"
                        title={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
                        aria-label={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
                    >
                        <Menu className="w-4 h-4" />
                    </button>
                </div>


                {/* Navigation */}
                <div className={`flex-1 overflow-y-auto space-y-2 ${sidebarCollapsed ? 'p-4 md:p-2' : 'p-4'}`}>
                    <button
                        type="button"
                        onClick={() => { setMobileMenuOpen(false); navigate('/'); }}
                        title="Homepage"
                        className={`w-full flex items-center py-2 text-xs rounded-md transition-all active:scale-95 cursor-pointer text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200/80 mb-2 ${
                            sidebarCollapsed ? 'px-3 md:justify-center md:px-2' : 'px-3'
                        }`}
                    >
                        <Home className={`w-4 h-4 shrink-0 text-blue-700 ${sidebarCollapsed ? 'mr-3 md:mr-0' : 'mr-3'}`} />
                        <div className={`text-left flex-1 ${sidebarCollapsed ? 'md:hidden' : ''}`}>
                            <div className="text-sm font-semibold">Homepage</div>
                        </div>
                    </button>
                    <div className="border-b border-blue-100 pb-1 mb-2" />
                    <div className={`text-xs text-blue-600 font-medium mb-3 px-3 ${sidebarCollapsed ? 'md:hidden' : ''}`}>Main Menu</div>
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        const isActive = activeTab === item.id;
                        return (
                            <button
                                key={item.id}
                                onClick={() => { setActiveTab(item.id); setMobileMenuOpen(false); }}
                                title={item.label}
                                className={`w-full flex items-center py-2 text-xs rounded-md transition-all active:scale-95 cursor-pointer ${
                                    sidebarCollapsed ? 'px-3 md:justify-center md:px-2' : 'px-3'
                                } ${
                                    isActive 
                                    ? 'bg-blue-600/10 text-blue-500 border border-blue-500/20' 
                                    : 'text-gray-600 hover:bg-blue-50 hover:text-blue-900 border border-transparent'
                                }`}
                            >
                                
                                <Icon className={`w-4 h-4 shrink-0 ${sidebarCollapsed ? 'mr-3 md:mr-0' : 'mr-3'} ${isActive ? 'text-blue-600' : 'text-gray-400'}`} />
                                <div className={`text-left flex-1 ${sidebarCollapsed ? 'md:hidden' : ''}`}>
                                    <div className="text-sm font-medium">{item.label}</div>
                                </div>
                                {isActive && <ChevronRight className={`w-4 h-4 ${sidebarCollapsed ? 'md:hidden' : ''}`} />}
                            </button>
                        );
                    })}
                </div>

                {/* Footer Area */}
                <div className={`p-4 border-t border-blue-200 ${sidebarCollapsed ? 'md:px-2' : ''}`}>
                    <button 
                        onClick={handleLogout}
                        title="Secure Logout"
                        className={`w-full flex items-center justify-center py-2 px-3 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-lg transition-all duration-200 active:scale-95 text-xs font-semibold border border-red-500/20 hover:border-red-500 hover:shadow-[0_0_12px_rgba(239,68,68,0.4)] group cursor-pointer ${
                            sidebarCollapsed ? 'md:px-2' : ''
                        }`}
                    >
                        <LogOut className={`w-4 h-4 group-hover:-translate-x-1 transition-transform ${sidebarCollapsed ? 'mr-2 md:mr-0' : 'mr-2'}`} />
                        <span className={sidebarCollapsed ? 'md:hidden' : ''}>Secure Logout</span>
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
            <div className="flex-1 flex flex-col relative z-10 overflow-hidden bg-transparent">
                {/* Top Header */}
                <header className="h-20 border-b border-gray-800 bg-gradient-to-r from-white via-blue-50 to-blue-100/80 backdrop-blur-md flex items-center justify-between px-4 md:px-8 relative z-50">
                    <div className="flex items-center">
                        <button 
                            onClick={() => setMobileMenuOpen(true)}
                            className="md:hidden p-2 -ml-2 mr-2 text-blue-900 rounded-lg hover:bg-blue-100"
                        >
                            <Menu className="w-6 h-6" />
                        </button>
                        <div>
                        <h2 className="text-2xl font-medium text-blue-900">
                            {navItems.find(i => i.id === activeTab)?.label}
                        </h2>
                        <p className="text-sm text-gray-600">
                            {navItems.find(i => i.id === activeTab)?.desc}
                        </p>
                        </div>
                    </div>
                    <div className="flex items-center space-x-3 sm:space-x-4">
                        {/* Bell Icon Notification Button & Live Popup */}
                        <div ref={notifRef} className="relative">
                            <button
                                onClick={() => setIsNotifOpen(prev => !prev)}
                                className="relative p-2.5 rounded-full text-blue-900 bg-white/80 hover:bg-blue-50 border border-blue-200 shadow-xs transition-all cursor-pointer hover:shadow-md active:scale-95 flex items-center justify-center"
                                title="Notifications & IGRS Alerts"
                            >
                                <Bell className="w-5 h-5 text-blue-900" />
                                {unreadNotifCount > 0 && (
                                    <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 bg-red-600 text-white text-[11px] font-bold rounded-full flex items-center justify-center ring-2 ring-white animate-pulse shadow-xs">
                                        {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                                    </span>
                                )}
                            </button>

                            {/* Dropdown Notification Drawer */}
                            <AnimatePresence>
                                {isNotifOpen && (
                                    <motion.div
                                        initial={{ opacity: 0, y: 10, scale: 0.96 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        exit={{ opacity: 0, y: 10, scale: 0.96 }}
                                        transition={{ duration: 0.16 }}
                                        className="absolute top-full mt-2 right-0 sm:-right-8 w-[330px] sm:w-[410px] bg-white rounded-2xl shadow-2xl border border-blue-100 overflow-hidden z-50 ring-1 ring-black/10"
                                    >
                                        {/* Header */}
                                        <div className="p-4 border-b border-gray-100 bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 text-white flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <Bell className="w-4 h-4 text-amber-300" />
                                                <h3 className="font-bold text-sm tracking-wide">Notifications</h3>
                                                {unreadNotifCount > 0 && (
                                                    <span className="text-[10px] bg-red-500 text-white px-2 py-0.5 rounded-full font-bold">
                                                        {unreadNotifCount} new
                                                    </span>
                                                )}
                                            </div>
                                            {unreadNotifCount > 0 && (
                                                <button
                                                    onClick={markAllNotifsRead}
                                                    className="text-xs text-blue-200 hover:text-white flex items-center gap-1 cursor-pointer transition-colors"
                                                    title="Mark all as read"
                                                >
                                                    <CheckCheck className="w-3.5 h-3.5" />
                                                    <span>Mark all read</span>
                                                </button>
                                            )}
                                        </div>

                                        {/* Filter Tabs */}
                                        <div className="flex items-center px-3 pt-2.5 pb-1.5 border-b border-gray-100 bg-gray-50/80 gap-1.5 text-xs">
                                            <button
                                                onClick={() => setNotifFilter('all')}
                                                className={`px-3 py-1 rounded-md font-medium transition-all cursor-pointer ${notifFilter === 'all' ? 'bg-white text-blue-900 shadow-xs font-semibold' : 'text-gray-500 hover:text-gray-900'}`}
                                            >
                                                All ({notifications.length})
                                            </button>
                                            <button
                                                onClick={() => setNotifFilter('igrs')}
                                                className={`px-3 py-1 rounded-md font-medium transition-all cursor-pointer ${notifFilter === 'igrs' ? 'bg-white text-blue-900 shadow-xs font-semibold' : 'text-gray-500 hover:text-gray-900'}`}
                                            >
                                                IGRS ({notifications.filter(n => n.category === 'igrs' || (n.title && n.title.includes('IGRS'))).length})
                                            </button>
                                            <button
                                                onClick={() => setNotifFilter('notices')}
                                                className={`px-3 py-1 rounded-md font-medium transition-all cursor-pointer ${notifFilter === 'notices' ? 'bg-white text-blue-900 shadow-xs font-semibold' : 'text-gray-500 hover:text-gray-900'}`}
                                            >
                                                Notices
                                            </button>
                                        </div>

                                        {/* List */}
                                        <div className="max-h-[380px] overflow-y-auto divide-y divide-gray-100">
                                            {filteredNotifs.length === 0 ? (
                                                <div className="py-12 px-4 text-center text-gray-400">
                                                    <Bell className="w-8 h-8 mx-auto mb-2 text-gray-300 stroke-1" />
                                                    <p className="text-xs font-medium">No notifications in this tab</p>
                                                    <p className="text-[11px] text-gray-400 mt-0.5">IGRS updates and campus circulars appear here.</p>
                                                </div>
                                            ) : (
                                                filteredNotifs.map((item) => {
                                                    const isRead = isStudentNotifRead(item);
                                                    const isIgrs = item.category === 'igrs' || (item.title && item.title.includes('IGRS'));
                                                    return (
                                                        <div
                                                            key={item._id}
                                                            onClick={() => handleNotifClick(item)}
                                                            className={`p-3.5 hover:bg-blue-50/60 transition-colors cursor-pointer flex gap-3 items-start relative ${!isRead ? 'bg-blue-50/40' : 'bg-white'}`}
                                                        >
                                                            {/* Category Icon */}
                                                            <div className={`w-8 h-8 rounded-lg shrink-0 flex items-center justify-center text-xs font-bold ${
                                                                isIgrs 
                                                                    ? 'bg-amber-100 text-amber-800 border border-amber-200' 
                                                                    : item.category === 'drives'
                                                                    ? 'bg-blue-100 text-blue-800 border border-blue-200'
                                                                    : item.category === 'message'
                                                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                                                    : 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                                                            }`}>
                                                                {isIgrs ? <ShieldAlert className="w-4 h-4 text-amber-700" /> : <Bell className="w-4 h-4 text-blue-700" />}
                                                            </div>

                                                            {/* Content */}
                                                            <div className="flex-1 min-w-0">
                                                                <div className="flex items-center justify-between gap-1 mb-0.5">
                                                                    <div className="flex items-center gap-1.5 truncate">
                                                                        <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                                                                            isIgrs 
                                                                                ? 'bg-amber-100 text-amber-800' 
                                                                                : 'bg-blue-100 text-blue-800'
                                                                        }`}>
                                                                            {isIgrs ? 'IGRS' : item.category || 'Notice'}
                                                                        </span>
                                                                        <span className="text-xs font-bold text-gray-900 truncate">
                                                                            {item.title}
                                                                        </span>
                                                                    </div>
                                                                    {!isRead && (
                                                                        <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0 ring-2 ring-white"></span>
                                                                    )}
                                                                </div>
                                                                <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">
                                                                    {item.description}
                                                                </p>
                                                                <div className="flex items-center justify-between mt-1.5 text-[11px] text-gray-400">
                                                                    <span className="flex items-center gap-1">
                                                                        <Clock className="w-3 h-3" />
                                                                        {formatNotifTime(item.createdAt)}
                                                                    </span>
                                                                    {isIgrs && (
                                                                        <span className="text-blue-600 font-semibold hover:underline">
                                                                            View Ticket Status →
                                                                        </span>
                                                                    )}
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

                        {/* Profile Dropdown */}
                        <div 
                            ref={dropdownRef}
                            className="flex items-center space-x-3 relative" 
                            onMouseEnter={() => setIsDropdownOpen(true)} 
                            onMouseLeave={() => setIsDropdownOpen(false)}
                        >
                        <div 
                            className="flex flex-col text-right mr-2 cursor-pointer select-none"
                            onClick={() => setIsDropdownOpen(prev => !prev)}
                        >
                            {!user && authLoading ? (
                                <div className="space-y-1.5 py-0.5 flex flex-col items-end">
                                    <div className="h-3.5 w-28 rounded bg-blue-900/15 animate-pulse" />
                                    <div className="h-2.5 w-16 rounded bg-blue-600/15 animate-pulse" />
                                </div>
                            ) : (
                                <>
                                    <span className="text-sm font-semibold text-blue-900">{user?.name || 'Student Name'}</span>
                                    <span className="text-xs text-blue-600 font-medium uppercase flex items-center justify-end">
                                        STUDENT
                                    </span>
                                </>
                            )}
                        </div>
                        <div 
                            onClick={() => setIsDropdownOpen(prev => !prev)}
                            className="w-10 h-10 rounded-full bg-blue-900 flex items-center justify-center text-white font-bold shadow-md border-2 border-white cursor-pointer hover:shadow-lg transition-all active:scale-95"
                            title="Profile menu"
                        >
                            {user?.name ? user.name.charAt(0).toUpperCase() : (!authLoading ? 'S' : '')}
                        </div>
                        
                        {/* Dropdown Menu */}
                        <AnimatePresence>
                            {isDropdownOpen && (
                                <motion.div 
                                    initial={{ opacity: 0, y: 8, scale: 0.95 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: 8, scale: 0.95 }}
                                    transition={{ duration: 0.15 }}
                                    className="absolute top-full mt-2 right-0 w-56 bg-white rounded-xl shadow-2xl border border-blue-100 py-2.5 z-50 ring-1 ring-black/10"
                                >
                                    <div className="px-4 py-2 border-b border-blue-50 mb-1">
                                        <p className="text-sm font-semibold text-gray-800 truncate">{user?.name || 'Student'}</p>
                                        <p className="text-xs text-gray-500 truncate">{user?.email || 'student@careersync.com'}</p>
                                    </div>
                                    <button 
                                        onClick={() => {
                                            setActiveTab('profile');
                                            setIsDropdownOpen(false);
                                        }}
                                        className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 transition-colors flex items-center gap-2 cursor-pointer font-medium"
                                    >
                                        <User className="w-4 h-4 text-blue-600" />
                                        <span>My Profile</span>
                                    </button>
                                    <button 
                                        onClick={() => {
                                            setActiveTab('settings');
                                            setIsDropdownOpen(false);
                                        }}
                                        className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 transition-colors flex items-center gap-2 cursor-pointer font-medium"
                                    >
                                        <Settings className="w-4 h-4 text-gray-500" />
                                        <span>Settings</span>
                                    </button>
                                    <button 
                                        onClick={() => {
                                            setActiveTab('support');
                                            setIsDropdownOpen(false);
                                        }}
                                        className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 transition-colors flex items-center gap-2 cursor-pointer font-medium"
                                    >
                                        <HelpCircle className="w-4 h-4 text-emerald-600" />
                                        <span>Help &amp; Support</span>
                                    </button>
                                    <div className="my-1 border-t border-gray-100"></div>
                                    <button 
                                        onClick={handleLogout}
                                        className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors flex items-center gap-2 cursor-pointer font-medium"
                                    >
                                        <LogOut className="w-4 h-4 text-red-500" />
                                        <span>Logout</span>
                                    </button>
                                </motion.div>
                            )}
                        </AnimatePresence>
                        </div>
                    </div>
                </header>

                {/* Dynamic Content */}
                <div className="flex-1 overflow-y-auto p-2 relative">
                    {/* Background glow */}
                    <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-600/5 rounded-full  pointer-events-none"></div>
                    <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-600/5 rounded-full  pointer-events-none"></div>

                    <AnimatePresence mode="wait">
                        <motion.div
                            key={activeTab}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.2 }}
                            className="h-full relative z-10"
                        >
                            
                            {activeTab === 'home' && <DashboardHome setActiveTab={setActiveTab} />}
                            {activeTab === 'profile' && <ProfileBuilder />}

                            {activeTab === 'skills' && <SkillCenter />}
                            {activeTab === 'opportunities' && <OpportunityHub />}
                            
                            {activeTab === 'applications' && <ApplicationTracker />}
                            {activeTab === 'interviews' && <InterviewPrep />}
                            {activeTab === 'events' && <EventsHub />}
                            
                            
                            {activeTab === 'resume' && <ResumeBuilder />}
                            {activeTab === 'certifications' && <Certifications />}
                            {activeTab === 'saved' && <SavedJobs />}
                            {activeTab === 'offers' && <OfferLetters />}
                            {activeTab === 'companies' && <CompanyInsights />}
                            {activeTab === 'pathways' && <CareerPathways />}
                            {activeTab === 'mentorship' && <Mentorship />}
                            {activeTab === 'alumni' && <AlumniNetwork />}
                            {activeTab === 'eligibility' && <div className="max-w-6xl mx-auto p-3 sm:p-6 pb-12"><StudentEligibilityModule /></div>}
                            {activeTab === 'assessments' && <div className="max-w-6xl mx-auto p-3 sm:p-6 pb-12"><StudentAssessmentsModule /></div>}
                            {activeTab === 'mock-interviews' && <div className="max-w-6xl mx-auto p-3 sm:p-6 pb-12"><StudentMockInterviewsModule /></div>}
                            {activeTab === 'attendance-training' && <div className="max-w-6xl mx-auto p-3 sm:p-6 pb-12"><StudentAttendanceTrainingModule /></div>}
                            {activeTab === 'skill-gap' && <div className="max-w-6xl mx-auto p-3 sm:p-6 pb-12"><StudentSkillGapModule /></div>}
                            {activeTab === 'achievements' && <div className="max-w-6xl mx-auto p-3 sm:p-6 pb-12"><StudentAchievementsModule /></div>}
                            {activeTab === 'document-vault' && <div className="max-w-6xl mx-auto p-3 sm:p-6 pb-12"><StudentDocumentVaultModule /></div>}
                            {activeTab === 'interview-schedule' && <div className="max-w-6xl mx-auto p-3 sm:p-6 pb-12"><StudentInterviewScheduleModule /></div>}
                            {activeTab === 'surveys' && <div className="max-w-6xl mx-auto p-3 sm:p-6 pb-12"><StudentFeedbackSurveyModule /></div>}
                            {activeTab === 'notices' && (
                                <div className="max-w-5xl mx-auto p-3 sm:p-6 space-y-6 pb-12">
                                    <div className="bg-white rounded-2xl border border-blue-100 p-5 shadow-sm flex flex-col gap-4">
                                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                            <div>
                                                <h3 className="text-lg font-bold text-blue-900 flex items-center gap-2">
                                                    <Bell className="w-5 h-5 text-blue-600" />
                                                    <span>Campus Circulars &amp; Official Notice Board</span>
                                                </h3>
                                                <p className="text-xs text-gray-500 mt-0.5">
                                                    Search circulars by title, sender, or date across all campus announcements.
                                                </p>
                                            </div>
                                            {unreadNotifCount > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={markAllNotifsRead}
                                                    className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer self-start"
                                                >
                                                    <CheckCheck className="w-4 h-4" />
                                                    <span>Mark All Read ({unreadNotifCount})</span>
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
                                                    placeholder="Search notices by title, keyword, or sender..."
                                                    className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                                                />
                                            </div>
                                            <div>
                                                <input
                                                    type="date"
                                                    value={noticeDateFilter}
                                                    onChange={(e) => setNoticeDateFilter(e.target.value)}
                                                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                                                />
                                            </div>
                                            <div>
                                                <select
                                                    value={noticeHistoryFilter}
                                                    onChange={(e) => setNoticeHistoryFilter(e.target.value)}
                                                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white font-medium"
                                                >
                                                    <option value="all">All History</option>
                                                    <option value="7">Last 7 Days</option>
                                                    <option value="30">Last 30 Days</option>
                                                    <option value="90">Last 90 Days</option>
                                                </select>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        {filteredBoardNotices.map((item) => {
                                            const isRead = isStudentNotifRead(item);
                                            const categoryLabel = item.regardingLabel || item.category || 'Notice';
                                            return (
                                                <div
                                                    key={item._id}
                                                    id={`student-notice-card-${item._id}`}
                                                    onClick={() => markSingleNotifRead(item._id)}
                                                    className={`bg-white p-5 rounded-2xl border shadow-sm transition-all space-y-3 cursor-pointer ${
                                                        !isRead ? 'border-blue-300 ring-1 ring-blue-100' : 'border-gray-200/80 hover:border-blue-200'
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
                                                            {!isRead && (
                                                                <span className="text-[10px] font-bold bg-blue-600 text-white px-2 py-0.5 rounded-full">
                                                                    New
                                                                </span>
                                                            )}
                                                        </div>
                                                        <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200">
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
                                        {filteredBoardNotices.length === 0 && (
                                            <div className="bg-white p-10 rounded-2xl border border-gray-200 text-center text-gray-400 text-xs">
                                                No circulars or notices match the current search/date filters.
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                            {activeTab === 'settings' && <DashboardSettings />}
                            {activeTab === 'support' && <DashboardSupport />}


                        </motion.div>
                    </AnimatePresence>
                </div>
            </div>
            </div>
        </div>
    );
};

export default StudentDashboard;

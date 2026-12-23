import React, { useState, useEffect, useContext, useRef, useCallback } from 'react';
import { AuthContext, PORTAL_TAB_STORAGE_KEYS } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    LayoutDashboard, Users, BookOpen, MessageSquare, TrendingUp, Home, 
    LogOut, Menu, X, Bell, Search, GraduationCap, CheckCircle, CheckCircle2, BarChart2, ClipboardList, FolderOpen, Calendar, Mail, Settings, HelpCircle, ShieldAlert, RefreshCw,
    User, Lock, KeyRound, Save, Eye, EyeOff, CheckCheck, Clock, Send, Plus, Pencil, Trash2, AlertTriangle, ShieldCheck,
    Award, CheckSquare, FileText, Briefcase
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import usePolling from '../hooks/usePolling';
import {
    FacultyAttendanceModule,
    FacultyLessonPlanningModule,
    FacultyQuestionBankModule,
    FacultyOnlineAssessmentsModule,
    FacultyProjectSupervisionModule
} from './faculty/FacultyOpsModules1';
import {
    FacultyPublicationsModule,
    FacultySkillAssessmentModule,
    FacultyPlacementReadinessModule,
    FacultyLeaveWorkloadModule,
    FacultyAcademicReportsModule
} from './faculty/FacultyOpsModules2';

const VALID_FACULTY_TABS = [
    'Overview', 'Student Management', 'Curriculum & Mapping',
    'Attendance Management', 'Lesson Planning', 'Question Bank',
    'Online Assessments', 'Project Supervision', 'Research & Publications',
    'Student Skill Assessment', 'Placement Readiness',
    'Leave & Workload Management', 'Academic Reports',
    'Assignments & Grading', 'Course Materials', 'Schedule',
    'Mentorship', 'Performance Analytics', 'Industry Trends',
    'Messages', 'Notices & Circulars', 'Settings', 'Help & Support', 'Profile'
];

const FacultyDashboard = () => {
    const { logout, user, updateUser, loading: authLoading } = useContext(AuthContext);
    const [maintenanceInfo, setMaintenanceInfo] = useState({ isMaintenance: false, message: '' });
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState(() => {
        if (typeof window !== 'undefined') {
            try {
                const urlTab = new URLSearchParams(window.location.search).get('tab');
                if (urlTab && VALID_FACULTY_TABS.includes(urlTab)) return urlTab;
                const savedTab = sessionStorage.getItem(PORTAL_TAB_STORAGE_KEYS.faculty);
                if (savedTab && VALID_FACULTY_TABS.includes(savedTab)) return savedTab;
            } catch {}
        }
        return 'Overview';
    });
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [visibleItemIds, setVisibleItemIds] = useState(null);
    const [visibleStudents, setVisibleStudents] = useState([]);
    const [studentsLoading, setStudentsLoading] = useState(true);
    const [toastMessage, setToastMessage] = useState('');

    // Real-Time Faculty Notification & Circulars State
    const facultyReaderKey = String(user?._id || user?.id || user?.email || '').trim();
    const facultyReadStorageKey = facultyReaderKey ? `careersync_faculty_read_notifs_${facultyReaderKey}` : '';
    const [facultyNotifs, setFacultyNotifs] = useState([]);
    const [facultyReadIds, setFacultyReadIds] = useState([]);
    const [isFacultyNotifOpen, setIsFacultyNotifOpen] = useState(false);
    const facultyNotifRef = useRef(null);
    const pendingScrollNoticeIdRef = useRef(null);

    const showToast = (msg) => {
        setToastMessage(msg);
        setTimeout(() => setToastMessage(''), 4000);
    };

    useEffect(() => {
        if (typeof window === 'undefined' || !VALID_FACULTY_TABS.includes(activeTab)) return;
        try {
            sessionStorage.setItem(PORTAL_TAB_STORAGE_KEYS.faculty, activeTab);
            const url = new URL(window.location.href);
            if (url.searchParams.get('tab') !== activeTab) {
                url.searchParams.set('tab', activeTab);
                window.history.replaceState(null, '', url.pathname + url.search + url.hash);
            }
        } catch {}
    }, [activeTab]);

    useEffect(() => {
        if (!facultyReadStorageKey) {
            setFacultyReadIds([]);
            return;
        }
        try {
            const cached = JSON.parse(localStorage.getItem(facultyReadStorageKey));
            setFacultyReadIds(Array.isArray(cached) ? cached : []);
        } catch {
            setFacultyReadIds([]);
        }
    }, [facultyReadStorageKey]);

    const isFacultyNotifRead = (notif) => {
        if (!notif) return true;
        if (facultyReadIds.includes(notif._id)) return true;
        if (facultyReaderKey && Array.isArray(notif.readBy) && notif.readBy.includes(facultyReaderKey)) return true;
        return false;
    };

    const fetchFacultyNotifs = useCallback(async (signal) => {
        try {
            const params = new URLSearchParams({ audience: 'faculty' });
            if (user?.email) params.set('email', user.email);
            if (user?._id || user?.id) params.set('includeSentBy', String(user._id || user.id));
            const res = await api.get(`/notifications?${params.toString()}`, { signal });
            if (res.data?.success && Array.isArray(res.data.data)) {
                setFacultyNotifs(res.data.data);
                if (facultyReaderKey) {
                    const dbReadIds = res.data.data
                        .filter(n => Array.isArray(n.readBy) && n.readBy.includes(facultyReaderKey))
                        .map(n => n._id);
                    if (dbReadIds.length > 0) {
                        setFacultyReadIds(prev => {
                            const merged = Array.from(new Set([...prev, ...dbReadIds]));
                            if (merged.length !== prev.length && facultyReadStorageKey) {
                                try {
                                    localStorage.setItem(facultyReadStorageKey, JSON.stringify(merged));
                                } catch {}
                            }
                            return merged;
                        });
                    }
                }
            }
        } catch (err) {
            if (err?.name !== 'CanceledError' && err?.code !== 'ERR_CANCELED') {
                console.error('Failed to fetch faculty notifications:', err);
            }
        }
    }, [user?.email, user?._id, user?.id, facultyReaderKey, facultyReadStorageKey]);

    usePolling(fetchFacultyNotifs, 5000, true, [user?.email, user?._id, user?.id, facultyReaderKey]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (facultyNotifRef.current && !facultyNotifRef.current.contains(event.target)) {
                setIsFacultyNotifOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        if (activeTab !== 'Notices & Circulars' || !pendingScrollNoticeIdRef.current) return;
        const targetId = pendingScrollNoticeIdRef.current;
        const tryScroll = () => {
            const el = document.getElementById(`faculty-notice-card-${targetId}`);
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
    }, [activeTab, facultyNotifs]);

    const markSingleFacultyNotifRead = async (id) => {
        if (!facultyReadIds.includes(id)) {
            const updated = [...facultyReadIds, id];
            setFacultyReadIds(updated);
            if (facultyReadStorageKey) {
                try {
                    localStorage.setItem(facultyReadStorageKey, JSON.stringify(updated));
                } catch {}
            }
        }
        if (facultyReaderKey && id) {
            try {
                await api.patch(`/notifications/${id}/read`, { reader: facultyReaderKey });
            } catch {}
        }
    };

    const markAllFacultyNotifsRead = async () => {
        const allIds = facultyNotifs.map(n => n._id);
        const combined = Array.from(new Set([...facultyReadIds, ...allIds]));
        setFacultyReadIds(combined);
        if (facultyReadStorageKey) {
            try {
                localStorage.setItem(facultyReadStorageKey, JSON.stringify(combined));
            } catch {}
        }
        if (facultyReaderKey && allIds.length > 0) {
            try {
                await api.patch('/notifications/read-all', { reader: facultyReaderKey, ids: allIds });
            } catch {}
        }
    };

    const isOwnNotice = (n) => {
        const creatorId = n?.createdBy?._id || n?.createdBy;
        const myId = user?._id || user?.id;
        return Boolean(myId && creatorId && String(creatorId) === String(myId));
    };

    const incomingFacultyNotifs = facultyNotifs.filter(n => !isOwnNotice(n));
    const facultyUnreadCount = incomingFacultyNotifs.filter(n => !isFacultyNotifRead(n)).length;

    const handleFacultyNotifClick = (notif) => {
        markSingleFacultyNotifRead(notif._id);
        setIsFacultyNotifOpen(false);
        pendingScrollNoticeIdRef.current = notif._id;
        setActiveTab('Notices & Circulars');
    };

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token && !user) {
            navigate('/login?portal=Faculty', { state: { portal: 'Faculty' } });
        }
    }, [user, navigate]);

    const fetchNav = async () => {
        try {
            const res = await api.get('/admin/access-control/public/faculty');
            if (res.data?.success && res.data.data) {
                setMaintenanceInfo({
                    isMaintenance: Boolean(res.data.data.isMaintenance),
                    message: res.data.data.maintenanceMessage || 'Faculty portal is currently undergoing scheduled maintenance. Please check back shortly.'
                });
                if (res.data.data.sidebarItems) {
                    const ids = new Set(res.data.data.sidebarItems.map(i => i.id));
                    setVisibleItemIds(ids);
                }
            }
        } catch (e) {
            // fallback
        }
    };

    const fetchFacultyStudents = async () => {
        setStudentsLoading(true);
        try {
            const res = await api.get('/profile');
            if (res.data?.success) {
                setVisibleStudents(Array.isArray(res.data.data) ? res.data.data : []);
            }
        } catch (e) {
            setVisibleStudents([]);
        } finally {
            setStudentsLoading(false);
        }
    };

    useEffect(() => {
        fetchNav();
        fetchFacultyStudents();
    }, [user?._id, user?.id]);

    const handleDisableMaintenance = async () => {
        try {
            await api.put('/admin/access-control/role/faculty', { isMaintenance: false });
            setMaintenanceInfo(prev => ({ ...prev, isMaintenance: false }));
        } catch (err) {
            console.error('Error disabling maintenance mode:', err);
        }
    };

    const handleLogout = async () => {
        await logout();
        navigate('/login?portal=Faculty', { state: { portal: 'Faculty' } });
    };

    const defaultSidebarItems = [
        { name: 'Overview', icon: LayoutDashboard },
        { name: 'Student Management', icon: Users },
        { name: 'Attendance Management', icon: CheckSquare },
        { name: 'Lesson Planning', icon: BookOpen },
        { name: 'Curriculum & Mapping', icon: BookOpen },
        { name: 'Question Bank', icon: HelpCircle },
        { name: 'Online Assessments', icon: ClipboardList },
        { name: 'Project Supervision', icon: FolderOpen },
        { name: 'Research & Publications', icon: Award },
        { name: 'Student Skill Assessment', icon: ShieldCheck },
        { name: 'Placement Readiness', icon: Briefcase },
        { name: 'Leave & Workload Management', icon: Calendar },
        { name: 'Academic Reports', icon: FileText },
        { name: 'Assignments & Grading', icon: ClipboardList },
        { name: 'Course Materials', icon: FolderOpen },
        { name: 'Schedule', icon: Calendar },
        { name: 'Mentorship', icon: MessageSquare },
        { name: 'Performance Analytics', icon: BarChart2 },
        { name: 'Industry Trends', icon: TrendingUp },
        { name: 'Messages', icon: Mail },
        { name: 'Notices & Circulars', icon: Bell },
        { name: 'Settings', icon: Settings },
        { name: 'Help & Support', icon: HelpCircle },
        { name: 'Profile', icon: User },
    ];

    const ALWAYS_VISIBLE_FACULTY_TABS = new Set([
        'Notices & Circulars', 'Profile',
        'Attendance Management', 'Lesson Planning', 'Question Bank',
        'Online Assessments', 'Project Supervision', 'Research & Publications',
        'Student Skill Assessment', 'Placement Readiness',
        'Leave & Workload Management', 'Academic Reports'
    ]);

    const sidebarItems = defaultSidebarItems.filter(item => {
        if (ALWAYS_VISIBLE_FACULTY_TABS.has(item.name)) return true;
        if (!visibleItemIds) return true;
        return visibleItemIds.has(item.name);
    });

    const renderContent = () => {
        switch (activeTab) {
            case 'Overview':
                return <OverviewModule students={visibleStudents} />;
            case 'Student Management':
                return <StudentManagementModule students={visibleStudents} loading={studentsLoading} onRefresh={fetchFacultyStudents} />;
            case 'Curriculum & Mapping':
                return <CurriculumModule />;
            case 'Attendance Management':
                return <FacultyAttendanceModule />;
            case 'Lesson Planning':
                return <FacultyLessonPlanningModule />;
            case 'Question Bank':
                return <FacultyQuestionBankModule />;
            case 'Online Assessments':
                return <FacultyOnlineAssessmentsModule />;
            case 'Project Supervision':
                return <FacultyProjectSupervisionModule />;
            case 'Research & Publications':
                return <FacultyPublicationsModule />;
            case 'Student Skill Assessment':
                return <FacultySkillAssessmentModule />;
            case 'Placement Readiness':
                return <FacultyPlacementReadinessModule />;
            case 'Leave & Workload Management':
                return <FacultyLeaveWorkloadModule />;
            case 'Academic Reports':
                return <FacultyAcademicReportsModule />;
            case 'Notices & Circulars':
                return (
                    <FacultyNoticesModule
                        notices={facultyNotifs}
                        user={user}
                        students={visibleStudents}
                        isNotifRead={isFacultyNotifRead}
                        onMarkRead={markSingleFacultyNotifRead}
                        onMarkAllRead={markAllFacultyNotifsRead}
                        unreadCount={facultyUnreadCount}
                        onRefresh={fetchFacultyNotifs}
                        showToast={showToast}
                    />
                );
            case 'Profile':
            case 'Settings':
                return <FacultyProfileModule user={user} updateUser={updateUser} showToast={showToast} />;
            default:
                return (
                    <div className="bg-white border border-gray-100 shadow-xl rounded-2xl p-8 min-h-[400px] flex flex-col items-center justify-center text-center">
                        <div className="w-16 h-16 bg-[#1e3a8a]/10 rounded-full flex items-center justify-center mb-4">
                            <BookOpen className="w-8 h-8 text-[#1e3a8a]" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-800 mb-2">{activeTab}</h3>
                        <p className="text-gray-500 max-w-md">
                            No records found for the current academic session.
                        </p>
                    </div>
                );
        }
    };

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
                        <h2 className="text-2xl font-bold text-white tracking-tight">Faculty Portal Offline</h2>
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
        <div className="flex flex-col h-screen w-full max-w-[100vw] overflow-hidden bg-gray-50">
            {maintenanceInfo.isMaintenance && (
                <div className="bg-amber-500 text-black font-semibold text-xs px-4 py-2 flex items-center justify-between z-50 shadow-md shrink-0">
                    <div className="flex items-center space-x-2">
                        <ShieldAlert className="w-4 h-4 shrink-0" />
                        <span>MAINTENANCE MODE ACTIVE: Faculty members are blocked from this dashboard. (Admin bypass active)</span>
                    </div>
                    <button
                        onClick={handleDisableMaintenance}
                        className="px-3 py-1 bg-black text-white hover:bg-gray-800 rounded-lg text-xs font-bold transition-all cursor-pointer"
                    >
                        Disable Maintenance Now
                    </button>
                </div>
            )}
            {toastMessage && (
                <div className="fixed bottom-6 right-6 z-50 bg-[#0f172a] text-white px-5 py-3 rounded-xl shadow-2xl border border-blue-500/30 flex items-center space-x-3 text-xs font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{toastMessage}</span>
                </div>
            )}
            <div className="flex flex-1 overflow-hidden">
            {/* Sidebar */}
            <aside
                className={`fixed md:relative h-full bg-[#1e3a8a] flex flex-col z-30 shadow-2xl transition-[width,transform] duration-200 ${
                    sidebarCollapsed ? 'w-64 md:w-20' : 'w-64'
                } ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
            >
                <div className="absolute inset-0 bg-gradient-to-b from-[#1e3a8a]/90 via-[#1e3a8a]/80 to-[#172554] z-0"></div>
                
                {/* Brand */}
                <div className={`h-20 flex items-center border-b border-blue-900/50 relative z-10 bg-black/30 shadow-inner ${
                    sidebarCollapsed ? 'px-5 md:justify-center md:px-2' : 'px-5 justify-between gap-2'
                }`}>
                    <div className={`flex items-center min-w-0 ${sidebarCollapsed ? 'md:hidden' : ''}`}>
                        <div className="w-8 h-8 bg-gradient-to-br from-amber-400 to-orange-500 rounded-lg flex items-center justify-center mr-3 shadow-[0_0_15px_rgba(245,158,11,0.4)] shrink-0">
                            <span className="text-white font-bold text-lg">C</span>
                        </div>
                        <div className="min-w-0">
                            <h2 className="text-xl font-bold tracking-tight text-white truncate">Career<span className="text-amber-400">Sync</span></h2>
                            <span className="text-[10px] uppercase tracking-widest text-blue-300 font-semibold block">Faculty Portal</span>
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
                        className="p-1.5 rounded-lg text-blue-200 hover:text-white hover:bg-white/15 border border-white/10 transition-colors cursor-pointer shrink-0"
                        title={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
                        aria-label={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
                    >
                        <Menu className="w-4 h-4" />
                    </button>
                </div>

                {/* Navigation */}
                <nav className={`flex-1 overflow-y-auto slim-scrollbar py-6 space-y-1.5 relative z-10 ${sidebarCollapsed ? 'px-4 md:px-2' : 'px-4'}`}>
                    <button
                        type="button"
                        onClick={() => { setMobileMenuOpen(false); navigate('/'); }}
                        title="Homepage"
                        className={`w-full flex items-center py-2 rounded-lg text-xs font-semibold transition-all duration-300 active:scale-95 cursor-pointer text-white bg-white/10 hover:bg-white/20 border border-white/15 mb-2 ${
                            sidebarCollapsed ? 'px-3 md:justify-center md:px-2' : 'px-3'
                        }`}
                    >
                        <Home className={`w-5 h-5 shrink-0 text-amber-300 ${sidebarCollapsed ? 'mr-3 md:mr-0' : 'mr-3'}`} />
                        <span className={`truncate ${sidebarCollapsed ? 'md:hidden' : ''}`}>Homepage</span>
                    </button>
                    <div className="border-b border-blue-800/60 pb-2 mb-2" />
                    {sidebarItems.map((item) => (
                        <button
                            key={item.name}
                            onClick={() => { setActiveTab(item.name); setMobileMenuOpen(false); }}
                            title={item.name}
                            className={`w-full flex items-center py-2 rounded-lg text-xs font-medium transition-all duration-300 active:scale-95 cursor-pointer ${
                                sidebarCollapsed ? 'px-3 md:justify-center md:px-2' : 'px-3'
                            } ${
                                activeTab === item.name 
                                ? 'bg-white/20 text-white shadow-sm' 
                                : 'text-blue-100 hover:bg-white/10 hover:text-white'
                            }`}
                        >
                            <item.icon className={`w-5 h-5 shrink-0 ${sidebarCollapsed ? 'mr-3 md:mr-0' : 'mr-3'} ${activeTab === item.name ? 'text-white' : 'text-blue-200'}`} />
                            <span className={`truncate ${sidebarCollapsed ? 'md:hidden' : ''}`}>{item.name}</span>
                        </button>
                    ))}
                </nav>

                {/* Logout Area */}
                <div className={`p-4 border-t border-blue-900/50 relative z-10 ${sidebarCollapsed ? 'md:px-2' : ''}`}>
                    <button 
                        onClick={handleLogout}
                        title="Sign Out"
                        className={`w-full flex items-center justify-center py-2 px-3 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-lg transition-all duration-200 active:scale-95 text-xs font-semibold border border-red-500/20 hover:border-red-500 hover:shadow-[0_0_12px_rgba(239,68,68,0.4)] group cursor-pointer ${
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
            <div className="flex-1 flex flex-col relative z-10 overflow-hidden bg-gray-50">
                {/* Top Header */}
                <header className="h-20 bg-white border-b border-gray-200 flex items-center justify-between px-4 md:px-8 z-20 shadow-sm">
                    <div className="flex items-center">
                        <button onClick={() => setMobileMenuOpen(true)} className="md:hidden p-2 -ml-2 mr-2 text-gray-400 hover:text-gray-800 rounded-lg hover:bg-gray-100"><Menu className="w-6 h-6" /></button>
                        <div>
                        <h1 className="text-xl font-bold text-gray-800">{activeTab}</h1>
                        <p className="text-xs text-gray-500">Academic & Mentorship Dashboard</p>
                        </div>
                    </div>

                    <div className="flex items-center space-x-4 md:space-x-6">
                        <div className="relative hidden sm:block">
                            <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                            <input 
                                type="text" 
                                placeholder="Search students or courses..." 
                                className="pl-9 pr-4 py-2 bg-gray-100 border-transparent rounded-full text-sm focus:outline-none focus:bg-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-gray-800 transition-all w-32 md:w-64"
                            />
                        </div>

                        {/* Real-Time Faculty Notification Bell */}
                        <div ref={facultyNotifRef} className="relative">
                            <button
                                type="button"
                                onClick={() => setIsFacultyNotifOpen(prev => !prev)}
                                className="relative p-2 bg-white hover:bg-gray-100 text-gray-700 border border-gray-200 rounded-xl transition-all cursor-pointer shadow-xs active:scale-95"
                                title="Notifications & Campus Circulars"
                                aria-label="Notifications"
                            >
                                <Bell className="w-4 h-4 text-blue-900" />
                                {facultyUnreadCount > 0 && (
                                    <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 bg-red-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-white shadow-sm">
                                        {facultyUnreadCount > 9 ? '9+' : facultyUnreadCount}
                                    </span>
                                )}
                            </button>

                            <AnimatePresence>
                                {isFacultyNotifOpen && (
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
                                                <h3 className="font-bold text-xs sm:text-sm text-gray-900">Faculty Notifications</h3>
                                                {facultyUnreadCount > 0 && (
                                                    <span className="text-[10px] bg-red-50 text-red-600 border border-red-200 px-2 py-0.5 rounded-full font-bold">
                                                        {facultyUnreadCount} unread
                                                    </span>
                                                )}
                                            </div>
                                            {facultyUnreadCount > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={markAllFacultyNotifsRead}
                                                    className="text-xs text-blue-700 hover:text-blue-900 font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                                                >
                                                    <CheckCheck className="w-3.5 h-3.5" />
                                                    <span>Mark all read</span>
                                                </button>
                                            )}
                                        </div>

                                        <div className="max-h-[340px] overflow-y-auto divide-y divide-gray-100 slim-scrollbar">
                                            {incomingFacultyNotifs.length === 0 ? (
                                                <div className="py-10 px-4 text-center text-gray-400">
                                                    <Bell className="w-7 h-7 mx-auto mb-2 text-gray-300 stroke-1" />
                                                    <p className="text-xs font-medium text-gray-500">No notifications yet</p>
                                                    <p className="text-[11px] text-gray-400 mt-0.5">Academic &amp; placement circulars appear here.</p>
                                                </div>
                                            ) : (
                                                incomingFacultyNotifs.map(notif => {
                                                    const isRead = isFacultyNotifRead(notif);
                                                    return (
                                                        <div
                                                            key={notif._id}
                                                            onClick={() => handleFacultyNotifClick(notif)}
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
                            type="button"
                            onClick={() => setActiveTab('Profile')}
                            title="Open Faculty Profile"
                            className="flex items-center space-x-3 pl-4 md:pl-6 border-l border-gray-200 cursor-pointer hover:opacity-85 transition-opacity text-left"
                        >
                            <div className="text-right hidden md:block">
                                {!user && authLoading ? (
                                    <div className="space-y-1.5 flex flex-col items-end">
                                        <div className="h-3.5 w-24 rounded bg-gray-200 animate-pulse" />
                                        <div className="h-2.5 w-20 rounded bg-blue-100 animate-pulse" />
                                    </div>
                                ) : (
                                    <>
                                        <p className="text-sm font-bold text-gray-800 leading-none">{user?.name || 'Faculty'}</p>
                                        <p className="text-[10px] text-[#1e3a8a] font-semibold mt-0.5">{user?.department || user?.college || 'Academic Portal'}</p>
                                    </>
                                )}
                            </div>
                            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-800 font-bold border-2 border-blue-200 uppercase">
                                {user?.name ? user.name.charAt(0) : (!authLoading ? 'F' : '')}
                            </div>
                        </button>
                    </div>
                </header>

                {/* Dashboard Content */}
                <main className="flex-1 overflow-y-auto slim-scrollbar p-8">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={activeTab}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.2 }}
                            className="h-full"
                        >
                            {renderContent()}
                        </motion.div>
                    </AnimatePresence>
                </main>
            </div>
            </div>
        </div>
    );
};

const OverviewModule = ({ students = [] }) => (
    <div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            {[
                { label: 'Visible Students', value: String(students.length), icon: Users, color: 'bg-blue-100', text: 'text-blue-900' },
                { label: 'Courses Taught', value: '4', icon: BookOpen, color: 'bg-blue-100', text: 'text-blue-900' },
                { label: 'Pending Reviews', value: '0', icon: MessageSquare, color: 'bg-amber-100', text: 'text-amber-600' },
                { label: 'Avg CGPA', value: students.filter(s => s.cgpa && s.cgpa !== 'N/A').length > 0 ? (students.filter(s => s.cgpa && s.cgpa !== 'N/A').reduce((a, b) => a + Number(b.cgpa), 0) / students.filter(s => s.cgpa && s.cgpa !== 'N/A').length).toFixed(2) : 'N/A', icon: TrendingUp, color: 'bg-purple-100', text: 'text-purple-600' }
            ].map((stat, i) => (
                <div key={i} className="bg-white border border-gray-100 shadow-sm p-6 rounded-2xl hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-gray-500 text-sm font-medium">{stat.label}</h3>
                        <div className={`p-2 rounded-lg ${stat.color}`}>
                            <stat.icon className={`w-5 h-5 ${stat.text}`} />
                        </div>
                    </div>
                    <p className="text-3xl font-bold text-gray-800">{stat.value}</p>
                </div>
            ))}
        </div>
        <div className="bg-white border border-gray-100 shadow-sm rounded-2xl p-6">
            <h3 className="text-lg font-bold text-gray-800 mb-4">Assigned Students Overview</h3>
            <div className="space-y-3">
                {students.slice(0, 5).map((s) => (
                    <div key={s.id} className="flex items-center justify-between p-4 border border-gray-100 rounded-xl hover:border-blue-200 transition-colors">
                        <div className="flex items-center space-x-4">
                            <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-800 font-bold uppercase">
                                {(s.name || 'S').charAt(0)}
                            </div>
                            <div>
                                <p className="text-gray-800 font-semibold text-sm">{s.name}</p>
                                <p className="text-gray-500 text-xs">{s.rollNo} &bull; {s.branch} &bull; {s.college}</p>
                            </div>
                        </div>
                        <span className="px-3 py-1 bg-blue-50 text-blue-900 border border-blue-200 rounded-lg text-xs font-semibold">
                            CGPA: {s.cgpa ?? 'N/A'}
                        </span>
                    </div>
                ))}
                {students.length === 0 && (
                    <p className="text-sm text-gray-400 text-center py-6">No students currently visible to your account.</p>
                )}
            </div>
        </div>
    </div>
);

const StudentManagementModule = ({ students = [], loading = false, onRefresh }) => {
    const [searchQuery, setSearchQuery] = useState('');
    const q = searchQuery.toLowerCase().trim();
    const filtered = students.filter(s =>
        !q ||
        (s.name || '').toLowerCase().includes(q) ||
        (s.rollNo || '').toLowerCase().includes(q) ||
        (s.branch || '').toLowerCase().includes(q) ||
        (s.college || '').toLowerCase().includes(q)
    );

    return (
        <div className="bg-white border border-gray-100 shadow-sm rounded-2xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h3 className="text-lg font-bold text-gray-800">Student Assessment &amp; Evaluation ({filtered.length})</h3>
                    <p className="text-gray-500 text-xs mt-0.5">Students permitted for your faculty account by Platform Administration.</p>
                </div>
                <div className="flex items-center gap-2">
                    <div className="relative">
                        <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                        <input
                            type="text"
                            placeholder="Search name, roll no, branch..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-9 pr-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                    {onRefresh && (
                        <button
                            type="button"
                            onClick={onRefresh}
                            className="p-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl cursor-pointer"
                            title="Refresh Students"
                        >
                            <RefreshCw className="w-4 h-4" />
                        </button>
                    )}
                </div>
            </div>

            {loading ? (
                <div className="py-12 text-center text-gray-400 text-sm">Loading visible students...</div>
            ) : filtered.length === 0 ? (
                <div className="py-12 text-center text-gray-400 text-sm border border-dashed border-gray-200 rounded-xl">
                    No students are currently visible under your Admin visibility permissions.
                </div>
            ) : (
                <div className="space-y-3">
                    {filtered.map((s) => (
                        <div key={s.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border border-gray-100 rounded-xl hover:border-blue-200 transition-colors">
                            <div className="flex items-center space-x-4 min-w-0">
                                <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-800 font-bold uppercase shrink-0">
                                    {(s.name || 'S').charAt(0)}
                                </div>
                                <div className="min-w-0">
                                    <p className="text-gray-800 font-semibold text-sm truncate">
                                        {s.name}
                                        <span className="text-blue-900 text-[10px] uppercase ml-2 bg-blue-50 px-1.5 py-0.5 rounded font-bold">{s.rollNo}</span>
                                    </p>
                                    <p className="text-gray-500 text-xs truncate">
                                        {s.branch} &bull; {s.college}{s.semester ? ` • Sem ${s.semester}` : ''}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center space-x-4 shrink-0">
                                <div className="text-right">
                                    <p className="text-[10px] text-gray-500 uppercase font-semibold">CGPA</p>
                                    <p className="text-sm font-bold text-gray-900">{s.cgpa ?? 'N/A'}</p>
                                </div>
                                <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase ${
                                    s.eligibilityStatus === 'approved' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'
                                }`}>
                                    {s.eligibilityStatus || 'approved'}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

const CurriculumModule = () => (
    <div className="bg-white border border-gray-100 shadow-sm rounded-2xl p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-6">Curriculum Tracking & Mapping</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="border border-gray-200 rounded-xl p-5">
                <div className="flex justify-between items-center mb-4">
                    <h4 className="text-gray-800 font-semibold text-sm">CS-301: Advanced Databases</h4>
                    <span className="bg-blue-100 text-blue-700 text-[10px] px-2 py-0.5 rounded-full font-bold">In Progress</span>
                </div>
                <p className="text-gray-500 text-xs mb-4">Syllabus revision pending department head approval.</p>
                <div className="w-full bg-gray-100 rounded-full h-2 mb-2">
                    <div className="bg-blue-500 h-2 rounded-full" style={{ width: '65%' }}></div>
                </div>
                <p className="text-right text-[10px] text-gray-500 font-medium">65% mapped to industry standards</p>
            </div>

            <div className="border border-gray-200 rounded-xl p-5">
                <div className="flex justify-between items-center mb-4">
                    <h4 className="text-gray-800 font-semibold text-sm">CS-305: Cloud Computing</h4>
                    <span className="bg-amber-100 text-amber-700 text-[10px] px-2 py-0.5 rounded-full font-bold">Needs Review</span>
                </div>
                <p className="text-gray-500 text-xs mb-4">Outdated modules detected based on recent industry skill trends.</p>
                <div className="w-full bg-gray-100 rounded-full h-2 mb-2">
                    <div className="bg-amber-500 h-2 rounded-full" style={{ width: '40%' }}></div>
                </div>
                <p className="text-right text-[10px] text-gray-500 font-medium">40% mapped to industry standards</p>
            </div>
        </div>
    </div>
);

const FacultyNoticesModule = ({
    notices = [],
    user,
    students = [],
    isNotifRead,
    onMarkRead,
    onMarkAllRead,
    unreadCount = 0,
    onRefresh,
    showToast
}) => {
    const [search, setSearch] = useState('');
    const [dateFilter, setDateFilter] = useState('');
    const [historyFilter, setHistoryFilter] = useState('all');
    const [viewMode, setViewMode] = useState('all'); // 'all' | 'mine'
    const [showModal, setShowModal] = useState(false);
    const [editingNotice, setEditingNotice] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [form, setForm] = useState({
        title: '',
        description: '',
        regarding: 'Academic Notice',
        priority: 'normal',
        targetRoles: ['student'],
        studentMode: 'all',
        targetCollege: user?.college || '',
        selectedStudentEmails: []
    });

    const myId = String(user?._id || user?.id || '');
    const isMine = (item) => {
        const creatorId = item?.createdBy?._id || item?.createdBy;
        return Boolean(myId && creatorId && String(creatorId) === myId);
    };
    const mySentCount = notices.filter(isMine).length;

    const collegeOptions = Array.from(
        new Set(
            [user?.college, ...students.map(s => s.college)]
                .map(c => String(c || '').trim())
                .filter(Boolean)
        )
    );

    const filteredNotices = notices.filter(item => {
        if (viewMode === 'mine' && !isMine(item)) return false;
        const q = search.trim().toLowerCase();
        if (q) {
            const hay = [
                item.title,
                item.description,
                item.senderName,
                item.sender,
                item.senderId,
                item.regardingLabel,
                item.category
            ].filter(Boolean).join(' ').toLowerCase();
            if (!hay.includes(q)) return false;
        }
        if (dateFilter) {
            const iso = item.createdAt ? new Date(item.createdAt).toISOString().split('T')[0] : '';
            if (iso !== dateFilter) return false;
        }
        if (historyFilter !== 'all') {
            const days = Number(historyFilter);
            const ts = item.createdAt ? new Date(item.createdAt).getTime() : 0;
            if (!ts || (Date.now() - ts) > days * 24 * 60 * 60 * 1000) return false;
        }
        return true;
    });

    const openCreate = () => {
        setEditingNotice(null);
        setForm({
            title: '',
            description: '',
            regarding: 'Academic Notice',
            priority: 'normal',
            targetRoles: ['student'],
            studentMode: 'all',
            targetCollege: user?.college || '',
            selectedStudentEmails: []
        });
        setShowModal(true);
    };

    const openEdit = (item) => {
        setEditingNotice(item);
        const visible = Array.isArray(item.visibleTo) ? item.visibleTo.filter(r => ['student', 'tpo', 'admin', 'faculty'].includes(r)) : ['student'];
        setForm({
            title: item.title || '',
            description: item.description || '',
            regarding: item.regardingLabel || 'Academic Notice',
            priority: item.priority || 'normal',
            targetRoles: visible.length > 0 ? visible : ['student'],
            studentMode: item.studentTargetMode || 'all',
            targetCollege: (item.targetColleges && item.targetColleges[0]) || user?.college || '',
            selectedStudentEmails: Array.isArray(item.targetStudentEmails) ? item.targetStudentEmails : []
        });
        setShowModal(true);
    };

    const toggleRole = (role) => {
        setForm(prev => {
            const exists = prev.targetRoles.includes(role);
            const next = exists ? prev.targetRoles.filter(r => r !== role) : [...prev.targetRoles, role];
            return { ...prev, targetRoles: next.length > 0 ? next : ['student'] };
        });
    };

    const toggleStudentEmail = (email) => {
        const clean = String(email || '').toLowerCase().trim();
        if (!clean) return;
        setForm(prev => {
            const exists = prev.selectedStudentEmails.includes(clean);
            return {
                ...prev,
                selectedStudentEmails: exists
                    ? prev.selectedStudentEmails.filter(e => e !== clean)
                    : [...prev.selectedStudentEmails, clean]
            };
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.title.trim() || !form.description.trim()) {
            showToast('Title and message are required.');
            return;
        }
        setSaving(true);
        try {
            const payload = {
                title: form.title.trim(),
                description: form.description.trim(),
                category: form.regarding.toLowerCase().includes('drive') ? 'drives' : form.regarding.toLowerCase().includes('event') ? 'events' : 'academic',
                regardingLabel: form.regarding,
                priority: form.priority,
                sender: user?.name || 'Faculty Coordinator',
                senderRole: user?.designation || 'Faculty',
                visibleTo: form.targetRoles,
                createdBy: myId || undefined,
                college: user?.college || '',
                studentTargetMode: form.studentMode,
                targetColleges: form.targetRoles.includes('student') && form.studentMode === 'college' && form.targetCollege ? [form.targetCollege] : [],
                targetStudentEmails: form.targetRoles.includes('student') && form.studentMode === 'specific' ? form.selectedStudentEmails : [],
                isActive: true,
                isTicker: true
            };

            if (editingNotice?._id) {
                await api.put(`/notifications/${editingNotice._id}`, payload);
                showToast('Notice updated successfully.');
            } else {
                await api.post('/notifications', payload);
                showToast('Notice dispatched successfully.');
            }
            setShowModal(false);
            setEditingNotice(null);
            if (onRefresh) onRefresh();
        } catch (err) {
            showToast(err.response?.data?.error || 'Failed to save notice.');
        } finally {
            setSaving(false);
        }
    };

    const confirmDelete = async () => {
        if (!deleteTarget?._id) return;
        setDeleting(true);
        try {
            await api.delete(`/notifications/${deleteTarget._id}`);
            showToast('Notice deleted from database.');
            setDeleteTarget(null);
            if (onRefresh) onRefresh();
        } catch (err) {
            showToast(err.response?.data?.error || 'Failed to delete notice.');
        } finally {
            setDeleting(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <h3 className="text-base font-bold text-blue-900">Academic &amp; Placement Notice Board</h3>
                        <p className="text-xs text-gray-500">Read official notices, filter by date or keyword, and dispatch circulars to students or TPO.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        {unreadCount > 0 && (
                            <button
                                type="button"
                                onClick={onMarkAllRead}
                                className="px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                                <CheckCheck className="w-3.5 h-3.5" />
                                <span>Mark All Read</span>
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => setViewMode(prev => (prev === 'mine' ? 'all' : 'mine'))}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                                viewMode === 'mine'
                                    ? 'bg-blue-900 text-white border-blue-900'
                                    : 'bg-slate-50 text-gray-700 border-gray-200 hover:bg-slate-100'
                            }`}
                        >
                            <Send className="w-3.5 h-3.5" />
                            <span>My Sent ({mySentCount})</span>
                        </button>
                        <button
                            type="button"
                            onClick={openCreate}
                            className="px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-bold shadow-sm inline-flex items-center gap-1.5 cursor-pointer"
                        >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Dispatch Notice</span>
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                    <div className="sm:col-span-2 relative">
                        <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by title, keyword, or sender..."
                            className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                        />
                    </div>
                    <input
                        type="date"
                        value={dateFilter}
                        onChange={(e) => setDateFilter(e.target.value)}
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                    />
                    <select
                        value={historyFilter}
                        onChange={(e) => setHistoryFilter(e.target.value)}
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white font-medium"
                    >
                        <option value="all">All History</option>
                        <option value="7">Last 7 Days</option>
                        <option value="30">Last 30 Days</option>
                        <option value="90">Last 90 Days</option>
                    </select>
                </div>
            </div>

            <div className="space-y-4">
                {filteredNotices.map(item => {
                    const mine = isMine(item);
                    const read = isNotifRead(item);
                    const categoryLabel = item.regardingLabel || item.category || 'Notice';
                    return (
                        <div
                            key={item._id}
                            id={`faculty-notice-card-${item._id}`}
                            onClick={() => onMarkRead(item._id)}
                            className={`bg-white p-5 rounded-2xl border shadow-sm transition-all space-y-3 cursor-pointer ${
                                !read && !mine ? 'border-blue-300 ring-1 ring-blue-100' : 'border-gray-200/80 hover:border-blue-200'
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
                                <div className="flex items-center gap-2">
                                    <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200">
                                        {categoryLabel}
                                    </span>
                                    {mine && (
                                        <>
                                            <button
                                                type="button"
                                                onClick={(e) => { e.stopPropagation(); openEdit(item); }}
                                                className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 cursor-pointer"
                                                title="Edit your notice"
                                            >
                                                <Pencil className="w-3.5 h-3.5" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={(e) => { e.stopPropagation(); setDeleteTarget(item); }}
                                                className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 cursor-pointer"
                                                title="Delete your notice"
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
                                    <strong className="text-gray-900">{item.senderName || item.sender || 'Faculty Coordinator'}</strong>
                                    <span className="text-gray-400">•</span>
                                    <span className="font-mono text-[11px] text-blue-900 font-semibold">
                                        ID: {item.senderId || `NTF-${String(item._id || '').slice(-6).toUpperCase()}`}
                                    </span>
                                </span>
                            </div>
                        </div>
                    );
                })}
                {filteredNotices.length === 0 && (
                    <div className="bg-white p-10 rounded-2xl border border-gray-200 text-center text-gray-400 text-xs">
                        No notices match your current search or filter settings.
                    </div>
                )}
            </div>

            {showModal && (
                <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl border border-gray-200 shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-4">
                        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                            <h3 className="text-base font-bold text-gray-900">
                                {editingNotice ? 'Update Dispatched Notice' : 'Dispatch New Circular / Notice'}
                            </h3>
                            <button type="button" onClick={() => setShowModal(false)} className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                            <div>
                                <label className="font-semibold text-gray-700 block mb-1">Notice Title *</label>
                                <input
                                    type="text"
                                    required
                                    value={form.title}
                                    onChange={(e) => setForm(prev => ({ ...prev, title: e.target.value }))}
                                    placeholder="e.g. Internal Project Evaluation Schedule"
                                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="font-semibold text-gray-700 block mb-1">Regarding / Topic</label>
                                    <select
                                        value={form.regarding}
                                        onChange={(e) => setForm(prev => ({ ...prev, regarding: e.target.value }))}
                                        className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    >
                                        <option value="Academic Notice">Academic Notice</option>
                                        <option value="Drive Update">Drive Update</option>
                                        <option value="Events & Workshop">Events &amp; Workshop</option>
                                        <option value="Assessment / Lab">Assessment / Lab</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="font-semibold text-gray-700 block mb-1">Priority</label>
                                    <select
                                        value={form.priority}
                                        onChange={(e) => setForm(prev => ({ ...prev, priority: e.target.value }))}
                                        className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    >
                                        <option value="normal">Normal</option>
                                        <option value="high">High Priority</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="font-semibold text-gray-700 block mb-1.5">Send To</label>
                                <div className="flex flex-wrap gap-2">
                                    {[
                                        { id: 'student', label: 'Students' },
                                        { id: 'tpo', label: 'TPO Cell' },
                                        { id: 'admin', label: 'Admin' }
                                    ].map(r => (
                                        <button
                                            key={r.id}
                                            type="button"
                                            onClick={() => toggleRole(r.id)}
                                            className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                                                form.targetRoles.includes(r.id)
                                                    ? 'bg-blue-900 text-white border-blue-900'
                                                    : 'bg-gray-50 text-gray-600 border-gray-200'
                                            }`}
                                        >
                                            {r.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {form.targetRoles.includes('student') && (
                                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                                    <label className="font-semibold text-gray-700 block">Student Recipients Scope</label>
                                    <div className="flex flex-wrap gap-2">
                                        {[
                                            { id: 'all', label: 'All Visible Students' },
                                            { id: 'college', label: 'By College' },
                                            { id: 'specific', label: 'Specific Students' }
                                        ].map(m => (
                                            <button
                                                key={m.id}
                                                type="button"
                                                onClick={() => setForm(prev => ({ ...prev, studentMode: m.id }))}
                                                className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
                                                    form.studentMode === m.id
                                                        ? 'bg-blue-600 text-white border-blue-600'
                                                        : 'bg-white text-gray-600 border-gray-200'
                                                }`}
                                            >
                                                {m.label}
                                            </button>
                                        ))}
                                    </div>
                                    {form.studentMode === 'college' && (
                                        <select
                                            value={form.targetCollege}
                                            onChange={(e) => setForm(prev => ({ ...prev, targetCollege: e.target.value }))}
                                            className="w-full p-2 bg-white border border-gray-200 rounded-lg"
                                        >
                                            <option value="">Select College</option>
                                            {collegeOptions.map(col => (
                                                <option key={col} value={col}>{col}</option>
                                            ))}
                                        </select>
                                    )}
                                    {form.studentMode === 'specific' && (
                                        <div className="max-h-32 overflow-y-auto bg-white border border-gray-200 rounded-lg p-2 space-y-1">
                                            {students.map(s => {
                                                const em = String(s.email || '').toLowerCase();
                                                if (!em) return null;
                                                return (
                                                    <label key={s.id || em} className="flex items-center gap-2 cursor-pointer py-0.5">
                                                        <input
                                                            type="checkbox"
                                                            checked={form.selectedStudentEmails.includes(em)}
                                                            onChange={() => toggleStudentEmail(em)}
                                                        />
                                                        <span className="truncate font-medium text-gray-800">{s.name} ({em})</span>
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            )}

                            <div>
                                <label className="font-semibold text-gray-700 block mb-1">Message / Details *</label>
                                <textarea
                                    required
                                    rows={4}
                                    value={form.description}
                                    onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                                    placeholder="Write full circular message..."
                                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold cursor-pointer">
                                    Cancel
                                </button>
                                <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold cursor-pointer disabled:opacity-60">
                                    {saving ? 'Saving...' : editingNotice ? 'Update Notice' : 'Dispatch Now'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {deleteTarget && (
                <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl border border-gray-200 shadow-2xl w-full max-w-md p-6 space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 shrink-0">
                                <Trash2 className="w-5 h-5" />
                            </div>
                            <div>
                                <h3 className="text-base font-bold text-gray-900">Delete Notice?</h3>
                                <p className="text-xs text-gray-500 mt-0.5">Are you sure you want to permanently remove &ldquo;{deleteTarget.title}&rdquo;?</p>
                            </div>
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                            <button type="button" onClick={() => setDeleteTarget(null)} className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold cursor-pointer">
                                Cancel
                            </button>
                            <button type="button" disabled={deleting} onClick={confirmDelete} className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60">
                                {deleting ? 'Deleting...' : 'Delete Notice'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const FacultyProfileModule = ({ user, updateUser, showToast }) => {
    const [profileForm, setProfileForm] = useState({
        name: user?.name || '',
        email: user?.email || '',
        phone: user?.phone || '',
        designation: user?.designation || '',
        department: user?.department || '',
        expertise: user?.expertise || '',
        college: user?.college || '',
        location: user?.location || '',
        gender: user?.gender || 'Unspecified',
        facultyId: user?.facultyId || ''
    });
    const [savingProfile, setSavingProfile] = useState(false);
    const [profileFeedback, setProfileFeedback] = useState(null);

    const [passwordForm, setPasswordForm] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });
    const [showPw, setShowPw] = useState({ current: false, next: false, confirm: false });
    const [savingPassword, setSavingPassword] = useState(false);
    const [passwordFeedback, setPasswordFeedback] = useState(null);

    useEffect(() => {
        if (!user) return;
        setProfileForm(prev => ({
            ...prev,
            name: user.name || '',
            email: user.email || '',
            phone: user.phone || '',
            designation: user.designation || '',
            department: user.department || '',
            expertise: user.expertise || '',
            college: user.college || '',
            location: user.location || '',
            gender: user.gender || 'Unspecified',
            facultyId: user.facultyId || ''
        }));
    }, [user]);

    const handleSaveProfile = async (e) => {
        e.preventDefault();
        setProfileFeedback(null);
        setSavingProfile(true);
        try {
            const res = await api.put('/profile/account', {
                name: profileForm.name,
                email: profileForm.email,
                phone: profileForm.phone,
                designation: profileForm.designation,
                department: profileForm.department,
                expertise: profileForm.expertise,
                college: profileForm.college,
                location: profileForm.location,
                gender: profileForm.gender
            });
            if (res.data?.success && res.data?.data) {
                updateUser(res.data.data);
                setProfileFeedback({ type: 'success', text: res.data.message || 'Faculty profile updated in database.' });
                if (showToast) showToast('Faculty profile updated in database.');
            }
        } catch (err) {
            const msg = err.response?.data?.error || 'Failed to update faculty profile.';
            setProfileFeedback({ type: 'error', text: msg });
        } finally {
            setSavingProfile(false);
        }
    };

    const handleUpdatePassword = async (e) => {
        e.preventDefault();
        setPasswordFeedback(null);
        if (passwordForm.newPassword.length < 6) {
            setPasswordFeedback({ type: 'error', text: 'New password must be at least 6 characters.' });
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
                setShowPw({ current: false, next: false, confirm: false });
                setPasswordFeedback({ type: 'success', text: res.data.message || 'Password updated in database.' });
                if (showToast) showToast('Password updated successfully in database.');
            }
        } catch (err) {
            setPasswordFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to update password.' });
        } finally {
            setSavingPassword(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="bg-gradient-to-r from-[#1e3a8a] via-[#1d4ed8] to-[#172554] rounded-2xl p-6 text-white shadow-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center text-2xl font-bold shrink-0">
                        {(profileForm.name || user?.name || 'F').charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <h2 className="text-lg font-bold">{profileForm.name || user?.name || 'Faculty Member'}</h2>
                        <p className="text-xs text-blue-100">
                            {profileForm.designation || 'Faculty'}
                            {profileForm.department ? ` • ${profileForm.department}` : ''}
                            {profileForm.college ? ` • ${profileForm.college}` : ''}
                        </p>
                        {profileForm.facultyId && (
                            <span className="inline-block mt-1.5 px-2.5 py-0.5 rounded-md bg-white/10 border border-white/15 font-mono text-[11px] text-amber-200">
                                Faculty ID: {profileForm.facultyId}
                            </span>
                        )}
                    </div>
                </div>
                <div className="text-xs text-blue-100">
                    <div className="text-[11px] text-blue-200">Registered Email</div>
                    <div className="font-semibold text-white">{profileForm.email || user?.email || '—'}</div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <form onSubmit={handleSaveProfile} className="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-200/80 shadow-sm space-y-4">
                    <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
                        <User className="w-5 h-5 text-blue-700" />
                        <div>
                            <h3 className="font-bold text-gray-900 text-base">Faculty Profile Details</h3>
                            <p className="text-[11px] text-gray-500">Saved directly to MongoDB User collection</p>
                        </div>
                    </div>

                    {profileFeedback && (
                        <div className={`px-4 py-2.5 rounded-xl text-xs font-semibold border flex items-center gap-2 ${
                            profileFeedback.type === 'success' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}>
                            {profileFeedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
                            <span>{profileFeedback.text}</span>
                        </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                        <div>
                            <label className="font-semibold text-gray-700 block mb-1">Full Name *</label>
                            <input type="text" required value={profileForm.name} onChange={(e) => setProfileForm(p => ({ ...p, name: e.target.value }))} className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white" />
                        </div>
                        <div>
                            <label className="font-semibold text-gray-700 block mb-1">Email Address *</label>
                            <input type="email" required value={profileForm.email} onChange={(e) => setProfileForm(p => ({ ...p, email: e.target.value }))} className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white" />
                        </div>
                        <div>
                            <label className="font-semibold text-gray-700 block mb-1">Phone Number</label>
                            <input type="text" value={profileForm.phone} onChange={(e) => setProfileForm(p => ({ ...p, phone: e.target.value }))} className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white" />
                        </div>
                        <div>
                            <label className="font-semibold text-gray-700 block mb-1">Designation</label>
                            <input type="text" value={profileForm.designation} onChange={(e) => setProfileForm(p => ({ ...p, designation: e.target.value }))} placeholder="e.g. Assistant Professor" className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white" />
                        </div>
                        <div>
                            <label className="font-semibold text-gray-700 block mb-1">Department</label>
                            <input type="text" value={profileForm.department} onChange={(e) => setProfileForm(p => ({ ...p, department: e.target.value }))} className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white" />
                        </div>
                        <div>
                            <label className="font-semibold text-gray-700 block mb-1">Expertise / Subjects</label>
                            <input type="text" value={profileForm.expertise} onChange={(e) => setProfileForm(p => ({ ...p, expertise: e.target.value }))} placeholder="e.g. DBMS, Cloud Architecture" className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white" />
                        </div>
                        <div>
                            <label className="font-semibold text-gray-700 block mb-1">College / Institution</label>
                            <input type="text" value={profileForm.college} onChange={(e) => setProfileForm(p => ({ ...p, college: e.target.value }))} className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white" />
                        </div>
                        <div>
                            <label className="font-semibold text-gray-700 block mb-1">Campus Location</label>
                            <input type="text" value={profileForm.location} onChange={(e) => setProfileForm(p => ({ ...p, location: e.target.value }))} className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white" />
                        </div>
                    </div>

                    <div className="flex justify-end pt-2">
                        <button type="submit" disabled={savingProfile} className="px-5 py-2.5 bg-blue-900 hover:bg-blue-950 text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60">
                            <Save className="w-4 h-4" />
                            <span>{savingProfile ? 'Saving...' : 'Save Profile Changes'}</span>
                        </button>
                    </div>
                </form>

                <form onSubmit={handleUpdatePassword} className="bg-white p-6 rounded-2xl border border-gray-200/80 shadow-sm space-y-4 flex flex-col justify-between">
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
                            <KeyRound className="w-5 h-5 text-amber-600" />
                            <div>
                                <h3 className="font-bold text-gray-900 text-base">Change Password</h3>
                                <p className="text-[11px] text-gray-500">Update login password in database</p>
                            </div>
                        </div>

                        {passwordFeedback && (
                            <div className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold border flex items-center gap-2 ${
                                passwordFeedback.type === 'success' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}>
                                {passwordFeedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
                                <span>{passwordFeedback.text}</span>
                            </div>
                        )}

                        <div className="space-y-3 text-xs">
                            <div>
                                <label className="font-semibold text-gray-700 block mb-1">Current Password *</label>
                                <div className="relative">
                                    <input type={showPw.current ? 'text' : 'password'} required value={passwordForm.currentPassword} onChange={(e) => setPasswordForm(p => ({ ...p, currentPassword: e.target.value }))} className="w-full pl-3 pr-9 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500" />
                                    <button type="button" onClick={() => setShowPw(p => ({ ...p, current: !p.current }))} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 cursor-pointer">
                                        {showPw.current ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>
                            <div>
                                <label className="font-semibold text-gray-700 block mb-1">New Password *</label>
                                <div className="relative">
                                    <input type={showPw.next ? 'text' : 'password'} required minLength={6} value={passwordForm.newPassword} onChange={(e) => setPasswordForm(p => ({ ...p, newPassword: e.target.value }))} placeholder="Minimum 6 characters" className="w-full pl-3 pr-9 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500" />
                                    <button type="button" onClick={() => setShowPw(p => ({ ...p, next: !p.next }))} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 cursor-pointer">
                                        {showPw.next ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>
                            <div>
                                <label className="font-semibold text-gray-700 block mb-1">Confirm New Password *</label>
                                <div className="relative">
                                    <input type={showPw.confirm ? 'text' : 'password'} required minLength={6} value={passwordForm.confirmPassword} onChange={(e) => setPasswordForm(p => ({ ...p, confirmPassword: e.target.value }))} className="w-full pl-3 pr-9 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500" />
                                    <button type="button" onClick={() => setShowPw(p => ({ ...p, confirm: !p.confirm }))} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 cursor-pointer">
                                        {showPw.confirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <button type="submit" disabled={savingPassword} className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60">
                        <ShieldCheck className="w-4 h-4" />
                        <span>{savingPassword ? 'Updating...' : 'Update Password'}</span>
                    </button>
                </form>
            </div>
        </div>
    );
};

export default FacultyDashboard;

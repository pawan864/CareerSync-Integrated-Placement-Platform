import React, { useState, useEffect } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    LayoutDashboard, Users, BookOpen, MessageSquare, TrendingUp, 
    LogOut, Menu, X, Bell, Search, GraduationCap, CheckCircle, BarChart2, ClipboardList, FolderOpen, Calendar, Mail, Settings, HelpCircle, ShieldAlert, RefreshCw
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const FacultyDashboard = () => {
    const { logout, user } = useContext(AuthContext);
    const [maintenanceInfo, setMaintenanceInfo] = useState({ isMaintenance: false, message: '' });
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('Overview');
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [visibleItemIds, setVisibleItemIds] = useState(null);
    const [visibleStudents, setVisibleStudents] = useState([]);
    const [studentsLoading, setStudentsLoading] = useState(true);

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
        { name: 'Curriculum & Mapping', icon: BookOpen },
        { name: 'Assignments & Grading', icon: ClipboardList },
        { name: 'Course Materials', icon: FolderOpen },
        { name: 'Schedule', icon: Calendar },
        { name: 'Mentorship', icon: MessageSquare },
        { name: 'Performance Analytics', icon: BarChart2 },
        { name: 'Industry Trends', icon: TrendingUp },
        { name: 'Messages', icon: Mail },
        { name: 'Settings', icon: Settings },
        { name: 'Help & Support', icon: HelpCircle },
    ];

    const sidebarItems = defaultSidebarItems.filter(item => {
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
            <div className="flex flex-1 overflow-hidden">
            {/* Sidebar */}
            <motion.div 
                initial={{ x: -280 }}
                animate={{ x: 0 }}
                className={`fixed md:relative h-full bg-[#1e3a8a] flex flex-col z-30 shadow-2xl transition-all duration-300 ${
                    sidebarCollapsed ? 'w-64 md:w-20' : 'w-64'
                } ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
            >
                <div className="absolute inset-0 bg-gradient-to-b from-[#1e3a8a]/90 via-[#1e3a8a]/80 to-[#172554] z-0"></div>
                
                {/* Brand */}
                <div className={`h-20 flex items-center border-b border-blue-900/50 relative z-10 bg-black/30 shadow-inner transition-all ${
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
            </motion.div>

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

                    <div className="flex items-center space-x-6">
                        <div className="relative">
                            <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                            <input 
                                type="text" 
                                placeholder="Search students or courses..." 
                                className="pl-9 pr-4 py-2 bg-gray-100 border-transparent rounded-full text-sm focus:outline-none focus:bg-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-gray-800 transition-all w-32 md:w-64"
                            />
                        </div>
                        <button className="relative p-2 text-gray-400 hover:text-gray-600 transition-colors">
                            <Bell className="w-5 h-5" />
                            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border border-white"></span>
                        </button>
                        <div className="flex items-center space-x-3 pl-6 border-l border-gray-200">
                            <div className="text-right hidden md:block">
                                <p className="text-sm font-bold text-gray-800 leading-none">{user?.name || 'Faculty'}</p>
                                <p className="text-[10px] text-[#1e3a8a] font-semibold">{user?.department || user?.college || 'Academic Portal'}</p>
                            </div>
                            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-800 font-bold border-2 border-blue-200 uppercase">
                                {(user?.name || 'F').charAt(0)}
                            </div>
                        </div>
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

export default FacultyDashboard;

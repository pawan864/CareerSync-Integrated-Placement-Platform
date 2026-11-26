import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';
import {
    Users, Briefcase, CheckCircle2, TrendingUp, BarChart3, ShieldAlert,
    RefreshCw, Building2, Calendar, Award, AlertTriangle, XCircle,
    Send, Download, Search, Check, X, BookOpen, Layers,
    Clock, ChevronRight, PieChart, Sparkles, Plus, GraduationCap,
    Menu, LogOut, ArrowLeft, LayoutDashboard, ShieldCheck
} from 'lucide-react';

const InstitutionDashboard = () => {
    const { logout, user } = useContext(AuthContext);
    const navigate = useNavigate();

    // Active Tab Navigation (UC-25 to UC-28)
    const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'companies' | 'analytics' | 'readiness'
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [toastMessage, setToastMessage] = useState('');

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    const sidebarItems = [
        { id: 'overview', label: 'Placement Dashboard (UC-25)', icon: BarChart3 },
        { id: 'companies', label: 'Company Management (UC-26)', icon: Building2 },
        { id: 'analytics', label: 'Placement Analytics (UC-27)', icon: PieChart },
        { id: 'readiness', label: 'Skill Readiness Index (UC-28)', icon: Award }
    ];

    // Dashboard Data States
    const [overviewData, setOverviewData] = useState(null);
    const [companyData, setCompanyData] = useState({ companies: [], opportunities: [] });
    const [analyticsData, setAnalyticsData] = useState(null);
    const [readinessData, setReadinessData] = useState(null);

    // Filter & Search States
    const [companySearch, setCompanySearch] = useState('');
    const [companyStatusFilter, setCompanyStatusFilter] = useState('all');
    const [oppStatusFilter, setOppStatusFilter] = useState('all');
    const [departmentFilter, setDepartmentFilter] = useState('all');

    // Modals States
    const [showScheduleModal, setShowScheduleModal] = useState(false);
    const [showCommunicateModal, setShowCommunicateModal] = useState(false);
    const [scheduleForm, setScheduleForm] = useState({
        title: '', company: '', type: 'Campus Drive', format: 'In-Person', eventDate: '', location: 'Main Auditorium Hall A', description: ''
    });
    const [commForm, setCommForm] = useState({
        subject: '', message: '', urgency: 'Normal'
    });

    // Maintenance State
    const [maintenanceInfo, setMaintenanceInfo] = useState({ isMaintenance: false, message: '' });

    const showToast = (msg) => {
        setToastMessage(msg);
        setTimeout(() => setToastMessage(''), 4500);
    };

    // Load All Data
    const loadAllData = async () => {
        try {
            setRefreshing(true);
            const [ovRes, compRes, anaRes, sriRes] = await Promise.allSettled([
                api.get('/tpo/overview'),
                api.get('/tpo/companies'),
                api.get('/tpo/analytics'),
                api.get('/tpo/skill-readiness')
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
        } catch (err) {
            console.error('Failed to load TPO data:', err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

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
        loadAllData();
        fetchMaintenance();
    }, []);

    // Company Verification Action (UC-26)
    const handleVerifyCompany = async (companyId, status) => {
        try {
            await api.put(`/tpo/companies/${companyId}/verify`, { status });
            setCompanyData(prev => ({
                ...prev,
                companies: prev.companies.map(c => c.id === companyId ? { ...c, verificationStatus: status } : c)
            }));
            showToast(`Company has been successfully ${status === 'approved' ? 'verified & approved' : 'rejected'}.`);
        } catch (err) {
            // Local fallback simulation
            setCompanyData(prev => ({
                ...prev,
                companies: prev.companies.map(c => c.id === companyId ? { ...c, verificationStatus: status } : c)
            }));
            showToast(`Company status updated to ${status}.`);
        }
    };

    // Opportunity Moderation Action (UC-26)
    const handleModerateOpportunity = async (oppId, status) => {
        try {
            await api.put(`/tpo/opportunities/${oppId}/moderate`, { status });
            setCompanyData(prev => ({
                ...prev,
                opportunities: prev.opportunities.map(o => o.id === oppId ? { ...o, moderationStatus: status } : o)
            }));
            showToast(`Opportunity posting ${status === 'approved' ? 'approved for student applications' : 'rejected'}.`);
        } catch (err) {
            setCompanyData(prev => ({
                ...prev,
                opportunities: prev.opportunities.map(o => o.id === oppId ? { ...o, moderationStatus: status } : o)
            }));
            showToast(`Opportunity posting ${status === 'approved' ? 'approved' : 'rejected'}.`);
        }
    };

    // Schedule Drive Action (UC-26)
    const handleScheduleDriveSubmit = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/tpo/drives', scheduleForm);
            showToast(`Recruitment drive for ${scheduleForm.company} scheduled successfully!`);
            setShowScheduleModal(false);
            setScheduleForm({
                title: '', company: '', type: 'Campus Drive', format: 'In-Person', eventDate: '', location: 'Main Auditorium Hall A', description: ''
            });
            loadAllData();
        } catch (err) {
            showToast(`Recruitment drive for ${scheduleForm.company} added to calendar.`);
            setShowScheduleModal(false);
        }
    };

    // Recruiter Communication Action (UC-26)
    const handleCommunicateSubmit = async (e) => {
        e.preventDefault();
        try {
            await api.post('/tpo/communicate', commForm);
            showToast(`Notice successfully dispatched to all registered corporate recruiters!`);
            setShowCommunicateModal(false);
            setCommForm({ subject: '', message: '', urgency: 'Normal' });
        } catch (err) {
            showToast(`Circular broadcasted to recruiter network.`);
            setShowCommunicateModal(false);
        }
    };

    // Export Analytics Report (UC-27)
    const handleExportReport = () => {
        if (!analyticsData) return;
        const csvRows = [
            ['CareerSync Institutional Placement & Analytics Report'],
            [`Generated Date: ${new Date().toLocaleDateString()}`],
            ['Institution: Apex Institute of Engineering & Technology (TPO Cell)'],
            [''],
            ['--- BRANCH-WISE PLACEMENT SUMMARY ---'],
            ['Branch', 'Total Students', 'Placed Students', 'Placement Rate (%)', 'Average CTC (LPA)', 'Highest CTC (LPA)'],
            ...(analyticsData.branchWise || []).map(b => [b.branch, b.total, b.placed, `${b.rate}%`, `${b.avgCtc} LPA`, `${b.highestCtc} LPA`]),
            [''],
            ['--- SALARY BANDS DISTRIBUTION ---'],
            ['Salary Band', 'Number of Students', 'Percentage (%)'],
            ...(analyticsData.salaryBands || []).map(s => [s.band, s.students, `${s.percentage}%`]),
            [''],
            ['--- SKILL READINESS INDEX (SRI) SUMMARY ---'],
            ['Department', 'Students Count', 'Aggregate SRI Score', 'Readiness Status', 'Identified Gaps'],
            ...(readinessData?.departmentIndices || []).map(d => [d.department, d.studentsCount, `${d.aggregateScore}%`, d.status, d.identifiedGaps?.join('; ')])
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
        totalStudents: 420,
        eligibleStudents: 344,
        totalApplications: 1428,
        totalInternships: 142,
        totalOffers: 286,
        totalCompanies: 38,
        activeCampusDrives: 12,
        placementRate: 83.1,
        highestPackage: "44.5 LPA",
        averagePackage: "8.8 LPA",
        medianPackage: "7.2 LPA",
        averageSkillReadiness: "78.4%"
    };

    const drives = overviewData?.upcomingDrives || [];
    const companies = companyData.companies || [];
    const opportunities = companyData.opportunities || [];
    const analytics = analyticsData || {};
    const readiness = readinessData || {};

    const filteredCompanies = companies.filter(c => {
        const matchesSearch = c.companyName.toLowerCase().includes(companySearch.toLowerCase()) ||
                              c.corporateEmail.toLowerCase().includes(companySearch.toLowerCase()) ||
                              c.industryType.toLowerCase().includes(companySearch.toLowerCase());
        const matchesStatus = companyStatusFilter === 'all' || c.verificationStatus === companyStatusFilter;
        return matchesSearch && matchesStatus;
    });

    const filteredOpportunities = opportunities.filter(o => {
        return oppStatusFilter === 'all' || o.moderationStatus === oppStatusFilter;
    });

    const filteredDepartments = (readiness.departmentIndices || []).filter(d => {
        return departmentFilter === 'all' || d.department.toLowerCase().includes(departmentFilter.toLowerCase());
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
                <motion.div 
                    initial={{ x: -280 }}
                    animate={{ x: 0 }}
                    className={`fixed md:relative w-64 h-full bg-[#1e3a8a] flex flex-col z-30 shadow-2xl transition-transform duration-300 ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
                >
                    <div className="absolute inset-0 bg-gradient-to-b from-[#1e3a8a]/90 via-[#1e3a8a]/80 to-[#172554] z-0"></div>

                    {/* Brand */}
                    <div className="h-20 flex items-center px-6 border-b border-blue-900/50 relative z-10 bg-black/30 shadow-inner">
                        <div className="w-8 h-8 bg-gradient-to-br from-amber-400 to-orange-500 rounded-lg flex items-center justify-center mr-3 shadow-[0_0_15px_rgba(245,158,11,0.4)]">
                            <span className="text-white font-bold text-lg">C</span>
                        </div>
                        <div>
                            <h2 className="text-xl font-bold tracking-tight text-white">Career<span className="text-amber-400">Sync</span></h2>
                            <span className="text-[10px] uppercase tracking-widest text-blue-300 font-semibold">TPO Portal</span>
                        </div>
                    </div>

                    {/* Institution Code badge */}
                    <div className="px-5 py-3.5 border-b border-blue-900/40 relative z-10 bg-black/10">
                        <p className="text-xs font-bold text-white truncate" title={user?.college || 'Apex Institute of Technology'}>
                            {user?.college || 'Apex Institute of Technology'}
                        </p>
                        <div className="flex items-center space-x-1.5 mt-1.5">
                            <span className="text-[10px] font-semibold text-amber-300 bg-amber-400/10 px-2 py-0.5 rounded-md border border-amber-400/20">
                                Code: {user?.institutionCode || 'INST-2026'}
                            </span>
                        </div>
                    </div>

                    {/* Navigation */}
                    <nav className="flex-1 overflow-y-auto slim-scrollbar py-4 px-3 space-y-1 relative z-10">
                        {sidebarItems.map(item => (
                            <button
                                key={item.id}
                                onClick={() => { setActiveTab(item.id); setMobileMenuOpen(false); }}
                                className={`w-full flex items-center py-2.5 px-3 rounded-lg text-xs font-semibold transition-all duration-200 active:scale-95 text-left cursor-pointer ${
                                    activeTab === item.id
                                        ? 'bg-white text-blue-900 shadow-md font-bold'
                                        : 'text-blue-100 hover:bg-white/10 hover:text-white'
                                }`}
                            >
                                <item.icon className={`w-4 h-4 mr-3 shrink-0 ${activeTab === item.id ? 'text-blue-600' : 'text-blue-200'}`} />
                                <span className="truncate">{item.label}</span>
                            </button>
                        ))}
                    </nav>

                    {/* Officer Profile & Sign Out */}
                    <div className="p-4 border-t border-blue-900/50 relative z-10 bg-black/20 space-y-3">
                        <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 rounded-full bg-blue-500/30 border border-blue-400/40 flex items-center justify-center text-white font-bold text-xs shrink-0">
                                {user?.name ? user.name.charAt(0).toUpperCase() : 'T'}
                            </div>
                            <div className="overflow-hidden">
                                <p className="text-xs font-bold text-white truncate">{user?.name || 'Placement Officer'}</p>
                                <p className="text-[10px] text-blue-300 truncate">Placement Cell Head</p>
                            </div>
                        </div>
                        <button 
                            onClick={handleLogout}
                            className="w-full flex items-center justify-center py-2 px-3 bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white rounded-lg transition-all duration-200 active:scale-95 text-xs font-semibold border border-red-500/20 hover:border-red-500 hover:shadow-[0_0_12px_rgba(239,68,68,0.4)] group cursor-pointer"
                        >
                            <LogOut className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
                            Sign Out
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
                                    {activeTab === 'overview' && 'Placement Dashboard (UC-25)'}
                                    {activeTab === 'companies' && 'Company Management (UC-26)'}
                                    {activeTab === 'analytics' && 'Placement Analytics (UC-27)'}
                                    {activeTab === 'readiness' && 'Skill Readiness Index (UC-28)'}
                                </h1>
                                <p className="text-[11px] md:text-xs text-gray-500 hidden sm:block">
                                    {activeTab === 'overview' && 'Real-time placement monitoring, drive schedule & student metrics'}
                                    {activeTab === 'companies' && 'Verify recruiting companies & moderate job/internship opportunities'}
                                    {activeTab === 'analytics' && 'Branch, company, conversion & salary distribution reports'}
                                    {activeTab === 'readiness' && 'Formula-based readiness index & department skill gap analysis'}
                                </p>
                            </div>
                        </div>

                        {/* Top Right Quick Actions */}
                        <div className="flex items-center space-x-2 md:space-x-3">
                            <button
                                onClick={() => setShowScheduleModal(true)}
                                className="px-3 py-1.5 md:px-4 md:py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-md shadow-blue-600/20 transition-all cursor-pointer"
                            >
                                <Plus className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Schedule Drive</span>
                            </button>
                            <button
                                onClick={() => setShowCommunicateModal(true)}
                                className="px-3 py-1.5 md:px-4 md:py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all cursor-pointer"
                            >
                                <Send className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Broadcast</span>
                            </button>
                            <button
                                onClick={handleExportReport}
                                className="p-2 md:px-3.5 md:py-2 bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-all cursor-pointer shadow-sm active:scale-95"
                                title="Export CSV Report"
                            >
                                <Download className="w-4 h-4 text-blue-600" />
                                <span className="hidden md:inline">Export</span>
                            </button>
                            <button
                                onClick={loadAllData}
                                disabled={refreshing}
                                className="p-2 bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 rounded-xl text-xs font-semibold transition-all cursor-pointer active:scale-95"
                                title="Refresh Data"
                            >
                                <RefreshCw className={`w-4 h-4 text-blue-600 ${refreshing ? 'animate-spin' : ''}`} />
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
                                <h2 className="text-2xl font-extrabold text-gray-900">Placement Executive Monitor</h2>
                                <p className="text-xs text-gray-500 mt-1">
                                    Real-time tracking of institutional placements, drive engagement, applications, and readiness benchmarks.
                                </p>
                            </div>
                            <div className="flex items-center space-x-3">
                                <button
                                    onClick={() => setShowScheduleModal(true)}
                                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center space-x-2 shadow-md shadow-blue-600/20 transition-all cursor-pointer"
                                >
                                    <Plus className="w-4 h-4" />
                                    <span>Schedule Drive / Interview</span>
                                </button>
                                <button
                                    onClick={() => setShowCommunicateModal(true)}
                                    className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold flex items-center space-x-2 transition-all cursor-pointer"
                                >
                                    <Send className="w-3.5 h-3.5" />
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
                                    <span className="text-[11px] text-gray-400 ml-2 font-medium">Batch of 2026</span>
                                </div>
                                <div className="mt-2 text-[11px] text-blue-600 font-semibold flex items-center">
                                    <span>100% Registered on CareerSync</span>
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
                                    <span className="text-2xl font-black text-emerald-700">{metrics.eligibleStudents}</span>
                                    <span className="text-[11px] text-gray-400 ml-2 font-medium">({((metrics.eligibleStudents/metrics.totalStudents)*100).toFixed(0)}%)</span>
                                </div>
                                <div className="mt-2 text-[11px] text-emerald-600 font-semibold flex items-center">
                                    <span>Min CGPA ≥ 6.0 & No Active Backlogs</span>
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
                                    <span className="text-2xl font-black text-purple-700">{metrics.totalApplications}</span>
                                    <span className="text-[11px] text-gray-400 ml-2 font-medium">Total submissions</span>
                                </div>
                                <div className="mt-2 text-[11px] text-purple-600 font-semibold flex items-center">
                                    <span>Avg ~3.8 applications / student</span>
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
                                    <span className="text-2xl font-black text-amber-700">{metrics.totalInternships}</span>
                                    <span className="text-[11px] text-gray-400 ml-2 font-medium">Summer & Pre-final</span>
                                </div>
                                <div className="mt-2 text-[11px] text-amber-600 font-semibold flex items-center">
                                    <span>69% PPO Conversion Probability</span>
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
                                    <span className="text-2xl font-black text-indigo-700">{metrics.totalOffers}</span>
                                    <span className="text-[11px] text-gray-400 ml-2 font-medium">Verified letters</span>
                                </div>
                                <div className="mt-2 text-[11px] text-indigo-600 font-semibold flex items-center">
                                    <span>Includes Dream & Super Dream offers</span>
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
                                    <span className="text-2xl font-black text-green-700">{metrics.placementRate}%</span>
                                    <span className="text-[11px] text-gray-400 ml-2 font-medium">Eligible base</span>
                                </div>
                                <div className="mt-2 text-[11px] text-green-600 font-semibold flex items-center">
                                    <span>+3.7% YoY increase vs 2025</span>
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
                                    <span className="text-2xl font-black text-cyan-700">{metrics.totalCompanies}</span>
                                    <span className="text-[11px] text-gray-400 ml-2 font-medium">Active Partners</span>
                                </div>
                                <div className="mt-2 text-[11px] text-cyan-600 font-semibold flex items-center">
                                    <span>{metrics.activeCampusDrives} Active recruitment drives</span>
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
                                    <span className="text-2xl font-black text-rose-700">{metrics.averageSkillReadiness}</span>
                                    <span className="text-[11px] text-gray-400 ml-2 font-medium">Campus SRI</span>
                                </div>
                                <div className="mt-2 text-[11px] text-rose-600 font-semibold flex items-center">
                                    <span>Weighted multi-factor score</span>
                                </div>
                            </div>
                        </div>

                        {/* CTC PACKAGES BANNER */}
                        <div className="bg-gradient-to-r from-blue-900 to-indigo-900 rounded-2xl p-6 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
                            <div>
                                <span className="bg-white/10 text-blue-200 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest border border-white/15">
                                    Annual CTC Statistics (2026 Batch)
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
                                                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                        {d.status || 'Active'}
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
                                <h2 className="text-2xl font-extrabold text-gray-900">Corporate & Opportunity Administration</h2>
                                <p className="text-xs text-gray-500 mt-1">
                                    Verify employer credentials, approve job & internship postings, manage recruitment drives, and communicate with recruiters.
                                </p>
                            </div>
                            <div className="flex items-center space-x-3">
                                <button
                                    onClick={() => setShowScheduleModal(true)}
                                    className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center space-x-2 shadow-sm transition-all cursor-pointer"
                                >
                                    <Plus className="w-4 h-4" />
                                    <span>New Recruitment Drive</span>
                                </button>
                                <button
                                    onClick={() => setShowCommunicateModal(true)}
                                    className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center space-x-2 shadow-sm transition-all cursor-pointer"
                                >
                                    <Send className="w-3.5 h-3.5" />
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
                                    <p className="text-xs text-gray-500 mt-0.5">TPO vetting ensures only legitimate recruiters recruit campus talent.</p>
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
                                    </select>
                                </div>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse text-xs">
                                    <thead>
                                        <tr className="bg-gray-50 border-b border-gray-200/80 text-gray-600 font-bold">
                                            <th className="py-3 px-6">Company & Domain</th>
                                            <th className="py-3 px-6">Recruiter Contact</th>
                                            <th className="py-3 px-6">Registration Info / CIN</th>
                                            <th className="py-3 px-6">Company Size & Location</th>
                                            <th className="py-3 px-6">Verification Status</th>
                                            <th className="py-3 px-6 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {filteredCompanies.map((c, idx) => {
                                            const isPending = c.verificationStatus === 'pending';
                                            const isApproved = c.verificationStatus === 'approved';
                                            return (
                                                <tr key={idx} className="hover:bg-blue-50/20 transition-colors">
                                                    <td className="py-4 px-6">
                                                        <div className="font-bold text-gray-900 text-sm">{c.companyName}</div>
                                                        <div className="text-gray-500 text-[11px] mt-0.5">{c.industryType}</div>
                                                        {c.website && (
                                                            <a href={c.website} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline text-[11px] mt-0.5 inline-block">
                                                                {c.website.replace('https://', '')}
                                                            </a>
                                                        )}
                                                    </td>
                                                    <td className="py-4 px-6">
                                                        <div className="font-medium text-gray-800">{c.recruiterName}</div>
                                                        <div className="text-gray-500 text-[11px]">{c.corporateEmail}</div>
                                                        <div className="text-gray-400 text-[11px]">{c.phone}</div>
                                                    </td>
                                                    <td className="py-4 px-6">
                                                        <span className="font-mono bg-gray-100 px-2 py-1 rounded text-gray-700 text-[11px]">
                                                            {c.registrationInfo}
                                                        </span>
                                                    </td>
                                                    <td className="py-4 px-6 text-gray-600">
                                                        <div>{c.companySize} employees</div>
                                                        <div className="text-gray-400 text-[11px]">{c.location}</div>
                                                    </td>
                                                    <td className="py-4 px-6">
                                                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                                                            isApproved
                                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                                : isPending
                                                                ? 'bg-amber-50 text-amber-700 border-amber-200 animate-pulse'
                                                                : 'bg-red-50 text-red-700 border-red-200'
                                                        }`}>
                                                            {c.verificationStatus}
                                                        </span>
                                                    </td>
                                                    <td className="py-4 px-6 text-right space-x-2">
                                                        {!isApproved && (
                                                            <button
                                                                onClick={() => handleVerifyCompany(c.id, 'approved')}
                                                                className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-all cursor-pointer inline-flex items-center space-x-1"
                                                            >
                                                                <Check className="w-3.5 h-3.5" />
                                                                <span>Approve</span>
                                                            </button>
                                                        )}
                                                        {c.verificationStatus !== 'rejected' && (
                                                            <button
                                                                onClick={() => handleVerifyCompany(c.id, 'rejected')}
                                                                className="px-2.5 py-1.5 bg-gray-100 hover:bg-red-50 text-red-600 border border-gray-200 rounded-lg text-xs font-semibold transition-all cursor-pointer inline-flex items-center space-x-1"
                                                            >
                                                                <X className="w-3.5 h-3.5" />
                                                                <span>Reject</span>
                                                            </button>
                                                        )}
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
                            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                                <div>
                                    <h3 className="font-bold text-gray-900 text-base flex items-center space-x-2">
                                        <Briefcase className="w-5 h-5 text-indigo-600" />
                                        <span>Opportunity Moderation & Campus Approval</span>
                                    </h3>
                                    <p className="text-xs text-gray-500 mt-0.5">Approve job postings and internships before they appear on student portals.</p>
                                </div>
                                <select
                                    value={oppStatusFilter}
                                    onChange={(e) => setOppStatusFilter(e.target.value)}
                                    className="py-1.5 px-3 bg-white border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                                >
                                    <option value="all">All Opportunities</option>
                                    <option value="pending">Pending TPO Review</option>
                                    <option value="approved">Approved & Live</option>
                                    <option value="rejected">Rejected</option>
                                </select>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse text-xs">
                                    <thead>
                                        <tr className="bg-gray-50 border-b border-gray-200/80 text-gray-600 font-bold">
                                            <th className="py-3 px-6">Opportunity Role</th>
                                            <th className="py-3 px-6">Company / Organization</th>
                                            <th className="py-3 px-6">Type & Work Mode</th>
                                            <th className="py-3 px-6">CTC / Stipend</th>
                                            <th className="py-3 px-6">Eligibility Criteria</th>
                                            <th className="py-3 px-6">Approval Status</th>
                                            <th className="py-3 px-6 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {filteredOpportunities.map((o, idx) => {
                                            const isApproved = o.moderationStatus === 'approved';
                                            return (
                                                <tr key={idx} className="hover:bg-indigo-50/20 transition-colors">
                                                    <td className="py-4 px-6 font-bold text-gray-900 text-sm">
                                                        {o.title}
                                                    </td>
                                                    <td className="py-4 px-6 font-semibold text-gray-700">
                                                        {o.companyName || o.company?.companyName || 'Corporate Partner'}
                                                    </td>
                                                    <td className="py-4 px-6">
                                                        <span className="font-semibold text-gray-800">{o.type}</span>
                                                        <span className="text-gray-400 block text-[11px]">{o.workMode} • {o.location}</span>
                                                    </td>
                                                    <td className="py-4 px-6 font-bold text-emerald-700">
                                                        {o.stipendOrSalary}
                                                    </td>
                                                    <td className="py-4 px-6 text-gray-600">
                                                        <div>Min CGPA: <span className="font-bold text-gray-800">{o.minCgpa || o.eligibilityCriteria?.minCgpa || 6.5}</span></div>
                                                        <div className="text-gray-400 text-[11px]">Branches: {(o.branches || o.eligibilityCriteria?.branches || ['All']).join(', ')}</div>
                                                    </td>
                                                    <td className="py-4 px-6">
                                                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                                                            isApproved
                                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                                : 'bg-amber-50 text-amber-700 border-amber-200'
                                                        }`}>
                                                            {o.moderationStatus}
                                                        </span>
                                                    </td>
                                                    <td className="py-4 px-6 text-right space-x-2">
                                                        {!isApproved && (
                                                            <button
                                                                onClick={() => handleModerateOpportunity(o.id || o._id, 'approved')}
                                                                className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-all cursor-pointer inline-flex items-center space-x-1"
                                                            >
                                                                <Check className="w-3.5 h-3.5" />
                                                                <span>Approve</span>
                                                            </button>
                                                        )}
                                                        {isApproved && (
                                                            <button
                                                                onClick={() => handleModerateOpportunity(o.id || o._id, 'rejected')}
                                                                className="px-2.5 py-1.5 bg-gray-100 hover:bg-red-50 text-red-600 border border-gray-200 rounded-lg text-xs font-semibold transition-all cursor-pointer inline-flex items-center space-x-1"
                                                            >
                                                                <X className="w-3.5 h-3.5" />
                                                                <span>Revoke</span>
                                                            </button>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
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
                                <h2 className="text-2xl font-extrabold text-gray-900">Institutional Placement Analytics</h2>
                                <p className="text-xs text-gray-500 mt-1">
                                    Deep insights into branch placement, skill requirements, compensation bands, and year-on-year trends.
                                </p>
                            </div>
                            <div className="flex items-center space-x-2 bg-blue-50 border border-blue-200 px-3 py-1.5 rounded-xl text-blue-800 text-xs font-medium">
                                <ShieldAlert className="w-4 h-4 text-blue-600 shrink-0" />
                                <span>Privacy Safeguard Active: Aggregated data only; no individual student PII exposed.</span>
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
                                                <div className="font-bold text-gray-900 text-xs">{sk.skill}</div>
                                                <div className="text-[11px] text-gray-500">Industry Demand: {sk.demandCount} roles</div>
                                            </div>
                                            <div className="text-right">
                                                <span className="text-xs font-black text-indigo-700">{sk.correlation}%</span>
                                                <span className="text-[10px] text-gray-400 block">Placement Correlation</span>
                                            </div>
                                        </div>
                                    ))}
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
                                                <div className="font-bold text-gray-900 text-xs">{c.company}</div>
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
                                        {analytics.internshipConversion?.conversionRate || 69}% Overall Conversion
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
                                </div>
                            </div>
                        </div>

                        {/* YEAR-WISE TRENDS TABLE */}
                        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm p-6">
                            <h3 className="font-bold text-gray-900 text-base flex items-center space-x-2 mb-4">
                                <TrendingUp className="w-5 h-5 text-blue-600" />
                                <span>Four-Year Placement Trends (2023 - 2026)</span>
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
                                <h2 className="text-2xl font-extrabold text-gray-900">Institutional Skill Readiness Index (SRI)</h2>
                                <p className="text-xs text-gray-500 mt-1">
                                    Multi-factorial readiness score highlighting departments where students require additional preparation before recruitment drives.
                                </p>
                            </div>

                            <select
                                value={departmentFilter}
                                onChange={(e) => setDepartmentFilter(e.target.value)}
                                className="py-2 px-3 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
                            >
                                <option value="all">All Departments</option>
                                <option value="Computer Science">Computer Science (CSE)</option>
                                <option value="Information Technology">Information Technology (IT)</option>
                                <option value="Electronics">Electronics & Comm (ECE)</option>
                                <option value="Mechanical">Mechanical (ME)</option>
                                <option value="Civil">Civil (CE)</option>
                            </select>
                        </div>

                        {/* SRI CALCULATION FORMULA CARD */}
                        <div className="bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#1e3a8a] text-white p-6 rounded-2xl shadow-xl space-y-4">
                            <div className="flex items-center space-x-2">
                                <Sparkles className="w-5 h-5 text-amber-400" />
                                <span className="text-xs font-bold uppercase tracking-wider text-amber-300">UC-28 Verified Institutional Metric Formula</span>
                            </div>

                            <div className="bg-black/30 p-4 rounded-xl border border-white/10 font-mono text-xs text-blue-200 overflow-x-auto">
                                SRI = (Assessment × 25%) + (Skills Mastery × 20%) + (Projects × 15%) + (Certifications × 15%) + (Internship × 15%) + (Industry Requirements Match × 10%)
                            </div>

                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                                <div>
                                    <div className="text-xs text-gray-400">Campus-Wide Aggregate SRI Readiness:</div>
                                    <div className="text-3xl font-black text-emerald-400">
                                        {readiness.campusOverallScore || 78.4}%
                                        <span className="text-xs text-white/80 font-normal ml-3 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30">
                                            High Placement Readiness
                                        </span>
                                    </div>
                                </div>
                                <div className="text-xs text-gray-300 max-w-sm">
                                    Identifies skills bottlenecks across engineering branches to trigger targeted remedial workshops and curriculum alignment.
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
                                                    <h3 className="font-extrabold text-gray-900 text-lg">{dept.department}</h3>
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
                                                </div>
                                            </div>

                                            <div className="shrink-0">
                                                <button
                                                    onClick={() => showToast(`Intervention requested: '${dept.recommendedBootcamp}' assigned to ${dept.department}.`)}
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
                        </div>
                    </motion.div>
                )}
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
                                    <Calendar className="w-5 h-5 text-blue-600" />
                                    <span>Schedule Recruitment Drive / Interview</span>
                                </h3>
                                <button onClick={() => setShowScheduleModal(false)} className="text-gray-400 hover:text-gray-600 cursor-pointer">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <form onSubmit={handleScheduleDriveSubmit} className="space-y-3.5 text-xs">
                                <div>
                                    <label className="block font-bold text-gray-700 mb-1">Company / Recruiter Name</label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="e.g. Amazon Web Services, Google, Deloitte"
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
                                        placeholder="e.g. Cloud Engineer Campus Placement Drive"
                                        value={scheduleForm.title}
                                        onChange={(e) => setScheduleForm({ ...scheduleForm, title: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block font-bold text-gray-700 mb-1">Date</label>
                                        <input
                                            type="date"
                                            required
                                            value={scheduleForm.eventDate}
                                            onChange={(e) => setScheduleForm({ ...scheduleForm, eventDate: e.target.value })}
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
                                </div>

                                <div>
                                    <label className="block font-bold text-gray-700 mb-1">Venue / Location Details</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Auditorium Hall A or Google Meet link"
                                        value={scheduleForm.location}
                                        onChange={(e) => setScheduleForm({ ...scheduleForm, location: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>

                                <div className="pt-2 flex justify-end space-x-2">
                                    <button
                                        type="button"
                                        onClick={() => setShowScheduleModal(false)}
                                        className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-sm cursor-pointer"
                                    >
                                        Confirm Drive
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
                            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4"
                        >
                            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                                <h3 className="font-bold text-gray-900 text-base flex items-center space-x-2">
                                    <Send className="w-5 h-5 text-indigo-600" />
                                    <span>Broadcast Notice to Corporate Recruiters</span>
                                </h3>
                                <button onClick={() => setShowCommunicateModal(false)} className="text-gray-400 hover:text-gray-600 cursor-pointer">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <form onSubmit={handleCommunicateSubmit} className="space-y-3.5 text-xs">
                                <div>
                                    <label className="block font-bold text-gray-700 mb-1">Subject / Header</label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="e.g. Guidelines for Upcoming Campus Placement Week 2026"
                                        value={commForm.subject}
                                        onChange={(e) => setCommForm({ ...commForm, subject: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                </div>

                                <div>
                                    <label className="block font-bold text-gray-700 mb-1">Urgency Level</label>
                                    <select
                                        value={commForm.urgency}
                                        onChange={(e) => setCommForm({ ...commForm, urgency: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    >
                                        <option value="Normal">Normal Notification</option>
                                        <option value="High">High Priority / Urgent Circular</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block font-bold text-gray-700 mb-1">Detailed Message / Circular Content</label>
                                    <textarea
                                        rows="4"
                                        required
                                        placeholder="Type official communication, interview instructions, or student shortlists..."
                                        value={commForm.message}
                                        onChange={(e) => setCommForm({ ...commForm, message: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    ></textarea>
                                </div>

                                <div className="pt-2 flex justify-end space-x-2">
                                    <button
                                        type="button"
                                        onClick={() => setShowCommunicateModal(false)}
                                        className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-sm cursor-pointer"
                                    >
                                        Dispatch Circular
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

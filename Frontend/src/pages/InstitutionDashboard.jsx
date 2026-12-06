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
    Menu, LogOut, ArrowLeft, LayoutDashboard, ShieldCheck, CheckSquare, FileText, FileSpreadsheet, Bell, Filter, Activity, CheckCheck, Settings, HelpCircle, Scale, Sliders, Shield, MessageSquare, Headphones, FileQuestion,
    Eye, Mail, Phone, Globe, MapPin, ExternalLink } from 'lucide-react';

const InstitutionDashboard = () => {
    const { logout, user } = useContext(AuthContext);
    const navigate = useNavigate();

    // Active Tab Navigation (UC-25 to UC-28)
    const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'companies' | 'analytics' | 'readiness'
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [lastSyncedAt, setLastSyncedAt] = useState(new Date());
    const [isLiveSync, setIsLiveSync] = useState(true);
    const [toastMessage, setToastMessage] = useState('');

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
        { id: 'analytics', label: 'Placement Analytics', icon: PieChart },
        { id: 'readiness', label: 'Skill Readiness Index', icon: Award },
        { id: 'students', label: 'Student Directory & Eligibility', icon: Users },
        { id: 'drives', label: 'Campus Drives & Calendar', icon: Calendar },
        { id: 'approvals', label: 'Job & Internship Moderation', icon: CheckSquare },
        { id: 'applications', label: 'Live Applications Tracker', icon: FileText },
        { id: 'offers', label: 'Offer Letters & Verification', icon: CheckCircle2 },
        { id: 'interviews', label: 'Interview Rounds & Attendance', icon: Clock },
        { id: 'training', label: 'Pre-Placement Bootcamps', icon: BookOpen },
        { id: 'alumni', label: 'Alumni Network & Referrals', icon: GraduationCap },
        { id: 'reports', label: 'NAAC & NIRF Audit Reports', icon: FileSpreadsheet },
        { id: 'broadcasts', label: 'Circulars & Notice Broadcast', icon: Bell },
        { id: 'settings', label: 'Settings & Placement Policies', icon: Settings },
        { id: 'support', label: 'Help & Support Desk', icon: HelpCircle },
        { id: 'igrs', label: 'IGRS Grievance Redressal', icon: Scale }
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
    const [applicationStatusFilter, setApplicationStatusFilter] = useState('all');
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
    const [scheduleForm, setScheduleForm] = useState({
        title: '', company: '', type: 'Campus Drive', format: 'In-Person', eventDate: '', location: 'Main Auditorium Hall A', description: ''
    });
    const [commForm, setCommForm] = useState({
        subject: '', message: '', urgency: 'Normal'
    });

    // Maintenance State
    const [maintenanceInfo, setMaintenanceInfo] = useState({ isMaintenance: false, message: '' });
    const [selectedCompanyProfile, setSelectedCompanyProfile] = useState(null);
    const [selectedOpportunityProfile, setSelectedOpportunityProfile] = useState(null);
    const [selectedStudentProfile, setSelectedStudentProfile] = useState(null);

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
                if (res.data?.success) setDrivesData(res.data.data);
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
            } else if (tab === 'settings' && !isBackgroundPoll) {
                const res = await api.get('/tpo/settings');
                if (res.data?.success) setSettingsData(res.data.data);
            } else if (tab === 'support') {
                const res = await api.get('/tpo/support');
                if (res.data?.success) setSupportData(res.data.data);
            } else if (tab === 'igrs') {
                const res = await api.get('/tpo/igrs');
                if (res.data?.success) setIgrsData(res.data.data);
            }
            setLastSyncedAt(new Date());
        } catch (err) {
            if (!isBackgroundPoll) {
                console.error('Failed to fetch tab data:', err);
            }
        }
    };

    // Effect to auto-fetch immediately when tab changes
    useEffect(() => {
        fetchTabSpecificData(activeTab, false);
    }, [activeTab]);

    // Real-Time 5-Second Auto-Sync Polling + Window Focus / Visibility Sync across all 17 sidebar pages
    useEffect(() => {
        if (!isLiveSync) return;

        const runLiveSync = async () => {
            if (typeof document !== 'undefined' && document.hidden) return;
            await fetchTabSpecificData(activeTab, true);
            if (activeTab !== 'overview') {
                try {
                    const ovRes = await api.get('/tpo/overview');
                    if (ovRes.data?.success) setOverviewData(ovRes.data.data);
                } catch (_) {}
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
        loadAllData();
        fetchMaintenance();
    }, []);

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
    const handleScheduleDriveSubmit = async (e) => {
        e.preventDefault();
        try {
            await api.post('/tpo/drives', scheduleForm);
            showToast(`Recruitment drive for ${scheduleForm.company} scheduled successfully!`);
            setShowScheduleModal(false);
            setScheduleForm({
                title: '', company: '', type: 'Campus Drive', format: 'In-Person', eventDate: '', location: 'Main Auditorium Hall A', description: ''
            });
            loadAllData();
        } catch (err) {
            showToast(err.response?.data?.error || 'Failed to schedule recruitment drive.');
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
                    : nextStatus === 'approved';
                setSelectedStudentProfile(prev => (prev && prev.id === id
                    ? { ...prev, eligible: updatedEligible, eligibilityStatus: nextStatus }
                    : prev));
                showToast(res.data.message || 'Student eligibility updated.');
                fetchTabSpecificData('students');
            }
        } catch (err) {
            showToast(err.response?.data?.error || 'Failed to update student eligibility.');
        }
    };

    const handleUpdateDriveStatus = async (id, status) => {
        try {
            const res = await api.patch(`/tpo/drives/${id}/status`, { status });
            if (res.data?.success) {
                showToast(res.data.message || 'Drive status updated.');
                fetchTabSpecificData('drives');
            }
        } catch (err) {
            showToast('Failed to update drive status.');
        }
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
            showToast('Failed to mark interview attendance.');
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

    const handleCommunicateSubmit = async (e) => {
        e.preventDefault();
        try {
            if (activeTab === 'broadcasts') {
                await api.post('/tpo/broadcasts', {
                    title: commForm.subject,
                    message: commForm.message,
                    urgency: commForm.urgency
                });
            } else {
                await api.post('/tpo/communicate', commForm);
            }
            showToast('Notice successfully dispatched and logged!');
            setShowCommunicateModal(false);
            setCommForm({ subject: '', message: '', urgency: 'Normal' });
            fetchTabSpecificData('broadcasts');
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
                    className={`fixed md:relative h-full bg-[#1e3a8a] flex flex-col z-30 shadow-2xl transition-all duration-300 ${
                        sidebarCollapsed ? 'w-64 md:w-20' : 'w-64'
                    } ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
                >
                    <div className="absolute inset-0 bg-gradient-to-b from-[#1e3a8a]/90 via-[#1e3a8a]/80 to-[#172554] z-0"></div>

                    {/* Brand */}
                    <div className={`h-20 flex items-center border-b border-blue-900/50 relative z-10 bg-black/30 shadow-inner transition-all ${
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
                    <div className={`py-3.5 border-b border-blue-900/40 relative z-10 bg-black/10 transition-all ${
                        sidebarCollapsed ? 'px-5 md:px-2' : 'px-5'
                    }`}>
                        <div className={`flex items-center gap-2 ${sidebarCollapsed ? 'justify-between md:justify-center' : 'justify-between'}`}>
                            <p className={`text-xs font-bold text-white truncate ${sidebarCollapsed ? 'md:hidden' : ''}`} title={user?.college || 'Institution Portal'}>
                                {user?.college || 'Institution Portal'}
                            </p>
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
                            <span className="text-[10px] font-semibold text-amber-300 bg-amber-400/10 px-2 py-0.5 rounded-md border border-amber-400/20">
                                {user?.institutionCode ? `Code: ${user.institutionCode}` : 'Placement Cell'}
                            </span>
                        </div>
                    </div>

                    {/* Navigation */}
                    <nav className={`flex-1 overflow-y-auto slim-scrollbar py-4 space-y-1 relative z-10 ${sidebarCollapsed ? 'px-3 md:px-2' : 'px-3'}`}>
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
                        <div className={`flex items-center space-x-3 ${sidebarCollapsed ? 'md:justify-center md:space-x-0' : ''}`}>
                            <div className="w-8 h-8 rounded-full bg-blue-500/30 border border-blue-400/40 flex items-center justify-center text-white font-bold text-xs shrink-0" title={user?.name || 'Placement Officer'}>
                                {user?.name ? user.name.charAt(0).toUpperCase() : 'T'}
                            </div>
                            <div className={`overflow-hidden ${sidebarCollapsed ? 'md:hidden' : ''}`}>
                                <p className="text-xs font-bold text-white truncate">{user?.name || 'Placement Officer'}</p>
                                <p className="text-[10px] text-blue-300 truncate">Placement Cell Head</p>
                            </div>
                        </div>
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
                                    {activeTab === 'interviews' && 'Interview Rounds & Attendance Log'}
                                    {activeTab === 'training' && 'Pre-Placement Bootcamps & Drills'}
                                    {activeTab === 'alumni' && 'Alumni Network & Referrals'}
                                    {activeTab === 'reports' && 'NAAC & NIRF Institutional Reports'}
                                    {activeTab === 'broadcasts' && 'Circulars & Notice Broadcast'}
                                    {activeTab === 'settings' && 'Institutional Settings & Placement Policies'}
                                    {activeTab === 'support' && 'Help & TPO Support Desk'}
                                    {activeTab === 'igrs' && 'Integrated Grievance Redressal System (IGRS)'}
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
                                    <span className="text-2xl font-black text-emerald-700">{metrics.eligibleStudents}</span>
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
                                    <span className="text-2xl font-black text-purple-700">{metrics.totalApplications}</span>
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
                                    <span className="text-2xl font-black text-amber-700">{metrics.totalInternships}</span>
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
                                    <span className="text-2xl font-black text-indigo-700">{metrics.totalOffers}</span>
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
                                    <span className="text-2xl font-black text-green-700">{metrics.placementRate}%</span>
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
                                    <span className="text-2xl font-black text-cyan-700">{metrics.totalCompanies}</span>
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
                                    <span className="text-2xl font-black text-rose-700">{metrics.averageSkillReadiness}</span>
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
                                                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                        {d.status || 'Active'}
                                                    </span>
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
                            <div className="flex items-center space-x-2">
                                <Sparkles className="w-5 h-5 text-amber-400" />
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
                                        <div className="px-6 py-4 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-gray-50/50">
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
                                                        const filtered = (studentsData.students || []).filter(s => {
                                                            const q = studentSearch.toLowerCase();
                                                            const matchSearch = (s.name || '').toLowerCase().includes(q) ||
                                                                                (s.rollNo || '').toLowerCase().includes(q) ||
                                                                                (s.email || '').toLowerCase().includes(q);
                                                            const matchBranch = studentBranchFilter === 'all' || (s.branch || '').includes(studentBranchFilter);
                                                            return matchSearch && matchBranch;
                                                        });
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
                                                            const eligStatus = s.eligibilityStatus || (s.eligible ? 'approved' : 'disqualified');
                                                            const eligBadgeClass =
                                                                eligStatus === 'approved'
                                                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                                    : eligStatus === 'hold'
                                                                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                                                                    : eligStatus === 'blacklisted'
                                                                    ? 'bg-gray-900 text-red-300 border-gray-700'
                                                                    : eligStatus === 'blocked'
                                                                    ? 'bg-orange-50 text-orange-800 border-orange-300'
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
                                                                        <option value="approved">Approve</option>
                                                                        <option value="disqualified">Disqualify</option>
                                                                        <option value="hold">Put on Hold</option>
                                                                        <option value="blacklisted">Blacklist</option>
                                                                        <option value="blocked">Block</option>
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
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                        <div>
                                            <h2 className="inline-flex items-center justify-center px-3 py-1.5 md:px-4 md:py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold">Campus Recruitment Drives & Calendar</h2>
                                        </div>
                                        <button
                                            onClick={() => setShowScheduleModal(true)}
                                            className="px-4 py-2 bg-blue-900 hover:bg-blue-950 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-md shadow-blue-900/20 transition-all cursor-pointer"
                                        >
                                            <Plus className="w-3.5 h-3.5" />
                                            <span>Schedule New Drive</span>
                                        </button>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {drivesData.map((drv, idx) => (
                                            <div key={idx} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-3">
                                                <div className="flex items-start justify-between">
                                                    <div>
                                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                                                            {drv.format}
                                                        </span>
                                                        <h3 className="text-base font-bold text-gray-900 mt-1">{drv.company}</h3>
                                                        <p className="text-xs text-gray-600 font-medium">{drv.role}</p>
                                                    </div>
                                                    <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-md">
                                                        {drv.package}
                                                    </span>
                                                </div>

                                                <div className="space-y-1 text-xs text-gray-500 border-t border-gray-50 pt-2.5">
                                                    <div className="flex items-center space-x-2">
                                                        <Calendar className="w-3.5 h-3.5 text-gray-400" />
                                                        <span>Date: <strong className="text-gray-700 font-semibold">{drv.date}</strong></span>
                                                    </div>
                                                    <div className="flex items-center space-x-2">
                                                        <Building2 className="w-3.5 h-3.5 text-gray-400" />
                                                        <span>Venue: <strong className="text-gray-700 font-semibold">{drv.venue}</strong></span>
                                                    </div>
                                                    <div className="flex items-center space-x-2">
                                                        <Users className="w-3.5 h-3.5 text-gray-400" />
                                                        <span>Registered Students: <strong className="text-blue-600 font-semibold">{drv.registeredStudents} Candidates</strong></span>
                                                    </div>
                                                </div>

                                                <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                                                    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-md ${
                                                        drv.status === 'Completed' ? 'bg-gray-100 text-gray-600' :
                                                        drv.status === 'Registration Open' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                                                    }`}>
                                                        {drv.status}
                                                    </span>
                                                    <select
                                                        value={drv.status}
                                                        onChange={(e) => handleUpdateDriveStatus(drv.id, e.target.value)}
                                                        className="px-2.5 py-1 text-xs border border-gray-200 rounded-lg text-gray-700 bg-gray-50 focus:outline-none"
                                                    >
                                                        <option value="Upcoming">Upcoming</option>
                                                        <option value="Scheduled">Scheduled</option>
                                                        <option value="Registration Open">Registration Open</option>
                                                        <option value="Shortlisting Open">Shortlisting Open</option>
                                                        <option value="Ongoing">Ongoing</option>
                                                        <option value="Completed">Completed</option>
                                                    </select>
                                                </div>
                                            </div>
                                        ))}
                                        {drivesData.length === 0 && (
                                            <div className="col-span-full bg-white rounded-2xl border border-gray-100 p-8 text-center text-gray-400 text-xs">
                                                No campus recruitment drives scheduled yet. Click "Schedule New Drive" to create one.
                                            </div>
                                        )}
                                    </div>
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
                                                        {opp.skills.map((sk, sIdx) => (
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
                                    <div>
                                        <h2 className="inline-flex items-center justify-center px-3 py-1.5 md:px-4 md:py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold">Live Student Applications Tracker</h2>
                                    </div>

                                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left text-xs">
                                                <thead className="bg-gray-50/70 text-gray-500 font-semibold border-b border-gray-100">
                                                    <tr>
                                                        <th className="py-3 px-4">Student</th>
                                                        <th className="py-3 px-4">Company & Role</th>
                                                        <th className="py-3 px-4">Applied Date</th>
                                                        <th className="py-3 px-4">Current Stage</th>
                                                        <th className="py-3 px-4">Assessment Score</th>
                                                        <th className="py-3 px-4 text-right">Advance Stage</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-gray-50">
                                                    {applicationsData.map((app, idx) => (
                                                        <tr key={idx} className="hover:bg-blue-50/30 transition-colors">
                                                            <td className="py-3 px-4 font-semibold text-gray-900">
                                                                <div>{app.studentName}</div>
                                                                <div className="text-[10px] text-gray-400 font-normal">{app.rollNo}</div>
                                                            </td>
                                                            <td className="py-3 px-4 text-gray-700">
                                                                <div className="font-semibold">{app.company}</div>
                                                                <div className="text-[10px] text-gray-400">{app.role}</div>
                                                            </td>
                                                            <td className="py-3 px-4 text-gray-500">{app.appliedDate}</td>
                                                            <td className="py-3 px-4">
                                                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                                                                    {app.stage}
                                                                </span>
                                                            </td>
                                                            <td className="py-3 px-4 font-bold text-gray-900">{app.score} / 100</td>
                                                            <td className="py-3 px-4 text-right">
                                                                <select
                                                                    value={app.status || 'Applied'}
                                                                    onChange={(e) => handleAdvanceApplicationStage(app.id, e.target.value)}
                                                                    className="px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded text-[11px] font-semibold cursor-pointer focus:outline-none"
                                                                >
                                                                    <option value="Applied">Applied</option>
                                                                    <option value="Shortlisted">Shortlisted</option>
                                                                    <option value="Interview">Interview</option>
                                                                    <option value="Selected">Selected (Offer)</option>
                                                                    <option value="Not Selected">Not Selected</option>
                                                                </select>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                    {applicationsData.length === 0 && (
                                                        <tr>
                                                            <td colSpan="6" className="py-8 text-center text-gray-400">
                                                                No student applications submitted yet.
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
                            {/* 10. INTERVIEW ROUNDS & ATTENDANCE */}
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
                                    <div>
                                        <h2 className="inline-flex items-center justify-center px-3 py-1.5 md:px-4 md:py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold">Interview Rounds & Attendance Log</h2>
                                    </div>

                                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left text-xs">
                                                <thead className="bg-gray-50/70 text-gray-500 font-semibold border-b border-gray-100">
                                                    <tr>
                                                        <th className="py-3 px-4">Candidate Name</th>
                                                        <th className="py-3 px-4">Company & Interview Round</th>
                                                        <th className="py-3 px-4">Time Slot & Date</th>
                                                        <th className="py-3 px-4">Panel & Venue</th>
                                                        <th className="py-3 px-4">Attendance Status</th>
                                                        <th className="py-3 px-4 text-right">Action</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-gray-50">
                                                    {interviewsData.map((slot, idx) => (
                                                        <tr key={idx} className="hover:bg-blue-50/30 transition-colors">
                                                            <td className="py-3 px-4 font-semibold text-gray-900">
                                                                <div>{slot.studentName}</div>
                                                                <div className="text-[10px] text-gray-400 font-normal">{slot.rollNo}</div>
                                                            </td>
                                                            <td className="py-3 px-4 text-gray-700">
                                                                <div className="font-semibold text-blue-600">{slot.company}</div>
                                                                <div className="text-[10px] text-gray-500">{slot.round}</div>
                                                            </td>
                                                            <td className="py-3 px-4 text-gray-600">
                                                                <div>{slot.time}</div>
                                                                <div className="text-[10px] text-gray-400">{slot.date}</div>
                                                            </td>
                                                            <td className="py-3 px-4 text-gray-600">{slot.panelName} • {slot.venue}</td>
                                                            <td className="py-3 px-4">
                                                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                                                    slot.attendance === 'Present' ? 'bg-emerald-100 text-emerald-800' :
                                                                    slot.attendance === 'Absent' ? 'bg-rose-100 text-rose-800' : 'bg-blue-100 text-blue-800'
                                                                }`}>
                                                                    {slot.attendance}
                                                                </span>
                                                            </td>
                                                            <td className="py-3 px-4 text-right space-x-1.5">
                                                                <button
                                                                    onClick={() => handleMarkAttendance(slot.id, 'Present')}
                                                                    className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-semibold cursor-pointer"
                                                                >
                                                                    Present
                                                                </button>
                                                                <button
                                                                    onClick={() => handleMarkAttendance(slot.id, 'Absent')}
                                                                    className="px-2 py-1 border border-rose-200 text-rose-600 hover:bg-rose-50 rounded text-[10px] font-semibold cursor-pointer"
                                                                >
                                                                    Absent
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                    {interviewsData.length === 0 && (
                                                        <tr>
                                                            <td colSpan="6" className="py-8 text-center text-gray-400">
                                                                No interview rounds or shortlisted candidate slots scheduled yet.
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
                            {activeTab === 'broadcasts' && (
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
                                        <button
                                            onClick={() => setShowCommunicateModal(true)}
                                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
                                        >
                                            <Plus className="w-3.5 h-3.5" />
                                            <span>Dispatch New Circular</span>
                                        </button>
                                    </div>

                                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                                        <div className="divide-y divide-gray-50">
                                            {broadcastsData.map((item, idx) => (
                                                <div key={idx} className="p-5 hover:bg-blue-50/20 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                                    <div className="space-y-1">
                                                        <div className="flex items-center space-x-2">
                                                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                                                item.urgency === 'High' ? 'bg-rose-100 text-rose-800' : 'bg-blue-100 text-blue-800'
                                                            }`}>
                                                                {item.urgency === 'High' ? 'High Priority' : 'Official Circular'}
                                                            </span>
                                                            <span className="text-[11px] text-gray-400 font-semibold">{item.date}</span>
                                                        </div>
                                                        <h4 className="font-bold text-base text-gray-900">{item.title}</h4>
                                                        <p className="text-xs text-gray-500">Audience: <strong className="text-gray-700">{item.audience}</strong> • Category: {item.category}</p>
                                                    </div>
                                                    <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-lg shrink-0">
                                                        {item.dispatchedBy}
                                                    </span>
                                                </div>
                                            ))}
                                            {broadcastsData.length === 0 && (
                                                <div className="p-8 text-center text-gray-400 text-xs">
                                                    No circulars or official notices published yet.
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                            {/* ============================================================ */}
                            {/* 15. SETTINGS & PLACEMENT POLICIES */}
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
                                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer flex items-center justify-center space-x-2"
                                        >
                                            <Check className="w-4 h-4" />
                                            <span>Save Policy Configuration</span>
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
                                    <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
                                        <GraduationCap className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-gray-900 text-base">{selectedStudentProfile.name}</h3>
                                        <span className="text-[11px] font-semibold text-gray-500">
                                            {selectedStudentProfile.rollNo} • {(selectedStudentProfile.eligibilityStatus === 'hold' ? 'On Hold' : selectedStudentProfile.eligibilityStatus === 'blacklisted' ? 'Blacklisted' : selectedStudentProfile.eligibilityStatus === 'blocked' ? 'Blocked' : selectedStudentProfile.eligible ? 'Eligible' : 'Disqualified')}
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
                                    <div className="text-[10px] font-bold uppercase text-gray-400">CGPA</div>
                                    <div className="font-bold text-gray-900 mt-1">{selectedStudentProfile.cgpa}</div>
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
                                        value={selectedStudentProfile.eligibilityStatus || (selectedStudentProfile.eligible ? 'approved' : 'disqualified')}
                                        onChange={(e) => handleToggleStudentEligibility(selectedStudentProfile.id, e.target.value)}
                                        className="py-1.5 px-3 bg-white border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                                    >
                                        <option value="approved">Approve</option>
                                        <option value="disqualified">Disqualify</option>
                                        <option value="hold">Put on Hold</option>
                                        <option value="blacklisted">Blacklist</option>
                                        <option value="blocked">Block</option>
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
        </div>
    );
};

export default InstitutionDashboard;

import React, { useState, useEffect, useContext } from 'react';
import { 
    HelpCircle, Mail, MessageSquare, CheckCircle2, AlertCircle, Send, 
    Clock, ShieldAlert, ArrowRight, UserCheck, RefreshCw, FileText, ChevronDown, ChevronUp, Layers, CheckCircle, AlertTriangle
} from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import api from '../../services/api';

const DashboardSupport = () => {
    const { user } = useContext(AuthContext);
    const [tickets, setTickets] = useState([]);
    const [stats, setStats] = useState({ totalIgrs: 0, resolved: 0, pending: 0 });
    const [loading, setLoading] = useState(true);
    const [activeView, setActiveView] = useState('list'); // 'list' | 'create'
    const [expandedTicketId, setExpandedTicketId] = useState(null);

    const [form, setForm] = useState({
        category: 'Placement Drive Issue',
        priority: 'Medium',
        subject: '',
        description: ''
    });
    const [submitting, setSubmitting] = useState(false);
    const [successBanner, setSuccessBanner] = useState(null);
    const [errorMsg, setErrorMsg] = useState('');

    const fetchGrievances = async () => {
        try {
            setLoading(true);
            const res = await api.get('/igrs/my-tickets');
            if (res.data?.success) {
                setTickets(res.data.data || []);
                setStats(res.data.stats || { totalIgrs: 0, resolved: 0, pending: 0 });
            }
        } catch (err) {
            console.error('Error fetching IGRS tickets:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchGrievances();
    }, []);

    const handleSubmitTicket = async (e) => {
        e.preventDefault();
        if (!form.subject.trim() || !form.description.trim()) {
            setErrorMsg('Please fill in both the subject and description.');
            return;
        }

        try {
            setSubmitting(true);
            setErrorMsg('');
            const res = await api.post('/igrs/tickets', form);
            if (res.data?.success) {
                const newTicket = res.data.data;
                setSuccessBanner({
                    ticketCode: newTicket.ticketCode,
                    ticketNumber: newTicket.ticketNumber,
                    subject: newTicket.subject
                });
                setForm({
                    category: 'Placement Drive Issue',
                    priority: 'Medium',
                    subject: '',
                    description: ''
                });
                setActiveView('list');
                fetchGrievances();
            }
        } catch (err) {
            setErrorMsg(err.response?.data?.error || 'Failed to submit grievance. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    const getStatusBadge = (status) => {
        switch (status) {
            case 'Resolved':
            case 'Closed':
                return 'bg-emerald-50 text-emerald-800 border-emerald-300';
            case 'Forwarded':
                return 'bg-indigo-50 text-indigo-800 border-indigo-300';
            case 'Under Review':
                return 'bg-purple-50 text-purple-800 border-purple-300';
            case 'Pending':
            default:
                return 'bg-amber-50 text-amber-800 border-amber-300';
        }
    };

    const getPriorityBadge = (priority) => {
        switch (priority) {
            case 'Urgent':
                return 'bg-rose-100 text-rose-800 border-rose-300';
            case 'High':
                return 'bg-orange-100 text-orange-800 border-orange-300';
            case 'Medium':
                return 'bg-blue-100 text-blue-800 border-blue-300';
            case 'Low':
            default:
                return 'bg-gray-100 text-gray-700 border-gray-300';
        }
    };

    return (
        <div className="max-w-6xl mx-auto pb-12">
            {/* Page Header */}
            <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-bold uppercase tracking-wider mb-2">
                        <Layers className="w-3.5 h-3.5 text-blue-700" />
                        <span>IGRS — Integrated Grievance Redressal System</span>
                    </div>
                    <h2 className="text-3xl font-bold text-blue-900">Student Grievance & Support Portal</h2>
                    <p className="text-gray-600 text-sm mt-1">
                        Log queries, track serial ticket progress, and receive direct administrative resolutions.
                    </p>
                </div>
                <div className="flex items-center gap-3 self-start md:self-auto">
                    <button 
                        onClick={fetchGrievances}
                        className="p-2 border border-gray-200 rounded-md text-gray-500 hover:text-gray-800 hover:bg-gray-50"
                        title="Refresh Tickets"
                    >
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    </button>
                    <button 
                        onClick={() => setActiveView(activeView === 'create' ? 'list' : 'create')}
                        className={`px-4 py-2 rounded-md font-semibold text-xs transition-colors shadow-sm flex items-center gap-2 ${
                            activeView === 'create'
                                ? 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                : 'bg-blue-600 text-white hover:bg-blue-700'
                        }`}
                    >
                        {activeView === 'create' ? (
                            <>
                                <FileText className="w-4 h-4" /> View My Tickets
                            </>
                        ) : (
                            <>
                                <Send className="w-4 h-4" /> Log New Grievance
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* 3 Core Metric Sections + Status */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                {/* Total IGRS */}
                <div className="bg-white p-6 rounded-lg border border-blue-100 shadow-sm flex flex-col justify-between hover:border-blue-300 transition-colors">
                    <div className="flex justify-between items-center mb-3">
                        <span className="text-gray-500 font-bold text-xs uppercase tracking-wider">Total IGRS</span>
                        <div className="bg-blue-50 text-blue-600 p-2 rounded-md">
                            <Layers className="w-5 h-5" />
                        </div>
                    </div>
                    <div>
                        <span className="text-3xl font-extrabold text-gray-900">{stats.totalIgrs}</span>
                        <p className="text-xs text-blue-600 font-medium mt-1">Total grievances logged</p>
                    </div>
                </div>

                {/* Resolved */}
                <div className="bg-white p-6 rounded-lg border border-emerald-100 shadow-sm flex flex-col justify-between hover:border-emerald-300 transition-colors">
                    <div className="flex justify-between items-center mb-3">
                        <span className="text-gray-500 font-bold text-xs uppercase tracking-wider">Resolved</span>
                        <div className="bg-emerald-50 text-emerald-600 p-2 rounded-md">
                            <CheckCircle2 className="w-5 h-5" />
                        </div>
                    </div>
                    <div>
                        <span className="text-3xl font-extrabold text-emerald-700">{stats.resolved}</span>
                        <p className="text-xs text-emerald-600 font-medium mt-1">Successfully addressed</p>
                    </div>
                </div>

                {/* Pending */}
                <div className="bg-white p-6 rounded-lg border border-amber-100 shadow-sm flex flex-col justify-between hover:border-amber-300 transition-colors">
                    <div className="flex justify-between items-center mb-3">
                        <span className="text-gray-500 font-bold text-xs uppercase tracking-wider">Pending</span>
                        <div className="bg-amber-50 text-amber-600 p-2 rounded-md">
                            <Clock className="w-5 h-5" />
                        </div>
                    </div>
                    <div>
                        <span className="text-3xl font-extrabold text-amber-700">{stats.pending}</span>
                        <p className="text-xs text-amber-600 font-medium mt-1">Under review or forwarded</p>
                    </div>
                </div>

                {/* Status / Efficiency */}
                <div className="bg-white p-6 rounded-lg border border-purple-100 shadow-sm flex flex-col justify-between hover:border-purple-300 transition-colors">
                    <div className="flex justify-between items-center mb-3">
                        <span className="text-gray-500 font-bold text-xs uppercase tracking-wider">Status Overview</span>
                        <div className="bg-purple-50 text-purple-600 p-2 rounded-md">
                            <ShieldAlert className="w-5 h-5" />
                        </div>
                    </div>
                    <div>
                        <span className="text-3xl font-extrabold text-purple-700">
                            {stats.totalIgrs > 0 ? `${Math.round((stats.resolved / stats.totalIgrs) * 100)}%` : '100%'}
                        </span>
                        <p className="text-xs text-purple-600 font-medium mt-1">Resolution closure rate</p>
                    </div>
                </div>
            </div>

            {/* Success Banner when ticket created */}
            {successBanner && (
                <div className="bg-emerald-50 border border-emerald-300 rounded-lg p-5 mb-6 shadow-sm flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                        <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                        <div>
                            <h4 className="font-bold text-emerald-900 text-sm">
                                Grievance Ticket Logged: Serial #{successBanner.ticketNumber} ({successBanner.ticketCode})
                            </h4>
                            <p className="text-xs text-emerald-700 mt-1">
                                Your query <strong>"{successBanner.subject}"</strong> has been assigned serial tracking code <strong>{successBanner.ticketCode}</strong> and dispatched directly to the Admin IGRS Command Center.
                            </p>
                        </div>
                    </div>
                    <button 
                        onClick={() => setSuccessBanner(null)}
                        className="text-emerald-700 hover:text-emerald-900 text-sm font-bold"
                    >
                        ✕
                    </button>
                </div>
            )}

            {/* Dynamic View: Log New Grievance vs Grievance Tracker List */}
            {activeView === 'create' ? (
                <div className="bg-white border border-blue-100 rounded-lg shadow-sm p-6 sm:p-8">
                    <div className="border-b border-gray-100 pb-4 mb-6">
                        <h3 className="text-xl font-bold text-gray-900">Log a Grievance (New IGRS Ticket)</h3>
                        <p className="text-xs text-gray-500 mt-1">
                            Your issue will be registered with an autoincrementing serial ticket number and forwarded to the administrator.
                        </p>
                    </div>

                    {errorMsg && (
                        <div className="p-3.5 mb-6 rounded-md bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                            {errorMsg}
                        </div>
                    )}

                    <form onSubmit={handleSubmitTicket} className="space-y-4 text-xs font-semibold text-gray-700">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block mb-1">Student Name & ID</label>
                                <input 
                                    type="text" 
                                    disabled 
                                    value={`${user?.name || 'Student'} (${user?.studentId || user?.email || 'Active'})`}
                                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-md font-normal text-gray-600"
                                />
                            </div>

                            <div>
                                <label className="block mb-1">Grievance Category *</label>
                                <select
                                    value={form.category}
                                    onChange={e => setForm({ ...form, category: e.target.value })}
                                    className="w-full p-2.5 border border-gray-200 rounded-md font-normal text-gray-700 focus:outline-none focus:border-blue-500"
                                >
                                    <option>Placement Drive Issue</option>
                                    <option>Application Tracker Query</option>
                                    <option>Skill Assessment Verification</option>
                                    <option>Technical Bug / Portal Error</option>
                                    <option>Account Access & Authentication</option>
                                    <option>Academic & Attendance Conflict</option>
                                    <option>Offer Letter / Onboarding Delay</option>
                                    <option>General Support Inquiry</option>
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div className="sm:col-span-2">
                                <label className="block mb-1">Subject / Summary *</label>
                                <input 
                                    type="text"
                                    required
                                    placeholder="Brief title summarizing the issue..."
                                    value={form.subject}
                                    onChange={e => setForm({ ...form, subject: e.target.value })}
                                    className="w-full p-2.5 border border-gray-200 rounded-md font-normal focus:outline-none focus:border-blue-500"
                                />
                            </div>

                            <div>
                                <label className="block mb-1">Urgency / Priority</label>
                                <select
                                    value={form.priority}
                                    onChange={e => setForm({ ...form, priority: e.target.value })}
                                    className="w-full p-2.5 border border-gray-200 rounded-md font-normal text-gray-700 focus:outline-none focus:border-blue-500"
                                >
                                    <option value="Low">Low Priority</option>
                                    <option value="Medium">Medium Priority</option>
                                    <option value="High">High Priority</option>
                                    <option value="Urgent">Urgent / Critical</option>
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="block mb-1">Detailed Description & Evidence *</label>
                            <textarea 
                                rows="5"
                                required
                                placeholder="Explain what occurred, dates, company names, errors encountered, or specific assistance required..."
                                value={form.description}
                                onChange={e => setForm({ ...form, description: e.target.value })}
                                className="w-full p-3 border border-gray-200 rounded-md font-normal focus:outline-none focus:border-blue-500 leading-relaxed"
                            />
                        </div>

                        <div className="pt-3 flex justify-end gap-3 border-t border-gray-100">
                            <button
                                type="button"
                                onClick={() => setActiveView('list')}
                                className="px-4 py-2.5 bg-gray-100 text-gray-700 text-xs font-semibold rounded-md hover:bg-gray-200"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={submitting}
                                className="inline-flex items-center gap-1.5 px-6 py-2.5 bg-blue-600 text-white rounded-md text-xs font-semibold hover:bg-blue-700 transition-colors shadow-sm disabled:opacity-50"
                            >
                                <Send className="w-3.5 h-3.5" />
                                {submitting ? 'Registering Serial Ticket...' : 'Dispatch to Admin IGRS'}
                            </button>
                        </div>
                    </form>
                </div>
            ) : (
                /* Grievance Tracker List View */
                <div className="bg-white border border-blue-100 rounded-lg shadow-sm overflow-hidden">
                    <div className="p-5 border-b border-gray-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-gray-50/60">
                        <div>
                            <h3 className="font-bold text-gray-900 text-base">Live Grievance Redressal Status Tracker</h3>
                            <p className="text-xs text-gray-500 mt-0.5">Track your submitted queries, serial ticket numbers, and administrative action logs.</p>
                        </div>
                        <span className="text-xs font-bold px-3 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded-full">
                            {tickets.length} Active Records
                        </span>
                    </div>

                    {loading ? (
                        <div className="p-12 text-center text-gray-500 space-y-4">
                            <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto"></div>
                            <p className="text-sm">Fetching real-time grievance records...</p>
                        </div>
                    ) : tickets.length === 0 ? (
                        <div className="p-12 text-center">
                            <AlertCircle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                            <h4 className="text-base font-bold text-gray-800 mb-1">No Grievance Tickets Logged Yet</h4>
                            <p className="text-xs text-gray-500 max-w-sm mx-auto mb-4">
                                If you experience any platform bugs, placement test issues, or need help with recruiter communications, raise a ticket using the button below.
                            </p>
                            <button
                                onClick={() => setActiveView('create')}
                                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-md text-xs font-semibold hover:bg-blue-700 shadow-sm"
                            >
                                <Send className="w-3.5 h-3.5" /> Log First IGRS Ticket
                            </button>
                        </div>
                    ) : (
                        <div className="divide-y divide-gray-100">
                            {tickets.map(ticket => {
                                const isExpanded = expandedTicketId === ticket._id;

                                return (
                                    <div key={ticket._id} className="p-5 hover:bg-blue-50/20 transition-colors">
                                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 mb-3">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="font-mono font-bold text-xs px-2.5 py-1 rounded bg-blue-900 text-white shadow-sm">
                                                    #{ticket.ticketNumber} ({ticket.ticketCode})
                                                </span>
                                                <span className="text-xs font-semibold px-2 py-0.5 rounded bg-gray-100 text-gray-700">
                                                    {ticket.category}
                                                </span>
                                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase tracking-wider ${getPriorityBadge(ticket.priority)}`}>
                                                    {ticket.priority}
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-3 self-end md:self-auto">
                                                <span className="text-xs text-gray-400">
                                                    Logged: {new Date(ticket.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                                </span>
                                                <span className={`text-xs font-bold px-3 py-1 rounded-full border ${getStatusBadge(ticket.status)}`}>
                                                    {ticket.status}
                                                </span>
                                            </div>
                                        </div>

                                        <h4 className="text-sm font-bold text-gray-900 mb-1.5">{ticket.subject}</h4>
                                        <p className="text-xs text-gray-600 leading-relaxed mb-3">
                                            {isExpanded ? ticket.description : `${ticket.description.slice(0, 180)}${ticket.description.length > 180 ? '...' : ''}`}
                                        </p>

                                        {/* Forwarded to notice if applicable */}
                                        {ticket.forwardedTo?.personName && (
                                            <div className="bg-indigo-50/80 border border-indigo-200 rounded-md p-3 mb-3 text-xs text-indigo-900 flex items-start gap-2.5">
                                                <UserCheck className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                                                <div>
                                                    <span className="font-bold">Forwarded for Specialized Resolution:</span> Assigned to{' '}
                                                    <strong>{ticket.forwardedTo.personName}</strong>
                                                    {ticket.forwardedTo.personRole ? ` (${ticket.forwardedTo.personRole})` : ''}
                                                    {ticket.forwardedTo.department ? ` • ${ticket.forwardedTo.department}` : ''}
                                                    {ticket.forwardedTo.notes && (
                                                        <p className="text-[11px] text-indigo-700 mt-0.5 italic">
                                                            "{ticket.forwardedTo.notes}"
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                        {/* Resolution box if resolved */}
                                        {ticket.resolution?.notes && (
                                            <div className="bg-emerald-50/80 border border-emerald-300 rounded-md p-3 mb-3 text-xs text-emerald-900 flex items-start gap-2.5">
                                                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                                <div>
                                                    <span className="font-bold">Administrative Resolution:</span>
                                                    <p className="mt-0.5 text-emerald-800 leading-relaxed">{ticket.resolution.notes}</p>
                                                    {ticket.resolution.actionTaken && (
                                                        <p className="text-[11px] text-emerald-700 mt-1 font-semibold">
                                                            Action Executed: {ticket.resolution.actionTaken}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                        <div className="flex justify-between items-center pt-2 text-xs">
                                            <button
                                                onClick={() => setExpandedTicketId(isExpanded ? null : ticket._id)}
                                                className="text-blue-600 hover:text-blue-800 font-semibold inline-flex items-center gap-1"
                                            >
                                                {isExpanded ? (
                                                    <>Show Less <ChevronUp className="w-3.5 h-3.5" /></>
                                                ) : (
                                                    <>View Full Ticket & Audit Trail <ChevronDown className="w-3.5 h-3.5" /></>
                                                )}
                                            </button>

                                            {ticket.timeline && ticket.timeline.length > 0 && (
                                                <span className="text-gray-400 text-[11px]">
                                                    {ticket.timeline.length} Audit Event{ticket.timeline.length > 1 ? 's' : ''}
                                                </span>
                                            )}
                                        </div>

                                        {/* Expanded Timeline View */}
                                        {isExpanded && ticket.timeline && ticket.timeline.length > 0 && (
                                            <div className="mt-4 pt-3 border-t border-gray-100 bg-gray-50/50 p-4 rounded-lg space-y-2.5">
                                                <h5 className="font-bold text-[11px] uppercase tracking-wider text-gray-500">
                                                    Official Audit Trail
                                                </h5>
                                                <div className="space-y-2">
                                                    {ticket.timeline.map((event, idx) => (
                                                        <div key={idx} className="flex items-start gap-2 text-xs">
                                                            <div className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                                                            <div>
                                                                <span className="font-semibold text-gray-800">{event.action}</span>
                                                                <span className="text-gray-400 mx-1.5">•</span>
                                                                <span className="text-gray-500 text-[11px]">
                                                                    {new Date(event.timestamp).toLocaleString()} ({event.updatedBy})
                                                                </span>
                                                                {event.notes && (
                                                                    <p className="text-gray-600 text-[11px] mt-0.5">{event.notes}</p>
                                                                )}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default DashboardSupport;

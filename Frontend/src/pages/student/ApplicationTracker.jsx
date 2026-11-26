import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Clock, CheckCircle, XCircle, ChevronRight, Building2, MapPin, 
    Briefcase, AlertCircle, Search, Filter, Calendar, ExternalLink, RefreshCw
} from 'lucide-react';
import api from '../../services/api';

const ApplicationTracker = () => {
    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [filterStatus, setFilterStatus] = useState('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedApp, setSelectedApp] = useState(null);

    const fetchApplications = async () => {
        try {
            setLoading(true);
            const res = await api.get('/opportunities/my-applications');
            if (res.data?.success) {
                setApplications(res.data.data || []);
            }
        } catch (err) {
            console.error('Error fetching applications:', err);
            setError('Failed to fetch real-time application records.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchApplications();
    }, []);

    const stages = ['Applied', 'Shortlisted', 'Interview', 'Selected'];

    const getStatusStyle = (status) => {
        switch (status) {
            case 'Applied': 
                return 'text-blue-700 bg-blue-50 border-blue-200';
            case 'Shortlisted': 
                return 'text-purple-700 bg-purple-50 border-purple-200';
            case 'Interview': 
                return 'text-amber-700 bg-amber-50 border-amber-200';
            case 'Selected': 
                return 'text-emerald-700 bg-emerald-50 border-emerald-200';
            case 'Not Selected': 
                return 'text-rose-700 bg-rose-50 border-rose-200';
            default: 
                return 'text-gray-700 bg-gray-50 border-gray-200';
        }
    };

    const filteredApplications = applications.filter(app => {
        const matchesStatus = filterStatus === 'All' || app.status === filterStatus;
        const role = (app.opportunity?.title || '').toLowerCase();
        const company = (app.opportunity?.company?.companyName || app.opportunity?.companyName || '').toLowerCase();
        const matchesSearch = role.includes(searchQuery.toLowerCase()) || company.includes(searchQuery.toLowerCase());
        return matchesStatus && matchesSearch;
    });

    return (
        <div className="max-w-7xl mx-auto pb-12">
            <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-bold text-blue-900 mb-1">Application Tracker</h2>
                    <p className="text-gray-600 text-sm">Real-time status updates synced from campus placement drives and employer portals.</p>
                </div>
                <button 
                    onClick={fetchApplications}
                    className="self-start md:self-auto flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 transition-colors"
                >
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                    Refresh Status
                </button>
            </div>

            {/* Filter and Search Bar */}
            <div className="bg-white border border-blue-100 rounded-lg p-4 mb-6 shadow-sm flex flex-col md:flex-row gap-4 justify-between items-center">
                <div className="relative w-full md:w-96">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input 
                        type="text"
                        placeholder="Search by role or company..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-md text-sm focus:outline-none focus:border-blue-500"
                    />
                </div>

                <div className="flex flex-wrap gap-1.5 w-full md:w-auto">
                    {['All', 'Applied', 'Shortlisted', 'Interview', 'Selected', 'Not Selected'].map(status => (
                        <button
                            key={status}
                            onClick={() => setFilterStatus(status)}
                            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                                filterStatus === status 
                                    ? 'bg-blue-600 text-white shadow-sm' 
                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}
                        >
                            {status}
                        </button>
                    ))}
                </div>
            </div>

            {/* Application List / Table */}
            <div className="bg-white border border-blue-100 rounded-lg shadow-sm overflow-hidden">
                {loading ? (
                    <div className="p-8 text-center text-gray-500 space-y-4">
                        <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto"></div>
                        <p className="text-sm">Loading applications from database...</p>
                    </div>
                ) : filteredApplications.length === 0 ? (
                    <div className="p-12 text-center">
                        <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                        <h3 className="text-lg font-medium text-gray-800 mb-1">
                            {applications.length === 0 ? 'No applications submitted yet' : 'No matching applications found'}
                        </h3>
                        <p className="text-gray-500 text-sm max-w-md mx-auto mb-4">
                            {applications.length === 0 
                                ? 'When you apply for internships or job placements through the Opportunity Hub, their live interview status will show up here.'
                                : 'Try adjusting your search query or status filter.'}
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-gray-100 bg-gray-50/70 text-gray-600 text-xs font-semibold uppercase tracking-wider">
                                    <th className="py-4 pl-6">Company & Role</th>
                                    <th className="py-4 px-4">Applied Date</th>
                                    <th className="py-4 px-4">Work Mode & Type</th>
                                    <th className="py-4 px-4 min-w-[280px]">Status Pipeline</th>
                                    <th className="py-4 pr-6 text-right">Match</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 text-sm">
                                {filteredApplications.map(app => {
                                    const role = app.opportunity?.title || 'Open Role';
                                    const company = app.opportunity?.company?.companyName || app.opportunity?.companyName || 'Recruiting Partner';
                                    const location = app.opportunity?.location || 'Remote';
                                    const type = app.opportunity?.type || 'Placement';
                                    const workMode = app.opportunity?.workMode || 'On-site';
                                    const appliedDate = app.createdAt ? new Date(app.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A';
                                    const currentIdx = stages.indexOf(app.status);

                                    return (
                                        <tr key={app._id} className="hover:bg-blue-50/30 transition-colors">
                                            <td className="py-4 pl-6">
                                                <div className="flex items-center">
                                                    <div className="w-10 h-10 bg-blue-50 border border-blue-200 text-blue-700 rounded-lg flex items-center justify-center font-bold text-base mr-3.5 shrink-0">
                                                        {company.charAt(0).toUpperCase()}
                                                    </div>
                                                    <div>
                                                        <h4 className="font-semibold text-gray-900">{role}</h4>
                                                        <p className="text-xs text-blue-700 font-medium">{company}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-4 px-4 text-xs text-gray-500 whitespace-nowrap">
                                                <div className="flex items-center gap-1.5">
                                                    <Calendar className="w-3.5 h-3.5 text-gray-400" />
                                                    {appliedDate}
                                                </div>
                                            </td>
                                            <td className="py-4 px-4 text-xs text-gray-600 whitespace-nowrap">
                                                <span className="font-medium text-gray-800">{type}</span>
                                                <span className="text-gray-400 mx-1">•</span>
                                                <span>{workMode}</span>
                                            </td>
                                            <td className="py-4 px-4">
                                                {app.status === 'Not Selected' ? (
                                                    <span className="px-2.5 py-1 rounded text-xs font-semibold border text-rose-700 bg-rose-50 border-rose-200 inline-flex items-center gap-1">
                                                        <XCircle className="w-3.5 h-3.5" />
                                                        Application Closed
                                                    </span>
                                                ) : (
                                                    <div className="w-full max-w-[260px]">
                                                        <div className="flex items-center justify-between relative mb-1.5">
                                                            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-gray-200 rounded-full z-0"></div>
                                                            {stages.map((stage, idx) => {
                                                                const isPassed = currentIdx !== -1 && idx <= currentIdx;
                                                                const isCurrent = idx === currentIdx;

                                                                return (
                                                                    <div key={stage} className="relative z-10 flex flex-col items-center">
                                                                        <div 
                                                                            title={stage}
                                                                            className={`w-3.5 h-3.5 rounded-full border-2 transition-all ${
                                                                                isCurrent 
                                                                                    ? 'bg-blue-600 border-blue-600 ring-2 ring-blue-200' 
                                                                                    : isPassed 
                                                                                    ? 'bg-emerald-500 border-emerald-500' 
                                                                                    : 'bg-white border-gray-300'
                                                                            }`}
                                                                        />
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                        <div className="flex justify-between items-center text-[10px] text-gray-500 font-medium">
                                                            <span>Applied</span>
                                                            <span className="font-semibold text-blue-700">{app.status}</span>
                                                            <span>Selected</span>
                                                        </div>
                                                    </div>
                                                )}
                                            </td>
                                            <td className="py-4 pr-6 text-right whitespace-nowrap">
                                                {typeof app.matchScore === 'number' && (
                                                    <span className="px-2 py-0.5 rounded text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                        {app.matchScore}%
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ApplicationTracker;

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Briefcase, Search, Filter, MapPin, DollarSign, Clock, 
    Zap, Building2, CheckCircle, ChevronDown, GraduationCap, 
    Bookmark, BookmarkCheck, ExternalLink, RefreshCw, Send, AlertCircle
} from 'lucide-react';
import api from '../../services/api';

const MatchScoreBadge = ({ score }) => {
    let color = 'text-emerald-700 bg-emerald-50 border-emerald-200';
    if (score < 70) color = 'text-amber-700 bg-amber-50 border-amber-200';
    if (score < 40) color = 'text-rose-700 bg-rose-50 border-rose-200';

    return (
        <span className={`inline-flex items-center px-2.5 py-1 rounded-full border text-xs font-semibold ${color}`}>
            <Zap className="w-3 h-3 mr-1" />
            {score}% Match
        </span>
    );
};

const OpportunityHub = () => {
    const [activeTab, setActiveTab] = useState('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [opportunities, setOpportunities] = useState([]);
    const [savedIds, setSavedIds] = useState(new Set());
    const [appliedIds, setAppliedIds] = useState(new Set());
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState({});
    const [message, setMessage] = useState({ text: '', type: '' });

    const fetchAllData = async () => {
        try {
            setLoading(true);
            const [oppsRes, savedRes, appsRes] = await Promise.all([
                api.get('/opportunities'),
                api.get('/opportunities/saved').catch(() => ({ data: { data: [] } })),
                api.get('/opportunities/my-applications').catch(() => ({ data: { data: [] } }))
            ]);

            if (oppsRes.data?.success) {
                setOpportunities(oppsRes.data.data || []);
            }

            if (savedRes.data?.data) {
                const sIds = new Set(savedRes.data.data.map(item => item._id || item));
                setSavedIds(sIds);
            }

            if (appsRes.data?.data) {
                const aIds = new Set(appsRes.data.data.map(app => app.opportunity?._id || app.opportunity));
                setAppliedIds(aIds);
            }
        } catch (err) {
            console.error('Error fetching opportunities:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAllData();
    }, []);

    const handleApply = async (oppId) => {
        setActionLoading(prev => ({ ...prev, [oppId]: true }));
        try {
            const res = await api.post(`/opportunities/${oppId}/apply`);
            if (res.data?.success) {
                setAppliedIds(prev => new Set([...prev, oppId]));
                setMessage({ text: 'Application submitted successfully!', type: 'success' });
            }
        } catch (err) {
            setMessage({ 
                text: err.response?.data?.error || 'Failed to submit application. Ensure profile is complete.', 
                type: 'error' 
            });
        } finally {
            setActionLoading(prev => ({ ...prev, [oppId]: false }));
            setTimeout(() => setMessage({ text: '', type: '' }), 4000);
        }
    };

    const handleToggleSave = async (oppId) => {
        try {
            const res = await api.post(`/opportunities/${oppId}/save`);
            if (res.data?.success) {
                setSavedIds(prev => {
                    const next = new Set(prev);
                    if (next.has(oppId)) {
                        next.delete(oppId);
                    } else {
                        next.add(oppId);
                    }
                    return next;
                });
            }
        } catch (err) {
            console.error('Error saving opportunity:', err);
        }
    };

    const filteredOpps = opportunities.filter(opp => {
        const matchesTab = activeTab === 'All' || opp.type === activeTab;
        const title = (opp.title || '').toLowerCase();
        const company = (opp.company?.companyName || opp.companyName || '').toLowerCase();
        const location = (opp.location || '').toLowerCase();
        const skillsMatch = (opp.requiredSkills || []).some(s => (s.name || '').toLowerCase().includes(searchQuery.toLowerCase()));

        const matchesSearch = title.includes(searchQuery.toLowerCase()) || 
                              company.includes(searchQuery.toLowerCase()) || 
                              location.includes(searchQuery.toLowerCase()) ||
                              skillsMatch;

        return matchesTab && matchesSearch;
    });

    return (
        <div className="max-w-7xl mx-auto pb-12">
            <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-bold text-blue-900 mb-1">Opportunity Hub</h2>
                    <p className="text-gray-600 text-sm">Discover real-time verified internships, placement drives, and sponsored industry projects.</p>
                </div>
                <button 
                    onClick={fetchAllData}
                    className="self-start md:self-auto flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 transition-colors"
                >
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                    Refresh Feed
                </button>
            </div>

            {/* Notification alert */}
            {message.text && (
                <div className={`p-4 rounded-lg mb-6 text-sm font-medium border ${
                    message.type === 'success' 
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
                        : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}>
                    {message.text}
                </div>
            )}

            {/* Search and Tabs Bar */}
            <div className="bg-white border border-blue-100 rounded-lg p-4 mb-6 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row gap-4">
                    <div className="relative flex-1">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input 
                            type="text"
                            placeholder="Search by role title, company, skill, or location..."
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-md text-sm focus:outline-none focus:border-blue-500"
                        />
                    </div>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-gray-100 pt-3">
                    {['All', 'Internship', 'Placement', 'Project'].map(tab => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-all ${
                                activeTab === tab
                                    ? 'bg-blue-600 text-white shadow-sm'
                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}
                        >
                            {tab === 'All' ? 'All Postings' : tab === 'Placement' ? 'Full-Time Placements' : tab === 'Internship' ? 'Internships' : 'Industry Projects'}
                        </button>
                    ))}
                </div>
            </div>

            {/* Opportunities Cards */}
            {loading ? (
                <div className="p-12 text-center text-gray-500 space-y-4">
                    <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto"></div>
                    <p className="text-sm">Fetching verified opportunities from database...</p>
                </div>
            ) : filteredOpps.length === 0 ? (
                <div className="bg-white border border-blue-100 rounded-lg p-12 text-center">
                    <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                    <h3 className="text-lg font-medium text-gray-800 mb-1">No opportunities available</h3>
                    <p className="text-gray-500 text-sm max-w-md mx-auto">
                        No active postings currently match your filter. Check back soon as new campus drives and recruiter listings are posted regularly.
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {filteredOpps.map(opp => {
                        const companyName = opp.company?.companyName || opp.companyName || 'Recruiting Partner';
                        const isSaved = savedIds.has(opp._id);
                        const isApplied = appliedIds.has(opp._id);
                        const isApplying = Boolean(actionLoading[opp._id]);

                        return (
                            <div 
                                key={opp._id} 
                                className="bg-white border border-blue-100 rounded-lg p-6 shadow-sm hover:shadow-md hover:border-blue-300 transition-all flex flex-col justify-between"
                            >
                                <div>
                                    <div className="flex justify-between items-start gap-3 mb-3">
                                        <div className="flex items-center gap-3">
                                            <div className="w-11 h-11 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 font-bold flex items-center justify-center text-lg shrink-0">
                                                {companyName.charAt(0).toUpperCase()}
                                            </div>
                                            <div>
                                                <h3 className="font-semibold text-gray-900 text-base">{opp.title}</h3>
                                                <p className="text-xs font-semibold text-blue-700">{companyName}</p>
                                            </div>
                                        </div>
                                        <button 
                                            onClick={() => handleToggleSave(opp._id)}
                                            className={`p-1.5 rounded-md border transition-colors ${
                                                isSaved 
                                                    ? 'bg-blue-50 border-blue-200 text-blue-600' 
                                                    : 'border-gray-200 text-gray-400 hover:text-gray-600 hover:border-gray-300'
                                            }`}
                                            title={isSaved ? 'Remove Bookmark' : 'Save for Later'}
                                        >
                                            {isSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                                        </button>
                                    </div>

                                    {/* Badges / Meta */}
                                    <div className="flex flex-wrap gap-2 text-xs text-gray-600 mb-4">
                                        <span className="px-2 py-0.5 rounded bg-gray-100 font-medium">{opp.type}</span>
                                        <span className="px-2 py-0.5 rounded bg-gray-100 flex items-center gap-1">
                                            <MapPin className="w-3 h-3 text-gray-400" />
                                            {opp.location || 'Remote'} ({opp.workMode || 'Hybrid'})
                                        </span>
                                        {opp.stipendOrSalary && (
                                            <span className="px-2 py-0.5 rounded bg-gray-100 font-medium text-emerald-800">
                                                {opp.stipendOrSalary}
                                            </span>
                                        )}
                                        {typeof opp.matchScore === 'number' && (
                                            <MatchScoreBadge score={opp.matchScore} />
                                        )}
                                    </div>

                                    {opp.description && (
                                        <p className="text-xs text-gray-600 mb-4 line-clamp-2 leading-relaxed">
                                            {opp.description}
                                        </p>
                                    )}

                                    {/* Skills tag */}
                                    {opp.requiredSkills && opp.requiredSkills.length > 0 && (
                                        <div className="flex flex-wrap gap-1.5 mb-5">
                                            {opp.requiredSkills.map((skill, sIdx) => (
                                                <span 
                                                    key={sIdx}
                                                    className="text-[11px] px-2 py-0.5 bg-blue-50/70 text-blue-800 rounded font-medium border border-blue-100"
                                                >
                                                    {skill.name || skill}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
                                    <span className="text-[11px] text-gray-400">
                                        Duration: {opp.duration || 'Flexible'}
                                    </span>
                                    
                                    {isApplied ? (
                                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md">
                                            <CheckCircle className="w-3.5 h-3.5" />
                                            Applied
                                        </span>
                                    ) : (
                                        <button
                                            onClick={() => handleApply(opp._id)}
                                            disabled={isApplying}
                                            className="inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50"
                                        >
                                            {isApplying ? (
                                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                            ) : (
                                                <Send className="w-3.5 h-3.5" />
                                            )}
                                            Apply Now
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default OpportunityHub;

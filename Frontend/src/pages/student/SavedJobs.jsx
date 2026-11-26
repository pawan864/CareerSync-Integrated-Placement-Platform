import React, { useState, useEffect } from 'react';
import { Bookmark, MapPin, DollarSign, ExternalLink, Trash2, Send, CheckCircle, AlertCircle, RefreshCw } from 'lucide-react';
import api from '../../services/api';

const SavedJobs = () => {
    const [savedOpps, setSavedOpps] = useState([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState({});
    const [message, setMessage] = useState({ text: '', type: '' });

    const fetchSaved = async () => {
        try {
            setLoading(true);
            const res = await api.get('/opportunities/saved');
            if (res.data?.success) {
                setSavedOpps(res.data.data || []);
            }
        } catch (err) {
            console.error('Error fetching saved jobs:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSaved();
    }, []);

    const handleRemove = async (id) => {
        try {
            const res = await api.post(`/opportunities/${id}/save`);
            if (res.data?.success) {
                setSavedOpps(prev => prev.filter(o => (o._id || o) !== id));
            }
        } catch (err) {
            console.error('Error removing saved job:', err);
        }
    };

    const handleApply = async (id) => {
        setActionLoading(prev => ({ ...prev, [id]: true }));
        try {
            const res = await api.post(`/opportunities/${id}/apply`);
            if (res.data?.success) {
                setMessage({ text: 'Application successfully submitted!', type: 'success' });
            }
        } catch (err) {
            setMessage({ 
                text: err.response?.data?.error || 'Failed to submit application. Make sure profile is complete.', 
                type: 'error' 
            });
        } finally {
            setActionLoading(prev => ({ ...prev, [id]: false }));
            setTimeout(() => setMessage({ text: '', type: '' }), 4000);
        }
    };

    return (
        <div className="max-w-6xl mx-auto pb-12">
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-bold text-blue-900 mb-1">Saved Opportunities</h2>
                    <p className="text-gray-600 text-sm">Jobs, internships, and project postings you bookmarked for later review.</p>
                </div>
                <button 
                    onClick={fetchSaved}
                    className="self-start sm:self-auto p-2 border border-gray-200 rounded-md text-gray-500 hover:text-gray-800 hover:bg-gray-50"
                    title="Refresh"
                >
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
            </div>

            {message.text && (
                <div className={`p-4 rounded-lg mb-6 text-sm font-medium border ${
                    message.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}>
                    {message.text}
                </div>
            )}

            {loading ? (
                <div className="bg-white border border-blue-100 rounded-lg p-12 text-center text-gray-500 space-y-4">
                    <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto"></div>
                    <p className="text-sm">Loading bookmarked postings from database...</p>
                </div>
            ) : savedOpps.length === 0 ? (
                <div className="bg-white border border-blue-100 rounded-lg p-12 text-center">
                    <Bookmark className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <h3 className="text-base font-semibold text-gray-800 mb-1">No saved opportunities</h3>
                    <p className="text-gray-500 text-xs max-w-sm mx-auto">
                        Bookmark interesting postings while browsing the Opportunity Hub to easily find and apply to them here.
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {savedOpps.map(opp => {
                        const companyName = opp.company?.companyName || opp.companyName || 'Recruiting Partner';
                        const isApplying = Boolean(actionLoading[opp._id]);

                        return (
                            <div 
                                key={opp._id} 
                                className="bg-white border border-blue-100 rounded-lg p-5 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:border-blue-300 transition-colors"
                            >
                                <div className="flex items-start gap-4">
                                    <div className="w-12 h-12 bg-blue-50 border border-blue-200 rounded-lg text-blue-700 flex items-center justify-center font-bold text-xl shrink-0">
                                        {companyName.charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                        <h3 className="text-base font-semibold text-gray-900">{opp.title}</h3>
                                        <p className="text-xs font-semibold text-blue-700 mt-0.5">
                                            {companyName} <span className="text-gray-300 mx-1.5">•</span> 
                                            <span className="text-gray-500 font-normal">{opp.location || 'Remote'} ({opp.workMode || 'Hybrid'})</span>
                                        </p>
                                        <div className="flex flex-wrap gap-2 text-xs text-gray-600 mt-2">
                                            <span className="px-2 py-0.5 rounded bg-gray-100 font-medium">{opp.type}</span>
                                            {opp.stipendOrSalary && (
                                                <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-medium border border-emerald-200">
                                                    {opp.stipendOrSalary}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2.5 w-full md:w-auto justify-end border-t md:border-t-0 pt-3 md:pt-0">
                                    <button 
                                        onClick={() => handleRemove(opp._id)}
                                        className="px-3.5 py-2 border border-gray-200 text-gray-600 hover:text-rose-600 hover:border-rose-200 rounded-md text-xs font-semibold transition-colors flex items-center gap-1.5"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" /> Remove
                                    </button>
                                    <button 
                                        onClick={() => handleApply(opp._id)}
                                        disabled={isApplying}
                                        className="px-4 py-2 bg-blue-600 text-white rounded-md text-xs font-semibold hover:bg-blue-700 transition-colors flex items-center gap-1.5 disabled:opacity-50"
                                    >
                                        {isApplying ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                                        Apply Now
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default SavedJobs;

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Briefcase, Calendar, TrendingUp, ChevronRight, CheckCircle2, Circle, AlertCircle, Sparkles, ArrowRight } from 'lucide-react';
import api from '../../services/api';

const DashboardHome = ({ setActiveTab }) => {
    const [overview, setOverview] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchOverview = async () => {
        try {
            setLoading(true);
            const res = await api.get('/profile/student-dashboard/overview');
            if (res.data?.success) {
                setOverview(res.data.data);
            }
        } catch (err) {
            console.error('Error fetching dashboard overview:', err);
            setError('Unable to load real-time metrics');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOverview();
    }, []);

    const getStatusBadge = (status) => {
        switch (status) {
            case 'Selected':
                return 'bg-emerald-100 text-emerald-800 border-emerald-300';
            case 'Shortlisted':
                return 'bg-purple-100 text-purple-800 border-purple-300';
            case 'Interview':
                return 'bg-amber-100 text-amber-800 border-amber-300';
            case 'Not Selected':
                return 'bg-rose-100 text-rose-800 border-rose-300';
            case 'Applied':
            default:
                return 'bg-blue-100 text-blue-800 border-blue-300';
        }
    };

    if (loading) {
        return (
            <div className="max-w-7xl mx-auto pb-12 animate-pulse space-y-6">
                <div className="h-10 bg-gray-200 rounded w-1/4 mb-4"></div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    {[1, 2, 3, 4].map(i => (
                        <div key={i} className="h-32 bg-gray-100 border border-gray-200 rounded-lg"></div>
                    ))}
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 h-72 bg-gray-100 rounded-lg"></div>
                    <div className="h-72 bg-gray-100 rounded-lg"></div>
                </div>
            </div>
        );
    }

    const stats = overview || {
        activeApplicationsCount: 0,
        totalApplicationsCount: 0,
        verifiedSkillsCount: 0,
        upcomingEventsCount: 0,
        matchScore: 0,
        recentApplications: [],
        checklist: [],
        aiInsight: { recommendation: 'Complete your profile to generate real-time AI career recommendations.' }
    };

    return (
        <div className="max-w-7xl mx-auto pb-12">
            <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-bold text-blue-900 mb-1">Daily Career Progression</h2>
                    <p className="text-gray-600 text-sm">Real-time metrics synced directly from your placement portal profile.</p>
                </div>
                <button 
                    onClick={fetchOverview}
                    className="self-start sm:self-auto text-xs px-3 py-1.5 border border-blue-200 text-blue-700 bg-blue-50/60 rounded-md hover:bg-blue-100 transition-colors"
                >
                    Live Synced
                </button>
            </div>

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <div className="bg-white p-6 rounded-lg border border-blue-100 shadow-sm flex flex-col hover:border-blue-300 transition-colors">
                    <div className="flex justify-between items-center mb-4">
                        <span className="text-gray-500 font-medium text-sm">Active Applications</span>
                        <div className="bg-blue-50 p-2 rounded-md text-blue-600">
                            <Briefcase className="w-5 h-5" />
                        </div>
                    </div>
                    <span className="text-3xl font-bold text-gray-900">{stats.activeApplicationsCount}</span>
                    <span className="text-xs text-blue-600 mt-2 font-medium">
                        {stats.totalApplicationsCount} total submitted
                    </span>
                </div>
                
                <div className="bg-white p-6 rounded-lg border border-blue-100 shadow-sm flex flex-col hover:border-purple-300 transition-colors">
                    <div className="flex justify-between items-center mb-4">
                        <span className="text-gray-500 font-medium text-sm">Profile Match Score</span>
                        <div className="bg-purple-50 p-2 rounded-md text-purple-600">
                            <TrendingUp className="w-5 h-5" />
                        </div>
                    </div>
                    <span className="text-3xl font-bold text-gray-900">{stats.matchScore}%</span>
                    <span className="text-xs text-gray-500 mt-2 font-medium">
                        Based on skills & active listings
                    </span>
                </div>

                <div className="bg-white p-6 rounded-lg border border-blue-100 shadow-sm flex flex-col hover:border-emerald-300 transition-colors">
                    <div className="flex justify-between items-center mb-4">
                        <span className="text-gray-500 font-medium text-sm">Verified Skills</span>
                        <div className="bg-emerald-50 p-2 rounded-md text-emerald-600">
                            <BookOpen className="w-5 h-5" />
                        </div>
                    </div>
                    <span className="text-3xl font-bold text-gray-900">{stats.verifiedSkillsCount}</span>
                    <span className="text-xs text-emerald-600 mt-2 font-medium">
                        {stats.verifiedSkillsCount > 0 ? 'Active in profile' : 'Add skills to raise match'}
                    </span>
                </div>

                <div className="bg-white p-6 rounded-lg border border-blue-100 shadow-sm flex flex-col hover:border-orange-300 transition-colors">
                    <div className="flex justify-between items-center mb-4">
                        <span className="text-gray-500 font-medium text-sm">Upcoming Events</span>
                        <div className="bg-orange-50 p-2 rounded-md text-orange-600">
                            <Calendar className="w-5 h-5" />
                        </div>
                    </div>
                    <span className="text-3xl font-bold text-gray-900">{stats.upcomingEventsCount}</span>
                    <span className="text-xs text-gray-500 mt-2 font-medium">
                        Campus drives & hackathons
                    </span>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Recent Activity / Applications */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-white border border-blue-100 rounded-lg p-6 shadow-sm">
                        <div className="flex justify-between items-center mb-6">
                            <div>
                                <h3 className="font-semibold text-gray-900 text-lg">Application Tracking Feed</h3>
                                <p className="text-xs text-gray-500">Live submission updates from recruiter portals</p>
                            </div>
                            {setActiveTab && (
                                <button 
                                    onClick={() => setActiveTab('applications')}
                                    className="text-sm font-medium text-blue-600 hover:text-blue-800 flex items-center"
                                >
                                    View All <ChevronRight className="w-4 h-4 ml-1" />
                                </button>
                            )}
                        </div>

                        {stats.recentApplications && stats.recentApplications.length > 0 ? (
                            <div className="space-y-3">
                                {stats.recentApplications.map(app => (
                                    <div key={app.id} className="flex items-center justify-between p-4 bg-gray-50 hover:bg-blue-50/40 rounded-lg border border-gray-100 transition-colors">
                                        <div>
                                            <h4 className="font-semibold text-gray-800 text-sm">{app.role}</h4>
                                            <p className="text-xs text-gray-500 mt-1">
                                                {app.company} • {app.location} • Applied {app.date}
                                            </p>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            {typeof app.matchScore === 'number' && (
                                                <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                                                    {app.matchScore}% match
                                                </span>
                                            )}
                                            <span className={`px-2.5 py-1 rounded text-xs font-semibold border ${getStatusBadge(app.status)}`}>
                                                {app.status}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-8 px-4 border border-dashed border-gray-200 rounded-lg">
                                <AlertCircle className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                                <p className="text-sm text-gray-600 font-medium">No applications submitted yet</p>
                                <p className="text-xs text-gray-400 mt-1 mb-4">Explore open placements and internships to start tracking your status.</p>
                                {setActiveTab && (
                                    <button 
                                        onClick={() => setActiveTab('opportunities')}
                                        className="inline-flex items-center text-xs font-semibold px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                                    >
                                        Browse Opportunities <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                                    </button>
                                )}
                            </div>
                        )}
                    </div>

                    {/* AI Recommendations */}
                    <div className="bg-gradient-to-r from-blue-900 to-indigo-900 rounded-lg p-6 text-white shadow-sm relative overflow-hidden">
                        <div className="flex items-center space-x-2 mb-2">
                            <Sparkles className="w-5 h-5 text-amber-300" />
                            <h3 className="font-semibold text-lg text-white">AI Career Progression Insight</h3>
                        </div>
                        <p className="text-sm text-blue-100 mb-4 leading-relaxed">
                            {stats.aiInsight?.recommendation}
                        </p>
                        {setActiveTab && (
                            <button 
                                onClick={() => setActiveTab('skills')}
                                className="bg-white text-blue-900 px-4 py-2 rounded-md text-xs font-bold shadow-sm hover:bg-gray-100 transition-colors inline-flex items-center"
                            >
                                Run Skill Gap Analysis <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                            </button>
                        )}
                    </div>
                </div>

                {/* Sidebar Tasks / Live Checklist */}
                <div className="space-y-6">
                    <div className="bg-white border border-blue-100 rounded-lg p-6 shadow-sm">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-semibold text-gray-900 text-lg">Readiness Checklist</h3>
                            <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                                {stats.checklist.filter(c => c.completed).length} / {stats.checklist.length} Complete
                            </span>
                        </div>
                        <ul className="space-y-3">
                            {stats.checklist.map(item => (
                                <li key={item.id} className="flex items-start p-2.5 rounded-lg hover:bg-gray-50 transition-colors">
                                    <div className="mt-0.5 mr-3">
                                        {item.completed ? (
                                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                        ) : (
                                            <Circle className="w-4 h-4 text-gray-300" />
                                        )}
                                    </div>
                                    <div className="flex-1">
                                        <p className={`text-sm font-medium ${item.completed ? 'text-gray-500 line-through' : 'text-gray-800'}`}>
                                            {item.title}
                                        </p>
                                        <p className="text-xs text-gray-400 mt-0.5">{item.category}</p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DashboardHome;

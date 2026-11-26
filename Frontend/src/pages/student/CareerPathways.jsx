import React, { useState, useEffect } from 'react';
import { Map, ChevronRight, CheckCircle2, Circle, Target, Sparkles, RefreshCw, AlertCircle } from 'lucide-react';
import api from '../../services/api';

const CareerPathways = () => {
    const [roles, setRoles] = useState([]);
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selectedRole, setSelectedRole] = useState(null);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [rolesRes, profileRes] = await Promise.all([
                api.get('/skills/roles'),
                api.get('/profile/me').catch(() => ({ data: { data: null } }))
            ]);

            const rData = rolesRes.data?.data || [];
            setRoles(rData);
            setProfile(profileRes.data?.data);
            if (rData.length > 0) setSelectedRole(rData[0]);
        } catch (err) {
            console.error('Error fetching career pathways:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const studentSkillNames = (profile?.skills || []).map(s => s.name.toLowerCase());

    return (
        <div className="max-w-6xl mx-auto pb-12">
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-bold text-blue-900 mb-1">Career Pathways & Roadmaps</h2>
                    <p className="text-gray-600 text-sm">Explore real-world technical competency roadmaps benchmarked by recruitment partners.</p>
                </div>
                <button 
                    onClick={fetchData}
                    className="self-start sm:self-auto p-2 border border-gray-200 rounded-md text-gray-500 hover:text-gray-800 hover:bg-gray-50"
                    title="Refresh"
                >
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
            </div>

            {loading ? (
                <div className="bg-white border border-blue-100 rounded-lg p-12 text-center text-gray-500 space-y-4">
                    <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto"></div>
                    <p className="text-sm">Fetching career pathways from database...</p>
                </div>
            ) : roles.length === 0 ? (
                <div className="bg-white border border-blue-100 rounded-lg p-12 text-center">
                    <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                    <h3 className="text-base font-semibold text-gray-800 mb-1">No pathways published yet</h3>
                    <p className="text-gray-500 text-xs">Career pathway roadmaps will appear here once configured by the placement team.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Role List */}
                    <div className="space-y-3">
                        <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 px-1">Available Roadmaps</span>
                        {roles.map(role => {
                            const isSelected = selectedRole?._id === role._id;
                            const totalSkills = role.requiredSkills?.length || 0;
                            const completedCount = (role.requiredSkills || []).filter(
                                s => studentSkillNames.includes((s.name || '').toLowerCase())
                            ).length;
                            const progress = totalSkills > 0 ? Math.round((completedCount / totalSkills) * 100) : 0;

                            return (
                                <div 
                                    key={role._id}
                                    onClick={() => setSelectedRole(role)}
                                    className={`p-4 rounded-lg border cursor-pointer transition-all ${
                                        isSelected 
                                            ? 'bg-blue-50/70 border-blue-500 shadow-sm' 
                                            : 'bg-white border-gray-200 hover:border-blue-200 hover:bg-gray-50/50'
                                    }`}
                                >
                                    <div className="flex justify-between items-start mb-1">
                                        <h3 className="font-semibold text-gray-900 text-sm">{role.title}</h3>
                                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-gray-100 text-gray-600">
                                            {role.industry || 'Tech'}
                                        </span>
                                    </div>
                                    <p className="text-xs text-gray-500 line-clamp-1 mb-3">{role.description || 'Core engineering pathway'}</p>
                                    
                                    {/* Mini Progress */}
                                    <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                                        <div 
                                            className="bg-blue-600 h-1.5 rounded-full" 
                                            style={{ width: `${progress}%` }}
                                        />
                                    </div>
                                    <div className="flex justify-between items-center text-[10px] text-gray-500 mt-1 font-medium">
                                        <span>{completedCount} of {totalSkills} skills verified</span>
                                        <span className="font-bold text-blue-700">{progress}% match</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Detailed Pathway Roadmap View */}
                    <div className="lg:col-span-2">
                        {selectedRole && (
                            <div className="bg-white border border-blue-100 rounded-lg p-6 shadow-sm space-y-6">
                                <div className="border-b border-gray-100 pb-4">
                                    <div className="flex justify-between items-start mb-2">
                                        <h3 className="text-xl font-bold text-blue-900">{selectedRole.title} Roadmap</h3>
                                        <span className="text-xs font-semibold px-3 py-1 rounded bg-blue-50 text-blue-700 border border-blue-200">
                                            {selectedRole.requiredSkills?.length || 0} Competency Milestones
                                        </span>
                                    </div>
                                    <p className="text-sm text-gray-600 leading-relaxed">
                                        {selectedRole.description || 'Comprehensive roadmap outlining key skill requirements for hiring.'}
                                    </p>
                                </div>

                                {/* Step by step milestones */}
                                <div>
                                    <h4 className="font-semibold text-gray-800 text-sm mb-4 flex items-center gap-2">
                                        <Target className="w-4 h-4 text-blue-600" />
                                        Required Milestone Competencies
                                    </h4>

                                    <div className="space-y-4 relative before:absolute before:left-4 before:top-2 before:bottom-2 before:w-0.5 before:bg-blue-100">
                                        {(selectedRole.requiredSkills || []).map((skill, idx) => {
                                            const hasSkill = studentSkillNames.includes((skill.name || '').toLowerCase());

                                            return (
                                                <div key={idx} className="flex items-start gap-4 relative z-10">
                                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border-2 ${
                                                        hasSkill 
                                                            ? 'bg-emerald-50 border-emerald-500 text-emerald-600' 
                                                            : 'bg-white border-blue-300 text-blue-600'
                                                    }`}>
                                                        {hasSkill ? <CheckCircle2 className="w-4 h-4" /> : <span className="text-xs font-bold">{idx + 1}</span>}
                                                    </div>

                                                    <div className="flex-1 bg-gray-50/70 border border-gray-100 rounded-lg p-4">
                                                        <div className="flex justify-between items-center">
                                                            <h5 className="font-semibold text-gray-900 text-sm">{skill.name}</h5>
                                                            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                                                                Target Level: {skill.level || 'Intermediate'}
                                                            </span>
                                                        </div>
                                                        <p className="text-xs text-gray-500 mt-1">
                                                            {hasSkill 
                                                                ? 'Verified in your profile! Demonstrates required competency.' 
                                                                : 'Missing from your profile. Complete assessments or courses to qualify.'}
                                                        </p>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default CareerPathways;

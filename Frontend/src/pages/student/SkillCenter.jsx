import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    BrainCircuit, Target, BookOpen, CheckCircle, 
    PlayCircle, TrendingUp, AlertTriangle, Lightbulb, RefreshCw, CheckCircle2, ChevronRight, Award
} from 'lucide-react';
import {
    Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, 
    ResponsiveContainer, Tooltip, Legend
} from 'recharts';
import api from '../../services/api';

const skillLevelToScore = {
    'Beginner': 35,
    'Intermediate': 65,
    'Advanced': 85,
    'Expert': 100
};

const SkillCenter = () => {
    const [activeTab, setActiveTab] = useState('analysis');
    const [profile, setProfile] = useState(null);
    const [roles, setRoles] = useState([]);
    const [selectedRoleId, setSelectedRoleId] = useState('');
    const [gapResult, setGapResult] = useState(null);
    const [loading, setLoading] = useState(true);
    const [gapLoading, setGapLoading] = useState(false);

    // Interactive quiz state
    const [activeQuiz, setActiveQuiz] = useState(null);
    const [quizAnswers, setQuizAnswers] = useState({});
    const [quizResult, setQuizResult] = useState(null);

    const quizQuestions = [
        {
            id: 1,
            skill: 'React',
            question: 'What is the primary benefit of the Virtual DOM in React?',
            options: [
                'Directly modifies browser DOM for instant style changes',
                'Batches and minimizes actual DOM mutations via reconciliation',
                'Replaces JavaScript engines inside the browser',
                'Stores local state inside cookies automatically'
            ],
            correct: 1
        },
        {
            id: 2,
            skill: 'Node.js',
            question: 'How does Node.js handle concurrent I/O operations efficiently despite being single-threaded?',
            options: [
                'It spawns a new OS thread for every HTTP connection',
                'Via the libuv event loop and non-blocking asynchronous callbacks',
                'By freezing CPU cycles during disk operations',
                'Through client-side Web Workers'
            ],
            correct: 1
        },
        {
            id: 3,
            skill: 'Database & Systems',
            question: 'Which index type is best suited for high cardinality exact-match lookups in MongoDB?',
            options: [
                'B-Tree Single Field Index',
                'Geospatial 2dsphere Index',
                'Text Tokenized Index',
                'Wildcard Array Index'
            ],
            correct: 0
        }
    ];

    const fetchInitialData = async () => {
        try {
            setLoading(true);
            const [profileRes, rolesRes] = await Promise.all([
                api.get('/profile/me').catch(() => ({ data: { data: null } })),
                api.get('/skills/roles').catch(() => ({ data: { data: [] } }))
            ]);

            const prof = profileRes.data?.data;
            const rList = rolesRes.data?.data || [];
            setProfile(prof);
            setRoles(rList);

            if (rList.length > 0) {
                const defaultRole = rList[0];
                setSelectedRoleId(defaultRole._id);
                fetchGap(defaultRole._id);
            }
        } catch (err) {
            console.error('Error fetching skill center data:', err);
        } finally {
            setLoading(false);
        }
    };

    const fetchGap = async (roleId) => {
        if (!roleId) return;
        try {
            setGapLoading(true);
            const res = await api.get(`/skills/gap/${roleId}`);
            if (res.data?.success) {
                setGapResult(res.data.data);
            }
        } catch (err) {
            console.error('Error fetching gap analysis:', err);
        } finally {
            setGapLoading(false);
        }
    };

    useEffect(() => {
        fetchInitialData();
    }, []);

    const handleRoleChange = (roleId) => {
        setSelectedRoleId(roleId);
        fetchGap(roleId);
    };

    // Calculate Radar Chart data dynamically from DB
    const getRadarData = () => {
        if (!gapResult) return [];

        const targetRole = roles.find(r => r._id === selectedRoleId);
        if (!targetRole || !targetRole.requiredSkills) return [];

        const studentSkills = profile?.skills || [];

        return targetRole.requiredSkills.map(reqSkill => {
            const studentSkill = studentSkills.find(
                s => s.name.toLowerCase() === reqSkill.name.toLowerCase()
            );

            const studentScore = studentSkill ? (skillLevelToScore[studentSkill.level] || 40) : 15;
            const industryScore = skillLevelToScore[reqSkill.level] || 75;

            return {
                subject: reqSkill.name,
                student: studentScore,
                industry: industryScore,
                fullMark: 100
            };
        });
    };

    const handleQuizSubmit = () => {
        let correctCount = 0;
        quizQuestions.forEach(q => {
            if (quizAnswers[q.id] === q.correct) correctCount++;
        });
        const percentage = Math.round((correctCount / quizQuestions.length) * 100);
        setQuizResult({
            score: percentage,
            correct: correctCount,
            total: quizQuestions.length
        });
    };

    const radarData = getRadarData();

    return (
        <div className="max-w-6xl mx-auto pb-12">
            {/* Header */}
            <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-bold text-blue-900 mb-1">Skill Intelligence Center</h2>
                    <p className="text-gray-600 text-sm">
                        Real-time AI gap analysis computed against active tech industry competency frameworks.
                    </p>
                </div>
                
                <div className="flex bg-white rounded-lg p-1 border border-blue-100 shadow-sm self-start md:self-auto">
                    {[
                        { id: 'analysis', label: '1. Gap Radar' },
                        { id: 'learning', label: '2. Learning Path' },
                        { id: 'assessments', label: '3. Skill Assessments' }
                    ].map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all ${
                                activeTab === tab.id 
                                    ? 'bg-blue-600 text-white shadow-sm' 
                                    : 'text-gray-600 hover:text-gray-900'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Target Role Selector */}
            <div className="bg-white border border-blue-100 rounded-lg p-4 mb-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <Target className="w-5 h-5 text-blue-600" />
                    <div>
                        <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">Benchmark Target Role</span>
                        <h4 className="text-sm font-bold text-gray-900">
                            {roles.find(r => r._id === selectedRoleId)?.title || 'Select a role to analyze'}
                        </h4>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <select
                        value={selectedRoleId}
                        onChange={e => handleRoleChange(e.target.value)}
                        className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-md text-xs font-semibold text-gray-800 focus:outline-none focus:border-blue-500"
                    >
                        {roles.map(r => (
                            <option key={r._id} value={r._id}>{r.title} ({r.industry || 'Tech'})</option>
                        ))}
                    </select>

                    <button
                        onClick={() => fetchGap(selectedRoleId)}
                        className="p-2 text-blue-600 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100"
                        title="Recompute Gap"
                    >
                        <RefreshCw className={`w-4 h-4 ${gapLoading ? 'animate-spin' : ''}`} />
                    </button>
                </div>
            </div>

            {/* Tab 1: Gap Analysis */}
            {activeTab === 'analysis' && (
                <div className="space-y-6">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Radar Chart */}
                        <div className="lg:col-span-2 bg-white border border-blue-100 rounded-lg p-6 shadow-sm">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="font-semibold text-gray-900 text-base">Competency Comparison Radar</h3>
                                {gapResult && (
                                    <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                        Overall Match: {gapResult.matchPercentage}%
                                    </span>
                                )}
                            </div>

                            {gapLoading ? (
                                <div className="h-72 flex items-center justify-center text-gray-400 text-sm">
                                    <RefreshCw className="w-6 h-6 animate-spin mr-2" /> Computing live gaps...
                                </div>
                            ) : radarData.length === 0 ? (
                                <div className="h-72 flex flex-col items-center justify-center text-gray-400 text-sm">
                                    <AlertTriangle className="w-8 h-8 mb-2" />
                                    No skill requirements specified for this role.
                                </div>
                            ) : (
                                <div className="h-80 w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <RadarChart cx="50%" cy="50%" outerRadius="75%" data={radarData}>
                                            <PolarGrid stroke="#e5e7eb" />
                                            <PolarAngleAxis dataKey="subject" tick={{ fill: '#4b5563', fontSize: 12 }} />
                                            <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
                                            <Radar 
                                                name="Your Current Level" 
                                                dataKey="student" 
                                                stroke="#2563eb" 
                                                fill="#3b82f6" 
                                                fillOpacity={0.4} 
                                            />
                                            <Radar 
                                                name="Industry Standard" 
                                                dataKey="industry" 
                                                stroke="#10b981" 
                                                fill="#10b981" 
                                                fillOpacity={0.2} 
                                            />
                                            <Legend wrapperStyle={{ paddingTop: 10, fontSize: 12 }} />
                                            <Tooltip />
                                        </RadarChart>
                                    </ResponsiveContainer>
                                </div>
                            )}
                        </div>

                        {/* Breakdown Column */}
                        <div className="space-y-4">
                            <div className="bg-white border border-blue-100 rounded-lg p-5 shadow-sm">
                                <h4 className="font-semibold text-gray-900 text-sm mb-3 flex items-center text-emerald-700">
                                    <CheckCircle2 className="w-4 h-4 mr-2" />
                                    Qualified Skills ({gapResult?.analysis?.matchedSkills?.length || 0})
                                </h4>
                                {gapResult?.analysis?.matchedSkills?.length > 0 ? (
                                    <ul className="space-y-2">
                                        {gapResult.analysis.matchedSkills.map((s, idx) => (
                                            <li key={idx} className="flex justify-between items-center text-xs bg-emerald-50/60 p-2 rounded border border-emerald-100">
                                                <span className="font-semibold text-gray-800">{s.name}</span>
                                                <span className="text-emerald-700 font-medium">{s.currentLevel}</span>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="text-xs text-gray-400">None qualified yet.</p>
                                )}
                            </div>

                            <div className="bg-white border border-blue-100 rounded-lg p-5 shadow-sm">
                                <h4 className="font-semibold text-gray-900 text-sm mb-3 flex items-center text-amber-700">
                                    <TrendingUp className="w-4 h-4 mr-2" />
                                    Upgrade Needed ({gapResult?.analysis?.upgradeNeededSkills?.length || 0})
                                </h4>
                                {gapResult?.analysis?.upgradeNeededSkills?.length > 0 ? (
                                    <ul className="space-y-2">
                                        {gapResult.analysis.upgradeNeededSkills.map((s, idx) => (
                                            <li key={idx} className="flex justify-between items-center text-xs bg-amber-50/60 p-2 rounded border border-amber-100">
                                                <span className="font-semibold text-gray-800">{s.name}</span>
                                                <span className="text-amber-800 font-medium">Req: {s.requiredLevel}</span>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="text-xs text-gray-400">All present skills meet level.</p>
                                )}
                            </div>

                            <div className="bg-white border border-blue-100 rounded-lg p-5 shadow-sm">
                                <h4 className="font-semibold text-gray-900 text-sm mb-3 flex items-center text-rose-700">
                                    <AlertTriangle className="w-4 h-4 mr-2" />
                                    Missing Skills ({gapResult?.analysis?.missingSkills?.length || 0})
                                </h4>
                                {gapResult?.analysis?.missingSkills?.length > 0 ? (
                                    <ul className="space-y-2">
                                        {gapResult.analysis.missingSkills.map((s, idx) => (
                                            <li key={idx} className="flex justify-between items-center text-xs bg-rose-50/60 p-2 rounded border border-rose-100">
                                                <span className="font-semibold text-gray-800">{s.name}</span>
                                                <span className="text-rose-700 font-medium">Req: {s.level}</span>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="text-xs text-gray-400">No missing skills detected.</p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Tab 2: Learning Recommendations */}
            {activeTab === 'learning' && (
                <div className="space-y-4">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4 text-xs text-blue-800 flex items-center gap-2">
                        <Lightbulb className="w-4 h-4 shrink-0 text-blue-700" />
                        <span>Curated learning roadmap automatically generated from your live skill gaps against <strong>{roles.find(r => r._id === selectedRoleId)?.title}</strong>.</span>
                    </div>

                    {gapResult?.recommendations && gapResult.recommendations.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {gapResult.recommendations.map((rec, idx) => (
                                <div key={idx} className="bg-white border border-blue-100 rounded-lg p-5 shadow-sm hover:border-blue-300 transition-colors flex flex-col justify-between">
                                    <div>
                                        <div className="flex justify-between items-start mb-2">
                                            <span className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider ${
                                                rec.type === 'Course' 
                                                    ? 'bg-blue-50 text-blue-700 border border-blue-200' 
                                                    : 'bg-purple-50 text-purple-700 border border-purple-200'
                                            }`}>
                                                {rec.type}
                                            </span>
                                            <span className="text-xs text-gray-400">Recommended</span>
                                        </div>
                                        <h4 className="font-semibold text-gray-900 text-sm mb-1">{rec.title}</h4>
                                        <p className="text-xs text-gray-500 mb-4">{rec.reason}</p>
                                    </div>

                                    <button 
                                        onClick={() => window.open(`https://www.google.com/search?q=${encodeURIComponent(rec.title)}`, '_blank')}
                                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors"
                                    >
                                        Explore Resource <ChevronRight className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="bg-white border border-blue-100 rounded-lg p-10 text-center text-gray-500">
                            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                            <h4 className="font-semibold text-gray-800">You already meet 100% of the target requirements!</h4>
                            <p className="text-xs text-gray-400 mt-1">Select another industry role to discover additional skill horizons.</p>
                        </div>
                    )}
                </div>
            )}

            {/* Tab 3: Assessments */}
            {activeTab === 'assessments' && (
                <div className="space-y-6">
                    <div className="bg-white border border-blue-100 rounded-lg p-6 shadow-sm">
                        <div className="flex justify-between items-start mb-6">
                            <div>
                                <h3 className="font-semibold text-gray-900 text-lg">Interactive Technical Competency Evaluation</h3>
                                <p className="text-xs text-gray-500 mt-0.5">Solve verified assessment questions to benchmark your knowledge in core engineering skills.</p>
                            </div>
                            {quizResult && (
                                <div className="text-right">
                                    <span className="text-2xl font-bold text-blue-900">{quizResult.score}%</span>
                                    <p className="text-[10px] text-gray-500">{quizResult.correct} of {quizResult.total} correct</p>
                                </div>
                            )}
                        </div>

                        <div className="space-y-6">
                            {quizQuestions.map((q, idx) => (
                                <div key={q.id} className="p-4 bg-gray-50/70 border border-gray-100 rounded-lg">
                                    <div className="flex items-center gap-2 mb-2">
                                        <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded bg-blue-100 text-blue-800">
                                            {q.skill}
                                        </span>
                                        <h4 className="text-sm font-semibold text-gray-800">Question {idx + 1}: {q.question}</h4>
                                    </div>
                                    <div className="space-y-2 mt-3">
                                        {q.options.map((opt, oIdx) => {
                                            const isSelected = quizAnswers[q.id] === oIdx;
                                            const isSubmitted = Boolean(quizResult);
                                            const isCorrectOption = q.correct === oIdx;

                                            let btnClass = 'bg-white border-gray-200 text-gray-700 hover:border-blue-300';
                                            if (isSelected) btnClass = 'bg-blue-50 border-blue-500 text-blue-800 font-semibold';
                                            if (isSubmitted) {
                                                if (isCorrectOption) btnClass = 'bg-emerald-50 border-emerald-500 text-emerald-800 font-semibold';
                                                else if (isSelected && !isCorrectOption) btnClass = 'bg-rose-50 border-rose-500 text-rose-800';
                                            }

                                            return (
                                                <button
                                                    key={oIdx}
                                                    onClick={() => !quizResult && setQuizAnswers(prev => ({ ...prev, [q.id]: oIdx }))}
                                                    disabled={isSubmitted}
                                                    className={`w-full text-left p-3 text-xs rounded-md border transition-colors flex items-center justify-between ${btnClass}`}
                                                >
                                                    <span>{opt}</span>
                                                    {isSubmitted && isCorrectOption && <CheckCircle className="w-4 h-4 text-emerald-600" />}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="mt-6 flex justify-end gap-3 border-t border-gray-100 pt-4">
                            {quizResult ? (
                                <button
                                    onClick={() => {
                                        setQuizAnswers({});
                                        setQuizResult(null);
                                    }}
                                    className="px-4 py-2 bg-gray-100 text-gray-700 text-xs font-semibold rounded-md hover:bg-gray-200 transition-colors"
                                >
                                    Retake Test
                                </button>
                            ) : (
                                <button
                                    onClick={handleQuizSubmit}
                                    disabled={Object.keys(quizAnswers).length < quizQuestions.length}
                                    className="px-5 py-2 bg-blue-600 text-white text-xs font-semibold rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50"
                                >
                                    Submit Assessment
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SkillCenter;

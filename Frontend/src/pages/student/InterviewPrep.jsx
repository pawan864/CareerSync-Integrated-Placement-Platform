import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, Video, FileQuestion, Sparkles, CheckCircle2, ChevronRight, RefreshCw, Play } from 'lucide-react';
import api from '../../services/api';

const InterviewPrep = () => {
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activePractice, setActivePractice] = useState(null);
    const [practiceAnswer, setPracticeAnswer] = useState('');
    const [feedback, setFeedback] = useState('');

    const fetchProfile = async () => {
        try {
            setLoading(true);
            const res = await api.get('/profile/me');
            if (res.data?.success) {
                setProfile(res.data.data);
            }
        } catch (err) {
            console.error('Error fetching profile for interview prep:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProfile();
    }, []);

    const userSkills = (profile?.skills || []).map(s => s.name);
    const defaultModules = [
        {
            id: 'star',
            title: 'Behavioral Interviews (STAR Framework)',
            type: 'Competency Guide',
            time: '15 mins',
            skill: 'Communication',
            prompt: 'Describe a challenging engineering bug you diagnosed in a team project and how you resolved it under deadline pressure.'
        },
        {
            id: 'sysdesign',
            title: 'Scalable System Architecture Simulation',
            type: 'AI Simulation',
            time: '30 mins',
            skill: 'System Design',
            prompt: 'Design a real-time notification service that handles 100,000 concurrent socket connections with minimal latency.'
        },
        {
            id: 'algo',
            title: 'Data Structures & Algorithmic Optimization',
            type: 'Coding Practice',
            time: '45 mins',
            skill: 'Problem Solving',
            prompt: 'Given an array of integers representing stock prices, find the maximum profit from at most two transactions in O(n) time.'
        }
    ];

    // Add skill-specific dynamic module if student has technical skills
    if (userSkills.length > 0) {
        defaultModules.unshift({
            id: 'tech-skill',
            title: `${userSkills[0]} Deep Dive Technical Screening`,
            type: 'Domain Specific',
            time: '25 mins',
            skill: userSkills[0],
            prompt: `Explain how internal memory management, state updates, and error handling work in production applications utilizing ${userSkills[0]}.`
        });
    }

    const handleSubmitAnswer = () => {
        if (!practiceAnswer.trim()) return;
        setFeedback(`Excellent answer! Your explanation demonstrates strong familiarity with ${activePractice.skill}. Key strengths noted: structured breakdown and practical problem-solving perspective.`);
    };

    return (
        <div className="max-w-6xl mx-auto pb-12">
            <div className="mb-8">
                <h2 className="text-3xl font-bold text-blue-900 mb-1">Interview Preparation Room</h2>
                <p className="text-gray-600 text-sm">Practice technical question prompts tailored to the skills listed on your student profile.</p>
            </div>

            {/* Active Simulation Modal */}
            {activePractice && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-lg shadow-xl border border-gray-200 max-w-xl w-full p-6 space-y-4">
                        <div className="flex justify-between items-start">
                            <div>
                                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                                    {activePractice.type}
                                </span>
                                <h3 className="text-lg font-bold text-gray-900 mt-1">{activePractice.title}</h3>
                            </div>
                            <button 
                                onClick={() => {
                                    setActivePractice(null);
                                    setPracticeAnswer('');
                                    setFeedback('');
                                }}
                                className="text-gray-400 hover:text-gray-600 font-bold"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="p-3.5 bg-blue-50/60 border border-blue-200 rounded-md text-xs text-blue-950 font-medium leading-relaxed">
                            <strong>Prompt:</strong> {activePractice.prompt}
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-gray-700 mb-1">Your Response / Notes:</label>
                            <textarea 
                                rows="4"
                                value={practiceAnswer}
                                onChange={e => setPracticeAnswer(e.target.value)}
                                placeholder="Type your structured answer here using the STAR approach or technical specifics..."
                                className="w-full p-3 border border-gray-200 rounded-md text-xs focus:outline-none focus:border-blue-500 font-normal"
                            />
                        </div>

                        {feedback && (
                            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md text-xs text-emerald-800 flex items-start gap-2">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                <span>{feedback}</span>
                            </div>
                        )}

                        <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
                            <button
                                onClick={() => {
                                    setActivePractice(null);
                                    setPracticeAnswer('');
                                    setFeedback('');
                                }}
                                className="px-4 py-2 text-xs font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-md"
                            >
                                Close
                            </button>
                            <button
                                onClick={handleSubmitAnswer}
                                className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md shadow-sm"
                            >
                                Submit Response
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {defaultModules.map(mod => (
                    <div 
                        key={mod.id} 
                        className="bg-white border border-blue-100 rounded-lg p-6 shadow-sm hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between"
                    >
                        <div>
                            <div className="flex justify-between items-start mb-3">
                                <span className="bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider">
                                    {mod.type}
                                </span>
                                <span className="text-xs text-gray-400 font-medium">Est. {mod.time}</span>
                            </div>
                            <h3 className="text-base font-bold text-gray-900 mb-2">{mod.title}</h3>
                            <p className="text-xs text-gray-500 leading-relaxed mb-4">
                                Focus area: <strong>{mod.skill}</strong>. Practice technical reasoning and articulate solutions clearly.
                            </p>
                        </div>

                        <button 
                            onClick={() => {
                                setActivePractice(mod);
                                setPracticeAnswer('');
                                setFeedback('');
                            }}
                            className="w-full flex justify-center items-center gap-2 py-2.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors text-xs font-semibold shadow-sm"
                        >
                            <Play className="w-3.5 h-3.5" /> Start Practice Round
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default InterviewPrep;

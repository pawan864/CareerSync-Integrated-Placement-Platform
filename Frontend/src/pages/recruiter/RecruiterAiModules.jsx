import React, { useState, useCallback } from 'react';
import api from '../../services/api';
import usePolling from '../../hooks/usePolling';
import { RecruiterLiveBanner } from './RecruiterHiringOpsModules';
import { Sparkles, Brain, Cpu, TrendingUp, Award, Search, CheckCircle2, FileText } from 'lucide-react';

const useAiIntelligence = () => {
    const [selectedOppId, setSelectedOppId] = useState('');
    const [data, setData] = useState({
        opportunities: [], targetRoleTitle: '', requiredSkills: [], candidates: [], topRecommendations: [],
        cohortSkillGaps: [], predictive: {}, interviewAssistantQuestions: []
    });
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);

    const load = useCallback(async (silent = false, signal) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/recruiter/ops/ai-intelligence', {
                params: selectedOppId ? { opportunityId: selectedOppId } : {},
                signal
            });
            if (res.data?.success) {
                setData(res.data);
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch (err) {
            if (err?.name !== 'CanceledError' && err?.name !== 'AbortError' && err?.code !== 'ERR_CANCELED') {
                // Keep previous AI matrix on transient failure
            }
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [selectedOppId]);

    usePolling((signal) => load(lastSync !== null, signal), 5000, live, [selectedOppId]);

    return { ...data, selectedOppId, setSelectedOppId, loading, refreshing, live, setLive, lastSync, load };
};

const RoleSelector = ({ opportunities, selectedOppId, setSelectedOppId }) => (
    <select value={selectedOppId} onChange={(e) => setSelectedOppId(e.target.value)} className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold">
        <option value="">Auto-Match Top Opening</option>
        {(opportunities || []).map((o) => <option key={o._id} value={o._id}>{o.title}</option>)}
    </select>
);

/* 1. AI TALENT MATCHING */
export const AiTalentMatchingModule = () => {
    const ai = useAiIntelligence();
    return (
        <div className="space-y-5">
            <RecruiterLiveBanner
                title="AI Talent Matching"
                subtitle={`Semantic skill + academic fit scoring against '${ai.targetRoleTitle || 'Active Role'}' (${(ai.requiredSkills || []).join(', ')})`}
                live={ai.live} setLive={ai.setLive} lastSync={ai.lastSync} onRefresh={() => ai.load(true)} refreshing={ai.refreshing}
                extra={<RoleSelector opportunities={ai.opportunities} selectedOppId={ai.selectedOppId} setSelectedOppId={ai.setSelectedOppId} />}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {ai.loading ? <p className="text-xs text-gray-500">Computing AI talent match vectors...</p> : (ai.candidates || []).map((c) => (
                    <div key={c._id} className="bg-white border border-gray-200 rounded-2xl p-4 space-y-2.5 text-xs">
                        <div className="flex justify-between items-center">
                            <div>
                                <div className="font-bold text-sm text-gray-900">{c.name}</div>
                                <div className="text-[11px] text-gray-500">{c.branch} • {c.cgpa || '—'} CGPA • {c.college || 'Partner Campus'}</div>
                            </div>
                            <span className={`px-3 py-1 rounded-full font-bold ${c.aiMatchScore >= 80 ? 'bg-emerald-50 text-emerald-700' : 'bg-indigo-50 text-indigo-700'}`}>
                                {c.aiMatchScore}% Fit
                            </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                            {(c.matchedSkills || []).map((s) => <span key={s} className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">✓ {s}</span>)}
                            {(c.missingSkills || []).map((s) => <span key={s} className="px-2 py-0.5 rounded bg-rose-50 text-rose-700">Missing: {s}</span>)}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

/* 2. AI RESUME INTELLIGENCE */
export const AiResumeIntelligenceModule = () => {
    const ai = useAiIntelligence();
    const [search, setSearch] = useState('');
    const q = search.trim().toLowerCase();
    const list = (ai.candidates || []).filter((c) => !q || String(c.name || '').toLowerCase().includes(q) || (c.skills || []).some((s) => String(s || '').toLowerCase().includes(q)));

    return (
        <div className="space-y-5">
            <RecruiterLiveBanner title="AI Resume Intelligence" subtitle="Automated resume extraction of verified technical skills, academic metrics, engineering projects & certifications." live={ai.live} setLive={ai.setLive} lastSync={ai.lastSync} onRefresh={() => ai.load(true)} refreshing={ai.refreshing} />
            <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter extracted resumes by candidate or skill..." className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-xs" />
            </div>
            <div className="space-y-3">
                {list.map((c) => {
                    const projects = Array.isArray(c.projects) ? c.projects : [];
                    const certs = Array.isArray(c.certifications) ? c.certifications : [];
                    const skills = Array.isArray(c.skills) ? c.skills : [];
                    return (
                    <div key={c._id} className="bg-white border border-gray-200 rounded-2xl p-4 space-y-2 text-xs">
                        <div className="flex justify-between items-center flex-wrap gap-2">
                            <div>
                                <span className="font-bold text-sm text-gray-900">{c.name}</span>
                                <span className="ml-2 text-gray-500">{c.email} • {c.cgpa || '—'} CGPA</span>
                            </div>
                            <span className="px-2.5 py-0.5 rounded bg-purple-50 text-purple-700 font-bold">{projects.length} Projects • {certs.length} Certs</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                            {skills.length === 0 ? <span className="text-gray-400">No parsed skills</span> : skills.map((s, i) => <span key={i} className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-semibold">{s}</span>)}
                        </div>
                        {projects.length > 0 && (
                            <div className="text-[11px] text-gray-600 bg-gray-50 p-2 rounded-xl">
                                <strong>Top Project:</strong> {projects[0].title} {projects[0].description ? `— ${projects[0].description}` : ''}
                            </div>
                        )}
                    </div>
                    );
                })}
            </div>
        </div>
    );
};

/* 3. AI INTERVIEW ASSISTANT */
export const AiInterviewAssistantModule = () => {
    const ai = useAiIntelligence();
    const [checked, setChecked] = useState({});
    return (
        <div className="space-y-5">
            <RecruiterLiveBanner
                title="AI Interview Assistant"
                subtitle={`Role-tailored technical interview questions & evaluation rubrics generated for '${ai.targetRoleTitle}'`}
                live={ai.live} setLive={ai.setLive} lastSync={ai.lastSync} onRefresh={() => ai.load(true)} refreshing={ai.refreshing}
                extra={<RoleSelector opportunities={ai.opportunities} selectedOppId={ai.selectedOppId} setSelectedOppId={ai.setSelectedOppId} />}
            />
            <div className="space-y-3">
                {ai.interviewAssistantQuestions.map((q) => (
                    <div key={q.id} className="bg-white border border-gray-200 rounded-2xl p-5 space-y-2 text-xs">
                        <div className="flex justify-between items-center">
                            <div className="flex items-center gap-2">
                                <span className="px-2.5 py-0.5 rounded bg-purple-50 text-purple-700 font-bold">{q.skill}</span>
                                <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-bold">{q.difficulty}</span>
                            </div>
                            <button type="button" onClick={() => setChecked((p) => ({ ...p, [q.id]: !p[q.id] }))} className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${checked[q.id] ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-700'}`}>
                                {checked[q.id] ? '✓ Asked in Panel' : 'Mark Asked'}
                            </button>
                        </div>
                        <div className="font-bold text-sm text-gray-900">{q.question}</div>
                        <div className="text-gray-600 bg-gray-50 p-2.5 rounded-xl"><strong>Evaluation Rubric:</strong> {q.rubric}</div>
                    </div>
                ))}
            </div>
        </div>
    );
};

/* 4. SKILL GAP INTELLIGENCE */
export const SkillGapIntelligenceModule = () => {
    const ai = useAiIntelligence();
    return (
        <div className="space-y-5">
            <RecruiterLiveBanner
                title="Skill Gap Intelligence"
                subtitle="Analyze cohort-wide skill readiness and missing competencies against your hiring specifications."
                live={ai.live} setLive={ai.setLive} lastSync={ai.lastSync} onRefresh={() => ai.load(true)} refreshing={ai.refreshing}
                extra={<RoleSelector opportunities={ai.opportunities} selectedOppId={ai.selectedOppId} setSelectedOppId={ai.setSelectedOppId} />}
            />
            <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-4">
                <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2.5">Campus Talent Skill Coverage vs Gaps</h3>
                <div className="space-y-3 text-xs">
                    {ai.cohortSkillGaps.length === 0 ? (
                        <p className="text-gray-500">100% skill coverage across visible candidates.</p>
                    ) : ai.cohortSkillGaps.map((g) => (
                        <div key={g.skill} className="space-y-1">
                            <div className="flex justify-between font-semibold">
                                <span className="text-gray-900">{g.skill}</span>
                                <span className="text-gray-600">{g.coveragePercent}% coverage ({g.missingBy} candidates missing)</span>
                            </div>
                            <div className="h-2.5 rounded-full bg-gray-100 overflow-hidden">
                                <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${g.coveragePercent}%` }} />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

/* 5. PREDICTIVE HIRING ANALYTICS */
export const PredictiveAnalyticsModule = () => {
    const ai = useAiIntelligence();
    const p = ai.predictive || {};
    return (
        <div className="space-y-5">
            <RecruiterLiveBanner title="Predictive Hiring Analytics" subtitle="Live recruitment funnel forecasting, offer conversion velocity, and projected batch hires." live={ai.live} setLive={ai.setLive} lastSync={ai.lastSync} onRefresh={() => ai.load(true)} refreshing={ai.refreshing} />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-white border border-gray-200 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Projected Total Hires</div><div className="text-2xl font-bold text-emerald-600 mt-1">{p.projectedHires || 0}</div></div>
                <div className="bg-white border border-gray-200 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Shortlist → Offer Rate</div><div className="text-2xl font-bold text-indigo-600 mt-1">{p.shortlistToOfferRate || 0}%</div></div>
                <div className="bg-white border border-gray-200 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Cohort Avg AI Fit</div><div className="text-2xl font-bold text-amber-600 mt-1">{p.avgAiFit || 0}%</div></div>
                <div className="bg-white border border-gray-200 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Confirmed Offers</div><div className="text-2xl font-bold text-gray-900 mt-1">{p.selectedCount || 0}</div></div>
            </div>
        </div>
    );
};

/* 6. TALENT RECOMMENDATION ENGINE */
export const TalentRecommendationModule = () => {
    const ai = useAiIntelligence();
    return (
        <div className="space-y-5">
            <RecruiterLiveBanner
                title="Talent Recommendation Engine"
                subtitle="AI-ranked top candidate recommendations ready for priority fast-track interviews."
                live={ai.live} setLive={ai.setLive} lastSync={ai.lastSync} onRefresh={() => ai.load(true)} refreshing={ai.refreshing}
                extra={<RoleSelector opportunities={ai.opportunities} selectedOppId={ai.selectedOppId} setSelectedOppId={ai.setSelectedOppId} />}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {ai.topRecommendations.map((c, idx) => (
                    <div key={c._id} className="bg-white border border-indigo-100 rounded-2xl p-4 space-y-2 text-xs shadow-xs">
                        <div className="flex justify-between items-center">
                            <div className="flex items-center gap-2">
                                <span className="w-6 h-6 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center">#{idx + 1}</span>
                                <div>
                                    <div className="font-bold text-sm text-gray-900">{c.name}</div>
                                    <div className="text-[11px] text-gray-500">{c.branch} • {c.cgpa || '—'} CGPA</div>
                                </div>
                            </div>
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold">{c.recommendationTier} ({c.aiMatchScore}%)</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                            {(c.skills || []).slice(0, 6).map((s, i) => <span key={i} className="px-2 py-0.5 rounded bg-gray-100 text-gray-700 font-semibold">{s}</span>)}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

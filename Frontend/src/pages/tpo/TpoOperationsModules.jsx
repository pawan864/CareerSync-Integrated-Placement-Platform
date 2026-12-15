import React, { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import {
    CheckCircle2, AlertTriangle, RefreshCw, Search, Plus, Trash2, Radio,
    Download, BarChart3, Star, MessageSquare, Briefcase, Calendar, Clock, CheckSquare
} from 'lucide-react';

const TpoLiveBanner = ({ title, subtitle, live, setLive, lastSync, onRefresh, refreshing, extra }) => (
    <div className="bg-white border border-gray-200/80 rounded-2xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
            <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-lg font-bold text-gray-900">{title}</h2>
                <button
                    type="button"
                    onClick={() => setLive((v) => !v)}
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border inline-flex items-center gap-1.5 cursor-pointer ${
                        live ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-gray-100 text-gray-600 border-gray-200'
                    }`}
                >
                    <Radio className={`w-3 h-3 ${live ? 'animate-pulse text-emerald-600' : 'text-gray-400'}`} />
                    <span>{live ? 'LIVE 5s' : 'PAUSED'}</span>
                </button>
                {lastSync && (
                    <span className="text-[11px] text-gray-500 font-mono">
                        Synced {new Date(lastSync).toLocaleTimeString()}
                    </span>
                )}
            </div>
            <p className="text-xs text-gray-500 mt-1">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
            {extra}
            <button
                type="button"
                onClick={onRefresh}
                disabled={refreshing}
                className="px-3.5 py-2 rounded-xl bg-gray-50 hover:bg-gray-100 border border-gray-200 text-xs font-semibold text-gray-700 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-blue-700' : ''}`} />
                <span>Refresh</span>
            </button>
        </div>
    </div>
);

const TpoFeedback = ({ feedback }) => {
    if (!feedback) return null;
    return (
        <div className={`px-4 py-2.5 rounded-xl text-xs font-semibold border flex items-center gap-2 ${
            feedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-rose-50 text-rose-700 border-rose-200'
        }`}>
            {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
            <span>{feedback.text}</span>
        </div>
    );
};

/* =========================================================
   5. PLACEMENT STATISTICS & REPORTS
   ========================================================= */
export const TpoPlacementStatsModule = () => {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);

    const loadStats = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/tpo/ops/placement-stats');
            if (res.data?.success) {
                setStats(res.data.data);
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch (err) {
            console.error('Failed to load placement stats:', err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { loadStats(); }, [loadStats]);
    useEffect(() => {
        if (!live) return;
        const id = setInterval(() => loadStats(true), 5000);
        return () => clearInterval(id);
    }, [live, loadStats]);

    const exportCsv = () => {
        if (!stats?.branchBreakdown) return;
        const headers = ['Branch', 'Total Students', 'Eligible', 'Placed Students', 'Total Offers', 'Placement %', 'Avg LPA', 'Highest LPA'];
        const rows = stats.branchBreakdown.map((b) => [
            `"${b.branch}"`, b.totalStudents, b.eligibleStudents, b.placedCount, b.offers, b.placementRate, b.avgLpa, b.highestLpa
        ].join(','));
        const csv = [headers.join(','), ...rows].join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Placement_Statistics_${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const kpis = stats?.kpis || {};
    const funnel = stats?.funnel || {};
    const maxFunnel = Math.max(1, funnel.Applied || 0, funnel.Shortlisted || 0, funnel.Interview || 0, funnel.Selected || 0);

    return (
        <div className="space-y-5">
            <TpoLiveBanner
                title="Placement Statistics & Reports"
                subtitle="Live branch-wise placement metrics, CTC salary benchmarks (Highest / Avg / Median LPA), funnel stages, and CSV reporting."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadStats(true)}
                refreshing={refreshing}
                extra={
                    <button
                        type="button"
                        onClick={exportCsv}
                        disabled={!stats}
                        className="px-3.5 py-2 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                        <Download className="w-3.5 h-3.5" />
                        <span>Export CSV Report</span>
                    </button>
                }
            />

            {loading || !stats ? (
                <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center text-xs text-gray-500">
                    Calculating live placement statistics...
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                        <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Placement Rate</div><div className="text-2xl font-bold text-emerald-600 mt-1">{kpis.placementRate}%</div></div>
                        <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Placed / Eligible</div><div className="text-2xl font-bold text-gray-900 mt-1">{kpis.placedStudents} / {kpis.eligibleStudents}</div></div>
                        <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Highest Package</div><div className="text-2xl font-bold text-blue-800 mt-1">{kpis.highestLpa} LPA</div></div>
                        <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Average Package</div><div className="text-2xl font-bold text-amber-600 mt-1">{kpis.avgLpa} LPA</div></div>
                        <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Total Offers</div><div className="text-2xl font-bold text-purple-700 mt-1">{kpis.totalOffers}</div></div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                        {/* Funnel Bar Visualization */}
                        <div className="bg-white border border-gray-200/80 rounded-2xl p-5 space-y-4">
                            <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2.5">Live Recruitment Funnel</h3>
                            {[
                                { label: 'Applied', count: funnel.Applied || 0, color: 'bg-blue-600' },
                                { label: 'Shortlisted', count: funnel.Shortlisted || 0, color: 'bg-indigo-600' },
                                { label: 'Interview Stage', count: funnel.Interview || 0, color: 'bg-amber-500' },
                                { label: 'Selected / Placed', count: funnel.Selected || 0, color: 'bg-emerald-600' },
                                { label: 'Not Selected', count: funnel.NotSelected || 0, color: 'bg-rose-500' }
                            ].map((st) => (
                                <div key={st.label} className="space-y-1 text-xs">
                                    <div className="flex justify-between font-semibold text-gray-700">
                                        <span>{st.label}</span>
                                        <span>{st.count}</span>
                                    </div>
                                    <div className="h-2.5 rounded-full bg-gray-100 overflow-hidden">
                                        <div className={`h-full rounded-full ${st.color}`} style={{ width: `${Math.min(100, Math.round((st.count / maxFunnel) * 100))}%` }} />
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Top Hiring Companies */}
                        <div className="bg-white border border-gray-200/80 rounded-2xl p-5 space-y-3">
                            <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2.5">Top Recruiting Companies</h3>
                            {stats.recruiterBreakdown?.length === 0 ? (
                                <p className="text-xs text-gray-400 py-8 text-center">No confirmed recruiter offers yet.</p>
                            ) : (
                                <div className="space-y-2 max-h-60 overflow-y-auto slim-scrollbar">
                                    {stats.recruiterBreakdown.map((rec, i) => (
                                        <div key={i} className="p-3 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-between text-xs">
                                            <div>
                                                <div className="font-bold text-gray-900">{rec.companyName}</div>
                                                <div className="text-[11px] text-gray-500">Avg CTC: {rec.avgLpa || '—'} LPA</div>
                                            </div>
                                            <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                                                {rec.offers} Offers
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Branch-Wise Table */}
                    <div className="bg-white border border-gray-200/80 rounded-2xl shadow-xs overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-gray-50 border-b border-gray-200 text-gray-600 font-bold uppercase text-[10px]">
                                <tr>
                                    <th className="p-3.5">Department / Branch</th>
                                    <th className="p-3.5">Registered</th>
                                    <th className="p-3.5">Eligible</th>
                                    <th className="p-3.5">Placed</th>
                                    <th className="p-3.5">Offers</th>
                                    <th className="p-3.5">Placement %</th>
                                    <th className="p-3.5">Avg / Highest LPA</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {(stats.branchBreakdown || []).map((b) => (
                                    <tr key={b.branch} className="hover:bg-blue-50/30">
                                        <td className="p-3.5 font-bold text-gray-900">{b.branch}</td>
                                        <td className="p-3.5">{b.totalStudents}</td>
                                        <td className="p-3.5">{b.eligibleStudents}</td>
                                        <td className="p-3.5 font-bold text-emerald-700">{b.placedCount}</td>
                                        <td className="p-3.5">{b.offers}</td>
                                        <td className="p-3.5 font-bold text-blue-800">{b.placementRate}%</td>
                                        <td className="p-3.5 font-mono">{b.avgLpa} / {b.highestLpa} LPA</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}
        </div>
    );
};

/* =========================================================
   6. STUDENT FEEDBACK & SURVEY
   ========================================================= */
export const TpoFeedbackSurveyModule = () => {
    const [surveys, setSurveys] = useState([]);
    const [students, setStudents] = useState([]);
    const [summary, setSummary] = useState({ totalSurveys: 0, activeSurveys: 0, totalResponses: 0, avgRating: 0 });
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [feedback, setFeedback] = useState(null);
    const [form, setForm] = useState({ title: '', category: 'Placement Drive', targetAudience: 'All Students', description: '', questions: '' });
    const [respDraft, setRespDraft] = useState({});

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback(null), 4000);
    };

    const loadSurveys = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/tpo/ops/surveys');
            if (res.data?.success) {
                setSurveys(res.data.data || []);
                setStudents(res.data.students || []);
                setSummary(res.data.summary || {});
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch (err) {
            if (!silent) showFeedback('error', err.response?.data?.error || 'Failed to load surveys.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { loadSurveys(); }, [loadSurveys]);
    useEffect(() => {
        if (!live) return;
        const id = setInterval(() => loadSurveys(true), 5000);
        return () => clearInterval(id);
    }, [live, loadSurveys]);

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/tpo/ops/surveys', form);
            if (res.data?.success) {
                setForm({ title: '', category: 'Placement Drive', targetAudience: 'All Students', description: '', questions: '' });
                showFeedback('success', res.data.message);
                loadSurveys(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to create survey.');
        }
    };

    const handleSubmitResponse = async (survey) => {
        const draft = respDraft[survey._id] || {};
        if (!draft.feedback?.trim()) return;
        try {
            const res = await api.post(`/tpo/ops/surveys/${survey._id}/responses`, {
                studentName: draft.studentName || students[0]?.name || 'Student Representative',
                rating: draft.rating || 5,
                feedback: draft.feedback
            });
            if (res.data?.success) {
                setRespDraft((p) => ({ ...p, [survey._id]: { studentName: '', rating: 5, feedback: '' } }));
                showFeedback('success', res.data.message);
                loadSurveys(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to add response.');
        }
    };

    const handleToggle = async (survey) => {
        try {
            await api.patch(`/tpo/ops/surveys/${survey._id}/status`);
            loadSurveys(true);
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to toggle status.');
        }
    };

    const handleDelete = async (survey) => {
        try {
            await api.delete(`/tpo/ops/surveys/${survey._id}`);
            showFeedback('success', 'Survey deleted.');
            loadSurveys(true);
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Delete failed.');
        }
    };

    return (
        <div className="space-y-5">
            <TpoLiveBanner
                title="Student Feedback & Survey"
                subtitle="Launch campus drive, bootcamp & portal surveys, collect live student ratings, and analyze feedback sentiment."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadSurveys(true)}
                refreshing={refreshing}
            />

            <TpoFeedback feedback={feedback} />

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Total Surveys</div><div className="text-2xl font-bold text-gray-900 mt-1">{summary.totalSurveys || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Active Forms</div><div className="text-2xl font-bold text-emerald-600 mt-1">{summary.activeSurveys || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Total Responses</div><div className="text-2xl font-bold text-blue-700 mt-1">{summary.totalResponses || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Average Rating</div><div className="text-2xl font-bold text-amber-600 mt-1">{summary.avgRating || 0} / 5</div></div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <form onSubmit={handleCreate} className="bg-white border border-gray-200/80 rounded-2xl p-5 space-y-3 h-fit text-xs">
                    <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2.5">Create Feedback Survey</h3>
                    <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Survey Title * (e.g. TCS Drive Feedback)" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl">
                        <option value="Placement Drive">Placement Drive</option>
                        <option value="Pre-Placement Training">Pre-Placement Training</option>
                        <option value="Mock Interview">Mock Interview</option>
                        <option value="Portal Experience">Portal Experience</option>
                        <option value="General">General</option>
                    </select>
                    <input value={form.targetAudience} onChange={(e) => setForm({ ...form, targetAudience: e.target.value })} placeholder="Audience (e.g. Final Year B.Tech)" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Purpose / instructions" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <textarea rows={2} value={form.questions} onChange={(e) => setForm({ ...form, questions: e.target.value })} placeholder="Questions (one per line)" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold cursor-pointer">
                        Publish Survey
                    </button>
                </form>

                <div className="lg:col-span-2 space-y-3">
                    {loading ? (
                        <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">Loading feedback surveys...</div>
                    ) : surveys.length === 0 ? (
                        <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">No surveys created yet.</div>
                    ) : surveys.map((s) => {
                        const draft = respDraft[s._id] || { studentName: '', rating: 5, feedback: '' };
                        return (
                            <div key={s._id} className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-xs space-y-3">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                    <div>
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="font-bold text-sm text-gray-900">{s.title}</span>
                                            <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 text-[10px] font-bold">{s.category}</span>
                                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                s.status === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'
                                            }`}>{s.status}</span>
                                        </div>
                                        <p className="text-[11px] text-gray-500 mt-0.5">{s.targetAudience} • {s.responses?.length || 0} responses</p>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0 text-xs">
                                        <button type="button" onClick={() => handleToggle(s)} className="px-3 py-1 rounded-lg border border-gray-200 bg-gray-50 font-semibold cursor-pointer">
                                            {s.status === 'Active' ? 'Close' : 'Reopen'}
                                        </button>
                                        <button type="button" onClick={() => handleDelete(s)} className="p-1.5 text-gray-400 hover:text-rose-600 cursor-pointer">
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>

                                {(s.responses || []).length > 0 && (
                                    <div className="bg-gray-50 rounded-xl p-3 space-y-1.5 max-h-32 overflow-y-auto text-xs">
                                        {[...s.responses].reverse().map((r, idx) => (
                                            <div key={idx} className="flex justify-between gap-2 border-b border-gray-200/60 pb-1 last:border-0">
                                                <div>
                                                    <strong className="text-gray-900">{r.studentName}</strong>
                                                    <span className="text-amber-600 font-bold ml-2">★ {r.rating}/5</span>
                                                    <p className="text-gray-600 text-[11px]">{r.feedback}</p>
                                                </div>
                                                <span className="text-[10px] text-gray-400 shrink-0">{new Date(r.submittedAt).toLocaleDateString()}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <div className="flex flex-wrap gap-2 text-xs">
                                    <input
                                        type="text"
                                        placeholder="Student name"
                                        value={draft.studentName}
                                        onChange={(e) => setRespDraft((p) => ({ ...p, [s._id]: { ...draft, studentName: e.target.value } }))}
                                        className="w-36 px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-xl"
                                    />
                                    <select
                                        value={draft.rating}
                                        onChange={(e) => setRespDraft((p) => ({ ...p, [s._id]: { ...draft, rating: Number(e.target.value) } }))}
                                        className="px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-xl"
                                    >
                                        {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}
                                    </select>
                                    <input
                                        type="text"
                                        placeholder="Log student feedback remark..."
                                        value={draft.feedback}
                                        onChange={(e) => setRespDraft((p) => ({ ...p, [s._id]: { ...draft, feedback: e.target.value } }))}
                                        className="flex-1 min-w-[160px] px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl"
                                    />
                                    <button type="button" onClick={() => handleSubmitResponse(s)} className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer">
                                        Log Feedback
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

/* =========================================================
   7. INTERNSHIP-TO-PLACEMENT CONVERSION
   ========================================================= */
export const TpoPpoConversionModule = () => {
    const [interns, setInterns] = useState([]);
    const [summary, setSummary] = useState({ totalInterns: 0, ppoOffered: 0, ppoAccepted: 0, conversionRate: 0 });
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [feedback, setFeedback] = useState(null);
    const [draftMap, setDraftMap] = useState({});

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback(null), 4000);
    };

    const loadPpo = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/tpo/ops/ppo-conversions');
            if (res.data?.success) {
                setInterns(res.data.data || []);
                setSummary(res.data.summary || {});
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch (err) {
            if (!silent) showFeedback('error', err.response?.data?.error || 'Failed to load internship conversions.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { loadPpo(); }, [loadPpo]);
    useEffect(() => {
        if (!live) return;
        const id = setInterval(() => loadPpo(true), 5000);
        return () => clearInterval(id);
    }, [live, loadPpo]);

    const handleSaveConversion = async (row, overrideStatus) => {
        const draft = draftMap[row._id] || {};
        try {
            const res = await api.patch(`/tpo/ops/ppo-conversions/${row._id}`, {
                ppoStatus: overrideStatus || draft.ppoStatus || row.ppoStatus,
                ppoPackage: draft.ppoPackage !== undefined ? draft.ppoPackage : row.ppoPackage,
                ppoRemarks: draft.ppoRemarks !== undefined ? draft.ppoRemarks : row.ppoRemarks
            });
            if (res.data?.success) {
                showFeedback('success', res.data.message);
                loadPpo(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Update failed.');
        }
    };

    const filtered = interns.filter((i) => {
        if (!search.trim()) return true;
        const q = search.trim().toLowerCase();
        return (
            String(i.studentName || '').toLowerCase().includes(q) ||
            String(i.companyName || '').toLowerCase().includes(q) ||
            String(i.roleTitle || '').toLowerCase().includes(q)
        );
    });

    return (
        <div className="space-y-5">
            <TpoLiveBanner
                title="Internship-to-Placement Conversion (PPO Tracker)"
                subtitle="Track active student internships, record Pre-Placement Offers (PPOs), offered CTC packages, and full-time conversion rates."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadPpo(true)}
                refreshing={refreshing}
            />

            <TpoFeedback feedback={feedback} />

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Tracked Interns</div><div className="text-2xl font-bold text-gray-900 mt-1">{summary.totalInterns || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">PPO Offered</div><div className="text-2xl font-bold text-amber-600 mt-1">{summary.ppoOffered || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">PPO Converted (Placed)</div><div className="text-2xl font-bold text-emerald-600 mt-1">{summary.ppoAccepted || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Conversion Rate</div><div className="text-2xl font-bold text-blue-700 mt-1">{summary.conversionRate || 0}%</div></div>
            </div>

            <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search intern name, company, or role..."
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-xs"
                />
            </div>

            <div className="space-y-3">
                {loading ? (
                    <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">Loading internship conversion records...</div>
                ) : filtered.length === 0 ? (
                    <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">No internship applications found yet.</div>
                ) : filtered.map((row) => {
                    const draft = draftMap[row._id] || {};
                    const currentStage = draft.ppoStatus || row.ppoStatus;
                    return (
                        <div key={row._id} className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
                            <div className="space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-bold text-sm text-gray-900">{row.studentName}</span>
                                    <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 font-bold">{row.companyName}</span>
                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                        row.ppoStatus === 'PPO Accepted / Placed'
                                            ? 'bg-emerald-50 text-emerald-700'
                                            : row.ppoStatus === 'PPO Offered'
                                            ? 'bg-amber-50 text-amber-700'
                                            : 'bg-gray-100 text-gray-700'
                                    }`}>{row.ppoStatus}</span>
                                </div>
                                <p className="text-gray-600">{row.roleTitle} • {row.branch} {row.stipend ? `• Stipend: ${row.stipend}` : ''}</p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <select
                                    value={currentStage}
                                    onChange={(e) => setDraftMap((p) => ({ ...p, [row._id]: { ...draft, ppoStatus: e.target.value } }))}
                                    className="px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold"
                                >
                                    <option value="Internship Active">Internship Active</option>
                                    <option value="PPO Offered">PPO Offered</option>
                                    <option value="PPO Accepted / Placed">PPO Accepted / Placed</option>
                                    <option value="Declined">Declined</option>
                                </select>
                                <input
                                    type="text"
                                    placeholder="PPO CTC (e.g. 10 LPA)"
                                    value={draft.ppoPackage !== undefined ? draft.ppoPackage : row.ppoPackage}
                                    onChange={(e) => setDraftMap((p) => ({ ...p, [row._id]: { ...draft, ppoPackage: e.target.value } }))}
                                    className="w-36 px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-xl"
                                />
                                <button type="button" onClick={() => handleSaveConversion(row)} className="px-3.5 py-1.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold cursor-pointer">
                                    Save PPO Status
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

/* =========================================================
   8. TPO TASK & EVENT CALENDAR
   ========================================================= */
export const TpoTaskCalendarModule = () => {
    const [tasks, setTasks] = useState([]);
    const [campusSchedules, setCampusSchedules] = useState([]);
    const [summary, setSummary] = useState({ totalTasks: 0, pendingTasks: 0, completedTasks: 0, upcomingSchedules: 0 });
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [feedback, setFeedback] = useState(null);
    const [form, setForm] = useState({
        title: '', itemType: 'Task', eventDate: new Date().toISOString().slice(0, 10), eventTime: '10:00 AM', venue: '', priority: 'Medium', description: ''
    });

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback(null), 4000);
    };

    const loadCalendar = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/tpo/ops/calendar');
            if (res.data?.success) {
                setTasks(res.data.tasks || []);
                setCampusSchedules(res.data.campusSchedules || []);
                setSummary(res.data.summary || {});
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch (err) {
            if (!silent) showFeedback('error', err.response?.data?.error || 'Failed to load calendar.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { loadCalendar(); }, [loadCalendar]);
    useEffect(() => {
        if (!live) return;
        const id = setInterval(() => loadCalendar(true), 5000);
        return () => clearInterval(id);
    }, [live, loadCalendar]);

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/tpo/ops/calendar', form);
            if (res.data?.success) {
                setForm({ title: '', itemType: 'Task', eventDate: new Date().toISOString().slice(0, 10), eventTime: '10:00 AM', venue: '', priority: 'Medium', description: '' });
                showFeedback('success', res.data.message);
                loadCalendar(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to add calendar item.');
        }
    };

    const handleStatusChange = async (t, nextStatus) => {
        try {
            await api.put(`/tpo/ops/calendar/${t._id}`, { status: nextStatus });
            showFeedback('success', `'${t.title}' marked ${nextStatus}.`);
            loadCalendar(true);
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Status update failed.');
        }
    };

    const handleDelete = async (t) => {
        try {
            await api.delete(`/tpo/ops/calendar/${t._id}`);
            showFeedback('success', 'Calendar item deleted.');
            loadCalendar(true);
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Delete failed.');
        }
    };

    return (
        <div className="space-y-5">
            <TpoLiveBanner
                title="TPO Task & Event Calendar"
                subtitle="Coordinate placement cell action items, pre-placement talks, deadlines, and live scheduled campus drives."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadCalendar(true)}
                refreshing={refreshing}
            />

            <TpoFeedback feedback={feedback} />

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Total TPO Tasks</div><div className="text-2xl font-bold text-gray-900 mt-1">{summary.totalTasks || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Pending / Active</div><div className="text-2xl font-bold text-amber-600 mt-1">{summary.pendingTasks || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Completed</div><div className="text-2xl font-bold text-emerald-600 mt-1">{summary.completedTasks || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Synced Campus Events</div><div className="text-2xl font-bold text-blue-700 mt-1">{summary.upcomingSchedules || 0}</div></div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <form onSubmit={handleCreate} className="bg-white border border-gray-200/80 rounded-2xl p-5 space-y-3 h-fit text-xs">
                    <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2.5">Add Task / Event</h3>
                    <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Task or Event Title *" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <div className="grid grid-cols-2 gap-2">
                        <select value={form.itemType} onChange={(e) => setForm({ ...form, itemType: e.target.value })} className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl">
                            <option value="Task">Task</option>
                            <option value="Drive">Drive</option>
                            <option value="Pre-Placement Talk">Pre-Placement Talk</option>
                            <option value="Assessment">Assessment</option>
                            <option value="Meeting">Meeting</option>
                            <option value="Deadline">Deadline</option>
                        </select>
                        <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl">
                            <option value="Low">Low Priority</option>
                            <option value="Medium">Medium Priority</option>
                            <option value="High">High Priority</option>
                        </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <input required type="date" value={form.eventDate} onChange={(e) => setForm({ ...form, eventDate: e.target.value })} className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                        <input value={form.eventTime} onChange={(e) => setForm({ ...form, eventTime: e.target.value })} placeholder="Time (10:00 AM)" className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    </div>
                    <input value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} placeholder="Venue / Seminar Hall / Link" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Agenda / notes" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold cursor-pointer">
                        Add to Calendar
                    </button>
                </form>

                <div className="lg:col-span-2 space-y-4">
                    <div className="bg-white border border-gray-200/80 rounded-2xl p-5 space-y-3">
                        <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2.5">TPO Tasks & Scheduled Events ({tasks.length})</h3>
                        {loading ? (
                            <p className="text-xs text-gray-500 py-6 text-center">Loading calendar items...</p>
                        ) : tasks.length === 0 ? (
                            <p className="text-xs text-gray-500 py-6 text-center">No TPO tasks added yet.</p>
                        ) : tasks.map((t) => (
                            <div key={t._id} className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                                <div>
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="font-bold text-gray-900">{t.title}</span>
                                        <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 text-[10px] font-bold">{t.itemType}</span>
                                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                            t.priority === 'High' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
                                        }`}>{t.priority}</span>
                                    </div>
                                    <div className="text-[11px] text-gray-500 mt-0.5">
                                        {t.eventDate} • {t.eventTime} {t.venue ? `• ${t.venue}` : ''}
                                    </div>
                                    {t.description && <p className="text-[11px] text-gray-600 mt-0.5">{t.description}</p>}
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                    <select
                                        value={t.status}
                                        onChange={(e) => handleStatusChange(t, e.target.value)}
                                        className="px-2.5 py-1 bg-white border border-gray-200 rounded-lg font-semibold cursor-pointer"
                                    >
                                        <option value="Pending">Pending</option>
                                        <option value="In Progress">In Progress</option>
                                        <option value="Completed">Completed</option>
                                        <option value="Cancelled">Cancelled</option>
                                    </select>
                                    <button type="button" onClick={() => handleDelete(t)} className="p-1.5 text-gray-400 hover:text-rose-600 cursor-pointer">
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>

                    {campusSchedules.length > 0 && (
                        <div className="bg-white border border-gray-200/80 rounded-2xl p-5 space-y-2.5">
                            <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2">Auto-Synced Placement Drives & Campus Events</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                {campusSchedules.map((sc) => (
                                    <div key={sc._id} className="p-3 rounded-xl bg-blue-50/50 border border-blue-100 text-xs">
                                        <div className="font-bold text-blue-950 truncate">{sc.title}</div>
                                        <div className="text-[11px] text-blue-700 mt-0.5">{sc.eventDate} • {sc.eventTime} • {sc.venue}</div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

import React, { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import usePolling from '../../hooks/usePolling';
import {
    CheckCircle2, AlertTriangle, RefreshCw, Radio, Search, Users, Briefcase,
    Calendar, ClipboardList, Award, MailOpen, UserCheck, Trash2, Plus, Filter
} from 'lucide-react';

export const RecruiterLiveBanner = ({ title, subtitle, live, setLive, lastSync, onRefresh, refreshing, extra }) => (
    <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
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
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-indigo-600' : ''}`} />
                <span>Refresh</span>
            </button>
        </div>
    </div>
);

export const RecruiterFeedback = ({ feedback }) => {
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

const useApplicantsWorkspace = () => {
    const [data, setData] = useState({ applicants: [], opportunities: [], candidates: [] });
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [feedback, setFeedback] = useState(null);

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback(null), 4000);
    };

    const load = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/recruiter/ops/applicants');
            if (res.data?.success) {
                setData({
                    applicants: res.data.applicants || [],
                    opportunities: res.data.opportunities || [],
                    candidates: res.data.candidates || []
                });
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch (err) {
            if (!silent) showFeedback('error', err.response?.data?.error || 'Failed to sync recruitment data.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);
    const pollTick = useCallback(() => load(true), [load]);
    usePolling(pollTick, 5000, live, [pollTick]);

    const updateApplicant = async (id, payload) => {
        try {
            const res = await api.patch(`/recruiter/ops/applicants/${id}`, payload);
            if (res.data?.success) {
                showFeedback('success', res.data.message);
                load(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Update failed.');
        }
    };

    return { ...data, loading, refreshing, live, setLive, lastSync, feedback, showFeedback, load, updateApplicant };
};

/* 1. APPLICANT MANAGEMENT */
export const ApplicantManagementModule = () => {
    const { applicants, loading, refreshing, live, setLive, lastSync, feedback, load, updateApplicant } = useApplicantsWorkspace();
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');

    const filtered = applicants.filter((a) => {
        if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
        if (search.trim()) {
            const q = search.trim().toLowerCase();
            return String(a.name || '').toLowerCase().includes(q) || String(a.email || '').toLowerCase().includes(q) || String(a.opportunityTitle || '').toLowerCase().includes(q);
        }
        return true;
    });

    return (
        <div className="space-y-5">
            <RecruiterLiveBanner title="Applicant Management" subtitle="Centralized real-time applicant database, CGPA profiles, and instant stage updates." live={live} setLive={setLive} lastSync={lastSync} onRefresh={() => load(true)} refreshing={refreshing} />
            <RecruiterFeedback feedback={feedback} />

            <div className="flex flex-col sm:flex-row gap-3 text-xs">
                <div className="relative flex-1">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search applicant name, email, or role..." className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-xl" />
                </div>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 bg-white border border-gray-200 rounded-xl">
                    <option value="ALL">All Stages ({applicants.length})</option>
                    {['Applied', 'Shortlisted', 'Interview', 'Selected', 'Waitlisted', 'Not Selected'].map((s) => (
                        <option key={s} value={s}>{s}</option>
                    ))}
                </select>
            </div>

            <div className="bg-white border border-gray-200 rounded-2xl overflow-x-auto shadow-xs">
                <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50 border-b border-gray-200 text-gray-600 font-bold uppercase text-[10px]">
                        <tr>
                            <th className="p-3.5">Applicant</th>
                            <th className="p-3.5">Role Applied</th>
                            <th className="p-3.5">CGPA / Branch</th>
                            <th className="p-3.5">Stage</th>
                            <th className="p-3.5">Update Status</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {loading ? (
                            <tr><td colSpan={5} className="p-8 text-center text-gray-500">Loading applicants...</td></tr>
                        ) : filtered.length === 0 ? (
                            <tr><td colSpan={5} className="p-8 text-center text-gray-500">No applicants match your filters.</td></tr>
                        ) : filtered.map((a) => (
                            <tr key={a._id} className="hover:bg-indigo-50/30">
                                <td className="p-3.5">
                                    <div className="font-bold text-gray-900">{a.name}</div>
                                    <div className="text-[11px] text-gray-500">{a.email}</div>
                                </td>
                                <td className="p-3.5 font-semibold text-gray-800">{a.opportunityTitle}</td>
                                <td className="p-3.5">{a.cgpa || '—'} CGPA • {a.branch}</td>
                                <td className="p-3.5"><span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-bold">{a.status}</span></td>
                                <td className="p-3.5">
                                    <select value={a.status} onChange={(e) => updateApplicant(a._id, { status: e.target.value, currentStage: e.target.value })} className="px-2.5 py-1 bg-gray-50 border border-gray-200 rounded-lg font-semibold cursor-pointer">
                                        {['Applied', 'Shortlisted', 'Interview', 'Selected', 'Waitlisted', 'Not Selected'].map((st) => <option key={st} value={st}>{st}</option>)}
                                    </select>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

/* 2. SMART SHORTLISTING */
export const SmartShortlistingModule = () => {
    const { candidates, opportunities, loading, refreshing, live, setLive, lastSync, feedback, showFeedback, load } = useApplicantsWorkspace();
    const [minCgpa, setMinCgpa] = useState('7.0');
    const [skillReq, setSkillReq] = useState('');
    const [selectedOpp, setSelectedOpp] = useState('');
    const [pickedIds, setPickedIds] = useState([]);

    const filtered = candidates.filter((c) => {
        if (!c.placementEligible) return false;
        if (minCgpa !== '' && Number(c.cgpa || 0) < Number(minCgpa)) return false;
        if (skillReq.trim()) {
            const req = skillReq.trim().toLowerCase();
            return (c.skills || []).some((s) => s.toLowerCase().includes(req));
        }
        return true;
    });

    const handleShortlist = async () => {
        const oppId = selectedOpp || opportunities[0]?._id;
        if (!oppId || pickedIds.length === 0) {
            showFeedback('error', 'Select at least one eligible candidate and target role.');
            return;
        }
        try {
            const res = await api.post('/recruiter/ops/smart-shortlist', {
                opportunityId: oppId,
                studentIds: pickedIds,
                minCgpa: Number(minCgpa || 0)
            });
            if (res.data?.success) {
                setPickedIds([]);
                showFeedback('success', res.data.message);
                load(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Smart shortlisting failed.');
        }
    };

    return (
        <div className="space-y-5">
            <RecruiterLiveBanner title="Smart Shortlisting" subtitle="Automated CGPA, eligibility & skill-based candidate filtering with 1-click drive shortlisting." live={live} setLive={setLive} lastSync={lastSync} onRefresh={() => load(true)} refreshing={refreshing} />
            <RecruiterFeedback feedback={feedback} />

            <div className="bg-white border border-gray-200 rounded-2xl p-4 flex flex-wrap items-center gap-3 text-xs">
                <input type="number" step="0.1" value={minCgpa} onChange={(e) => setMinCgpa(e.target.value)} placeholder="Min CGPA" className="w-28 px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                <input type="text" value={skillReq} onChange={(e) => setSkillReq(e.target.value)} placeholder="Required Skill (e.g. React)" className="flex-1 min-w-[180px] px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                <select value={selectedOpp} onChange={(e) => setSelectedOpp(e.target.value)} className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl">
                    <option value="">Select Job Opening...</option>
                    {opportunities.map((o) => <option key={o._id} value={o._id}>{o.title}</option>)}
                </select>
                <button type="button" onClick={() => setPickedIds(filtered.map((c) => c._id))} className="px-3 py-2 rounded-xl bg-gray-100 font-bold cursor-pointer">Select All ({filtered.length})</button>
                <button type="button" onClick={handleShortlist} className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer">
                    Shortlist ({pickedIds.length})
                </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {loading ? <p className="text-xs text-gray-500">Filtering candidates...</p> : filtered.map((c) => (
                    <label key={c._id} className="bg-white border border-gray-200 rounded-2xl p-4 flex items-start gap-3 text-xs cursor-pointer hover:border-indigo-300">
                        <input type="checkbox" checked={pickedIds.includes(c._id)} onChange={() => setPickedIds((p) => (p.includes(c._id) ? p.filter((x) => x !== c._id) : [...p, c._id]))} className="mt-1" />
                        <div className="min-w-0">
                            <div className="font-bold text-gray-900 truncate">{c.name}</div>
                            <div className="text-[11px] text-gray-500">{c.branch} • {c.cgpa || '—'} CGPA</div>
                            <div className="flex flex-wrap gap-1 mt-1.5">
                                {(c.skills || []).slice(0, 4).map((s, i) => <span key={i} className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-semibold">{s}</span>)}
                            </div>
                        </div>
                    </label>
                ))}
            </div>
        </div>
    );
};

/* 3. HIRING PIPELINE */
export const HiringPipelineModule = () => {
    const { applicants, loading, refreshing, live, setLive, lastSync, feedback, load, updateApplicant } = useApplicantsWorkspace();
    const stages = ['Applied', 'Shortlisted', 'Interview', 'Selected', 'Waitlisted'];

    return (
        <div className="space-y-5">
            <RecruiterLiveBanner title="Hiring Pipeline" subtitle="Kanban-style real-time stage progression across Applied, Shortlisted, Interview, Selected, and Waitlisted." live={live} setLive={setLive} lastSync={lastSync} onRefresh={() => load(true)} refreshing={refreshing} />
            <RecruiterFeedback feedback={feedback} />

            {loading ? (
                <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">Loading hiring pipeline...</div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
                    {stages.map((st) => {
                        const colItems = applicants.filter((a) => a.status === st);
                        return (
                            <div key={st} className="bg-white border border-gray-200 rounded-2xl p-3.5 space-y-2.5">
                                <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                                    <span className="text-xs font-bold text-gray-900">{st}</span>
                                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-bold">{colItems.length}</span>
                                </div>
                                <div className="space-y-2 max-h-[420px] overflow-y-auto slim-scrollbar">
                                    {colItems.length === 0 ? (
                                        <p className="text-[11px] text-gray-400 text-center py-4">Empty</p>
                                    ) : colItems.map((c) => (
                                        <div key={c._id} className="p-2.5 rounded-xl bg-gray-50 border border-gray-200 space-y-1.5 text-xs">
                                            <div className="font-bold text-gray-900 truncate">{c.name}</div>
                                            <div className="text-[10px] text-gray-500 truncate">{c.opportunityTitle}</div>
                                            <select value={c.status} onChange={(e) => updateApplicant(c._id, { status: e.target.value, currentStage: e.target.value })} className="w-full px-2 py-1 bg-white border border-gray-200 rounded-lg text-[10px] font-bold">
                                                {stages.concat('Not Selected').map((s) => <option key={s} value={s}>{s}</option>)}
                                            </select>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

/* 4. INTERVIEW MANAGEMENT */
export const InterviewManagementModule = () => {
    const { applicants, loading, refreshing, live, setLive, lastSync, feedback, load, updateApplicant } = useApplicantsWorkspace();
    const [slotDraft, setSlotDraft] = useState({});

    const activePool = applicants.filter((a) => ['Shortlisted', 'Interview', 'Applied'].includes(a.status));

    const handleSchedule = (a) => {
        const d = slotDraft[a._id] || {};
        updateApplicant(a._id, {
            status: 'Interview',
            currentStage: d.interviewRound || a.interviewRound || 'Technical Interview',
            interviewRound: d.interviewRound || a.interviewRound || 'Technical Interview',
            interviewDate: d.interviewDate ?? a.interviewDate,
            interviewTime: d.interviewTime ?? a.interviewTime,
            interviewVenue: d.interviewVenue ?? a.interviewVenue,
            interviewPanel: d.interviewPanel ?? a.interviewPanel
        });
    };

    return (
        <div className="space-y-5">
            <RecruiterLiveBanner title="Interview Management" subtitle="Assign interview rounds, panelists, dates, times, and online/campus venues in real time." live={live} setLive={setLive} lastSync={lastSync} onRefresh={() => load(true)} refreshing={refreshing} />
            <RecruiterFeedback feedback={feedback} />

            <div className="space-y-3">
                {loading ? (
                    <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">Loading interview pool...</div>
                ) : activePool.length === 0 ? (
                    <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">No candidates queued for interviews yet.</div>
                ) : activePool.map((a) => {
                    const d = slotDraft[a._id] || {};
                    return (
                        <div key={a._id} className="bg-white border border-gray-200 rounded-2xl p-4 shadow-xs space-y-2.5 text-xs">
                            <div className="flex justify-between items-center flex-wrap gap-2">
                                <div>
                                    <span className="font-bold text-sm text-gray-900">{a.name}</span>
                                    <span className="ml-2 text-gray-500">{a.opportunityTitle}</span>
                                </div>
                                <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 font-bold">{a.interviewRound} • {a.status}</span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                                <input placeholder="Round" value={d.interviewRound ?? a.interviewRound} onChange={(e) => setSlotDraft((p) => ({ ...p, [a._id]: { ...d, interviewRound: e.target.value } }))} className="px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-xl" />
                                <input type="date" value={d.interviewDate ?? a.interviewDate} onChange={(e) => setSlotDraft((p) => ({ ...p, [a._id]: { ...d, interviewDate: e.target.value } }))} className="px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-xl" />
                                <input placeholder="Time (11:00 AM)" value={d.interviewTime ?? a.interviewTime} onChange={(e) => setSlotDraft((p) => ({ ...p, [a._id]: { ...d, interviewTime: e.target.value } }))} className="px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-xl" />
                                <input placeholder="Panel / Meet Link" value={d.interviewPanel ?? a.interviewPanel} onChange={(e) => setSlotDraft((p) => ({ ...p, [a._id]: { ...d, interviewPanel: e.target.value } }))} className="px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-xl" />
                                <button type="button" onClick={() => handleSchedule(a)} className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer">
                                    Save Schedule
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

/* 5. ASSESSMENT CENTER */
export const AssessmentCenterModule = () => {
    const [tests, setTests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [feedback, setFeedback] = useState(null);
    const [form, setForm] = useState({ title: '', category: 'Coding', durationMinutes: 60, passingScore: 65, scheduledDate: '' });
    const [resDraft, setResDraft] = useState({});

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback(null), 4000);
    };

    const load = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/recruiter/ops/assessments');
            if (res.data?.success) {
                setTests(res.data.data || []);
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch (err) {
            if (!silent) showFeedback('error', err.response?.data?.error || 'Failed to load assessments.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);
    const pollTick = useCallback(() => load(true), [load]);
    usePolling(pollTick, 5000, live, [pollTick]);

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/recruiter/ops/assessments', form);
            if (res.data?.success) {
                setForm({ title: '', category: 'Coding', durationMinutes: 60, passingScore: 65, scheduledDate: '' });
                showFeedback('success', res.data.message);
                load(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to create test.');
        }
    };

    const handleAddResult = async (t) => {
        const d = resDraft[t._id] || {};
        if (!d.candidateName) return;
        try {
            const res = await api.post(`/recruiter/ops/assessments/${t._id}/results`, { candidateName: d.candidateName, score: d.score ?? 80 });
            if (res.data?.success) {
                setResDraft((p) => ({ ...p, [t._id]: {} }));
                showFeedback('success', res.data.message);
                load(true);
            }
        } catch {
            showFeedback('error', 'Failed to save result.');
        }
    };

    const handleDelete = async (id) => {
        await api.delete(`/recruiter/ops/assessments/${id}`);
        load(true);
    };

    return (
        <div className="space-y-5">
            <RecruiterLiveBanner title="Assessment Center" subtitle="Manage aptitude, coding & technical screening assessments and log candidate test scores." live={live} setLive={setLive} lastSync={lastSync} onRefresh={() => load(true)} refreshing={refreshing} />
            <RecruiterFeedback feedback={feedback} />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <form onSubmit={handleCreate} className="bg-white border border-gray-200 rounded-2xl p-5 space-y-3 h-fit text-xs">
                    <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2">Create Hiring Assessment</h3>
                    <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Test Title *" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl">
                        <option value="Coding">Coding</option>
                        <option value="Aptitude">Aptitude</option>
                        <option value="Technical">Technical</option>
                        <option value="System Design">System Design</option>
                    </select>
                    <div className="grid grid-cols-2 gap-2">
                        <input type="number" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} placeholder="Mins" className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                        <input type="number" value={form.passingScore} onChange={(e) => setForm({ ...form, passingScore: e.target.value })} placeholder="Pass %" className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    </div>
                    <button type="submit" className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer">Launch Assessment</button>
                </form>

                <div className="lg:col-span-2 space-y-3">
                    {loading ? <p className="text-xs text-gray-500">Loading assessments...</p> : tests.map((t) => {
                        const d = resDraft[t._id] || {};
                        return (
                            <div key={t._id} className="bg-white border border-gray-200 rounded-2xl p-4 space-y-2.5 text-xs">
                                <div className="flex justify-between items-center">
                                    <div>
                                        <span className="font-bold text-sm text-gray-900">{t.title}</span>
                                        <span className="ml-2 px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-bold">{t.category} • Pass {t.passingScore}%</span>
                                    </div>
                                    <button type="button" onClick={() => handleDelete(t._id)} className="text-gray-400 hover:text-rose-600 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                                </div>
                                {(t.results || []).length > 0 && (
                                    <div className="flex flex-wrap gap-1.5">
                                        {t.results.map((r, i) => (
                                            <span key={i} className={`px-2 py-0.5 rounded font-semibold ${r.passed ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                                                {r.candidateName}: {r.score}%
                                            </span>
                                        ))}
                                    </div>
                                )}
                                <div className="flex gap-2">
                                    <input placeholder="Candidate name" value={d.candidateName || ''} onChange={(e) => setResDraft((p) => ({ ...p, [t._id]: { ...d, candidateName: e.target.value } }))} className="flex-1 px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-xl" />
                                    <input type="number" placeholder="Score %" value={d.score ?? ''} onChange={(e) => setResDraft((p) => ({ ...p, [t._id]: { ...d, score: e.target.value } }))} className="w-24 px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-xl" />
                                    <button type="button" onClick={() => handleAddResult(t)} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer">Log Score</button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

/* 6. INTERVIEW EVALUATION */
export const InterviewEvaluationModule = () => {
    const [evals, setEvals] = useState([]);
    const [candidates, setCandidates] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [feedback, setFeedback] = useState(null);
    const [form, setForm] = useState({ candidateName: '', opportunityTitle: '', roundName: 'Technical Round 1', technicalScore: 8, problemSolvingScore: 8, communicationScore: 8, recommendation: 'Hire', strengths: '' });

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback(null), 4000);
    };

    const load = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/recruiter/ops/evaluations');
            if (res.data?.success) {
                setEvals(res.data.data || []);
                setCandidates(res.data.candidates || []);
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch (err) {
            if (!silent) showFeedback('error', err.response?.data?.error || 'Failed to load evaluations.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);
    const pollTick = useCallback(() => load(true), [load]);
    usePolling(pollTick, 5000, live, [pollTick]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/recruiter/ops/evaluations', form);
            if (res.data?.success) {
                setForm({ candidateName: '', opportunityTitle: '', roundName: 'Technical Round 1', technicalScore: 8, problemSolvingScore: 8, communicationScore: 8, recommendation: 'Hire', strengths: '' });
                showFeedback('success', res.data.message);
                load(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to save scorecard.');
        }
    };

    const handleDelete = async (id) => {
        await api.delete(`/recruiter/ops/evaluations/${id}`);
        load(true);
    };

    return (
        <div className="space-y-5">
            <RecruiterLiveBanner title="Interview Evaluation" subtitle="Structured rubric scorecards across technical, problem-solving, and communication dimensions." live={live} setLive={setLive} lastSync={lastSync} onRefresh={() => load(true)} refreshing={refreshing} />
            <RecruiterFeedback feedback={feedback} />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <form onSubmit={handleSubmit} className="bg-white border border-gray-200 rounded-2xl p-5 space-y-3 h-fit text-xs">
                    <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2">Submit Interview Scorecard</h3>
                    <input required list="rec-cands" value={form.candidateName} onChange={(e) => setForm({ ...form, candidateName: e.target.value })} placeholder="Candidate Name *" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <datalist id="rec-cands">{candidates.map((c) => <option key={c._id} value={c.name} />)}</datalist>
                    <input value={form.roundName} onChange={(e) => setForm({ ...form, roundName: e.target.value })} placeholder="Round Name" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <div className="grid grid-cols-3 gap-2">
                        <div><label className="text-[10px] text-gray-500">Tech (1-10)</label><input type="number" min="1" max="10" value={form.technicalScore} onChange={(e) => setForm({ ...form, technicalScore: e.target.value })} className="w-full px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg" /></div>
                        <div><label className="text-[10px] text-gray-500">DSA (1-10)</label><input type="number" min="1" max="10" value={form.problemSolvingScore} onChange={(e) => setForm({ ...form, problemSolvingScore: e.target.value })} className="w-full px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg" /></div>
                        <div><label className="text-[10px] text-gray-500">Comm (1-10)</label><input type="number" min="1" max="10" value={form.communicationScore} onChange={(e) => setForm({ ...form, communicationScore: e.target.value })} className="w-full px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg" /></div>
                    </div>
                    <select value={form.recommendation} onChange={(e) => setForm({ ...form, recommendation: e.target.value })} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl">
                        <option value="Strong Hire">Strong Hire</option>
                        <option value="Hire">Hire</option>
                        <option value="Hold">Hold</option>
                        <option value="No Hire">No Hire</option>
                    </select>
                    <textarea rows={2} value={form.strengths} onChange={(e) => setForm({ ...form, strengths: e.target.value })} placeholder="Key strengths & interviewer feedback" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <button type="submit" className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer">Save Scorecard</button>
                </form>

                <div className="lg:col-span-2 space-y-3">
                    {loading ? <p className="text-xs text-gray-500">Loading scorecards...</p> : evals.map((ev) => (
                        <div key={ev._id} className="bg-white border border-gray-200 rounded-2xl p-4 flex justify-between items-start gap-3 text-xs">
                            <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-bold text-sm text-gray-900">{ev.candidateName}</span>
                                    <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold">{ev.overallScore}%</span>
                                    <span className={`px-2 py-0.5 rounded font-bold ${ev.recommendation.includes('Hire') && !ev.recommendation.includes('No') ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{ev.recommendation}</span>
                                </div>
                                <div className="text-[11px] text-gray-500 mt-0.5">{ev.roundName} • Tech {ev.technicalScore}/10 • DSA {ev.problemSolvingScore}/10 • Comm {ev.communicationScore}/10</div>
                                {ev.strengths && <p className="text-gray-600 mt-1">{ev.strengths}</p>}
                            </div>
                            <button type="button" onClick={() => handleDelete(ev._id)} className="text-gray-400 hover:text-rose-600 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

/* 7. SELECTION MANAGEMENT */
export const SelectionManagementModule = () => {
    const { applicants, loading, refreshing, live, setLive, lastSync, feedback, load, updateApplicant } = useApplicantsWorkspace();
    const pool = applicants.filter((a) => ['Interview', 'Shortlisted', 'Selected', 'Waitlisted', 'Not Selected'].includes(a.status));

    return (
        <div className="space-y-5">
            <RecruiterLiveBanner title="Selection Management" subtitle="Issue final Selection, Waitlist, or Rejection decisions synced across Student & TPO portals." live={live} setLive={setLive} lastSync={lastSync} onRefresh={() => load(true)} refreshing={refreshing} />
            <RecruiterFeedback feedback={feedback} />

            <div className="space-y-3">
                {loading ? <p className="text-xs text-gray-500">Loading candidates...</p> : pool.map((a) => (
                    <div key={a._id} className="bg-white border border-gray-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div>
                            <div className="font-bold text-sm text-gray-900">{a.name} <span className="ml-2 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px]">{a.status}</span></div>
                            <div className="text-gray-500">{a.opportunityTitle} • {a.cgpa || '—'} CGPA • {a.branch}</div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <button type="button" onClick={() => updateApplicant(a._id, { status: 'Selected', currentStage: 'Final Selected' })} className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer">Select</button>
                            <button type="button" onClick={() => updateApplicant(a._id, { status: 'Waitlisted', currentStage: 'Waitlisted' })} className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold cursor-pointer">Waitlist</button>
                            <button type="button" onClick={() => updateApplicant(a._id, { status: 'Not Selected', currentStage: 'Closed' })} className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer">Reject</button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

/* 8. OFFER & ACCEPTANCE MANAGEMENT */
export const OfferAcceptanceModule = () => {
    const { applicants, loading, refreshing, live, setLive, lastSync, feedback, load, updateApplicant } = useApplicantsWorkspace();
    const [offerDraft, setOfferDraft] = useState({});
    const selectedPool = applicants.filter((a) => ['Selected', 'Offer Declined'].includes(a.status));

    return (
        <div className="space-y-5">
            <RecruiterLiveBanner title="Offer & Acceptance Management" subtitle="Generate official offer references, set joining dates, and track offer verification & acceptance." live={live} setLive={setLive} lastSync={lastSync} onRefresh={() => load(true)} refreshing={refreshing} />
            <RecruiterFeedback feedback={feedback} />

            <div className="space-y-3">
                {loading ? <p className="text-xs text-gray-500">Loading offers...</p> : selectedPool.length === 0 ? (
                    <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">No selected candidates ready for offers yet.</div>
                ) : selectedPool.map((a) => {
                    const d = offerDraft[a._id] || {};
                    return (
                        <div key={a._id} className="bg-white border border-gray-200 rounded-2xl p-4 space-y-2.5 text-xs">
                            <div className="flex justify-between items-center flex-wrap gap-2">
                                <div>
                                    <span className="font-bold text-sm text-gray-900">{a.name}</span>
                                    <span className="ml-2 text-gray-500">{a.opportunityTitle} {a.packageOffered ? `• ${a.packageOffered}` : ''}</span>
                                </div>
                                <span className={`px-2.5 py-0.5 rounded-full font-bold ${a.offerVerified ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                                    {a.offerVerified ? 'Offer Verified' : 'Pending Offer Verification'}
                                </span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                                <input placeholder="Offer Ref (e.g. CS-OFF-2026)" value={d.offerLetterRef ?? a.offerLetterRef} onChange={(e) => setOfferDraft((p) => ({ ...p, [a._id]: { ...d, offerLetterRef: e.target.value } }))} className="px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-xl" />
                                <input type="date" value={d.joiningDate ?? a.joiningDate} onChange={(e) => setOfferDraft((p) => ({ ...p, [a._id]: { ...d, joiningDate: e.target.value } }))} className="px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-xl" />
                                <button type="button" onClick={() => updateApplicant(a._id, { offerLetterRef: d.offerLetterRef ?? a.offerLetterRef, joiningDate: d.joiningDate ?? a.joiningDate, offerVerified: true })} className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer">
                                    Issue &amp; Verify Offer
                                </button>
                                <button type="button" onClick={() => updateApplicant(a._id, { status: a.status === 'Offer Declined' ? 'Selected' : 'Offer Declined' })} className="px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold cursor-pointer">
                                    {a.status === 'Offer Declined' ? 'Re-Activate Offer' : 'Mark Declined'}
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

/* 9. ONBOARDING TRACKER */
export const OnboardingTrackerModule = () => {
    const { applicants, loading, refreshing, live, setLive, lastSync, feedback, load, updateApplicant } = useApplicantsWorkspace();
    const hired = applicants.filter((a) => a.status === 'Selected');

    return (
        <div className="space-y-5">
            <RecruiterLiveBanner title="Onboarding Tracker" subtitle="Monitor background verification, offer acceptance, document readiness, and final joining status." live={live} setLive={setLive} lastSync={lastSync} onRefresh={() => load(true)} refreshing={refreshing} />
            <RecruiterFeedback feedback={feedback} />

            <div className="space-y-3">
                {loading ? <p className="text-xs text-gray-500">Loading onboarding pipeline...</p> : hired.length === 0 ? (
                    <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">No selected hires in onboarding yet.</div>
                ) : hired.map((a) => (
                    <div key={a._id} className="bg-white border border-gray-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div>
                            <div className="font-bold text-sm text-gray-900">{a.name}</div>
                            <div className="text-gray-500">{a.opportunityTitle} • Joining: {a.joiningDate || 'TBA'}</div>
                        </div>
                        <select value={a.onboardingStatus || 'Pending Docs'} onChange={(e) => updateApplicant(a._id, { onboardingStatus: e.target.value })} className="px-3 py-1.5 bg-indigo-50 text-indigo-900 border border-indigo-200 rounded-xl font-bold cursor-pointer">
                            {['Pending Docs', 'Background Check', 'Offer Accepted', 'Joined', 'Deferred'].map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                    </div>
                ))}
            </div>
        </div>
    );
};

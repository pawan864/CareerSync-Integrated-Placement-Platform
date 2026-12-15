import React, { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import {
    CheckCircle2, AlertTriangle, RefreshCw, Radio, Trash2, Search,
    ExternalLink, Download, BookOpen, Award, Briefcase, Clock, BarChart2
} from 'lucide-react';

const FacultyLiveBanner = ({ title, subtitle, live, setLive, lastSync, onRefresh, refreshing, extra }) => (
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

const FacultyFeedback = ({ feedback }) => {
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
   6. RESEARCH & PUBLICATIONS
   ========================================================= */
export const FacultyPublicationsModule = () => {
    const [pubs, setPubs] = useState([]);
    const [summary, setSummary] = useState({ total: 0, published: 0, totalCitations: 0 });
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [feedback, setFeedback] = useState(null);
    const [form, setForm] = useState({ title: '', pubType: 'Journal', venue: '', year: new Date().getFullYear(), coAuthors: '', doiOrUrl: '', citations: 0, status: 'Published' });

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback(null), 4000);
    };

    const loadPubs = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/faculty/ops/publications');
            if (res.data?.success) {
                setPubs(res.data.data || []);
                setSummary(res.data.summary || {});
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch {
            if (!silent) showFeedback('error', 'Failed to load publications.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { loadPubs(); }, [loadPubs]);
    useEffect(() => {
        if (!live) return;
        const id = setInterval(() => loadPubs(true), 5000);
        return () => clearInterval(id);
    }, [live, loadPubs]);

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/faculty/ops/publications', form);
            if (res.data?.success) {
                setForm({ title: '', pubType: 'Journal', venue: '', year: new Date().getFullYear(), coAuthors: '', doiOrUrl: '', citations: 0, status: 'Published' });
                showFeedback('success', res.data.message);
                loadPubs(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to add publication.');
        }
    };

    const handleDelete = async (id) => {
        try {
            await api.delete(`/faculty/ops/publications/${id}`);
            showFeedback('success', 'Publication removed.');
            loadPubs(true);
        } catch {
            showFeedback('error', 'Delete failed.');
        }
    };

    return (
        <div className="space-y-5">
            <FacultyLiveBanner
                title="Research & Publications"
                subtitle="Maintain IEEE/Scopus journals, conference papers, patents, citations, and grant portfolio."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadPubs(true)}
                refreshing={refreshing}
            />

            <FacultyFeedback feedback={feedback} />

            <div className="grid grid-cols-3 gap-3">
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Total Research Entries</div><div className="text-2xl font-bold text-gray-900 mt-1">{summary.total || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Published</div><div className="text-2xl font-bold text-emerald-600 mt-1">{summary.published || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Total Citations</div><div className="text-2xl font-bold text-blue-700 mt-1">{summary.totalCitations || 0}</div></div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <form onSubmit={handleCreate} className="bg-white border border-gray-200/80 rounded-2xl p-5 space-y-3 h-fit text-xs">
                    <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2.5">Add Research Publication</h3>
                    <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Paper / Patent Title *" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <div className="grid grid-cols-2 gap-2">
                        <select value={form.pubType} onChange={(e) => setForm({ ...form, pubType: e.target.value })} className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl">
                            <option value="Journal">Journal</option>
                            <option value="Conference">Conference</option>
                            <option value="Patent">Patent</option>
                            <option value="Book Chapter">Book Chapter</option>
                            <option value="Funded Grant">Funded Grant</option>
                        </select>
                        <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl">
                            <option value="Published">Published</option>
                            <option value="Accepted">Accepted</option>
                            <option value="Under Review">Under Review</option>
                            <option value="Submitted">Submitted</option>
                        </select>
                    </div>
                    <input value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} placeholder="Journal / Conference Name (e.g. IEEE Access)" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <div className="grid grid-cols-2 gap-2">
                        <input type="number" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} placeholder="Year" className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                        <input type="number" value={form.citations} onChange={(e) => setForm({ ...form, citations: e.target.value })} placeholder="Citations" className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    </div>
                    <input value={form.coAuthors} onChange={(e) => setForm({ ...form, coAuthors: e.target.value })} placeholder="Co-Authors" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <input value={form.doiOrUrl} onChange={(e) => setForm({ ...form, doiOrUrl: e.target.value })} placeholder="DOI / Publication URL" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <button type="submit" className="w-full py-2.5 rounded-xl bg-[#1e3a8a] hover:bg-blue-950 text-white font-bold cursor-pointer">
                        Save Publication
                    </button>
                </form>

                <div className="lg:col-span-2 space-y-3">
                    {loading ? (
                        <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">Loading publications...</div>
                    ) : pubs.length === 0 ? (
                        <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">No publications logged yet.</div>
                    ) : pubs.map((p) => (
                        <div key={p._id} className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-xs flex justify-between gap-3 text-xs">
                            <div className="space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-bold text-sm text-gray-900">{p.title}</span>
                                    <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 text-[10px] font-bold">{p.pubType} ({p.year})</span>
                                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold">{p.status}</span>
                                </div>
                                <div className="text-[11px] text-gray-500">
                                    {p.venue || 'Academic Venue'} {p.coAuthors ? `• Co-Authors: ${p.coAuthors}` : ''} • Citations: {p.citations || 0}
                                </div>
                                {p.doiOrUrl && (
                                    <a href={p.doiOrUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-700 hover:underline font-semibold">
                                        <span>View Paper</span><ExternalLink className="w-3 h-3" />
                                    </a>
                                )}
                            </div>
                            <button type="button" onClick={() => handleDelete(p._id)} className="p-1.5 text-gray-400 hover:text-rose-600 cursor-pointer h-fit"><Trash2 className="w-4 h-4" /></button>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

/* =========================================================
   7. STUDENT SKILL ASSESSMENT
   ========================================================= */
export const FacultySkillAssessmentModule = () => {
    const [students, setStudents] = useState([]);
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

    const loadSkills = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/faculty/ops/skill-assessments');
            if (res.data?.success) {
                setStudents(res.data.data || []);
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch {
            if (!silent) showFeedback('error', 'Failed to load student skill assessments.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { loadSkills(); }, [loadSkills]);
    useEffect(() => {
        if (!live) return;
        const id = setInterval(() => loadSkills(true), 5000);
        return () => clearInterval(id);
    }, [live, loadSkills]);

    const handleEndorse = async (s) => {
        const draft = draftMap[s._id] || {};
        if (!String(draft.skillName || '').trim()) return;
        try {
            const res = await api.post(`/faculty/ops/skill-assessments/${s._id}`, {
                skillName: draft.skillName,
                level: draft.level || 'Advanced'
            });
            if (res.data?.success) {
                setDraftMap((p) => ({ ...p, [s._id]: { skillName: '', level: 'Advanced' } }));
                showFeedback('success', res.data.message);
                loadSkills(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Endorsement failed.');
        }
    };

    const filtered = students.filter((s) => {
        if (!search.trim()) return true;
        const q = search.trim().toLowerCase();
        return String(s.name || '').toLowerCase().includes(q) || String(s.email || '').toLowerCase().includes(q) || (s.skills || []).some((sk) => sk.name.toLowerCase().includes(q));
    });

    return (
        <div className="space-y-5">
            <FacultyLiveBanner
                title="Student Skill Assessment"
                subtitle="Inspect student quiz performance and endorse verified technical proficiency levels directly on their profiles."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadSkills(true)}
                refreshing={refreshing}
            />

            <FacultyFeedback feedback={feedback} />

            <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search visible students or skills..." className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-xs" />
            </div>

            <div className="space-y-3">
                {loading ? (
                    <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">Loading skill metrics...</div>
                ) : filtered.map((s) => {
                    const draft = draftMap[s._id] || { skillName: '', level: 'Advanced' };
                    return (
                        <div key={s._id} className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-xs space-y-2.5 text-xs">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div>
                                    <span className="font-bold text-sm text-gray-900">{s.name}</span>
                                    <span className="ml-2 text-gray-500">{s.branch} • {s.email}</span>
                                </div>
                                <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-800 font-bold w-fit">
                                    Avg Quiz Score: {s.avgQuizScore}% ({s.attemptsCount} tests)
                                </span>
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                                {(s.skills || []).length === 0 ? (
                                    <span className="text-gray-400">No verified skills recorded yet.</span>
                                ) : s.skills.map((sk, idx) => (
                                    <span key={idx} className="px-2.5 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                                        {sk.name} ({sk.level || 'Intermediate'})
                                    </span>
                                ))}
                            </div>

                            <div className="flex flex-wrap gap-2 pt-1">
                                <input
                                    type="text"
                                    placeholder="Endorse skill (e.g. React.js)"
                                    value={draft.skillName}
                                    onChange={(e) => setDraftMap((p) => ({ ...p, [s._id]: { ...draft, skillName: e.target.value } }))}
                                    className="flex-1 min-w-[160px] px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl"
                                />
                                <select
                                    value={draft.level}
                                    onChange={(e) => setDraftMap((p) => ({ ...p, [s._id]: { ...draft, level: e.target.value } }))}
                                    className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl"
                                >
                                    <option value="Beginner">Beginner</option>
                                    <option value="Intermediate">Intermediate</option>
                                    <option value="Advanced">Advanced</option>
                                    <option value="Expert">Expert</option>
                                </select>
                                <button type="button" onClick={() => handleEndorse(s)} className="px-3.5 py-1.5 rounded-xl bg-[#1e3a8a] hover:bg-blue-950 text-white font-bold cursor-pointer">
                                    Verify Skill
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
   8. PLACEMENT READINESS
   ========================================================= */
export const FacultyPlacementReadinessModule = () => {
    const [rows, setRows] = useState([]);
    const [summary, setSummary] = useState({ totalStudents: 0, placementReadyCount: 0, needsMentoringCount: 0, avgReadiness: 0 });
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);

    const loadReadiness = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/faculty/ops/placement-readiness');
            if (res.data?.success) {
                setRows(res.data.data || []);
                setSummary(res.data.summary || {});
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch (err) {
            console.error('Failed to load readiness:', err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { loadReadiness(); }, [loadReadiness]);
    useEffect(() => {
        if (!live) return;
        const id = setInterval(() => loadReadiness(true), 5000);
        return () => clearInterval(id);
    }, [live, loadReadiness]);

    const filtered = rows.filter((r) => {
        if (!search.trim()) return true;
        const q = search.trim().toLowerCase();
        return String(r.name || '').toLowerCase().includes(q) || String(r.branch || '').toLowerCase().includes(q);
    });

    return (
        <div className="space-y-5">
            <FacultyLiveBanner
                title="Placement Readiness"
                subtitle="Real-time readiness scorecard combining CGPA, projects, skills, mock interviews, and quiz scores."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadReadiness(true)}
                refreshing={refreshing}
            />

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Cohort Size</div><div className="text-2xl font-bold text-gray-900 mt-1">{summary.totalStudents || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Avg Readiness</div><div className="text-2xl font-bold text-blue-700 mt-1">{summary.avgReadiness || 0}%</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Placement Ready (70%+)</div><div className="text-2xl font-bold text-emerald-600 mt-1">{summary.placementReadyCount || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Needs Mentoring (&lt;50%)</div><div className="text-2xl font-bold text-rose-600 mt-1">{summary.needsMentoringCount || 0}</div></div>
            </div>

            <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search student or branch..." className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-xs" />
            </div>

            <div className="bg-white border border-gray-200/80 rounded-2xl shadow-xs overflow-x-auto">
                <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50 border-b border-gray-200 text-gray-600 font-bold uppercase text-[10px]">
                        <tr>
                            <th className="p-3.5">Student</th>
                            <th className="p-3.5">CGPA</th>
                            <th className="p-3.5">Skills / Projects</th>
                            <th className="p-3.5">Mock / Quiz Avg</th>
                            <th className="p-3.5">Offers</th>
                            <th className="p-3.5">Readiness Score</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {loading ? (
                            <tr><td colSpan={6} className="p-8 text-center text-gray-500">Computing readiness indices...</td></tr>
                        ) : filtered.map((r) => (
                            <tr key={r._id} className="hover:bg-blue-50/30">
                                <td className="p-3.5">
                                    <div className="font-bold text-gray-900">{r.name}</div>
                                    <div className="text-[11px] text-gray-500">{r.branch}</div>
                                </td>
                                <td className="p-3.5 font-mono font-bold">{r.cgpa || '—'}</td>
                                <td className="p-3.5">{r.skillsCount} skills • {r.projectsCount} projects</td>
                                <td className="p-3.5">{r.avgMock}% mock • {r.avgQuiz}% quiz</td>
                                <td className="p-3.5 font-bold text-emerald-700">{r.placedCount} / {r.applicationsCount}</td>
                                <td className="p-3.5">
                                    <span className={`px-2.5 py-0.5 rounded-full font-bold ${
                                        r.readinessScore >= 70 ? 'bg-emerald-50 text-emerald-700' : r.readinessScore >= 50 ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'
                                    }`}>
                                        {r.readinessScore}%
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

/* =========================================================
   9. LEAVE & WORKLOAD MANAGEMENT
   ========================================================= */
export const FacultyLeaveWorkloadModule = () => {
    const [workloads, setWorkloads] = useState([]);
    const [leaves, setLeaves] = useState([]);
    const [summary, setSummary] = useState({ totalCourses: 0, totalWeeklyHours: 0, pendingLeaves: 0, approvedLeaves: 0 });
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [feedback, setFeedback] = useState(null);
    const [courseForm, setCourseForm] = useState({ courseName: '', subjectCode: '', section: 'Section A', semester: 'Sem 6', weeklyHours: 4, labHours: 2 });
    const [leaveForm, setLeaveForm] = useState({ leaveType: 'Casual Leave', startDate: '', endDate: '', substituteFaculty: '', reason: '' });

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback(null), 4000);
    };

    const loadData = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/faculty/ops/leave-workload');
            if (res.data?.success) {
                setWorkloads(res.data.workloads || []);
                setLeaves(res.data.leaves || []);
                setSummary(res.data.summary || {});
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch {
            if (!silent) showFeedback('error', 'Failed to load workload & leaves.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { loadData(); }, [loadData]);
    useEffect(() => {
        if (!live) return;
        const id = setInterval(() => loadData(true), 5000);
        return () => clearInterval(id);
    }, [live, loadData]);

    const handleAddWorkload = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/faculty/ops/leave-workload', { entryKind: 'workload', ...courseForm });
            if (res.data?.success) {
                setCourseForm({ courseName: '', subjectCode: '', section: 'Section A', semester: 'Sem 6', weeklyHours: 4, labHours: 2 });
                showFeedback('success', res.data.message);
                loadData(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to add course load.');
        }
    };

    const handleApplyLeave = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/faculty/ops/leave-workload', { entryKind: 'leave', ...leaveForm });
            if (res.data?.success) {
                setLeaveForm({ leaveType: 'Casual Leave', startDate: '', endDate: '', substituteFaculty: '', reason: '' });
                showFeedback('success', res.data.message);
                loadData(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to apply leave.');
        }
    };

    const handleDelete = async (id) => {
        try {
            await api.delete(`/faculty/ops/leave-workload/${id}`);
            showFeedback('success', 'Entry removed.');
            loadData(true);
        } catch {
            showFeedback('error', 'Delete failed.');
        }
    };

    return (
        <div className="space-y-5">
            <FacultyLiveBanner
                title="Leave & Workload Management"
                subtitle="Track weekly teaching & lab hour allocations and submit academic or casual leave requests."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadData(true)}
                refreshing={refreshing}
            />

            <FacultyFeedback feedback={feedback} />

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Assigned Courses</div><div className="text-2xl font-bold text-gray-900 mt-1">{summary.totalCourses || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Weekly Teaching Load</div><div className="text-2xl font-bold text-blue-700 mt-1">{summary.totalWeeklyHours || 0} hrs</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Pending Leaves</div><div className="text-2xl font-bold text-amber-600 mt-1">{summary.pendingLeaves || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Approved Leaves</div><div className="text-2xl font-bold text-emerald-600 mt-1">{summary.approvedLeaves || 0}</div></div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Course Workload */}
                <div className="bg-white border border-gray-200/80 rounded-2xl p-5 space-y-4 text-xs">
                    <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2">Teaching Workload Allocation</h3>
                    <form onSubmit={handleAddWorkload} className="grid grid-cols-2 gap-2">
                        <input required value={courseForm.courseName} onChange={(e) => setCourseForm({ ...courseForm, courseName: e.target.value })} placeholder="Subject Name *" className="col-span-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                        <input value={courseForm.subjectCode} onChange={(e) => setCourseForm({ ...courseForm, subjectCode: e.target.value.toUpperCase() })} placeholder="Code (CS401)" className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-mono" />
                        <input value={courseForm.section} onChange={(e) => setCourseForm({ ...courseForm, section: e.target.value })} placeholder="Section" className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                        <input type="number" value={courseForm.weeklyHours} onChange={(e) => setCourseForm({ ...courseForm, weeklyHours: e.target.value })} placeholder="Lecture hrs/wk" className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                        <input type="number" value={courseForm.labHours} onChange={(e) => setCourseForm({ ...courseForm, labHours: e.target.value })} placeholder="Lab hrs/wk" className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                        <button type="submit" className="col-span-2 py-2 rounded-xl bg-[#1e3a8a] text-white font-bold cursor-pointer">Add Course Load</button>
                    </form>
                    <div className="space-y-2 max-h-56 overflow-y-auto">
                        {workloads.map((w) => (
                            <div key={w._id} className="p-3 rounded-xl bg-gray-50 border border-gray-200 flex justify-between items-center">
                                <div>
                                    <div className="font-bold text-gray-900">{w.courseName} ({w.subjectCode || w.section})</div>
                                    <div className="text-[11px] text-gray-500">{w.semester} • {w.weeklyHours}L + {w.labHours}P hrs/week</div>
                                </div>
                                <button type="button" onClick={() => handleDelete(w._id)} className="p-1 text-gray-400 hover:text-rose-600 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Leave Requests */}
                <div className="bg-white border border-gray-200/80 rounded-2xl p-5 space-y-4 text-xs">
                    <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2">Leave Applications</h3>
                    <form onSubmit={handleApplyLeave} className="grid grid-cols-2 gap-2">
                        <select value={leaveForm.leaveType} onChange={(e) => setLeaveForm({ ...leaveForm, leaveType: e.target.value })} className="col-span-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl">
                            <option value="Casual Leave">Casual Leave</option>
                            <option value="Academic / FDP">Academic / FDP</option>
                            <option value="Medical Leave">Medical Leave</option>
                            <option value="Earned Leave">Earned Leave</option>
                        </select>
                        <input required type="date" value={leaveForm.startDate} onChange={(e) => setLeaveForm({ ...leaveForm, startDate: e.target.value })} className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                        <input required type="date" value={leaveForm.endDate} onChange={(e) => setLeaveForm({ ...leaveForm, endDate: e.target.value })} className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                        <input value={leaveForm.substituteFaculty} onChange={(e) => setLeaveForm({ ...leaveForm, substituteFaculty: e.target.value })} placeholder="Substitute Faculty" className="col-span-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                        <input value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} placeholder="Reason" className="col-span-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                        <button type="submit" className="col-span-2 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer">Submit Leave Request</button>
                    </form>
                    <div className="space-y-2 max-h-56 overflow-y-auto">
                        {leaves.map((l) => (
                            <div key={l._id} className="p-3 rounded-xl bg-gray-50 border border-gray-200 flex justify-between items-center">
                                <div>
                                    <div className="font-bold text-gray-900">{l.leaveType} <span className="ml-2 px-2 py-0.5 rounded bg-amber-50 text-amber-700 text-[10px]">{l.status}</span></div>
                                    <div className="text-[11px] text-gray-500">{l.startDate} to {l.endDate} {l.substituteFaculty ? `• Sub: ${l.substituteFaculty}` : ''}</div>
                                </div>
                                <button type="button" onClick={() => handleDelete(l._id)} className="p-1 text-gray-400 hover:text-rose-600 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

/* =========================================================
   10. ACADEMIC REPORTS
   ========================================================= */
export const FacultyAcademicReportsModule = () => {
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);

    const loadReport = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/faculty/ops/academic-reports');
            if (res.data?.success) {
                setReport(res.data.data);
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch (err) {
            console.error('Failed to load academic reports:', err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { loadReport(); }, [loadReport]);
    useEffect(() => {
        if (!live) return;
        const id = setInterval(() => loadReport(true), 5000);
        return () => clearInterval(id);
    }, [live, loadReport]);

    const exportCsv = () => {
        if (!report?.departmentSummary) return;
        const headers = ['Department / Branch', 'Visible Students', 'Placement Eligible', 'Average CGPA'];
        const rows = report.departmentSummary.map((d) => [`"${d.branch}"`, d.students, d.eligible, d.avgCgpa].join(','));
        const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Faculty_Academic_Report_${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const k = report?.kpis || {};

    return (
        <div className="space-y-5">
            <FacultyLiveBanner
                title="Academic Reports"
                subtitle="Live institutional summary of student CGPA, attendance rates, syllabus completion, research output & exports."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadReport(true)}
                refreshing={refreshing}
                extra={
                    <button type="button" onClick={exportCsv} disabled={!report} className="px-3.5 py-2 rounded-xl bg-[#1e3a8a] hover:bg-blue-950 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50">
                        <Download className="w-3.5 h-3.5" />
                        <span>Export CSV Report</span>
                    </button>
                }
            />

            {loading || !report ? (
                <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center text-xs text-gray-500">Generating real-time academic report...</div>
            ) : (
                <>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Cohort Avg CGPA</div><div className="text-2xl font-bold text-blue-800 mt-1">{k.avgCgpa || '—'}</div></div>
                        <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Avg Lecture Attendance</div><div className="text-2xl font-bold text-emerald-600 mt-1">{k.avgAttendance ?? 100}%</div></div>
                        <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Syllabus Completion</div><div className="text-2xl font-bold text-amber-600 mt-1">{k.syllabusCompletion || 0}%</div></div>
                        <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Publications / Projects</div><div className="text-2xl font-bold text-purple-700 mt-1">{k.publicationsCount} / {k.projectsSupervised}</div></div>
                    </div>

                    <div className="bg-white border border-gray-200/80 rounded-2xl shadow-xs overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-gray-50 border-b border-gray-200 text-gray-600 font-bold uppercase text-[10px]">
                                <tr>
                                    <th className="p-3.5">Department / Branch</th>
                                    <th className="p-3.5">Visible Students</th>
                                    <th className="p-3.5">Placement Eligible</th>
                                    <th className="p-3.5">Average CGPA</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {(report.departmentSummary || []).map((row) => (
                                    <tr key={row.branch} className="hover:bg-blue-50/30">
                                        <td className="p-3.5 font-bold text-gray-900">{row.branch}</td>
                                        <td className="p-3.5">{row.students}</td>
                                        <td className="p-3.5 font-bold text-emerald-700">{row.eligible}</td>
                                        <td className="p-3.5 font-mono font-bold text-blue-800">{row.avgCgpa || '—'}</td>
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

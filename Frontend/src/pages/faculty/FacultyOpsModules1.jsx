import React, { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import {
    CheckCircle2, AlertTriangle, RefreshCw, Radio, Plus, Trash2, Search,
    BookOpen, HelpCircle, ClipboardList, FolderGit2, Users, ExternalLink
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
   1. ATTENDANCE MANAGEMENT
   ========================================================= */
export const FacultyAttendanceModule = () => {
    const [sessions, setSessions] = useState([]);
    const [students, setStudents] = useState([]);
    const [summary, setSummary] = useState({ totalSessions: 0, totalStudents: 0, avgAttendance: 100 });
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [feedback, setFeedback] = useState(null);
    const [form, setForm] = useState({ courseName: '', subjectCode: '', sessionDate: new Date().toISOString().slice(0, 10), topicCovered: '' });
    const [attendanceDraft, setAttendanceDraft] = useState({});

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback(null), 4000);
    };

    const loadAttendance = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/faculty/ops/attendance');
            if (res.data?.success) {
                setSessions(res.data.sessions || []);
                const studs = res.data.students || [];
                setStudents(studs);
                setAttendanceDraft((prev) => {
                    if (Object.keys(prev).length > 0) return prev;
                    const init = {};
                    studs.forEach((s) => { init[s._id] = 'Present'; });
                    return init;
                });
                setSummary(res.data.summary || {});
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch (err) {
            if (!silent) showFeedback('error', err.response?.data?.error || 'Failed to load attendance.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { loadAttendance(); }, [loadAttendance]);
    useEffect(() => {
        if (!live) return;
        const id = setInterval(() => loadAttendance(true), 5000);
        return () => clearInterval(id);
    }, [live, loadAttendance]);

    const handleCreateSession = async (e) => {
        e.preventDefault();
        const records = students.map((s) => ({
            student: s._id,
            studentName: s.name,
            studentEmail: s.email,
            studentId: s.studentId,
            status: attendanceDraft[s._id] || 'Present'
        }));
        try {
            const res = await api.post('/faculty/ops/attendance', { ...form, records });
            if (res.data?.success) {
                setForm({ courseName: '', subjectCode: '', sessionDate: new Date().toISOString().slice(0, 10), topicCovered: '' });
                showFeedback('success', res.data.message);
                loadAttendance(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to save attendance.');
        }
    };

    const handleToggleStudentStatusInSession = async (session, idx) => {
        const order = ['Present', 'Absent', 'Late'];
        const cur = session.records[idx]?.status || 'Present';
        const nextStatus = order[(order.indexOf(cur) + 1) % order.length];
        const nextRecords = session.records.map((r, i) => (i === idx ? { ...r, status: nextStatus } : r));
        try {
            await api.put(`/faculty/ops/attendance/${session._id}`, { records: nextRecords });
            loadAttendance(true);
        } catch (err) {
            showFeedback('error', 'Failed to update student status.');
        }
    };

    const handleDeleteSession = async (id) => {
        try {
            await api.delete(`/faculty/ops/attendance/${id}`);
            showFeedback('success', 'Attendance session deleted.');
            loadAttendance(true);
        } catch {
            showFeedback('error', 'Delete failed.');
        }
    };

    return (
        <div className="space-y-5">
            <FacultyLiveBanner
                title="Attendance Management"
                subtitle="Mark daily lecture attendance for visible students and inspect live session averages."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadAttendance(true)}
                refreshing={refreshing}
            />

            <FacultyFeedback feedback={feedback} />

            <div className="grid grid-cols-3 gap-3">
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Sessions Recorded</div><div className="text-2xl font-bold text-gray-900 mt-1">{summary.totalSessions || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Visible Students</div><div className="text-2xl font-bold text-blue-700 mt-1">{summary.totalStudents || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Average Attendance</div><div className="text-2xl font-bold text-emerald-600 mt-1">{summary.avgAttendance ?? 100}%</div></div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <form onSubmit={handleCreateSession} className="bg-white border border-gray-200/80 rounded-2xl p-5 space-y-3 h-fit text-xs">
                    <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2.5">Take Live Class Attendance</h3>
                    <input required value={form.courseName} onChange={(e) => setForm({ ...form, courseName: e.target.value })} placeholder="Course / Subject * (e.g. Data Structures)" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <div className="grid grid-cols-2 gap-2">
                        <input value={form.subjectCode} onChange={(e) => setForm({ ...form, subjectCode: e.target.value.toUpperCase() })} placeholder="Code (CS301)" className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-mono" />
                        <input required type="date" value={form.sessionDate} onChange={(e) => setForm({ ...form, sessionDate: e.target.value })} className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    </div>
                    <input value={form.topicCovered} onChange={(e) => setForm({ ...form, topicCovered: e.target.value })} placeholder="Topic Covered" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />

                    <div className="max-h-52 overflow-y-auto slim-scrollbar space-y-1.5 border border-gray-100 rounded-xl p-2 bg-gray-50">
                        {students.length === 0 ? (
                            <p className="text-gray-400 text-center py-4">No students visible in roster.</p>
                        ) : students.map((s) => (
                            <div key={s._id} className="flex items-center justify-between gap-2 bg-white p-2 rounded-lg border border-gray-100">
                                <span className="font-medium text-gray-800 truncate">{s.name}</span>
                                <select
                                    value={attendanceDraft[s._id] || 'Present'}
                                    onChange={(e) => setAttendanceDraft((p) => ({ ...p, [s._id]: e.target.value }))}
                                    className="px-2 py-1 rounded border border-gray-200 text-[11px] font-bold"
                                >
                                    <option value="Present">Present</option>
                                    <option value="Absent">Absent</option>
                                    <option value="Late">Late</option>
                                </select>
                            </div>
                        ))}
                    </div>

                    <button type="submit" className="w-full py-2.5 rounded-xl bg-[#1e3a8a] hover:bg-blue-950 text-white font-bold cursor-pointer">
                        Save Attendance Session
                    </button>
                </form>

                <div className="lg:col-span-2 space-y-3">
                    {loading ? (
                        <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">Loading attendance logs...</div>
                    ) : sessions.length === 0 ? (
                        <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">No attendance sessions recorded yet.</div>
                    ) : sessions.map((ses) => {
                        const presentCount = (ses.records || []).filter((r) => r.status === 'Present').length;
                        return (
                            <div key={ses._id} className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-xs space-y-2.5 text-xs">
                                <div className="flex items-center justify-between gap-2">
                                    <div>
                                        <span className="font-bold text-sm text-gray-900">{ses.courseName}</span>
                                        {ses.subjectCode && <span className="ml-2 px-2 py-0.5 rounded bg-blue-50 text-blue-800 font-mono text-[10px] font-bold">{ses.subjectCode}</span>}
                                        <div className="text-[11px] text-gray-500">{ses.sessionDate} {ses.topicCovered ? `• ${ses.topicCovered}` : ''} • {presentCount}/{ses.records?.length || 0} Present</div>
                                    </div>
                                    <button type="button" onClick={() => handleDeleteSession(ses._id)} className="p-1.5 text-gray-400 hover:text-rose-600 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                    {(ses.records || []).map((r, idx) => (
                                        <button
                                            key={idx}
                                            type="button"
                                            onClick={() => handleToggleStudentStatusInSession(ses, idx)}
                                            title="Click to cycle Present/Absent/Late"
                                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                                                r.status === 'Present'
                                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                    : r.status === 'Absent'
                                                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                                                    : 'bg-amber-50 text-amber-700 border-amber-200'
                                            }`}
                                        >
                                            {r.studentName}: {r.status}
                                        </button>
                                    ))}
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
   2. LESSON PLANNING
   ========================================================= */
export const FacultyLessonPlanningModule = () => {
    const [plans, setPlans] = useState([]);
    const [summary, setSummary] = useState({ total: 0, completed: 0, inProgress: 0, planned: 0 });
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [feedback, setFeedback] = useState(null);
    const [form, setForm] = useState({ courseName: '', subjectCode: '', semester: 'Sem 6', unitNumber: 'Unit 1', topicTitle: '', objectives: '', scheduledDate: new Date().toISOString().slice(0, 10), durationMinutes: 60 });

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback(null), 4000);
    };

    const loadPlans = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/faculty/ops/lesson-plans');
            if (res.data?.success) {
                setPlans(res.data.data || []);
                setSummary(res.data.summary || {});
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch (err) {
            if (!silent) showFeedback('error', 'Failed to load lesson plans.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { loadPlans(); }, [loadPlans]);
    useEffect(() => {
        if (!live) return;
        const id = setInterval(() => loadPlans(true), 5000);
        return () => clearInterval(id);
    }, [live, loadPlans]);

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/faculty/ops/lesson-plans', form);
            if (res.data?.success) {
                setForm({ courseName: '', subjectCode: '', semester: 'Sem 6', unitNumber: 'Unit 1', topicTitle: '', objectives: '', scheduledDate: new Date().toISOString().slice(0, 10), durationMinutes: 60 });
                showFeedback('success', res.data.message);
                loadPlans(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to add lesson plan.');
        }
    };

    const handleStatus = async (p, status) => {
        try {
            await api.put(`/faculty/ops/lesson-plans/${p._id}`, { status });
            loadPlans(true);
        } catch {
            showFeedback('error', 'Update failed.');
        }
    };

    const handleDelete = async (id) => {
        try {
            await api.delete(`/faculty/ops/lesson-plans/${id}`);
            showFeedback('success', 'Lesson plan deleted.');
            loadPlans(true);
        } catch {
            showFeedback('error', 'Delete failed.');
        }
    };

    return (
        <div className="space-y-5">
            <FacultyLiveBanner
                title="Lesson Planning"
                subtitle="Plan syllabus units, lecture schedules, learning outcomes, and real-time completion progress."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadPlans(true)}
                refreshing={refreshing}
            />

            <FacultyFeedback feedback={feedback} />

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Total Units Planned</div><div className="text-2xl font-bold text-gray-900 mt-1">{summary.total || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Completed</div><div className="text-2xl font-bold text-emerald-600 mt-1">{summary.completed || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">In Progress</div><div className="text-2xl font-bold text-blue-700 mt-1">{summary.inProgress || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Upcoming Planned</div><div className="text-2xl font-bold text-amber-600 mt-1">{summary.planned || 0}</div></div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <form onSubmit={handleCreate} className="bg-white border border-gray-200/80 rounded-2xl p-5 space-y-3 h-fit text-xs">
                    <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2.5">Add Lesson Unit</h3>
                    <input required value={form.courseName} onChange={(e) => setForm({ ...form, courseName: e.target.value })} placeholder="Subject Name * (e.g. Operating Systems)" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <input required value={form.topicTitle} onChange={(e) => setForm({ ...form, topicTitle: e.target.value })} placeholder="Topic Title * (e.g. Deadlocks & Banker Algo)" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <div className="grid grid-cols-3 gap-2">
                        <input value={form.subjectCode} onChange={(e) => setForm({ ...form, subjectCode: e.target.value.toUpperCase() })} placeholder="Code" className="px-2.5 py-2 bg-gray-50 border border-gray-200 rounded-xl font-mono" />
                        <input value={form.unitNumber} onChange={(e) => setForm({ ...form, unitNumber: e.target.value })} placeholder="Unit" className="px-2.5 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                        <input value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} placeholder="Sem" className="px-2.5 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <input required type="date" value={form.scheduledDate} onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })} className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                        <input type="number" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} placeholder="Minutes" className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    </div>
                    <textarea rows={2} value={form.objectives} onChange={(e) => setForm({ ...form, objectives: e.target.value })} placeholder="Learning objectives" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <button type="submit" className="w-full py-2.5 rounded-xl bg-[#1e3a8a] hover:bg-blue-950 text-white font-bold cursor-pointer">
                        Add Lesson Plan
                    </button>
                </form>

                <div className="lg:col-span-2 space-y-3">
                    {loading ? (
                        <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">Loading lesson plans...</div>
                    ) : plans.length === 0 ? (
                        <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">No lesson plans created yet.</div>
                    ) : plans.map((p) => (
                        <div key={p._id} className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                            <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-bold text-sm text-gray-900">{p.topicTitle}</span>
                                    <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 text-[10px] font-bold">{p.courseName} ({p.unitNumber})</span>
                                </div>
                                <p className="text-[11px] text-gray-500 mt-0.5">{p.semester} • {p.scheduledDate} • {p.durationMinutes} mins</p>
                                {p.objectives && <p className="text-gray-600 mt-1">{p.objectives}</p>}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                                <select value={p.status} onChange={(e) => handleStatus(p, e.target.value)} className="px-2.5 py-1 bg-gray-50 border border-gray-200 rounded-lg font-bold cursor-pointer">
                                    <option value="Planned">Planned</option>
                                    <option value="In Progress">In Progress</option>
                                    <option value="Completed">Completed</option>
                                </select>
                                <button type="button" onClick={() => handleDelete(p._id)} className="p-1.5 text-gray-400 hover:text-rose-600 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

/* =========================================================
   3. QUESTION BANK
   ========================================================= */
export const FacultyQuestionBankModule = () => {
    const [questions, setQuestions] = useState([]);
    const [summary, setSummary] = useState({ total: 0, easy: 0, medium: 0, hard: 0 });
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [feedback, setFeedback] = useState(null);
    const [form, setForm] = useState({ subject: '', topic: '', difficulty: 'Medium', questionType: 'MCQ', questionText: '', options: '', correctAnswer: '', marks: 2 });

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback(null), 4000);
    };

    const loadBank = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/faculty/ops/question-bank');
            if (res.data?.success) {
                setQuestions(res.data.data || []);
                setSummary(res.data.summary || {});
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch {
            if (!silent) showFeedback('error', 'Failed to load question bank.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { loadBank(); }, [loadBank]);
    useEffect(() => {
        if (!live) return;
        const id = setInterval(() => loadBank(true), 5000);
        return () => clearInterval(id);
    }, [live, loadBank]);

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/faculty/ops/question-bank', form);
            if (res.data?.success) {
                setForm({ subject: '', topic: '', difficulty: 'Medium', questionType: 'MCQ', questionText: '', options: '', correctAnswer: '', marks: 2 });
                showFeedback('success', res.data.message);
                loadBank(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to add question.');
        }
    };

    const handleDelete = async (id) => {
        try {
            await api.delete(`/faculty/ops/question-bank/${id}`);
            showFeedback('success', 'Question deleted.');
            loadBank(true);
        } catch {
            showFeedback('error', 'Delete failed.');
        }
    };

    const filtered = questions.filter((q) => {
        if (!search.trim()) return true;
        const s = search.trim().toLowerCase();
        return String(q.subject || '').toLowerCase().includes(s) || String(q.topic || '').toLowerCase().includes(s) || String(q.questionText || '').toLowerCase().includes(s);
    });

    return (
        <div className="space-y-5">
            <FacultyLiveBanner
                title="Question Bank"
                subtitle="Curate subject-wise MCQs, coding prompts, and short-answer questions categorized by difficulty."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadBank(true)}
                refreshing={refreshing}
            />

            <FacultyFeedback feedback={feedback} />

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Total Questions</div><div className="text-2xl font-bold text-gray-900 mt-1">{summary.total || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Easy</div><div className="text-2xl font-bold text-emerald-600 mt-1">{summary.easy || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Medium</div><div className="text-2xl font-bold text-amber-600 mt-1">{summary.medium || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Hard</div><div className="text-2xl font-bold text-rose-600 mt-1">{summary.hard || 0}</div></div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <form onSubmit={handleCreate} className="bg-white border border-gray-200/80 rounded-2xl p-5 space-y-3 h-fit text-xs">
                    <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2.5">Add Question</h3>
                    <div className="grid grid-cols-2 gap-2">
                        <input required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Subject *" className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                        <input value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} placeholder="Topic" className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                        <select value={form.questionType} onChange={(e) => setForm({ ...form, questionType: e.target.value })} className="px-2 py-2 bg-gray-50 border border-gray-200 rounded-xl">
                            <option value="MCQ">MCQ</option>
                            <option value="Coding">Coding</option>
                            <option value="Short Answer">Short Answer</option>
                        </select>
                        <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })} className="px-2 py-2 bg-gray-50 border border-gray-200 rounded-xl">
                            <option value="Easy">Easy</option>
                            <option value="Medium">Medium</option>
                            <option value="Hard">Hard</option>
                        </select>
                        <input type="number" value={form.marks} onChange={(e) => setForm({ ...form, marks: e.target.value })} placeholder="Marks" className="px-2 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    </div>
                    <textarea required rows={3} value={form.questionText} onChange={(e) => setForm({ ...form, questionText: e.target.value })} placeholder="Enter question statement *" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <input value={form.options} onChange={(e) => setForm({ ...form, options: e.target.value })} placeholder="Options (comma-separated for MCQ)" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <input value={form.correctAnswer} onChange={(e) => setForm({ ...form, correctAnswer: e.target.value })} placeholder="Correct Answer / Key" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <button type="submit" className="w-full py-2.5 rounded-xl bg-[#1e3a8a] hover:bg-blue-950 text-white font-bold cursor-pointer">
                        Save to Question Bank
                    </button>
                </form>

                <div className="lg:col-span-2 space-y-3">
                    <div className="relative">
                        <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter questions by subject, topic, or text..." className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-xl text-xs" />
                    </div>
                    {loading ? (
                        <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">Loading questions...</div>
                    ) : filtered.map((q) => (
                        <div key={q._id} className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-xs flex justify-between gap-3 text-xs">
                            <div className="space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 font-bold text-[10px]">{q.subject} • {q.topic}</span>
                                    <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-700 font-bold text-[10px]">{q.questionType}</span>
                                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                        q.difficulty === 'Easy' ? 'bg-emerald-50 text-emerald-700' : q.difficulty === 'Hard' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
                                    }`}>{q.difficulty} ({q.marks}m)</span>
                                </div>
                                <p className="font-semibold text-gray-900">{q.questionText}</p>
                                {q.options?.length > 0 && <p className="text-[11px] text-gray-500">Options: {q.options.join(' | ')}</p>}
                                {q.correctAnswer && <p className="text-[11px] text-emerald-700 font-semibold">Answer: {q.correctAnswer}</p>}
                            </div>
                            <button type="button" onClick={() => handleDelete(q._id)} className="p-1.5 text-gray-400 hover:text-rose-600 cursor-pointer h-fit"><Trash2 className="w-4 h-4" /></button>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

/* =========================================================
   4. ONLINE ASSESSMENTS
   ========================================================= */
export const FacultyOnlineAssessmentsModule = () => {
    const [assessments, setAssessments] = useState([]);
    const [students, setStudents] = useState([]);
    const [summary, setSummary] = useState({ total: 0, published: 0, submissions: 0 });
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [feedback, setFeedback] = useState(null);
    const [form, setForm] = useState({ title: '', subject: '', assessmentType: 'Quiz', scheduledDate: new Date().toISOString().slice(0, 10), durationMinutes: 45, totalMarks: 100 });
    const [subDraft, setSubDraft] = useState({});

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback(null), 4000);
    };

    const loadAssessments = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/faculty/ops/assessments');
            if (res.data?.success) {
                setAssessments(res.data.data || []);
                setStudents(res.data.students || []);
                setSummary(res.data.summary || {});
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch {
            if (!silent) showFeedback('error', 'Failed to load assessments.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { loadAssessments(); }, [loadAssessments]);
    useEffect(() => {
        if (!live) return;
        const id = setInterval(() => loadAssessments(true), 5000);
        return () => clearInterval(id);
    }, [live, loadAssessments]);

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/faculty/ops/assessments', form);
            if (res.data?.success) {
                setForm({ title: '', subject: '', assessmentType: 'Quiz', scheduledDate: new Date().toISOString().slice(0, 10), durationMinutes: 45, totalMarks: 100 });
                showFeedback('success', res.data.message);
                loadAssessments(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Creation failed.');
        }
    };

    const handleRecordGrade = async (a) => {
        const draft = subDraft[a._id] || {};
        const picked = students.find((s) => s._id === draft.studentId);
        try {
            const res = await api.post(`/faculty/ops/assessments/${a._id}/submissions`, {
                studentId: picked?._id || null,
                studentName: picked?.name || draft.studentName || 'Student',
                studentEmail: picked?.email || '',
                score: draft.score ?? 85,
                feedback: draft.feedback || ''
            });
            if (res.data?.success) {
                setSubDraft((p) => ({ ...p, [a._id]: {} }));
                showFeedback('success', res.data.message);
                loadAssessments(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Grading failed.');
        }
    };

    const handleToggleStatus = async (a) => {
        const nextStatus = a.status === 'Published' ? 'Closed' : 'Published';
        try {
            await api.patch(`/faculty/ops/assessments/${a._id}/status`, { status: nextStatus });
            loadAssessments(true);
        } catch {
            showFeedback('error', 'Status update failed.');
        }
    };

    const handleDelete = async (id) => {
        try {
            await api.delete(`/faculty/ops/assessments/${id}`);
            showFeedback('success', 'Assessment deleted.');
            loadAssessments(true);
        } catch {
            showFeedback('error', 'Delete failed.');
        }
    };

    return (
        <div className="space-y-5">
            <FacultyLiveBanner
                title="Online Assessments"
                subtitle="Publish timed quizzes & coding tests, record student grades, and manage submission deadlines."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadAssessments(true)}
                refreshing={refreshing}
            />

            <FacultyFeedback feedback={feedback} />

            <div className="grid grid-cols-3 gap-3">
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Total Assessments</div><div className="text-2xl font-bold text-gray-900 mt-1">{summary.total || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Live Published</div><div className="text-2xl font-bold text-emerald-600 mt-1">{summary.published || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Graded Submissions</div><div className="text-2xl font-bold text-blue-700 mt-1">{summary.submissions || 0}</div></div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <form onSubmit={handleCreate} className="bg-white border border-gray-200/80 rounded-2xl p-5 space-y-3 h-fit text-xs">
                    <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2.5">Create Assessment</h3>
                    <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Assessment Title *" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <input required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Subject *" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <div className="grid grid-cols-2 gap-2">
                        <select value={form.assessmentType} onChange={(e) => setForm({ ...form, assessmentType: e.target.value })} className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl">
                            <option value="Quiz">Quiz</option>
                            <option value="Mid-Term">Mid-Term</option>
                            <option value="Coding Test">Coding Test</option>
                            <option value="Assignment">Assignment</option>
                        </select>
                        <input required type="date" value={form.scheduledDate} onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })} className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <input type="number" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} placeholder="Duration (mins)" className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                        <input type="number" value={form.totalMarks} onChange={(e) => setForm({ ...form, totalMarks: e.target.value })} placeholder="Max Marks" className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    </div>
                    <button type="submit" className="w-full py-2.5 rounded-xl bg-[#1e3a8a] hover:bg-blue-950 text-white font-bold cursor-pointer">
                        Publish Assessment
                    </button>
                </form>

                <div className="lg:col-span-2 space-y-3">
                    {loading ? (
                        <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">Loading assessments...</div>
                    ) : assessments.map((a) => {
                        const draft = subDraft[a._id] || {};
                        return (
                            <div key={a._id} className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-xs space-y-2.5 text-xs">
                                <div className="flex items-center justify-between gap-2">
                                    <div>
                                        <span className="font-bold text-sm text-gray-900">{a.title}</span>
                                        <span className="ml-2 px-2 py-0.5 rounded bg-blue-50 text-blue-800 text-[10px] font-bold">{a.subject} • {a.assessmentType}</span>
                                        <div className="text-[11px] text-gray-500">{a.scheduledDate} • {a.durationMinutes} mins • Max {a.totalMarks} marks</div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button type="button" onClick={() => handleToggleStatus(a)} className={`px-2.5 py-1 rounded-lg font-bold border cursor-pointer ${
                                            a.status === 'Published' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-gray-100 text-gray-600 border-gray-200'
                                        }`}>{a.status}</button>
                                        <button type="button" onClick={() => handleDelete(a._id)} className="p-1.5 text-gray-400 hover:text-rose-600 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                                    </div>
                                </div>

                                {(a.submissions || []).length > 0 && (
                                    <div className="bg-gray-50 rounded-xl p-2.5 space-y-1 max-h-24 overflow-y-auto text-[11px]">
                                        {a.submissions.map((sub, i) => (
                                            <div key={i} className="flex justify-between">
                                                <span><strong>{sub.studentName}</strong> — {sub.score}/100 {sub.feedback ? `(${sub.feedback})` : ''}</span>
                                                <span className="text-gray-400">{new Date(sub.gradedAt).toLocaleDateString()}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <div className="flex flex-wrap gap-2">
                                    <select value={draft.studentId || ''} onChange={(e) => setSubDraft((p) => ({ ...p, [a._id]: { ...draft, studentId: e.target.value } }))} className="px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg">
                                        <option value="">Pick Student...</option>
                                        {students.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
                                    </select>
                                    <input type="number" min="0" max="100" placeholder="Score" value={draft.score ?? ''} onChange={(e) => setSubDraft((p) => ({ ...p, [a._id]: { ...draft, score: e.target.value } }))} className="w-20 px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg" />
                                    <input type="text" placeholder="Remark" value={draft.feedback || ''} onChange={(e) => setSubDraft((p) => ({ ...p, [a._id]: { ...draft, feedback: e.target.value } }))} className="flex-1 px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg" />
                                    <button type="button" onClick={() => handleRecordGrade(a)} className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer">
                                        Record Grade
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
   5. PROJECT SUPERVISION
   ========================================================= */
export const FacultyProjectSupervisionModule = () => {
    const [projects, setProjects] = useState([]);
    const [students, setStudents] = useState([]);
    const [summary, setSummary] = useState({ total: 0, completed: 0, reviewDue: 0 });
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [feedback, setFeedback] = useState(null);
    const [form, setForm] = useState({ title: '', domain: 'AI / Full-Stack', semester: 'Final Year', student: '', milestone: 'Synopsis Approved', repoUrl: '' });

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback(null), 4000);
    };

    const loadProjects = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/faculty/ops/projects');
            if (res.data?.success) {
                setProjects(res.data.data || []);
                setStudents(res.data.students || []);
                setSummary(res.data.summary || {});
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch {
            if (!silent) showFeedback('error', 'Failed to load projects.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { loadProjects(); }, [loadProjects]);
    useEffect(() => {
        if (!live) return;
        const id = setInterval(() => loadProjects(true), 5000);
        return () => clearInterval(id);
    }, [live, loadProjects]);

    const handleCreate = async (e) => {
        e.preventDefault();
        const picked = students.find((s) => s._id === form.student);
        try {
            const res = await api.post('/faculty/ops/projects', {
                ...form,
                studentName: picked?.name || 'Capstone Team',
                studentEmail: picked?.email || ''
            });
            if (res.data?.success) {
                setForm({ title: '', domain: 'AI / Full-Stack', semester: 'Final Year', student: '', milestone: 'Synopsis Approved', repoUrl: '' });
                showFeedback('success', res.data.message);
                loadProjects(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to add project.');
        }
    };

    const handleUpdateProgress = async (p, progressPercent, status) => {
        try {
            await api.put(`/faculty/ops/projects/${p._id}`, { progressPercent, status });
            loadProjects(true);
        } catch {
            showFeedback('error', 'Update failed.');
        }
    };

    const handleDelete = async (id) => {
        try {
            await api.delete(`/faculty/ops/projects/${id}`);
            showFeedback('success', 'Project removed.');
            loadProjects(true);
        } catch {
            showFeedback('error', 'Delete failed.');
        }
    };

    return (
        <div className="space-y-5">
            <FacultyLiveBanner
                title="Project Supervision"
                subtitle="Mentor student capstone & final-year engineering projects, track milestones, and review completion."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadProjects(true)}
                refreshing={refreshing}
            />

            <FacultyFeedback feedback={feedback} />

            <div className="grid grid-cols-3 gap-3">
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Supervised Projects</div><div className="text-2xl font-bold text-gray-900 mt-1">{summary.total || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Review Due</div><div className="text-2xl font-bold text-amber-600 mt-1">{summary.reviewDue || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Completed</div><div className="text-2xl font-bold text-emerald-600 mt-1">{summary.completed || 0}</div></div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <form onSubmit={handleCreate} className="bg-white border border-gray-200/80 rounded-2xl p-5 space-y-3 h-fit text-xs">
                    <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2.5">Assign Mentored Project</h3>
                    <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Project Title *" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <select value={form.student} onChange={(e) => setForm({ ...form, student: e.target.value })} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl">
                        <option value="">Select Lead Student (Optional)</option>
                        {students.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.email})</option>)}
                    </select>
                    <input value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} placeholder="Domain" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <input value={form.milestone} onChange={(e) => setForm({ ...form, milestone: e.target.value })} placeholder="Current Milestone" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <input value={form.repoUrl} onChange={(e) => setForm({ ...form, repoUrl: e.target.value })} placeholder="GitHub Repo URL" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <button type="submit" className="w-full py-2.5 rounded-xl bg-[#1e3a8a] hover:bg-blue-950 text-white font-bold cursor-pointer">
                        Add Project
                    </button>
                </form>

                <div className="lg:col-span-2 space-y-3">
                    {loading ? (
                        <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">Loading projects...</div>
                    ) : projects.map((p) => (
                        <div key={p._id} className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-xs space-y-2.5 text-xs">
                            <div className="flex items-center justify-between gap-2">
                                <div>
                                    <span className="font-bold text-sm text-gray-900">{p.title}</span>
                                    <span className="ml-2 px-2 py-0.5 rounded bg-blue-50 text-blue-800 text-[10px] font-bold">{p.domain}</span>
                                    <div className="text-[11px] text-gray-500 mt-0.5">Student: <strong>{p.studentName}</strong> • Milestone: {p.milestone}</div>
                                </div>
                                <button type="button" onClick={() => handleDelete(p._id)} className="p-1.5 text-gray-400 hover:text-rose-600 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden">
                                    <div className="h-full bg-[#1e3a8a] rounded-full" style={{ width: `${p.progressPercent || 0}%` }} />
                                </div>
                                <span className="font-bold text-gray-800">{p.progressPercent || 0}%</span>
                                <select
                                    value={p.status}
                                    onChange={(e) => handleUpdateProgress(p, e.target.value === 'Completed' ? 100 : p.progressPercent, e.target.value)}
                                    className="px-2 py-1 bg-gray-50 border border-gray-200 rounded-lg font-bold"
                                >
                                    <option value="Proposal">Proposal</option>
                                    <option value="In Progress">In Progress</option>
                                    <option value="Review Due">Review Due</option>
                                    <option value="Completed">Completed</option>
                                </select>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

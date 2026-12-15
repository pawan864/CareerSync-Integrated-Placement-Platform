import React, { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import {
    CheckCircle2, AlertTriangle, RefreshCw, Radio, ShieldCheck, Briefcase,
    Award, Clock, Play, Check, BookOpen, Calendar, BrainCircuit, Plus, UserCheck, Headphones
} from 'lucide-react';

const StudentLiveBanner = ({ title, subtitle, live, setLive, lastSync, onRefresh, refreshing, extra }) => (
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
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-blue-600' : ''}`} />
                <span>Refresh</span>
            </button>
        </div>
    </div>
);

const StudentFeedback = ({ feedback }) => {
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
   1. PLACEMENT ELIGIBILITY
   ========================================================= */
export const StudentEligibilityModule = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [feedback, setFeedback] = useState(null);
    const [applyingId, setApplyingId] = useState(null);

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback(null), 4000);
    };

    const loadEligibility = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/student/ops/eligibility');
            if (res.data?.success) {
                setData(res.data.data);
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch (err) {
            if (!silent) showFeedback('error', err.response?.data?.error || 'Failed to load eligibility status.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { loadEligibility(); }, [loadEligibility]);
    useEffect(() => {
        if (!live) return;
        const id = setInterval(() => loadEligibility(true), 5000);
        return () => clearInterval(id);
    }, [live, loadEligibility]);

    const handleApply = async (driveId) => {
        setApplyingId(driveId);
        try {
            const res = await api.post(`/student/ops/eligibility/apply/${driveId}`);
            if (res.data?.success) {
                showFeedback('success', res.data.message);
                loadEligibility(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Could not apply to drive.');
        } finally {
            setApplyingId(null);
        }
    };

    const st = data?.studentStatus || {};
    const drives = data?.drives || [];
    const summary = data?.summary || {};

    return (
        <div className="space-y-5">
            <StudentLiveBanner
                title="Placement Eligibility"
                subtitle="Live academic & TPO clearance check across all active campus placement drives."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadEligibility(true)}
                refreshing={refreshing}
            />

            <StudentFeedback feedback={feedback} />

            {loading || !data ? (
                <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center text-xs text-gray-500">
                    Checking live placement eligibility criteria...
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        <div className="bg-white border border-gray-200/80 rounded-2xl p-4">
                            <div className="text-[11px] text-gray-500">Clearance Status</div>
                            <div className={`text-lg font-bold mt-1 ${st.placementEligible ? 'text-emerald-600' : 'text-rose-600'}`}>
                                {st.placementEligible ? 'Cleared for Placements' : 'On Hold'}
                            </div>
                        </div>
                        <div className="bg-white border border-gray-200/80 rounded-2xl p-4">
                            <div className="text-[11px] text-gray-500">Current CGPA / Backlogs</div>
                            <div className="text-lg font-bold text-gray-900 mt-1">{st.cgpa || '—'} CGPA • {st.activeBacklogs} Backlogs</div>
                        </div>
                        <div className="bg-white border border-gray-200/80 rounded-2xl p-4">
                            <div className="text-[11px] text-gray-500">Eligible Drives</div>
                            <div className="text-lg font-bold text-blue-600 mt-1">{summary.eligibleDrives || 0} / {summary.totalDrives || 0}</div>
                        </div>
                        <div className="bg-white border border-gray-200/80 rounded-2xl p-4">
                            <div className="text-[11px] text-gray-500">Applications Submitted</div>
                            <div className="text-lg font-bold text-purple-600 mt-1">{summary.appliedCount || 0}</div>
                        </div>
                    </div>

                    <div className="space-y-3">
                        {drives.length === 0 ? (
                            <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">
                                No open campus drives currently posted.
                            </div>
                        ) : drives.map((d) => (
                            <div key={d._id} className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="font-bold text-sm text-gray-900">{d.title}</span>
                                        <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-bold">{d.companyName}</span>
                                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                            d.isEligible ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                                        }`}>
                                            {d.isEligible ? 'Eligible' : 'Not Eligible'}
                                        </span>
                                    </div>
                                    <p className="text-xs text-gray-600">{d.type} • {d.stipendOrSalary} • Min CGPA: {d.minCgpa || 'None'}</p>
                                    <p className={`text-[11px] font-medium ${d.isEligible ? 'text-emerald-700' : 'text-rose-600'}`}>
                                        {d.reasonText}
                                    </p>
                                </div>
                                <div className="shrink-0">
                                    {d.appliedStatus ? (
                                        <span className="px-3.5 py-2 rounded-xl bg-blue-50 text-blue-800 border border-blue-200 text-xs font-bold">
                                            Status: {d.appliedStatus}
                                        </span>
                                    ) : (
                                        <button
                                            type="button"
                                            disabled={!d.isEligible || applyingId === d._id}
                                            onClick={() => handleApply(d._id)}
                                            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-gray-200 disabled:text-gray-500 text-white text-xs font-bold cursor-pointer"
                                        >
                                            {applyingId === d._id ? 'Applying...' : d.isEligible ? 'Apply Now' : 'Criteria Unmet'}
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </>
            )}
        </div>
    );
};

/* =========================================================
   2. MY ASSESSMENTS
   ========================================================= */
export const StudentAssessmentsModule = () => {
    const [catalog, setCatalog] = useState([]);
    const [attempts, setAttempts] = useState([]);
    const [summary, setSummary] = useState({ totalAttempts: 0, avgScore: 0, bestScore: 0, passedCount: 0 });
    const [activeQuiz, setActiveQuiz] = useState(null);
    const [answers, setAnswers] = useState([]);
    const [startedAt, setStartedAt] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [feedback, setFeedback] = useState(null);

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback(null), 4500);
    };

    const loadAssessments = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/student/ops/assessments');
            if (res.data?.success) {
                setCatalog(res.data.catalog || []);
                setAttempts(res.data.attempts || []);
                setSummary(res.data.summary || {});
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch (err) {
            if (!silent) showFeedback('error', err.response?.data?.error || 'Failed to load assessments.');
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

    const startQuiz = (quiz) => {
        setActiveQuiz(quiz);
        setAnswers(new Array(quiz.questions.length).fill(-1));
        setStartedAt(Date.now());
    };

    const submitQuiz = async () => {
        if (!activeQuiz) return;
        setSubmitting(true);
        const durationSeconds = startedAt ? Math.round((Date.now() - startedAt) / 1000) : 0;
        try {
            const res = await api.post('/student/ops/assessments/submit', {
                assessmentKey: activeQuiz.key,
                selectedAnswers: answers,
                durationSeconds
            });
            if (res.data?.success) {
                setActiveQuiz(null);
                showFeedback('success', res.data.message);
                loadAssessments(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Submission failed.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="space-y-5">
            <StudentLiveBanner
                title="My Assessments"
                subtitle="Attempt timed placement readiness quizzes and track your MongoDB-persisted test scores."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadAssessments(true)}
                refreshing={refreshing}
            />

            <StudentFeedback feedback={feedback} />

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Attempts Taken</div><div className="text-2xl font-bold text-gray-900 mt-1">{summary.totalAttempts || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Average Score</div><div className="text-2xl font-bold text-blue-600 mt-1">{summary.avgScore || 0}%</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Best Score</div><div className="text-2xl font-bold text-emerald-600 mt-1">{summary.bestScore || 0}%</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Passed Tests</div><div className="text-2xl font-bold text-amber-600 mt-1">{summary.passedCount || 0}</div></div>
            </div>

            {activeQuiz ? (
                <div className="bg-white border border-blue-200 rounded-2xl p-6 shadow-sm space-y-5">
                    <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                        <div>
                            <h3 className="text-base font-bold text-gray-900">{activeQuiz.title}</h3>
                            <p className="text-xs text-gray-500">{activeQuiz.category} • {activeQuiz.questionCount} Questions</p>
                        </div>
                        <button type="button" onClick={() => setActiveQuiz(null)} className="text-xs text-gray-500 hover:text-gray-800 cursor-pointer">
                            Cancel Test
                        </button>
                    </div>

                    <div className="space-y-4">
                        {activeQuiz.questions.map((q, qIdx) => (
                            <div key={qIdx} className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-2.5 text-xs">
                                <div className="font-bold text-gray-900">{qIdx + 1}. {q.q}</div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {q.options.map((opt, oIdx) => (
                                        <label
                                            key={oIdx}
                                            className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer ${
                                                answers[qIdx] === oIdx
                                                    ? 'bg-blue-50 border-blue-400 text-blue-900 font-semibold'
                                                    : 'bg-white border-gray-200 text-gray-700'
                                            }`}
                                        >
                                            <input
                                                type="radio"
                                                name={`q_${qIdx}`}
                                                checked={answers[qIdx] === oIdx}
                                                onChange={() => setAnswers((prev) => prev.map((v, i) => (i === qIdx ? oIdx : v)))}
                                            />
                                            <span>{opt}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>

                    <button
                        type="button"
                        disabled={submitting}
                        onClick={submitQuiz}
                        className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                    >
                        {submitting ? 'Grading & Saving...' : 'Submit Assessment'}
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    <div className="bg-white border border-gray-200/80 rounded-2xl p-5 space-y-3">
                        <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2.5">Available Skill Assessments</h3>
                        {loading ? (
                            <p className="text-xs text-gray-500 py-6 text-center">Loading assessments...</p>
                        ) : catalog.map((quiz) => (
                            <div key={quiz.key} className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-between gap-3 text-xs">
                                <div>
                                    <div className="font-bold text-gray-900">{quiz.title}</div>
                                    <div className="text-[11px] text-gray-500 mt-0.5">{quiz.category} • {quiz.questionCount} MCQs • {quiz.durationMinutes} mins</div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => startQuiz(quiz)}
                                    className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                                >
                                    <Play className="w-3.5 h-3.5" />
                                    <span>Start Test</span>
                                </button>
                            </div>
                        ))}
                    </div>

                    <div className="bg-white border border-gray-200/80 rounded-2xl p-5 space-y-3">
                        <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2.5">Live Attempt History ({attempts.length})</h3>
                        <div className="space-y-2 max-h-80 overflow-y-auto slim-scrollbar">
                            {attempts.length === 0 ? (
                                <p className="text-xs text-gray-500 py-8 text-center">You haven&apos;t attempted any assessments yet.</p>
                            ) : attempts.map((a) => (
                                <div key={a._id} className="p-3 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-between text-xs">
                                    <div>
                                        <div className="font-bold text-gray-900">{a.title}</div>
                                        <div className="text-[11px] text-gray-500">{a.correctAnswers}/{a.totalQuestions} correct • {new Date(a.createdAt).toLocaleString()}</div>
                                    </div>
                                    <div className="text-right">
                                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                            a.status === 'Passed' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                                        }`}>
                                            {a.scorePercent}% ({a.status})
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

/* =========================================================
   3. MOCK INTERVIEWS
   ========================================================= */
export const StudentMockInterviewsModule = () => {
    const [mocks, setMocks] = useState([]);
    const [summary, setSummary] = useState({ total: 0, upcoming: 0, completed: 0, avgScore: 0 });
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [feedback, setFeedback] = useState(null);
    const [form, setForm] = useState({ title: '', companyFocus: 'DSA & Core CS', scheduledDate: new Date().toISOString().slice(0, 10), scheduledTime: '04:00 PM', mode: 'Online' });

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback(null), 4000);
    };

    const loadMocks = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/student/ops/mock-interviews');
            if (res.data?.success) {
                setMocks(res.data.data || []);
                setSummary(res.data.summary || {});
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch (err) {
            if (!silent) showFeedback('error', err.response?.data?.error || 'Failed to load mock interviews.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { loadMocks(); }, [loadMocks]);
    useEffect(() => {
        if (!live) return;
        const id = setInterval(() => loadMocks(true), 5000);
        return () => clearInterval(id);
    }, [live, loadMocks]);

    const handleRequestMock = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/student/ops/mock-interviews/request', form);
            if (res.data?.success) {
                setForm({ title: '', companyFocus: 'DSA & Core CS', scheduledDate: new Date().toISOString().slice(0, 10), scheduledTime: '04:00 PM', mode: 'Online' });
                showFeedback('success', res.data.message);
                loadMocks(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Request failed.');
        }
    };

    return (
        <div className="space-y-5">
            <StudentLiveBanner
                title="Mock Interviews"
                subtitle="View TPO-scheduled practice interviews, panel evaluation scores, or request a mock slot."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadMocks(true)}
                refreshing={refreshing}
            />

            <StudentFeedback feedback={feedback} />

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Total Mock Sessions</div><div className="text-2xl font-bold text-gray-900 mt-1">{summary.total || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Upcoming</div><div className="text-2xl font-bold text-blue-600 mt-1">{summary.upcoming || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Completed</div><div className="text-2xl font-bold text-emerald-600 mt-1">{summary.completed || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Avg Mock Score</div><div className="text-2xl font-bold text-amber-600 mt-1">{summary.avgScore || 0}%</div></div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <form onSubmit={handleRequestMock} className="bg-white border border-gray-200/80 rounded-2xl p-5 space-y-3 h-fit text-xs">
                    <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2.5">Request Mock Interview Slot</h3>
                    <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Topic / Target Company *" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <input value={form.companyFocus} onChange={(e) => setForm({ ...form, companyFocus: e.target.value })} placeholder="Focus Area (DSA / HR / System Design)" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <div className="grid grid-cols-2 gap-2">
                        <input required type="date" value={form.scheduledDate} onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })} className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                        <input value={form.scheduledTime} onChange={(e) => setForm({ ...form, scheduledTime: e.target.value })} placeholder="Time" className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    </div>
                    <select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl">
                        <option value="Online">Online</option>
                        <option value="In-Person">In-Person</option>
                    </select>
                    <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer">
                        Request Practice Slot
                    </button>
                </form>

                <div className="lg:col-span-2 space-y-3">
                    {loading ? (
                        <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">Loading mock interviews...</div>
                    ) : mocks.length === 0 ? (
                        <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">No mock interviews scheduled yet.</div>
                    ) : mocks.map((m) => (
                        <div key={m._id} className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-xs space-y-1.5 text-xs">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                                <span className="font-bold text-sm text-gray-900">{m.title}</span>
                                <div className="flex items-center gap-2">
                                    {typeof m.score === 'number' && (
                                        <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 font-bold">Score: {m.score}/100</span>
                                    )}
                                    <span className={`px-2.5 py-0.5 rounded-full font-bold ${
                                        m.status === 'Completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'
                                    }`}>{m.status}</span>
                                </div>
                            </div>
                            <p className="text-gray-600">Panel: <strong>{m.interviewerName}</strong> • {m.companyFocus}</p>
                            <p className="text-gray-500">{m.scheduledDate} at {m.scheduledTime} • {m.mode} {m.meetingLinkOrVenue ? `• ${m.meetingLinkOrVenue}` : ''}</p>
                            {m.feedback && <p className="text-emerald-700 bg-emerald-50/70 p-2 rounded-lg mt-1">Mentor Feedback: {m.feedback}</p>}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

/* =========================================================
   4. ATTENDANCE & TRAINING
   ========================================================= */
export const StudentAttendanceTrainingModule = () => {
    const [data, setData] = useState({ driveAttendance: [], bootcamps: [], summary: {} });
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [feedback, setFeedback] = useState(null);

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback(null), 4000);
    };

    const loadData = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/student/ops/attendance-training');
            if (res.data?.success) {
                setData(res.data.data);
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch (err) {
            if (!silent) showFeedback('error', err.response?.data?.error || 'Failed to load attendance & training.');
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

    const handleEnroll = async (bootcampId) => {
        try {
            const res = await api.post(`/student/ops/attendance-training/enroll/${bootcampId}`);
            if (res.data?.success) {
                showFeedback('success', res.data.message);
                loadData(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Enrollment failed.');
        }
    };

    const summary = data.summary || {};

    return (
        <div className="space-y-5">
            <StudentLiveBanner
                title="Attendance & Training"
                subtitle="Monitor your TPO-marked campus drive attendance and enroll in pre-placement training bootcamps."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadData(true)}
                refreshing={refreshing}
            />

            <StudentFeedback feedback={feedback} />

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Attendance Rate</div><div className="text-2xl font-bold text-emerald-600 mt-1">{summary.attendancePercent ?? 100}%</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Drives Attended</div><div className="text-2xl font-bold text-blue-600 mt-1">{summary.presentCount || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Total Registered Drives</div><div className="text-2xl font-bold text-gray-900 mt-1">{summary.totalDrives || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Active Bootcamps</div><div className="text-2xl font-bold text-amber-600 mt-1">{summary.activeBootcamps || 0}</div></div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-white border border-gray-200/80 rounded-2xl p-5 space-y-3">
                    <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2.5">Campus Drive Attendance Log</h3>
                    {loading ? (
                        <p className="text-xs text-gray-500 py-6 text-center">Loading attendance...</p>
                    ) : data.driveAttendance.length === 0 ? (
                        <p className="text-xs text-gray-500 py-6 text-center">No drive attendance entries recorded yet.</p>
                    ) : data.driveAttendance.map((d) => (
                        <div key={d._id} className="p-3 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-between gap-2 text-xs">
                            <div>
                                <div className="font-bold text-gray-900">{d.companyName} — {d.driveTitle}</div>
                                <div className="text-[11px] text-gray-500">{d.round} • {d.date} {d.time}</div>
                            </div>
                            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                d.attendanceStatus === 'Present' ? 'bg-emerald-50 text-emerald-700' : d.attendanceStatus === 'Absent' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
                            }`}>{d.attendanceStatus}</span>
                        </div>
                    ))}
                </div>

                <div className="bg-white border border-gray-200/80 rounded-2xl p-5 space-y-3">
                    <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2.5">Pre-Placement Training Bootcamps</h3>
                    {data.bootcamps.length === 0 ? (
                        <p className="text-xs text-gray-500 py-6 text-center">No training bootcamps currently scheduled by your TPO.</p>
                    ) : data.bootcamps.map((b) => (
                        <div key={b._id} className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-between gap-3 text-xs">
                            <div>
                                <div className="font-bold text-gray-900">{b.title}</div>
                                <div className="text-[11px] text-gray-500">Trainer: {b.trainer} • {b.startDate} to {b.endDate}</div>
                                <div className="text-[11px] text-blue-700 mt-0.5">{b.status} • {b.enrolledStudents} enrolled</div>
                            </div>
                            <button
                                type="button"
                                onClick={() => handleEnroll(b._id)}
                                className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer shrink-0"
                            >
                                Enroll
                            </button>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

/* =========================================================
   5. SKILL GAP ANALYSIS
   ========================================================= */
export const StudentSkillGapModule = () => {
    const [data, setData] = useState({ mySkills: [], targets: [] });
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [feedback, setFeedback] = useState(null);
    const [customSkill, setCustomSkill] = useState('');

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback(null), 4000);
    };

    const loadGap = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/student/ops/skill-gap');
            if (res.data?.success) {
                setData(res.data.data);
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch (err) {
            if (!silent) showFeedback('error', err.response?.data?.error || 'Failed to analyze skill gap.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { loadGap(); }, [loadGap]);
    useEffect(() => {
        if (!live) return;
        const id = setInterval(() => loadGap(true), 5000);
        return () => clearInterval(id);
    }, [live, loadGap]);

    const handleAddSkill = async (skillName) => {
        if (!String(skillName || '').trim()) return;
        try {
            const res = await api.post('/student/ops/skill-gap/add-skill', { skillName: skillName.trim(), level: 'Intermediate' });
            if (res.data?.success) {
                setCustomSkill('');
                showFeedback('success', res.data.message);
                loadGap(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Could not add skill.');
        }
    };

    return (
        <div className="space-y-5">
            <StudentLiveBanner
                title="Skill Gap Analysis"
                subtitle="Compare your verified profile skills against live company drives and target industry roles."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadGap(true)}
                refreshing={refreshing}
            />

            <StudentFeedback feedback={feedback} />

            {/* My Skills Bar */}
            <div className="bg-white border border-gray-200/80 rounded-2xl p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h3 className="text-sm font-bold text-gray-900">Your Verified Profile Skills ({data.mySkills.length})</h3>
                    <div className="flex gap-2 text-xs">
                        <input
                            type="text"
                            value={customSkill}
                            onChange={(e) => setCustomSkill(e.target.value)}
                            placeholder="Add new skill (e.g. Docker)"
                            className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl"
                        />
                        <button type="button" onClick={() => handleAddSkill(customSkill)} className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer">
                            + Add Skill
                        </button>
                    </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                    {data.mySkills.length === 0 ? (
                        <span className="text-xs text-gray-400">No skills added yet. Click any missing skill below or add one above!</span>
                    ) : data.mySkills.map((sk, idx) => (
                        <span key={idx} className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 text-xs font-semibold">
                            {sk.name}
                        </span>
                    ))}
                </div>
            </div>

            {loading ? (
                <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center text-xs text-gray-500">Computing live skill readiness benchmarks...</div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {data.targets.map((t) => (
                        <div key={t.id} className="bg-white border border-gray-200/80 rounded-2xl p-5 shadow-xs space-y-3 text-xs">
                            <div className="flex items-center justify-between gap-2">
                                <div>
                                    <span className="text-[10px] font-bold uppercase text-blue-600">{t.source}</span>
                                    <h4 className="text-sm font-bold text-gray-900">{t.title}</h4>
                                    <p className="text-[11px] text-gray-500">{t.subtitle}</p>
                                </div>
                                <div className="text-right">
                                    <span className={`px-3 py-1 rounded-full font-bold ${
                                        t.matchPercent >= 70 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                                    }`}>
                                        {t.matchPercent}% Match
                                    </span>
                                </div>
                            </div>

                            <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                                <div className="h-full bg-blue-600 rounded-full transition-all" style={{ width: `${t.matchPercent}%` }} />
                            </div>

                            {t.matchedSkills.length > 0 && (
                                <div>
                                    <div className="text-[11px] font-semibold text-emerald-700 mb-1">Matched ({t.matchedSkills.length}):</div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {t.matchedSkills.map((m) => (
                                            <span key={m} className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">{m}</span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {t.missingSkills.length > 0 && (
                                <div>
                                    <div className="text-[11px] font-semibold text-rose-600 mb-1">Missing Skills (click to learn &amp; add):</div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {t.missingSkills.map((ms) => (
                                            <button
                                                key={ms}
                                                type="button"
                                                onClick={() => handleAddSkill(ms)}
                                                className="px-2 py-0.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold cursor-pointer"
                                            >
                                                + {ms}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

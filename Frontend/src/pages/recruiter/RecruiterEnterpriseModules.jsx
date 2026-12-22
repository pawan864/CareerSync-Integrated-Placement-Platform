import React, { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import usePolling from '../../hooks/usePolling';
import { RecruiterLiveBanner, RecruiterFeedback } from './RecruiterHiringOpsModules';
import {
    Building2, Users, Calendar, MessageSquare, BarChart3, Download,
    CreditCard, ShieldCheck, FileCheck, Link2, Trash2, Activity, Plus, CheckCircle2
} from 'lucide-react';

const useSimplePoll = (url) => {
    const [resData, setResData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [feedback, setFeedback] = useState(null);

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback(null), 4000);
    };

    const load = useCallback(async (silent = false, signal) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get(url, { signal });
            if (res.data?.success) {
                setResData(res.data);
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch (err) {
            if (!silent) showFeedback('error', err.response?.data?.error || 'Failed to sync module.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [url]);

    useEffect(() => { load(); }, [load]);
    const pollTick = useCallback((signal) => load(true, signal), [load]);
    usePolling(pollTick, 5000, live, [pollTick]);

    return { resData, loading, refreshing, live, setLive, lastSync, feedback, showFeedback, load };
};

/* 1. CAMPUS RELATIONSHIP CRM */
export const CampusCrmModule = () => {
    const { resData, loading, refreshing, live, setLive, lastSync, feedback, showFeedback, load } = useSimplePoll('/recruiter/ops/colleges-crm');
    const [form, setForm] = useState({ college: '', hrName: '', hrEmail: '', stage: 'Contacted', packageOffered: '', notes: '' });

    const handleAdd = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/recruiter/ops/colleges-crm', form);
            if (res.data?.success) {
                setForm({ college: '', hrName: '', hrEmail: '', stage: 'Contacted', packageOffered: '', notes: '' });
                showFeedback('success', res.data.message);
                load(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to add college.');
        }
    };

    const list = resData?.data || [];
    return (
        <div className="space-y-5">
            <RecruiterLiveBanner title="Campus Relationship CRM" subtitle="Track partner colleges, TPO contacts, MOU status, and upcoming campus engagements." live={live} setLive={setLive} lastSync={lastSync} onRefresh={() => load(true)} refreshing={refreshing} />
            <RecruiterFeedback feedback={feedback} />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <form onSubmit={handleAdd} className="bg-white border border-gray-200 rounded-2xl p-5 space-y-3 h-fit text-xs">
                    <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2">Add Campus Partner</h3>
                    <input required value={form.college} onChange={(e) => setForm({ ...form, college: e.target.value })} placeholder="College / University Name *" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <input value={form.hrName} onChange={(e) => setForm({ ...form, hrName: e.target.value })} placeholder="TPO Coordinator Name" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <input value={form.hrEmail} onChange={(e) => setForm({ ...form, hrEmail: e.target.value })} placeholder="TPO Email" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <select value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl">
                        {['Lead', 'Contacted', 'MOU Signed', 'Drive Scheduled', 'Active Partner'].map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <input value={form.packageOffered} onChange={(e) => setForm({ ...form, packageOffered: e.target.value })} placeholder="Offered CTC (e.g. 12 LPA)" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <button type="submit" className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer">Save Campus Partner</button>
                </form>
                <div className="lg:col-span-2 space-y-3">
                    {loading ? <p className="text-xs text-gray-500">Loading campus CRM...</p> : list.map((c) => (
                        <div key={c._id} className="bg-white border border-gray-200 rounded-2xl p-4 text-xs flex justify-between items-center">
                            <div>
                                <div className="font-bold text-sm text-gray-900">{c.college || c.companyName}</div>
                                <div className="text-gray-500">{c.hrName || 'TPO Cell'} {c.hrEmail ? `• ${c.hrEmail}` : ''} {c.packageOffered ? `• ${c.packageOffered}` : ''}</div>
                            </div>
                            <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-bold">{c.stage}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

/* 2. RECRUITMENT TEAM MANAGEMENT */
export const TeamManagementModule = () => {
    const { resData, loading, refreshing, live, setLive, lastSync, feedback, showFeedback, load } = useSimplePoll('/recruiter/ops/team');
    const [form, setForm] = useState({ name: '', email: '', roleTitle: 'Technical Panelist' });

    const handleAdd = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/recruiter/ops/team', form);
            if (res.data?.success) {
                setForm({ name: '', email: '', roleTitle: 'Technical Panelist' });
                showFeedback('success', res.data.message);
                load(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to add member.');
        }
    };

    const togglePerm = async (m, key) => {
        await api.patch(`/recruiter/ops/team/${m._id}`, {
            permissions: { ...(m.permissions || {}), [key]: !m.permissions?.[key] }
        });
        load(true);
    };

    const removeMember = async (id) => {
        await api.delete(`/recruiter/ops/team/${id}`);
        load(true);
    };

    const list = resData?.data || [];
    return (
        <div className="space-y-5">
            <RecruiterLiveBanner title="Recruitment Team Management" subtitle="Invite hiring managers & panelists and manage role-based recruitment permissions." live={live} setLive={setLive} lastSync={lastSync} onRefresh={() => load(true)} refreshing={refreshing} />
            <RecruiterFeedback feedback={feedback} />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <form onSubmit={handleAdd} className="bg-white border border-gray-200 rounded-2xl p-5 space-y-3 h-fit text-xs">
                    <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2">Add Team Member</h3>
                    <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full Name *" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Work Email *" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <select value={form.roleTitle} onChange={(e) => setForm({ ...form, roleTitle: e.target.value })} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl">
                        {['Hiring Manager', 'Technical Panelist', 'HR Recruiter', 'Campus Lead'].map((r) => <option key={r} value={r}>{r}</option>)}
                    </select>
                    <button type="submit" className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer">Add Member</button>
                </form>
                <div className="lg:col-span-2 space-y-3">
                    {loading ? <p className="text-xs text-gray-500">Loading team...</p> : list.map((m) => (
                        <div key={m._id} className="bg-white border border-gray-200 rounded-2xl p-4 space-y-2 text-xs">
                            <div className="flex justify-between items-center">
                                <div><span className="font-bold text-sm text-gray-900">{m.name}</span> <span className="text-gray-500">({m.email})</span></div>
                                <div className="flex items-center gap-2">
                                    <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold">{m.roleTitle}</span>
                                    <button type="button" onClick={() => removeMember(m._id)} className="text-gray-400 hover:text-rose-600 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                                </div>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {['canShortlist', 'canInterview', 'canMakeOffer', 'canViewBudget'].map((k) => (
                                    <button key={k} type="button" onClick={() => togglePerm(m, k)} className={`px-2.5 py-1 rounded-lg font-bold border cursor-pointer ${m.permissions?.[k] ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-gray-50 text-gray-500 border-gray-200'}`}>
                                        {k}: {m.permissions?.[k] ? 'ON' : 'OFF'}
                                    </button>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

/* 3. RECRUITMENT CALENDAR */
export const RecruitmentCalendarModule = () => {
    const { resData, loading, refreshing, live, setLive, lastSync, load } = useSimplePoll('/recruiter/ops/calendar');
    const events = resData?.events || [];
    return (
        <div className="space-y-5">
            <RecruiterLiveBanner title="Recruitment Calendar" subtitle="Unified live schedule of active job drives, campus interview rounds, and recruitment deadlines." live={live} setLive={setLive} lastSync={lastSync} onRefresh={() => load(true)} refreshing={refreshing} />
            <div className="space-y-3">
                {loading ? <p className="text-xs text-gray-500">Loading calendar...</p> : events.length === 0 ? (
                    <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">No upcoming drives or interviews scheduled.</div>
                ) : events.map((ev) => (
                    <div key={ev._id} className="bg-white border border-gray-200 rounded-2xl p-4 flex justify-between items-center text-xs">
                        <div>
                            <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold text-[10px]">{ev.kind}</span>
                            <div className="font-bold text-sm text-gray-900 mt-1">{ev.title}</div>
                            <div className="text-gray-500">{ev.date} • {ev.time} • {ev.venue}</div>
                        </div>
                        <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold">{ev.status}</span>
                    </div>
                ))}
            </div>
        </div>
    );
};

/* 4. COMMUNICATION CENTER */
export const CommunicationCenterModule = () => {
    const { resData, loading, refreshing, live, setLive, lastSync, feedback, showFeedback, load } = useSimplePoll('/recruiter/ops/communications');
    const [form, setForm] = useState({ title: '', audience: 'tpo', priority: 'medium', description: '' });

    const handleSend = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/recruiter/ops/communications', form);
            if (res.data?.success) {
                setForm({ title: '', audience: 'tpo', priority: 'medium', description: '' });
                showFeedback('success', res.data.message);
                load(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to dispatch message.');
        }
    };

    const msgs = resData?.data || [];
    return (
        <div className="space-y-5">
            <RecruiterLiveBanner title="Communication Center" subtitle="Direct real-time announcements & messages to TPO cells, faculty, or campus candidates." live={live} setLive={setLive} lastSync={lastSync} onRefresh={() => load(true)} refreshing={refreshing} />
            <RecruiterFeedback feedback={feedback} />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <form onSubmit={handleSend} className="bg-white border border-gray-200 rounded-2xl p-5 space-y-3 h-fit text-xs">
                    <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2">Send Campus Message</h3>
                    <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Subject *" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <select value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl">
                        <option value="tpo">TPO Coordinators</option>
                        <option value="student">Candidates / Students</option>
                        <option value="all">All Portals</option>
                    </select>
                    <textarea required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Message details *" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <button type="submit" className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer">Send Broadcast</button>
                </form>
                <div className="lg:col-span-2 space-y-3">
                    {loading ? <p className="text-xs text-gray-500">Loading messages...</p> : msgs.map((m) => (
                        <div key={m._id} className="bg-white border border-gray-200 rounded-2xl p-4 text-xs space-y-1">
                            <div className="flex justify-between">
                                <span className="font-bold text-sm text-gray-900">{m.title}</span>
                                <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold uppercase text-[10px]">{m.audience}</span>
                            </div>
                            <p className="text-gray-600">{m.description}</p>
                            <div className="text-[11px] text-gray-400">{new Date(m.createdAt).toLocaleString()}</div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

/* 5. HIRING FEEDBACK & SURVEYS */
export const HiringFeedbackModule = () => {
    const { resData, loading, refreshing, live, setLive, lastSync, feedback, showFeedback, load } = useSimplePoll('/recruiter/ops/feedback');
    const [form, setForm] = useState({ title: '', rating: 5, feedback: '' });

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/recruiter/ops/feedback', form);
            if (res.data?.success) {
                setForm({ title: '', rating: 5, feedback: '' });
                showFeedback('success', res.data.message);
                load(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to log feedback.');
        }
    };

    const surveys = resData?.data || [];
    return (
        <div className="space-y-5">
            <RecruiterLiveBanner title="Hiring Feedback & Surveys" subtitle="Share post-drive campus experience ratings and review student/TPO recruitment surveys." live={live} setLive={setLive} lastSync={lastSync} onRefresh={() => load(true)} refreshing={refreshing} />
            <RecruiterFeedback feedback={feedback} />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <form onSubmit={handleSubmit} className="bg-white border border-gray-200 rounded-2xl p-5 space-y-3 h-fit text-xs">
                    <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2">Log Campus Drive Feedback</h3>
                    <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Drive / Campus Title *" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <select value={form.rating} onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl">
                        {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★ Experience</option>)}
                    </select>
                    <textarea required rows={3} value={form.feedback} onChange={(e) => setForm({ ...form, feedback: e.target.value })} placeholder="Coordinator & candidate quality feedback *" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <button type="submit" className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer">Submit Feedback</button>
                </form>
                <div className="lg:col-span-2 space-y-3">
                    {loading ? <p className="text-xs text-gray-500">Loading feedback...</p> : surveys.map((s) => (
                        <div key={s._id} className="bg-white border border-gray-200 rounded-2xl p-4 text-xs space-y-1.5">
                            <div className="flex justify-between">
                                <span className="font-bold text-sm text-gray-900">{s.title}</span>
                                <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-bold">{s.responses?.length || 0} Responses</span>
                            </div>
                            {(s.responses || []).slice(-3).map((r, i) => (
                                <div key={i} className="bg-gray-50 p-2 rounded-xl text-[11px] text-gray-700">
                                    <strong>{r.studentName}</strong> ({r.rating} ★): {r.feedback}
                                </div>
                            ))}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

/* 6. RECRUITMENT HISTORY & 7. HIRING ANALYTICS & REPORTS */
export const RecruitmentHistoryModule = () => {
    const { resData, loading, refreshing, live, setLive, lastSync, load } = useSimplePoll('/recruiter/ops/enterprise-analytics');
    const history = resData?.historyDrives || [];
    return (
        <div className="space-y-5">
            <RecruiterLiveBanner title="Recruitment History" subtitle="Historical archive of completed and active campus drives, applicant volumes & selections." live={live} setLive={setLive} lastSync={lastSync} onRefresh={() => load(true)} refreshing={refreshing} />
            <div className="bg-white border border-gray-200 rounded-2xl overflow-x-auto">
                <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50 border-b border-gray-200 text-gray-600 font-bold uppercase text-[10px]">
                        <tr><th className="p-3.5">Drive / Role</th><th className="p-3.5">Type</th><th className="p-3.5">Package</th><th className="p-3.5">Applicants</th><th className="p-3.5">Hires</th><th className="p-3.5">Status</th></tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {loading ? <tr><td colSpan={6} className="p-8 text-center text-gray-500">Loading history...</td></tr> : history.map((h) => (
                            <tr key={h._id}><td className="p-3.5 font-bold text-gray-900">{h.title}</td><td className="p-3.5">{h.type}</td><td className="p-3.5">{h.package || '—'}</td><td className="p-3.5">{h.applicants}</td><td className="p-3.5 font-bold text-emerald-700">{h.selected}</td><td className="p-3.5">{h.status}</td></tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export const HiringAnalyticsReportsModule = () => {
    const { resData, loading, refreshing, live, setLive, lastSync, load } = useSimplePoll('/recruiter/ops/enterprise-analytics');
    const k = resData?.kpis || {};
    const exportCsv = () => {
        if (!resData?.historyDrives) return;
        const rows = [['Role', 'Type', 'Applicants', 'Offers', 'Status'].join(','), ...resData.historyDrives.map((h) => [`"${h.title}"`, h.type, h.applicants, h.selected, h.status].join(','))];
        const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Recruiter_Hiring_Report_${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="space-y-5">
            <RecruiterLiveBanner
                title="Recruitment Analytics & Reports"
                subtitle="Executive recruitment KPIs, conversion percentages, and downloadable CSV drive performance reports."
                live={live} setLive={setLive} lastSync={lastSync} onRefresh={() => load(true)} refreshing={refreshing}
                extra={<button type="button" onClick={exportCsv} className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"><Download className="w-3.5 h-3.5" /><span>Export CSV</span></button>}
            />
            {!loading && (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                    <div className="bg-white border border-gray-200 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Total Drives</div><div className="text-2xl font-bold text-gray-900 mt-1">{k.totalDrives || 0}</div></div>
                    <div className="bg-white border border-gray-200 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Applicants</div><div className="text-2xl font-bold text-indigo-700 mt-1">{k.totalApplicants || 0}</div></div>
                    <div className="bg-white border border-gray-200 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Shortlisted</div><div className="text-2xl font-bold text-blue-600 mt-1">{k.shortlisted || 0}</div></div>
                    <div className="bg-white border border-gray-200 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Interviewing</div><div className="text-2xl font-bold text-amber-600 mt-1">{k.interviewing || 0}</div></div>
                    <div className="bg-white border border-gray-200 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Offers Extended</div><div className="text-2xl font-bold text-emerald-600 mt-1">{k.offersExtended || 0}</div></div>
                    <div className="bg-white border border-gray-200 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Offer Conversion</div><div className="text-2xl font-bold text-purple-700 mt-1">{k.conversionRate || 0}%</div></div>
                </div>
            )}
        </div>
    );
};

/* 8. DIVERSITY & INCLUSION INSIGHTS */
export const DiversityInsightsModule = () => {
    const { resData, loading, refreshing, live, setLive, lastSync, load } = useSimplePoll('/recruiter/ops/enterprise-analytics');
    const div = resData?.diversity || { byGender: [], byBranch: [] };
    return (
        <div className="space-y-5">
            <RecruiterLiveBanner title="Diversity & Inclusion Insights" subtitle="Aggregate, lawful talent pool representation metrics across academic disciplines and demographic cohorts." live={live} setLive={setLive} lastSync={lastSync} onRefresh={() => load(true)} refreshing={refreshing} />
            {!loading && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-2.5 text-xs">
                        <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2">Aggregate Cohort Distribution (Gender)</h3>
                        {div.byGender.map((g) => (
                            <div key={g.label} className="flex justify-between p-2.5 rounded-xl bg-gray-50 border border-gray-100">
                                <span className="font-bold text-gray-800">{g.label}</span>
                                <span className="font-mono font-bold text-indigo-700">{g.count} candidates</span>
                            </div>
                        ))}
                    </div>
                    <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-2.5 text-xs">
                        <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2">Academic Discipline Representation</h3>
                        {div.byBranch.map((b) => (
                            <div key={b.label} className="flex justify-between p-2.5 rounded-xl bg-gray-50 border border-gray-100">
                                <span className="font-bold text-gray-800">{b.label}</span>
                                <span className="font-mono font-bold text-emerald-700">{b.count} candidates</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

/* 9. RECRUITMENT BUDGET TRACKER */
export const BudgetTrackerModule = () => {
    const { resData, loading, refreshing, live, setLive, lastSync, feedback, showFeedback, load } = useSimplePoll('/recruiter/ops/budgets');
    const [form, setForm] = useState({ title: '', category: 'Campus Travel', collegeName: '', allocatedAmount: '', spentAmount: '' });

    const handleAdd = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/recruiter/ops/budgets', form);
            if (res.data?.success) {
                setForm({ title: '', category: 'Campus Travel', collegeName: '', allocatedAmount: '', spentAmount: '' });
                showFeedback('success', res.data.message);
                load(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to add budget.');
        }
    };

    const handleDelete = async (id) => {
        await api.delete(`/recruiter/ops/budgets/${id}`);
        load(true);
    };

    const s = resData?.summary || { allocated: 0, spent: 0, remaining: 0 };
    const list = resData?.data || [];
    return (
        <div className="space-y-5">
            <RecruiterLiveBanner title="Recruitment Budget Tracker" subtitle="Monitor campus hiring budgets, travel expenses, sponsorships & assessment platform spend." live={live} setLive={setLive} lastSync={lastSync} onRefresh={() => load(true)} refreshing={refreshing} />
            <RecruiterFeedback feedback={feedback} />
            <div className="grid grid-cols-3 gap-3">
                <div className="bg-white border border-gray-200 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Total Allocated</div><div className="text-2xl font-bold text-gray-900 mt-1">₹{s.allocated}</div></div>
                <div className="bg-white border border-gray-200 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Spent</div><div className="text-2xl font-bold text-amber-600 mt-1">₹{s.spent}</div></div>
                <div className="bg-white border border-gray-200 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Remaining Balance</div><div className="text-2xl font-bold text-emerald-600 mt-1">₹{s.remaining}</div></div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <form onSubmit={handleAdd} className="bg-white border border-gray-200 rounded-2xl p-5 space-y-3 h-fit text-xs">
                    <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2">Add Budget Line Item</h3>
                    <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Expense Title *" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl">
                        {['Campus Travel', 'Assessment Platform', 'Sponsorship & Talks', 'Branding & Swags', 'Sign-On Bonus', 'Other'].map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <input value={form.collegeName} onChange={(e) => setForm({ ...form, collegeName: e.target.value })} placeholder="Campus Name (optional)" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <div className="grid grid-cols-2 gap-2">
                        <input required type="number" value={form.allocatedAmount} onChange={(e) => setForm({ ...form, allocatedAmount: e.target.value })} placeholder="Allocated ₹ *" className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                        <input required type="number" value={form.spentAmount} onChange={(e) => setForm({ ...form, spentAmount: e.target.value })} placeholder="Spent ₹ *" className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    </div>
                    <button type="submit" className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer">Save Expense</button>
                </form>
                <div className="lg:col-span-2 space-y-3">
                    {loading ? <p className="text-xs text-gray-500">Loading budgets...</p> : list.map((b) => (
                        <div key={b._id} className="bg-white border border-gray-200 rounded-2xl p-4 flex justify-between items-center text-xs">
                            <div>
                                <div className="font-bold text-sm text-gray-900">{b.title} <span className="ml-2 px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px]">{b.category}</span></div>
                                <div className="text-gray-500">Allocated: ₹{b.allocatedAmount} • Spent: ₹{b.spentAmount} {b.collegeName ? `• ${b.collegeName}` : ''}</div>
                            </div>
                            <button type="button" onClick={() => handleDelete(b._id)} className="text-gray-400 hover:text-rose-600 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

/* 10. DOCUMENT VERIFICATION CENTER */
export const DocumentVerificationModule = () => {
    const { resData, loading, refreshing, live, setLive, lastSync, feedback, showFeedback, load } = useSimplePoll('/recruiter/ops/documents');
    const toggleVerify = async (docId) => {
        try {
            const res = await api.patch(`/recruiter/ops/documents/${docId}/verify`);
            if (res.data?.success) {
                showFeedback('success', res.data.message);
                load(true);
            }
        } catch {
            showFeedback('error', 'Verification update failed.');
        }
    };
    const docs = resData?.data || [];
    return (
        <div className="space-y-5">
            <RecruiterLiveBanner title="Document Verification Center" subtitle="Verify candidate transcripts, resumes, ID proofs, and offer eligibility documents in real time." live={live} setLive={setLive} lastSync={lastSync} onRefresh={() => load(true)} refreshing={refreshing} />
            <RecruiterFeedback feedback={feedback} />
            <div className="space-y-3">
                {loading ? <p className="text-xs text-gray-500">Loading candidate documents...</p> : docs.length === 0 ? (
                    <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">No candidate vault documents uploaded yet.</div>
                ) : docs.map((d) => (
                    <div key={d._id} className="bg-white border border-gray-200 rounded-2xl p-4 flex justify-between items-center text-xs">
                        <div>
                            <div className="font-bold text-sm text-gray-900">{d.title} <span className="ml-2 px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px]">{d.docType}</span></div>
                            <div className="text-gray-500">Candidate: {d.student?.name || 'Student'} ({d.student?.email || ''})</div>
                        </div>
                        <button type="button" onClick={() => toggleVerify(d._id)} className={`px-3.5 py-1.5 rounded-xl font-bold cursor-pointer ${d.isVerified ? 'bg-emerald-600 text-white' : 'bg-amber-50 text-amber-800 border border-amber-200'}`}>
                            {d.isVerified ? '✓ Verified' : 'Verify Document'}
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
};

/* 11. AUDIT TRAIL */
export const AuditTrailModule = () => {
    const { resData, loading, refreshing, live, setLive, lastSync, load } = useSimplePoll('/recruiter/ops/audit-trail');
    const logs = resData?.data || [];
    return (
        <div className="space-y-5">
            <RecruiterLiveBanner title="Recruitment Audit Trail" subtitle="Chronological immutable log of shortlisting decisions, interviews, offers, team updates & API actions." live={live} setLive={setLive} lastSync={lastSync} onRefresh={() => load(true)} refreshing={refreshing} />
            <div className="bg-white border border-gray-200 rounded-2xl p-4 space-y-2 max-h-[520px] overflow-y-auto">
                {loading ? <p className="text-xs text-gray-500">Loading audit trail...</p> : logs.length === 0 ? (
                    <p className="text-xs text-gray-500 text-center py-8">No audit actions recorded yet.</p>
                ) : logs.map((l) => (
                    <div key={l._id} className="p-3 rounded-xl bg-gray-50 border border-gray-100 flex justify-between items-center text-xs">
                        <div>
                            <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold text-[10px]">{l.action}</span>
                            <span className="ml-2 font-bold text-gray-900">{l.target}</span>
                            <div className="text-gray-600 mt-0.5">{l.module} • {l.details}</div>
                        </div>
                        <span className="text-[11px] font-mono text-gray-400 shrink-0">{new Date(l.createdAt).toLocaleString()}</span>
                    </div>
                ))}
            </div>
        </div>
    );
};

/* 12. INTEGRATION & API CENTER */
export const IntegrationApiCenterModule = () => {
    const { resData, loading, refreshing, live, setLive, lastSync, feedback, showFeedback, load } = useSimplePoll('/recruiter/ops/integrations');
    const [form, setForm] = useState({ providerName: '', category: 'ATS', endpointUrl: '' });

    const handleAdd = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/recruiter/ops/integrations', form);
            if (res.data?.success) {
                setForm({ providerName: '', category: 'ATS', endpointUrl: '' });
                showFeedback('success', res.data.message);
                load(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to add integration.');
        }
    };

    const toggle = async (id) => {
        const res = await api.patch(`/recruiter/ops/integrations/${id}/toggle`);
        if (res.data?.success) showFeedback('success', res.data.message);
        load(true);
    };

    const remove = async (id) => {
        await api.delete(`/recruiter/ops/integrations/${id}`);
        load(true);
    };

    const list = resData?.data || [];
    return (
        <div className="space-y-5">
            <RecruiterLiveBanner title="Integration & API Center" subtitle="Connect HRMS, ATS webhooks, HackerRank/Codility assessment endpoints, and interview calendars." live={live} setLive={setLive} lastSync={lastSync} onRefresh={() => load(true)} refreshing={refreshing} />
            <RecruiterFeedback feedback={feedback} />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <form onSubmit={handleAdd} className="bg-white border border-gray-200 rounded-2xl p-5 space-y-3 h-fit text-xs">
                    <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2">Add Connector / Webhook</h3>
                    <input required value={form.providerName} onChange={(e) => setForm({ ...form, providerName: e.target.value })} placeholder="Platform Name * (e.g. Lever ATS)" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl">
                        {['HRMS', 'ATS', 'Assessment Platform', 'Calendar & Video'].map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <input value={form.endpointUrl} onChange={(e) => setForm({ ...form, endpointUrl: e.target.value })} placeholder="API / Webhook URL" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-mono" />
                    <button type="submit" className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer">Connect Platform</button>
                </form>
                <div className="lg:col-span-2 space-y-3">
                    {loading ? <p className="text-xs text-gray-500">Loading integrations...</p> : list.map((it) => (
                        <div key={it._id} className="bg-white border border-gray-200 rounded-2xl p-4 flex justify-between items-center text-xs">
                            <div>
                                <div className="font-bold text-sm text-gray-900">{it.providerName} <span className="ml-2 px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px]">{it.category}</span></div>
                                <div className="text-gray-500 font-mono text-[11px]">{it.endpointUrl || 'Internal Webhook'}</div>
                            </div>
                            <div className="flex items-center gap-2">
                                <button type="button" onClick={() => toggle(it._id)} className={`px-3 py-1 rounded-xl font-bold cursor-pointer ${it.status === 'Connected' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-gray-100 text-gray-600 border border-gray-200'}`}>
                                    {it.status}
                                </button>
                                <button type="button" onClick={() => remove(it._id)} className="text-gray-400 hover:text-rose-600 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

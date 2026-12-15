import React, { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import {
    CheckCircle2, AlertTriangle, RefreshCw, Search, Plus, Trash2, Edit3,
    Radio, Filter, CheckSquare, FileText, Download, Award, Briefcase,
    Calendar, Clock, Building2, Mail, Phone, Send, UserCheck, XCircle, Eye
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
   1. STUDENT ELIGIBILITY & SHORTLISTING
   ========================================================= */
export const TpoEligibilityShortlistModule = () => {
    const [students, setStudents] = useState([]);
    const [drives, setDrives] = useState([]);
    const [summary, setSummary] = useState({ total: 0, eligible: 0, disqualified: 0, placed: 0 });
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [feedback, setFeedback] = useState(null);

    const [search, setSearch] = useState('');
    const [minCgpa, setMinCgpa] = useState('');
    const [maxBacklogs, setMaxBacklogs] = useState('');
    const [branchFilter, setBranchFilter] = useState('ALL');
    const [eligFilter, setEligFilter] = useState('ALL');
    const [selectedIds, setSelectedIds] = useState([]);
    const [targetDriveId, setTargetDriveId] = useState('');
    const [roundName, setRoundName] = useState('Shortlisted for Drive');
    const [shortlisting, setShortlisting] = useState(false);

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback(null), 4500);
    };

    const loadData = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/tpo/ops/eligibility');
            if (res.data?.success && res.data.data) {
                setStudents(res.data.data.students || []);
                const drv = res.data.data.drives || [];
                setDrives(drv);
                setTargetDriveId((prev) => prev || drv[0]?._id || '');
                setSummary(res.data.data.summary || {});
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch (err) {
            if (!silent) showFeedback('error', err.response?.data?.error || 'Failed to load eligibility data.');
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

    const branches = Array.from(new Set(students.map((s) => s.branch).filter(Boolean)));

    const filteredStudents = students.filter((s) => {
        if (branchFilter !== 'ALL' && s.branch !== branchFilter) return false;
        if (eligFilter === 'ELIGIBLE' && !s.placementEligible) return false;
        if (eligFilter === 'INELIGIBLE' && s.placementEligible) return false;
        if (minCgpa !== '' && Number(s.cgpa || 0) < Number(minCgpa)) return false;
        if (maxBacklogs !== '' && Number(s.activeBacklogs || 0) > Number(maxBacklogs)) return false;
        if (search.trim()) {
            const q = search.trim().toLowerCase();
            return (
                String(s.name || '').toLowerCase().includes(q) ||
                String(s.email || '').toLowerCase().includes(q) ||
                String(s.studentId || '').toLowerCase().includes(q) ||
                (s.skills || []).some((sk) => sk.toLowerCase().includes(q))
            );
        }
        return true;
    });

    const toggleSelect = (id) => {
        setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    };

    const handleToggleEligibility = async (student) => {
        try {
            const res = await api.patch(`/tpo/ops/eligibility/${student._id}`, {
                placementEligible: !student.placementEligible
            });
            if (res.data?.success) {
                showFeedback('success', res.data.message);
                loadData(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to update eligibility.');
        }
    };

    const handleBulkShortlist = async () => {
        if (!targetDriveId || selectedIds.length === 0) {
            showFeedback('error', 'Select at least one student and a target drive.');
            return;
        }
        setShortlisting(true);
        try {
            const res = await api.post('/tpo/ops/eligibility/shortlist', {
                opportunityId: targetDriveId,
                studentIds: selectedIds,
                roundName
            });
            if (res.data?.success) {
                setSelectedIds([]);
                showFeedback('success', res.data.message);
                loadData(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Shortlisting failed.');
        } finally {
            setShortlisting(false);
        }
    };

    return (
        <div className="space-y-5">
            <TpoLiveBanner
                title="Student Eligibility & Shortlisting"
                subtitle="Filter campus students by CGPA, backlogs, branch & skills, toggle eligibility, and bulk-shortlist directly into live drives."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadData(true)}
                refreshing={refreshing}
            />

            <TpoFeedback feedback={feedback} />

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-xs">
                    <div className="text-[11px] font-semibold text-gray-500">Total Registered Students</div>
                    <div className="text-2xl font-bold text-gray-900 mt-1">{summary.total || 0}</div>
                </div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-xs">
                    <div className="text-[11px] font-semibold text-gray-500">Placement Eligible</div>
                    <div className="text-2xl font-bold text-emerald-600 mt-1">{summary.eligible || 0}</div>
                </div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-xs">
                    <div className="text-[11px] font-semibold text-gray-500">On Hold / Ineligible</div>
                    <div className="text-2xl font-bold text-rose-600 mt-1">{summary.disqualified || 0}</div>
                </div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-xs">
                    <div className="text-[11px] font-semibold text-gray-500">Already Placed</div>
                    <div className="text-2xl font-bold text-blue-700 mt-1">{summary.placed || 0}</div>
                </div>
            </div>

            {/* Filters + Shortlist Action Bar */}
            <div className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-xs space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                    <div className="relative lg:col-span-2">
                        <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search name, ID, email, or skill..."
                            className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl"
                        />
                    </div>
                    <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl">
                        <option value="ALL">All Branches</option>
                        {branches.map((b) => <option key={b} value={b}>{b}</option>)}
                    </select>
                    <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="10"
                        value={minCgpa}
                        onChange={(e) => setMinCgpa(e.target.value)}
                        placeholder="Min CGPA (e.g. 7.0)"
                        className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl"
                    />
                    <input
                        type="number"
                        min="0"
                        value={maxBacklogs}
                        onChange={(e) => setMaxBacklogs(e.target.value)}
                        placeholder="Max Backlogs (e.g. 0)"
                        className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl"
                    />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-100 text-xs">
                    <div className="flex items-center gap-2">
                        <select value={eligFilter} onChange={(e) => setEligFilter(e.target.value)} className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl">
                            <option value="ALL">All Status</option>
                            <option value="ELIGIBLE">Eligible Only</option>
                            <option value="INELIGIBLE">Ineligible Only</option>
                        </select>
                        <button
                            type="button"
                            onClick={() => setSelectedIds(selectedIds.length === filteredStudents.length ? [] : filteredStudents.map((s) => s._id))}
                            className="px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 font-semibold text-gray-700 cursor-pointer"
                        >
                            {selectedIds.length === filteredStudents.length && filteredStudents.length > 0 ? 'Clear Selection' : `Select Filtered (${filteredStudents.length})`}
                        </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <select value={targetDriveId} onChange={(e) => setTargetDriveId(e.target.value)} className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl max-w-xs">
                            <option value="">Select Target Drive...</option>
                            {drives.map((d) => (
                                <option key={d._id} value={d._id}>{d.companyName} — {d.title}</option>
                            ))}
                        </select>
                        <input
                            type="text"
                            value={roundName}
                            onChange={(e) => setRoundName(e.target.value)}
                            placeholder="Round / Stage"
                            className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl w-44"
                        />
                        <button
                            type="button"
                            disabled={shortlisting || selectedIds.length === 0 || !targetDriveId}
                            onClick={handleBulkShortlist}
                            className="px-4 py-1.5 rounded-xl bg-blue-900 hover:bg-blue-950 disabled:opacity-50 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                            <CheckSquare className="w-3.5 h-3.5" />
                            <span>{shortlisting ? 'Shortlisting...' : `Shortlist (${selectedIds.length})`}</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Students Table */}
            <div className="bg-white border border-gray-200/80 rounded-2xl shadow-xs overflow-x-auto">
                <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50 border-b border-gray-200 text-gray-600 font-bold uppercase text-[10px]">
                        <tr>
                            <th className="p-3.5 w-10">Pick</th>
                            <th className="p-3.5">Student</th>
                            <th className="p-3.5">Branch</th>
                            <th className="p-3.5">CGPA / 10th / 12th</th>
                            <th className="p-3.5">Backlogs</th>
                            <th className="p-3.5">Skills</th>
                            <th className="p-3.5">Eligibility</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {loading ? (
                            <tr><td colSpan={7} className="p-8 text-center text-gray-500">Loading student eligibility roster...</td></tr>
                        ) : filteredStudents.length === 0 ? (
                            <tr><td colSpan={7} className="p-8 text-center text-gray-500">No students match the selected criteria.</td></tr>
                        ) : filteredStudents.map((s) => (
                            <tr key={s._id} className="hover:bg-blue-50/30">
                                <td className="p-3.5">
                                    <input
                                        type="checkbox"
                                        checked={selectedIds.includes(s._id)}
                                        onChange={() => toggleSelect(s._id)}
                                        className="cursor-pointer"
                                    />
                                </td>
                                <td className="p-3.5">
                                    <div className="font-bold text-gray-900">{s.name}</div>
                                    <div className="text-[11px] text-gray-500">{s.studentId} • {s.email}</div>
                                </td>
                                <td className="p-3.5 font-medium text-gray-700">{s.branch}</td>
                                <td className="p-3.5 font-mono text-gray-700">
                                    <strong className="text-blue-900">{s.cgpa ? s.cgpa.toFixed(2) : '—'}</strong>
                                    <span className="text-gray-400"> / {s.tenthPercent || '—'}% / {s.twelfthPercent || '—'}%</span>
                                </td>
                                <td className="p-3.5">
                                    <span className={`px-2 py-0.5 rounded-md font-bold ${
                                        s.activeBacklogs === 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                                    }`}>
                                        {s.activeBacklogs}
                                    </span>
                                </td>
                                <td className="p-3.5 max-w-[200px] truncate text-gray-600">
                                    {s.skills?.length > 0 ? s.skills.slice(0, 4).join(', ') : '—'}
                                </td>
                                <td className="p-3.5">
                                    <button
                                        type="button"
                                        onClick={() => handleToggleEligibility(s)}
                                        className={`px-3 py-1 rounded-lg font-bold border cursor-pointer ${
                                            s.placementEligible
                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                : 'bg-rose-50 text-rose-700 border-rose-200'
                                        }`}
                                    >
                                        {s.placementEligible ? 'Eligible' : 'Disqualified'}
                                    </button>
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
   2. RESUME BUILDER & REPOSITORY
   ========================================================= */
export const TpoResumeRepositoryModule = () => {
    const [resumes, setResumes] = useState([]);
    const [summary, setSummary] = useState({ total: 0, completeResumes: 0, withProjects: 0 });
    const [selectedUserId, setSelectedUserId] = useState(null);
    const [search, setSearch] = useState('');
    const [branchFilter, setBranchFilter] = useState('ALL');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [feedback, setFeedback] = useState(null);
    const [editMode, setEditMode] = useState(false);
    const [editForm, setEditForm] = useState({ phone: '', cgpa: '', githubUrl: '', linkedinUrl: '', skillsText: '', targetRolesText: '' });
    const [saving, setSaving] = useState(false);

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback(null), 4000);
    };

    const loadResumes = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/tpo/ops/resumes');
            if (res.data?.success) {
                const list = res.data.data || [];
                setResumes(list);
                setSummary(res.data.summary || {});
                setSelectedUserId((prev) => prev || list[0]?.userId || null);
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch (err) {
            if (!silent) showFeedback('error', err.response?.data?.error || 'Failed to load resume repository.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { loadResumes(); }, [loadResumes]);
    useEffect(() => {
        if (!live) return;
        const id = setInterval(() => loadResumes(true), 5000);
        return () => clearInterval(id);
    }, [live, loadResumes]);

    const filtered = resumes.filter((r) => {
        if (branchFilter !== 'ALL' && r.branch !== branchFilter) return false;
        if (search.trim()) {
            const q = search.trim().toLowerCase();
            return (
                String(r.name || '').toLowerCase().includes(q) ||
                String(r.email || '').toLowerCase().includes(q) ||
                (r.skills || []).some((sk) => String(sk.name || '').toLowerCase().includes(q))
            );
        }
        return true;
    });

    const activeResume = resumes.find((r) => r.userId === selectedUserId) || filtered[0] || null;
    const branches = Array.from(new Set(resumes.map((r) => r.branch).filter(Boolean)));

    const startEditing = () => {
        if (!activeResume) return;
        setEditForm({
            phone: activeResume.phone || '',
            cgpa: activeResume.cgpa || '',
            githubUrl: activeResume.githubUrl || '',
            linkedinUrl: activeResume.linkedinUrl || '',
            skillsText: (activeResume.skills || []).map((s) => s.name).join(', '),
            targetRolesText: (activeResume.targetRoles || []).join(', ')
        });
        setEditMode(true);
    };

    const handleSaveResume = async (e) => {
        e.preventDefault();
        if (!activeResume) return;
        setSaving(true);
        try {
            const parsedSkills = editForm.skillsText.split(',').map((s) => s.trim()).filter(Boolean).map((name) => ({ name, level: 'Intermediate', category: 'Technical' }));
            const parsedRoles = editForm.targetRolesText.split(',').map((s) => s.trim()).filter(Boolean);
            const res = await api.put(`/tpo/ops/resumes/${activeResume.userId}`, {
                phone: editForm.phone,
                cgpa: editForm.cgpa,
                githubUrl: editForm.githubUrl,
                linkedinUrl: editForm.linkedinUrl,
                skills: parsedSkills,
                targetRoles: parsedRoles
            });
            if (res.data?.success) {
                setEditMode(false);
                showFeedback('success', res.data.message);
                loadResumes(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to update student resume.');
        } finally {
            setSaving(false);
        }
    };

    const handleDownloadResumeText = () => {
        if (!activeResume) return;
        const lines = [
            `CAREERSYNC STUDENT RESUME`,
            `========================================`,
            `Name: ${activeResume.name}`,
            `Email: ${activeResume.email}`,
            `Student ID: ${activeResume.studentId}`,
            `Phone: ${activeResume.phone || 'N/A'}`,
            `College: ${activeResume.college || 'N/A'}`,
            `Branch: ${activeResume.branch} | CGPA: ${activeResume.cgpa || 'N/A'}`,
            `10th: ${activeResume.tenthPercent || 'N/A'}% | 12th: ${activeResume.twelfthPercent || 'N/A'}%`,
            ``,
            `SKILLS:`,
            (activeResume.skills || []).map((s) => `- ${s.name} (${s.level || 'Intermediate'})`).join('\n') || 'None listed',
            ``,
            `PROJECTS:`,
            (activeResume.projects || []).map((p) => `- ${p.title}: ${p.description || ''}`).join('\n') || 'None listed',
            ``,
            `CERTIFICATIONS:`,
            (activeResume.certifications || []).map((c) => `- ${c.title} (${c.issuer || ''})`).join('\n') || 'None listed'
        ].join('\n');

        const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${activeResume.name.replace(/\s+/g, '_')}_Resume.txt`;
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="space-y-5">
            <TpoLiveBanner
                title="Resume Builder & Repository"
                subtitle="Browse centralized student CVs, inspect ATS completeness & skills, update profile details, and export resumes for recruiters."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadResumes(true)}
                refreshing={refreshing}
            />

            <TpoFeedback feedback={feedback} />

            <div className="grid grid-cols-3 gap-3">
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-xs">
                    <div className="text-[11px] font-semibold text-gray-500">Total Resumes</div>
                    <div className="text-2xl font-bold text-gray-900 mt-1">{summary.total || 0}</div>
                </div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-xs">
                    <div className="text-[11px] font-semibold text-gray-500">Placement-Ready (70%+)</div>
                    <div className="text-2xl font-bold text-emerald-600 mt-1">{summary.completeResumes || 0}</div>
                </div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-xs">
                    <div className="text-[11px] font-semibold text-gray-500">Verified Projects Added</div>
                    <div className="text-2xl font-bold text-blue-700 mt-1">{summary.withProjects || 0}</div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* Student Resume List */}
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-xs space-y-3">
                    <div className="space-y-2">
                        <div className="relative">
                            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search student or skill..."
                                className="w-full pl-8 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs"
                            />
                        </div>
                        <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} className="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl text-xs">
                            <option value="ALL">All Branches</option>
                            {branches.map((b) => <option key={b} value={b}>{b}</option>)}
                        </select>
                    </div>

                    <div className="space-y-2 max-h-[460px] overflow-y-auto slim-scrollbar">
                        {loading ? (
                            <p className="text-xs text-gray-500 py-8 text-center">Loading repository...</p>
                        ) : filtered.map((r) => (
                            <button
                                key={r.userId}
                                type="button"
                                onClick={() => { setSelectedUserId(r.userId); setEditMode(false); }}
                                className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                                    activeResume?.userId === r.userId
                                        ? 'bg-blue-50 border-blue-300'
                                        : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                                }`}
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-bold text-gray-900 truncate">{r.name}</span>
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">{r.completeness}%</span>
                                </div>
                                <div className="text-[11px] text-gray-500 truncate mt-0.5">{r.branch} • CGPA {r.cgpa || '—'}</div>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Live Resume Preview & Builder */}
                <div className="lg:col-span-2 bg-white border border-gray-200/80 rounded-2xl p-6 shadow-xs space-y-4">
                    {!activeResume ? (
                        <p className="text-xs text-gray-500 py-16 text-center">Select a student from the repository to view or edit their resume.</p>
                    ) : (
                        <>
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
                                <div>
                                    <h3 className="text-lg font-bold text-gray-900">{activeResume.name}</h3>
                                    <p className="text-xs text-gray-500">{activeResume.email} • {activeResume.studentId} • {activeResume.branch}</p>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                    <button
                                        type="button"
                                        onClick={handleDownloadResumeText}
                                        className="px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                                    >
                                        <Download className="w-3.5 h-3.5" />
                                        <span>Export CV</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => (editMode ? setEditMode(false) : startEditing())}
                                        className="px-3 py-1.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                                    >
                                        <Edit3 className="w-3.5 h-3.5" />
                                        <span>{editMode ? 'Cancel Edit' : 'Update CV Data'}</span>
                                    </button>
                                </div>
                            </div>

                            {editMode ? (
                                <form onSubmit={handleSaveResume} className="space-y-3 text-xs">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div>
                                            <label className="font-semibold text-gray-700 block mb-1">Phone</label>
                                            <input type="text" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                                        </div>
                                        <div>
                                            <label className="font-semibold text-gray-700 block mb-1">CGPA</label>
                                            <input type="number" step="0.01" min="0" max="10" value={editForm.cgpa} onChange={(e) => setEditForm({ ...editForm, cgpa: e.target.value })} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                                        </div>
                                        <div>
                                            <label className="font-semibold text-gray-700 block mb-1">GitHub URL</label>
                                            <input type="text" value={editForm.githubUrl} onChange={(e) => setEditForm({ ...editForm, githubUrl: e.target.value })} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                                        </div>
                                        <div>
                                            <label className="font-semibold text-gray-700 block mb-1">LinkedIn URL</label>
                                            <input type="text" value={editForm.linkedinUrl} onChange={(e) => setEditForm({ ...editForm, linkedinUrl: e.target.value })} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="font-semibold text-gray-700 block mb-1">Technical Skills (comma-separated)</label>
                                        <input type="text" value={editForm.skillsText} onChange={(e) => setEditForm({ ...editForm, skillsText: e.target.value })} placeholder="React, Node.js, Python, SQL" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                                    </div>
                                    <div>
                                        <label className="font-semibold text-gray-700 block mb-1">Target Roles (comma-separated)</label>
                                        <input type="text" value={editForm.targetRolesText} onChange={(e) => setEditForm({ ...editForm, targetRolesText: e.target.value })} placeholder="Software Engineer, Data Analyst" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                                    </div>
                                    <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer">
                                        {saving ? 'Saving...' : 'Save Student CV'}
                                    </button>
                                </form>
                            ) : (
                                <div className="space-y-4 text-xs">
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200/70">
                                        <div><span className="text-gray-500 block">CGPA</span><strong className="text-gray-900">{activeResume.cgpa || 'N/A'}</strong></div>
                                        <div><span className="text-gray-500 block">10th %</span><strong className="text-gray-900">{activeResume.tenthPercent || 'N/A'}%</strong></div>
                                        <div><span className="text-gray-500 block">12th %</span><strong className="text-gray-900">{activeResume.twelfthPercent || 'N/A'}%</strong></div>
                                        <div><span className="text-gray-500 block">Phone</span><strong className="text-gray-900">{activeResume.phone || 'N/A'}</strong></div>
                                    </div>

                                    <div>
                                        <h4 className="font-bold text-gray-800 mb-1.5">Verified Skills ({activeResume.skills?.length || 0})</h4>
                                        <div className="flex flex-wrap gap-1.5">
                                            {(activeResume.skills || []).length === 0 ? (
                                                <span className="text-gray-400">No skills added yet.</span>
                                            ) : activeResume.skills.map((sk, idx) => (
                                                <span key={idx} className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 font-semibold">
                                                    {sk.name}
                                                </span>
                                            ))}
                                        </div>
                                    </div>

                                    <div>
                                        <h4 className="font-bold text-gray-800 mb-1.5">Academic & Engineering Projects ({activeResume.projects?.length || 0})</h4>
                                        <div className="space-y-2">
                                            {(activeResume.projects || []).length === 0 ? (
                                                <span className="text-gray-400">No projects uploaded yet.</span>
                                            ) : activeResume.projects.map((p, idx) => (
                                                <div key={idx} className="p-3 rounded-xl bg-gray-50 border border-gray-200">
                                                    <div className="font-bold text-gray-900">{p.title}</div>
                                                    {p.description && <p className="text-gray-600 mt-0.5">{p.description}</p>}
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div>
                                        <h4 className="font-bold text-gray-800 mb-1.5">Certifications ({activeResume.certifications?.length || 0})</h4>
                                        <div className="flex flex-wrap gap-2">
                                            {(activeResume.certifications || []).length === 0 ? (
                                                <span className="text-gray-400">No certifications listed.</span>
                                            ) : activeResume.certifications.map((c, idx) => (
                                                <span key={idx} className="px-3 py-1 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                                                    {c.title} {c.issuer ? `(${c.issuer})` : ''}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

/* =========================================================
   3. MOCK INTERVIEW MANAGEMENT
   ========================================================= */
export const TpoMockInterviewModule = () => {
    const [mocks, setMocks] = useState([]);
    const [students, setStudents] = useState([]);
    const [summary, setSummary] = useState({ total: 0, scheduled: 0, completed: 0, avgScore: 0 });
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [feedback, setFeedback] = useState(null);
    const [form, setForm] = useState({
        title: '', companyFocus: 'DSA & System Design', interviewerName: '', student: '', scheduledDate: new Date().toISOString().slice(0, 10), scheduledTime: '11:00 AM', mode: 'Online', meetingLinkOrVenue: ''
    });
    const [scoreDraft, setScoreDraft] = useState({});

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback(null), 4000);
    };

    const loadMocks = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/tpo/ops/mock-interviews');
            if (res.data?.success) {
                setMocks(res.data.data || []);
                setStudents(res.data.students || []);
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

    const handleCreate = async (e) => {
        e.preventDefault();
        const pickedStudent = students.find((s) => s._id === form.student);
        try {
            const res = await api.post('/tpo/ops/mock-interviews', {
                ...form,
                studentName: pickedStudent?.name || 'Batch Candidate',
                studentEmail: pickedStudent?.email || '',
                branch: pickedStudent?.branch || ''
            });
            if (res.data?.success) {
                setForm({
                    title: '', companyFocus: 'DSA & System Design', interviewerName: '', student: '',
                    scheduledDate: new Date().toISOString().slice(0, 10), scheduledTime: '11:00 AM', mode: 'Online', meetingLinkOrVenue: ''
                });
                showFeedback('success', res.data.message);
                loadMocks(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to schedule mock interview.');
        }
    };

    const handleCompleteScore = async (m) => {
        const draft = scoreDraft[m._id] || {};
        try {
            const res = await api.put(`/tpo/ops/mock-interviews/${m._id}`, {
                status: 'Completed',
                score: draft.score !== undefined ? draft.score : (m.score ?? 80),
                feedback: draft.feedback !== undefined ? draft.feedback : m.feedback
            });
            if (res.data?.success) {
                showFeedback('success', res.data.message);
                loadMocks(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to score session.');
        }
    };

    const handleDelete = async (m) => {
        try {
            await api.delete(`/tpo/ops/mock-interviews/${m._id}`);
            showFeedback('success', 'Mock interview deleted.');
            loadMocks(true);
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Delete failed.');
        }
    };

    return (
        <div className="space-y-5">
            <TpoLiveBanner
                title="Mock Interview Management"
                subtitle="Schedule 1-on-1 mock panels with alumni/faculty, track readiness scores, and record structured feedback."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadMocks(true)}
                refreshing={refreshing}
            />

            <TpoFeedback feedback={feedback} />

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Total Mock Sessions</div><div className="text-2xl font-bold text-gray-900 mt-1">{summary.total || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Upcoming Scheduled</div><div className="text-2xl font-bold text-blue-700 mt-1">{summary.scheduled || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Completed Evaluations</div><div className="text-2xl font-bold text-emerald-600 mt-1">{summary.completed || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Average Score</div><div className="text-2xl font-bold text-amber-600 mt-1">{summary.avgScore || 0}%</div></div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <form onSubmit={handleCreate} className="bg-white border border-gray-200/80 rounded-2xl p-5 space-y-3 h-fit text-xs">
                    <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2.5">Schedule Mock Interview</h3>
                    <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Session Title * (e.g. Amazon SDE Mock)" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <input required value={form.interviewerName} onChange={(e) => setForm({ ...form, interviewerName: e.target.value })} placeholder="Panelist / Mentor Name *" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <select value={form.student} onChange={(e) => setForm({ ...form, student: e.target.value })} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl">
                        <option value="">Select Candidate (Optional)</option>
                        {students.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.email})</option>)}
                    </select>
                    <input value={form.companyFocus} onChange={(e) => setForm({ ...form, companyFocus: e.target.value })} placeholder="Focus Area (DSA / Core / HR)" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <div className="grid grid-cols-2 gap-2">
                        <input required type="date" value={form.scheduledDate} onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })} className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                        <input value={form.scheduledTime} onChange={(e) => setForm({ ...form, scheduledTime: e.target.value })} placeholder="Time (e.g. 11:00 AM)" className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })} className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl">
                            <option value="Online">Online</option>
                            <option value="In-Person">In-Person</option>
                        </select>
                        <input value={form.meetingLinkOrVenue} onChange={(e) => setForm({ ...form, meetingLinkOrVenue: e.target.value })} placeholder="Meet Link / Room" className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    </div>
                    <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold cursor-pointer">
                        Schedule Session
                    </button>
                </form>

                <div className="lg:col-span-2 space-y-3">
                    {loading ? (
                        <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">Loading mock sessions...</div>
                    ) : mocks.length === 0 ? (
                        <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">No mock interviews scheduled yet.</div>
                    ) : mocks.map((m) => {
                        const draft = scoreDraft[m._id] || {};
                        return (
                            <div key={m._id} className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="font-bold text-sm text-gray-900">{m.title}</span>
                                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                            m.status === 'Completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'
                                        }`}>{m.status}</span>
                                        {typeof m.score === 'number' && (
                                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700">Score: {m.score}/100</span>
                                        )}
                                    </div>
                                    <p className="text-xs text-gray-600">
                                        Candidate: <strong>{m.studentName || 'Batch Pool'}</strong> • Panelist: <strong>{m.interviewerName}</strong>
                                    </p>
                                    <p className="text-[11px] text-gray-500">
                                        {m.scheduledDate} at {m.scheduledTime} • {m.mode} {m.meetingLinkOrVenue ? `(${m.meetingLinkOrVenue})` : ''}
                                    </p>
                                    {m.feedback && <p className="text-[11px] text-emerald-700 italic">&ldquo;{m.feedback}&rdquo;</p>}
                                </div>

                                <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs">
                                    <input
                                        type="number"
                                        min="0"
                                        max="100"
                                        placeholder="Score"
                                        value={draft.score ?? m.score ?? ''}
                                        onChange={(e) => setScoreDraft((p) => ({ ...p, [m._id]: { ...draft, score: e.target.value } }))}
                                        className="w-16 px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg"
                                    />
                                    <input
                                        type="text"
                                        placeholder="Feedback remark"
                                        value={draft.feedback ?? m.feedback ?? ''}
                                        onChange={(e) => setScoreDraft((p) => ({ ...p, [m._id]: { ...draft, feedback: e.target.value } }))}
                                        className="w-36 px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg"
                                    />
                                    <button type="button" onClick={() => handleCompleteScore(m)} className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer">
                                        Save Score
                                    </button>
                                    <button type="button" onClick={() => handleDelete(m)} className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 cursor-pointer" title="Delete">
                                        <Trash2 className="w-4 h-4" />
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
   4. COMPANY CRM
   ========================================================= */
const CRM_STAGES = ['Lead', 'Contacted', 'MOU Signed', 'Drive Scheduled', 'Active Partner', 'On Hold'];

export const TpoCompanyCrmModule = () => {
    const [records, setRecords] = useState([]);
    const [summary, setSummary] = useState({ total: 0, activePartners: 0, leads: 0, mouSigned: 0 });
    const [stageFilter, setStageFilter] = useState('ALL');
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [feedback, setFeedback] = useState(null);
    const [form, setForm] = useState({ companyName: '', hrName: '', hrEmail: '', hrPhone: '', industry: 'IT / Software', stage: 'Lead', packageOffered: '', nextFollowUpDate: '' });
    const [noteDraft, setNoteDraft] = useState({});

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback(null), 4000);
    };

    const loadCrm = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/tpo/ops/crm');
            if (res.data?.success) {
                setRecords(res.data.data || []);
                setSummary(res.data.summary || {});
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch (err) {
            if (!silent) showFeedback('error', err.response?.data?.error || 'Failed to load Company CRM.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { loadCrm(); }, [loadCrm]);
    useEffect(() => {
        if (!live) return;
        const id = setInterval(() => loadCrm(true), 5000);
        return () => clearInterval(id);
    }, [live, loadCrm]);

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/tpo/ops/crm', form);
            if (res.data?.success) {
                setForm({ companyName: '', hrName: '', hrEmail: '', hrPhone: '', industry: 'IT / Software', stage: 'Lead', packageOffered: '', nextFollowUpDate: '' });
                showFeedback('success', res.data.message);
                loadCrm(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to add CRM entry.');
        }
    };

    const handleStageChange = async (rec, nextStage) => {
        try {
            const res = await api.put(`/tpo/ops/crm/${rec._id}`, { stage: nextStage });
            if (res.data?.success) {
                showFeedback('success', res.data.message);
                loadCrm(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Update failed.');
        }
    };

    const handleLogInteraction = async (rec) => {
        const note = String(noteDraft[rec._id] || '').trim();
        if (!note) return;
        try {
            const res = await api.put(`/tpo/ops/crm/${rec._id}`, {
                newInteraction: { channel: 'Outreach Call/Email', note }
            });
            if (res.data?.success) {
                setNoteDraft((p) => ({ ...p, [rec._id]: '' }));
                showFeedback('success', `Interaction logged for ${rec.companyName}.`);
                loadCrm(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to log interaction.');
        }
    };

    const handleDelete = async (rec) => {
        try {
            await api.delete(`/tpo/ops/crm/${rec._id}`);
            showFeedback('success', `Removed ${rec.companyName} from CRM.`);
            loadCrm(true);
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Delete failed.');
        }
    };

    const filtered = records.filter((r) => {
        if (stageFilter !== 'ALL' && r.stage !== stageFilter) return false;
        if (search.trim()) {
            const q = search.trim().toLowerCase();
            return (
                String(r.companyName || '').toLowerCase().includes(q) ||
                String(r.hrName || '').toLowerCase().includes(q) ||
                String(r.hrEmail || '').toLowerCase().includes(q)
            );
        }
        return true;
    });

    return (
        <div className="space-y-5">
            <TpoLiveBanner
                title="Company CRM & Recruiter Pipeline"
                subtitle="Manage HR contacts, outreach stages (Lead to Active Partner), follow-up dates, and interaction timelines."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadCrm(true)}
                refreshing={refreshing}
            />

            <TpoFeedback feedback={feedback} />

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Total CRM Accounts</div><div className="text-2xl font-bold text-gray-900 mt-1">{summary.total || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Active / Drive Ready</div><div className="text-2xl font-bold text-emerald-600 mt-1">{summary.activePartners || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">MOU Signed</div><div className="text-2xl font-bold text-blue-700 mt-1">{summary.mouSigned || 0}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">New Leads / Contacted</div><div className="text-2xl font-bold text-amber-600 mt-1">{summary.leads || 0}</div></div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <form onSubmit={handleCreate} className="bg-white border border-gray-200/80 rounded-2xl p-5 space-y-3 h-fit text-xs">
                    <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2.5">Add Corporate Lead / HR Contact</h3>
                    <input required value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} placeholder="Company Name *" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <input value={form.hrName} onChange={(e) => setForm({ ...form, hrName: e.target.value })} placeholder="HR / TA Lead Name" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <input type="email" value={form.hrEmail} onChange={(e) => setForm({ ...form, hrEmail: e.target.value })} placeholder="HR Email" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <input value={form.hrPhone} onChange={(e) => setForm({ ...form, hrPhone: e.target.value })} placeholder="HR Phone" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <div className="grid grid-cols-2 gap-2">
                        <input value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} placeholder="Industry" className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                        <select value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })} className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl">
                            {CRM_STAGES.map((st) => <option key={st} value={st}>{st}</option>)}
                        </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <input value={form.packageOffered} onChange={(e) => setForm({ ...form, packageOffered: e.target.value })} placeholder="CTC (e.g. 12 LPA)" className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                        <input type="date" value={form.nextFollowUpDate} onChange={(e) => setForm({ ...form, nextFollowUpDate: e.target.value })} className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    </div>
                    <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold cursor-pointer">
                        Add to CRM Pipeline
                    </button>
                </form>

                <div className="lg:col-span-2 space-y-3">
                    <div className="flex flex-col sm:flex-row gap-2 text-xs">
                        <div className="relative flex-1">
                            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search company or HR..." className="w-full pl-8 pr-3 py-2 bg-white border border-gray-200 rounded-xl" />
                        </div>
                        <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)} className="px-3 py-2 bg-white border border-gray-200 rounded-xl">
                            <option value="ALL">All Pipeline Stages</option>
                            {CRM_STAGES.map((st) => <option key={st} value={st}>{st}</option>)}
                        </select>
                    </div>

                    {loading ? (
                        <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">Loading Company CRM...</div>
                    ) : filtered.map((rec) => (
                        <div key={rec._id} className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-xs space-y-2.5">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div>
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <Building2 className="w-4 h-4 text-blue-800" />
                                        <span className="font-bold text-sm text-gray-900">{rec.companyName}</span>
                                        <span className="text-[11px] text-gray-500">{rec.industry}</span>
                                        {rec.packageOffered && <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold">{rec.packageOffered}</span>}
                                    </div>
                                    <div className="text-[11px] text-gray-500 mt-0.5 flex flex-wrap gap-3">
                                        {rec.hrName && <span>HR: <strong className="text-gray-700">{rec.hrName}</strong></span>}
                                        {rec.hrEmail && <span>{rec.hrEmail}</span>}
                                        {rec.nextFollowUpDate && <span>Follow-up: {rec.nextFollowUpDate}</span>}
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                    <select
                                        value={rec.stage}
                                        onChange={(e) => handleStageChange(rec, e.target.value)}
                                        className="px-2.5 py-1 bg-blue-50 text-blue-900 border border-blue-200 rounded-lg text-xs font-bold cursor-pointer"
                                    >
                                        {CRM_STAGES.map((st) => <option key={st} value={st}>{st}</option>)}
                                    </select>
                                    <button type="button" onClick={() => handleDelete(rec)} className="p-1.5 text-gray-400 hover:text-rose-600 cursor-pointer" title="Delete">
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>

                            {rec.interactions?.length > 0 && (
                                <div className="bg-gray-50 rounded-xl p-2.5 space-y-1 max-h-24 overflow-y-auto text-[11px]">
                                    {[...rec.interactions].reverse().map((it, i) => (
                                        <div key={i} className="text-gray-600 flex justify-between gap-2">
                                            <span>• {it.note}</span>
                                            <span className="text-gray-400 shrink-0">{new Date(it.loggedAt).toLocaleDateString()}</span>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <div className="flex gap-2 text-xs">
                                <input
                                    type="text"
                                    value={noteDraft[rec._id] || ''}
                                    onChange={(e) => setNoteDraft((p) => ({ ...p, [rec._id]: e.target.value }))}
                                    placeholder="Log outreach note (call, MOU update, drive slot)..."
                                    className="flex-1 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl"
                                />
                                <button type="button" onClick={() => handleLogInteraction(rec)} className="px-3 py-1.5 rounded-xl bg-gray-900 hover:bg-black text-white font-bold cursor-pointer">
                                    Log Note
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

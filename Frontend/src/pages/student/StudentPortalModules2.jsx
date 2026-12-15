import React, { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import {
    CheckCircle2, AlertTriangle, RefreshCw, Radio, Trophy, Plus, Trash2, ExternalLink,
    FolderLock, Upload, Download, FileText, Calendar, Clock, MessageSquare, Star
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
   6. MY ACHIEVEMENTS
   ========================================================= */
export const StudentAchievementsModule = () => {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [feedback, setFeedback] = useState(null);
    const [form, setForm] = useState({ title: '', category: 'Hackathon', issuer: '', level: 'Campus', achievedDate: '', description: '', proofUrl: '' });

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback(null), 4000);
    };

    const loadItems = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/student/ops/achievements');
            if (res.data?.success) {
                setItems(res.data.data || []);
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch (err) {
            if (!silent) showFeedback('error', err.response?.data?.error || 'Failed to load achievements.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { loadItems(); }, [loadItems]);
    useEffect(() => {
        if (!live) return;
        const id = setInterval(() => loadItems(true), 5000);
        return () => clearInterval(id);
    }, [live, loadItems]);

    const handleAdd = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/student/ops/achievements', form);
            if (res.data?.success) {
                setForm({ title: '', category: 'Hackathon', issuer: '', level: 'Campus', achievedDate: '', description: '', proofUrl: '' });
                showFeedback('success', res.data.message);
                loadItems(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Could not add achievement.');
        }
    };

    const handleDelete = async (id) => {
        try {
            await api.delete(`/student/ops/achievements/${id}`);
            showFeedback('success', 'Achievement removed.');
            loadItems(true);
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Delete failed.');
        }
    };

    return (
        <div className="space-y-5">
            <StudentLiveBanner
                title="My Achievements"
                subtitle="Showcase hackathon wins, awards, publications, scholarships, and verified coding ranks in your portfolio."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadItems(true)}
                refreshing={refreshing}
            />

            <StudentFeedback feedback={feedback} />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <form onSubmit={handleAdd} className="bg-white border border-gray-200/80 rounded-2xl p-5 space-y-3 h-fit text-xs">
                    <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2.5">Add New Achievement</h3>
                    <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Achievement Title * (e.g. SIH Finalist)" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <div className="grid grid-cols-2 gap-2">
                        <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl">
                            <option value="Hackathon">Hackathon</option>
                            <option value="Award">Award</option>
                            <option value="Competition">Competition</option>
                            <option value="Publication">Publication</option>
                            <option value="Scholarship">Scholarship</option>
                            <option value="Leadership">Leadership</option>
                        </select>
                        <select value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })} className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl">
                            <option value="Campus">Campus</option>
                            <option value="State">State</option>
                            <option value="National">National</option>
                            <option value="International">International</option>
                        </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <input value={form.issuer} onChange={(e) => setForm({ ...form, issuer: e.target.value })} placeholder="Organizer / Issuer" className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                        <input type="date" value={form.achievedDate} onChange={(e) => setForm({ ...form, achievedDate: e.target.value })} className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    </div>
                    <input value={form.proofUrl} onChange={(e) => setForm({ ...form, proofUrl: e.target.value })} placeholder="Certificate / Proof Link (optional)" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Impact & details" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer">
                        Save Achievement
                    </button>
                </form>

                <div className="lg:col-span-2 space-y-3">
                    {loading ? (
                        <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">Loading achievements...</div>
                    ) : items.length === 0 ? (
                        <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">No achievements added yet. Add your wins on the left!</div>
                    ) : items.map((item) => (
                        <div key={item._id} className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-xs flex items-start justify-between gap-3 text-xs">
                            <div className="space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <Trophy className="w-4 h-4 text-amber-500" />
                                    <span className="font-bold text-sm text-gray-900">{item.title}</span>
                                    <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-bold">{item.category}</span>
                                    <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 text-[10px] font-bold">{item.level}</span>
                                </div>
                                <div className="text-[11px] text-gray-500">
                                    {item.issuer ? `Issued by ${item.issuer}` : ''} {item.achievedDate ? `• ${item.achievedDate}` : ''}
                                </div>
                                {item.description && <p className="text-gray-600">{item.description}</p>}
                                {item.proofUrl && (
                                    <a href={item.proofUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-600 hover:underline font-semibold">
                                        <span>View Proof</span>
                                        <ExternalLink className="w-3 h-3" />
                                    </a>
                                )}
                            </div>
                            <button type="button" onClick={() => handleDelete(item._id)} className="p-1.5 text-gray-400 hover:text-rose-600 cursor-pointer" title="Delete">
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

/* =========================================================
   7. DOCUMENT VAULT
   ========================================================= */
export const StudentDocumentVaultModule = () => {
    const [docs, setDocs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [feedback, setFeedback] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [form, setForm] = useState({ title: '', docType: 'Resume', fileUrl: '', fileName: '', mimeType: '', fileSizeKb: 0, dataUri: '', notes: '' });

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback(null), 4000);
    };

    const loadDocs = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/student/ops/documents');
            if (res.data?.success) {
                setDocs(res.data.data || []);
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch (err) {
            if (!silent) showFeedback('error', err.response?.data?.error || 'Failed to load document vault.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { loadDocs(); }, [loadDocs]);
    useEffect(() => {
        if (!live) return;
        const id = setInterval(() => loadDocs(true), 5000);
        return () => clearInterval(id);
    }, [live, loadDocs]);

    const handleFileSelect = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) {
            showFeedback('error', 'File size must be under 2 MB for direct vault storage (or paste Drive link below).');
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            setForm((p) => ({
                ...p,
                title: p.title || file.name.replace(/\.[^.]+$/, ''),
                fileName: file.name,
                mimeType: file.type,
                fileSizeKb: Math.max(1, Math.round(file.size / 1024)),
                dataUri: String(reader.result || '')
            }));
        };
        reader.readAsDataURL(file);
    };

    const handleUpload = async (e) => {
        e.preventDefault();
        setUploading(true);
        try {
            const res = await api.post('/student/ops/documents', form);
            if (res.data?.success) {
                setForm({ title: '', docType: 'Resume', fileUrl: '', fileName: '', mimeType: '', fileSizeKb: 0, dataUri: '', notes: '' });
                showFeedback('success', res.data.message);
                loadDocs(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Upload failed.');
        } finally {
            setUploading(false);
        }
    };

    const handleDownload = (doc) => {
        const targetHref = doc.dataUri || doc.fileUrl;
        if (!targetHref) return;
        const a = document.createElement('a');
        a.href = targetHref;
        a.download = doc.fileName || doc.title;
        a.target = '_blank';
        a.click();
    };

    const handleDelete = async (id) => {
        try {
            await api.delete(`/student/ops/documents/${id}`);
            showFeedback('success', 'Document removed.');
            loadDocs(true);
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Delete failed.');
        }
    };

    return (
        <div className="space-y-5">
            <StudentLiveBanner
                title="Document Vault"
                subtitle="Securely store resumes, marksheets, semester transcripts, ID proofs, and offer letters in MongoDB."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadDocs(true)}
                refreshing={refreshing}
            />

            <StudentFeedback feedback={feedback} />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <form onSubmit={handleUpload} className="bg-white border border-gray-200/80 rounded-2xl p-5 space-y-3 h-fit text-xs">
                    <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2.5">Upload Document</h3>
                    <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Document Title * (e.g. Sem 7 Transcript)" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <select value={form.docType} onChange={(e) => setForm({ ...form, docType: e.target.value })} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl">
                        <option value="Resume">Resume</option>
                        <option value="10th Marksheet">10th Marksheet</option>
                        <option value="12th Marksheet">12th Marksheet</option>
                        <option value="Semester Transcript">Semester Transcript</option>
                        <option value="ID Proof">ID Proof</option>
                        <option value="Certificate">Certificate</option>
                        <option value="Offer Letter">Offer Letter</option>
                        <option value="Other">Other</option>
                    </select>
                    <label className="w-full px-3 py-2.5 bg-blue-50 border border-dashed border-blue-300 rounded-xl text-blue-700 font-semibold flex items-center justify-center gap-2 cursor-pointer hover:bg-blue-100">
                        <Upload className="w-4 h-4" />
                        <span>{form.fileName ? `${form.fileName} (${form.fileSizeKb} KB)` : 'Select File (PDF/Image < 2MB)'}</span>
                        <input type="file" onChange={handleFileSelect} className="hidden" />
                    </label>
                    <input value={form.fileUrl} onChange={(e) => setForm({ ...form, fileUrl: e.target.value })} placeholder="Or paste Google Drive / Cloud Link" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Notes (optional)" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl" />
                    <button type="submit" disabled={uploading} className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer">
                        {uploading ? 'Saving...' : 'Save to Vault'}
                    </button>
                </form>

                <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3 h-fit">
                    {loading ? (
                        <div className="sm:col-span-2 bg-white border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">Loading document vault...</div>
                    ) : docs.length === 0 ? (
                        <div className="sm:col-span-2 bg-white border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">No documents uploaded yet.</div>
                    ) : docs.map((doc) => (
                        <div key={doc._id} className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-xs flex flex-col justify-between gap-3 text-xs">
                            <div>
                                <div className="flex items-center justify-between gap-2">
                                    <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-bold">{doc.docType}</span>
                                    <span className="text-[10px] text-gray-400 font-mono">
                                        {doc.fileSizeKb ? `${doc.fileSizeKb} KB` : 'External Link'}
                                    </span>
                                </div>
                                <div className="font-bold text-sm text-gray-900 mt-1.5 truncate">{doc.title}</div>
                                {doc.notes && <p className="text-[11px] text-gray-500 mt-0.5">{doc.notes}</p>}
                            </div>
                            <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                                <button
                                    type="button"
                                    onClick={() => handleDownload(doc)}
                                    className="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold inline-flex items-center gap-1 cursor-pointer"
                                >
                                    <Download className="w-3.5 h-3.5" />
                                    <span>Open / Download</span>
                                </button>
                                <button type="button" onClick={() => handleDelete(doc._id)} className="p-1.5 text-gray-400 hover:text-rose-600 cursor-pointer">
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

/* =========================================================
   8. INTERVIEW SCHEDULE
   ========================================================= */
export const StudentInterviewScheduleModule = () => {
    const [data, setData] = useState({ driveSlots: [], mockSlots: [], campusEvents: [] });
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);

    const loadSchedule = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/student/ops/interview-schedule');
            if (res.data?.success) {
                setData(res.data.data);
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch (err) {
            console.error('Failed to load schedule:', err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { loadSchedule(); }, [loadSchedule]);
    useEffect(() => {
        if (!live) return;
        const id = setInterval(() => loadSchedule(true), 5000);
        return () => clearInterval(id);
    }, [live, loadSchedule]);

    const combined = [
        ...(data.driveSlots || []),
        ...(data.mockSlots || []),
        ...(data.campusEvents || [])
    ];

    return (
        <div className="space-y-5">
            <StudentLiveBanner
                title="Interview Schedule"
                subtitle="Unified live timeline of your Campus Drive Interview rounds, Mock Interview slots, and Pre-Placement Events."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadSchedule(true)}
                refreshing={refreshing}
            />

            <div className="grid grid-cols-3 gap-3">
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Drive Interviews</div><div className="text-2xl font-bold text-blue-600 mt-1">{data.driveSlots.length}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Mock Slots</div><div className="text-2xl font-bold text-emerald-600 mt-1">{data.mockSlots.length}</div></div>
                <div className="bg-white border border-gray-200/80 rounded-2xl p-4"><div className="text-[11px] text-gray-500">Campus Placement Events</div><div className="text-2xl font-bold text-amber-600 mt-1">{data.campusEvents.length}</div></div>
            </div>

            {loading ? (
                <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center text-xs text-gray-500">Loading your interview calendar...</div>
            ) : combined.length === 0 ? (
                <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center text-xs text-gray-500">No interviews or campus schedules assigned yet.</div>
            ) : (
                <div className="space-y-3">
                    {combined.map((item) => (
                        <div key={item._id} className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                            <div className="space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-bold">{item.kind}</span>
                                    <span className="font-bold text-sm text-gray-900">{item.title}</span>
                                </div>
                                <p className="text-gray-600">
                                    Round: <strong>{item.round}</strong> • Panel: <strong>{item.panel}</strong>
                                </p>
                                <p className="text-gray-500 inline-flex items-center gap-2">
                                    <Calendar className="w-3.5 h-3.5 text-blue-600" />
                                    <span>{item.date} {item.time ? `• ${item.time}` : ''} • {item.venue}</span>
                                </p>
                            </div>
                            <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[11px] shrink-0">
                                {item.status}
                            </span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

/* =========================================================
   9. FEEDBACK & SURVEYS
   ========================================================= */
export const StudentFeedbackSurveyModule = () => {
    const [surveys, setSurveys] = useState([]);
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

    const loadSurveys = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/student/ops/surveys');
            if (res.data?.success) {
                setSurveys(res.data.data || []);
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

    const handleSubmit = async (survey) => {
        const draft = draftMap[survey._id] || { rating: survey.myResponse?.rating || 5, feedback: survey.myResponse?.feedback || '' };
        try {
            const res = await api.post(`/student/ops/surveys/${survey._id}/submit`, draft);
            if (res.data?.success) {
                showFeedback('success', res.data.message);
                loadSurveys(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Submission failed.');
        }
    };

    return (
        <div className="space-y-5">
            <StudentLiveBanner
                title="Feedback & Surveys"
                subtitle="Rate campus placement drives, pre-placement bootcamps, and mock sessions directly for your TPO cell."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadSurveys(true)}
                refreshing={refreshing}
            />

            <StudentFeedback feedback={feedback} />

            {loading ? (
                <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center text-xs text-gray-500">Loading campus surveys...</div>
            ) : surveys.length === 0 ? (
                <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center text-xs text-gray-500">No active feedback surveys published by TPO right now.</div>
            ) : (
                <div className="space-y-4">
                    {surveys.map((s) => {
                        const draft = draftMap[s._id] || {
                            rating: s.myResponse?.rating || 5,
                            feedback: s.myResponse?.feedback || ''
                        };
                        return (
                            <div key={s._id} className="bg-white border border-gray-200/80 rounded-2xl p-5 shadow-xs space-y-3 text-xs">
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold text-base text-gray-900">{s.title}</span>
                                            <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-bold">{s.category}</span>
                                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                s.status === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'
                                            }`}>{s.status}</span>
                                        </div>
                                        {s.description && <p className="text-gray-600 mt-1">{s.description}</p>}
                                    </div>
                                    {s.myResponse && (
                                        <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                                            Submitted ({s.myResponse.rating} ★)
                                        </span>
                                    )}
                                </div>

                                {s.questions?.length > 0 && (
                                    <div className="bg-gray-50 rounded-xl p-3 space-y-1 text-[11px] text-gray-700">
                                        {s.questions.map((q, idx) => <div key={idx}>• {q}</div>)}
                                    </div>
                                )}

                                {s.status === 'Active' && (
                                    <div className="flex flex-col sm:flex-row gap-2 pt-1">
                                        <select
                                            value={draft.rating}
                                            onChange={(e) => setDraftMap((p) => ({ ...p, [s._id]: { ...draft, rating: Number(e.target.value) } }))}
                                            className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-bold"
                                        >
                                            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★ Rating</option>)}
                                        </select>
                                        <input
                                            type="text"
                                            value={draft.feedback}
                                            onChange={(e) => setDraftMap((p) => ({ ...p, [s._id]: { ...draft, feedback: e.target.value } }))}
                                            placeholder="Share your honest feedback / suggestions..."
                                            className="flex-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => handleSubmit(s)}
                                            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer"
                                        >
                                            {s.myResponse ? 'Update Response' : 'Submit Feedback'}
                                        </button>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

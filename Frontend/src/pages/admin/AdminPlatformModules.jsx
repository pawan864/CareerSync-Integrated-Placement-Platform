import React, { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import {
    HardDrive, Download, RotateCcw, Trash2, Plus, Database, Server, Cpu, Activity,
    CheckCircle2, AlertTriangle, RefreshCw, Search, Upload, FileSpreadsheet, FileJson,
    Sliders, Tag, Edit3, Save, Radio, ShieldCheck, Clock
} from 'lucide-react';

const RealtimeHeader = ({ title, subtitle, live, setLive, intervalLabel = 'LIVE 5s', lastSync, onRefresh, refreshing, extra }) => (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[#121212]/90 border border-gray-800/80 rounded-2xl p-5">
        <div>
            <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-lg font-bold text-white">{title}</h2>
                <button
                    type="button"
                    onClick={() => setLive((v) => !v)}
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                        live
                            ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40'
                            : 'bg-gray-900 text-gray-400 border-gray-700'
                    }`}
                >
                    <Radio className={`w-3 h-3 ${live ? 'animate-pulse text-emerald-400' : 'text-gray-500'}`} />
                    <span>{live ? intervalLabel : 'PAUSED'}</span>
                </button>
                {lastSync && (
                    <span className="text-[11px] text-gray-400 font-mono">
                        Synced {new Date(lastSync).toLocaleTimeString()}
                    </span>
                )}
            </div>
            <p className="text-xs text-gray-400 mt-1">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
            {extra}
            <button
                type="button"
                onClick={onRefresh}
                disabled={refreshing}
                className="px-3.5 py-2 rounded-xl bg-[#0a0a0a] border border-gray-800 hover:border-red-500/40 text-xs font-semibold text-gray-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-red-400' : ''}`} />
                <span>Refresh</span>
            </button>
        </div>
    </div>
);

const FeedbackBanner = ({ feedback }) => {
    if (!feedback) return null;
    return (
        <div className={`px-4 py-2.5 rounded-xl text-xs font-semibold border flex items-center gap-2 ${
            feedback.type === 'success'
                ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40'
                : 'bg-rose-950/60 text-rose-300 border-rose-500/40'
        }`}>
            {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
            <span>{feedback.text}</span>
        </div>
    );
};

/* =========================================================
   4. DATA BACKUP & RECOVERY MODULE
   ========================================================= */
export const DataBackupRecoveryModule = () => {
    const [backups, setBackups] = useState([]);
    const [collections, setCollections] = useState([]);
    const [selectedCols, setSelectedCols] = useState([]);
    const [backupName, setBackupName] = useState('');
    const [backupDesc, setBackupDesc] = useState('');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [creating, setCreating] = useState(false);
    const [restoringId, setRestoringId] = useState(null);
    const [confirmRestore, setConfirmRestore] = useState(null);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [feedback, setFeedback] = useState(null);

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback(null), 5000);
    };

    const loadBackups = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/admin/ops/backups');
            if (res.data?.success) {
                setBackups(res.data.backups || []);
                const cols = res.data.collections || [];
                setCollections(cols);
                setSelectedCols((prev) => (prev.length === 0 ? cols.map((c) => c.key) : prev));
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch (err) {
            if (!silent) showFeedback('error', err.response?.data?.error || 'Failed to load backups.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadBackups();
    }, [loadBackups]);

    useEffect(() => {
        if (!live) return;
        const id = setInterval(() => loadBackups(true), 5000);
        return () => clearInterval(id);
    }, [live, loadBackups]);

    const toggleCollection = (key) => {
        setSelectedCols((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
    };

    const handleCreateBackup = async (e) => {
        e.preventDefault();
        setCreating(true);
        try {
            const res = await api.post('/admin/ops/backups', {
                name: backupName.trim(),
                description: backupDesc.trim(),
                collections: selectedCols
            });
            if (res.data?.success) {
                setBackupName('');
                setBackupDesc('');
                showFeedback('success', res.data.message);
                loadBackups(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Backup creation failed.');
        } finally {
            setCreating(false);
        }
    };

    const handleDownloadBackup = async (backup) => {
        try {
            const res = await api.get(`/admin/ops/backups/${backup._id}/download`);
            if (res.data?.success && res.data.data) {
                const blob = new Blob([JSON.stringify(res.data.data, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${backup.name.replace(/[^a-zA-Z0-9_-]/g, '_')}.json`;
                a.click();
                URL.revokeObjectURL(url);
                showFeedback('success', `Downloaded snapshot '${backup.name}'.`);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to download backup.');
        }
    };

    const handleRestoreBackup = async (backup) => {
        setRestoringId(backup._id);
        setConfirmRestore(null);
        try {
            const res = await api.post(`/admin/ops/backups/${backup._id}/restore`, {});
            if (res.data?.success) {
                showFeedback('success', res.data.message);
                loadBackups(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Restore failed.');
        } finally {
            setRestoringId(null);
        }
    };

    const handleDeleteBackup = async (backup) => {
        try {
            const res = await api.delete(`/admin/ops/backups/${backup._id}`);
            if (res.data?.success) {
                showFeedback('success', res.data.message);
                loadBackups(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Delete failed.');
        }
    };

    const totalLiveRecords = collections.reduce((s, c) => s + (c.count || 0), 0);

    return (
        <div className="space-y-5">
            <RealtimeHeader
                title="Data Backup & Recovery"
                subtitle="Capture live MongoDB point-in-time snapshots, export JSON archives, and restore collections safely."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadBackups(true)}
                refreshing={refreshing}
            />

            <FeedbackBanner feedback={feedback} />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* Create Snapshot Panel */}
                <form onSubmit={handleCreateBackup} className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-gray-800 pb-3">
                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                            <HardDrive className="w-4 h-4 text-red-400" />
                            <span>Create Live Snapshot</span>
                        </h3>
                        <span className="text-[11px] text-gray-400 font-mono">{totalLiveRecords} live docs</span>
                    </div>

                    <div className="space-y-2.5 text-xs">
                        <input
                            type="text"
                            value={backupName}
                            onChange={(e) => setBackupName(e.target.value)}
                            placeholder="Snapshot name (optional)"
                            className="w-full px-3 py-2 rounded-xl bg-[#0a0a0a] border border-gray-800 text-white"
                        />
                        <input
                            type="text"
                            value={backupDesc}
                            onChange={(e) => setBackupDesc(e.target.value)}
                            placeholder="Notes / checkpoint reason"
                            className="w-full px-3 py-2 rounded-xl bg-[#0a0a0a] border border-gray-800 text-white"
                        />
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between text-[11px]">
                            <span className="font-semibold text-gray-300">Collections ({selectedCols.length}/{collections.length})</span>
                            <button
                                type="button"
                                onClick={() => setSelectedCols(selectedCols.length === collections.length ? [] : collections.map((c) => c.key))}
                                className="text-blue-400 hover:underline cursor-pointer"
                            >
                                {selectedCols.length === collections.length ? 'Deselect All' : 'Select All'}
                            </button>
                        </div>
                        <div className="max-h-56 overflow-y-auto slim-scrollbar space-y-1.5 pr-1">
                            {collections.map((c) => (
                                <label key={c.key} className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#0a0a0a] border border-gray-800 text-xs cursor-pointer">
                                    <span className="flex items-center gap-2 text-gray-200 truncate">
                                        <input
                                            type="checkbox"
                                            checked={selectedCols.includes(c.key)}
                                            onChange={() => toggleCollection(c.key)}
                                        />
                                        <span className="truncate">{c.label}</span>
                                    </span>
                                    <span className="text-[11px] font-mono text-gray-400">{c.count}</span>
                                </label>
                            ))}
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={creating || selectedCols.length === 0}
                        className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                        <Plus className="w-4 h-4" />
                        <span>{creating ? 'Capturing Snapshot...' : 'Capture Backup Snapshot'}</span>
                    </button>
                </form>

                {/* Saved Snapshots List */}
                <div className="lg:col-span-2 bg-[#121212]/90 border border-gray-800 rounded-2xl p-5 space-y-3">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-gray-800 pb-3">
                        <Database className="w-4 h-4 text-emerald-400" />
                        <span>Saved MongoDB Recovery Snapshots ({backups.length})</span>
                    </h3>

                    {loading ? (
                        <p className="text-xs text-gray-400 py-8 text-center">Loading backup history...</p>
                    ) : backups.length === 0 ? (
                        <p className="text-xs text-gray-400 py-8 text-center">No backups captured yet. Create your first live snapshot on the left.</p>
                    ) : (
                        <div className="space-y-2.5 max-h-[470px] overflow-y-auto slim-scrollbar">
                            {backups.map((b) => (
                                <div key={b._id} className="p-4 rounded-xl bg-[#0a0a0a] border border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <div className="space-y-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="text-sm font-bold text-white truncate">{b.name}</span>
                                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                                b.status === 'restored' ? 'bg-amber-950/60 text-amber-300' : 'bg-emerald-950/60 text-emerald-300'
                                            }`}>
                                                {b.status}
                                            </span>
                                        </div>
                                        <div className="text-[11px] text-gray-400 flex flex-wrap gap-3">
                                            <span>{b.totalRecords} records</span>
                                            <span>{(b.sizeBytes / 1024).toFixed(1)} KB</span>
                                            <span>{b.collectionsIncluded?.length || 0} collections</span>
                                            <span>{new Date(b.createdAt).toLocaleString()}</span>
                                        </div>
                                        {b.lastRestoredAt && (
                                            <div className="text-[10px] text-amber-300">
                                                Last restored {new Date(b.lastRestoredAt).toLocaleString()} ({b.restoreCount}x)
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                        <button
                                            type="button"
                                            onClick={() => handleDownloadBackup(b)}
                                            className="px-3 py-1.5 rounded-xl bg-[#121212] border border-gray-700 text-xs font-semibold text-gray-200 hover:border-blue-500/40 inline-flex items-center gap-1 cursor-pointer"
                                        >
                                            <Download className="w-3.5 h-3.5 text-blue-400" />
                                            <span>JSON</span>
                                        </button>
                                        <button
                                            type="button"
                                            disabled={restoringId === b._id}
                                            onClick={() => setConfirmRestore(b)}
                                            className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                        >
                                            <RotateCcw className="w-3.5 h-3.5" />
                                            <span>{restoringId === b._id ? 'Restoring...' : 'Restore'}</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDeleteBackup(b)}
                                            className="p-2 rounded-xl bg-rose-950/40 border border-rose-500/30 text-rose-300 hover:bg-rose-600 hover:text-white cursor-pointer"
                                            title="Delete snapshot"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {confirmRestore && (
                <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
                    <div className="bg-[#121212] border border-gray-800 rounded-2xl p-6 max-w-md w-full space-y-4">
                        <h3 className="text-base font-bold text-white flex items-center gap-2">
                            <RotateCcw className="w-5 h-5 text-amber-400" />
                            <span>Confirm Database Recovery?</span>
                        </h3>
                        <p className="text-xs text-gray-300 leading-relaxed">
                            This will restore <strong>{confirmRestore.totalRecords}</strong> records from snapshot{' '}
                            <strong className="text-white">{confirmRestore.name}</strong> into live MongoDB collections (active Administrator credentials remain protected).
                        </p>
                        <div className="flex justify-end gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() => setConfirmRestore(null)}
                                className="px-4 py-2 rounded-xl bg-gray-800 text-xs font-semibold text-gray-200 cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={() => handleRestoreBackup(confirmRestore)}
                                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-xs font-bold text-white cursor-pointer"
                            >
                                Yes, Restore Snapshot
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

/* =========================================================
   6. MASTER DATA MANAGEMENT MODULE
   ========================================================= */
const MASTER_CATEGORIES = [
    { key: 'all', label: 'All Categories' },
    { key: 'skills', label: 'Skills' },
    { key: 'branches', label: 'Academic Branches' },
    { key: 'courses', label: 'Degrees & Courses' },
    { key: 'industries', label: 'Industry Domains' },
    { key: 'job_types', label: 'Job Types' },
    { key: 'locations', label: 'Locations' }
];

export const MasterDataModule = () => {
    const [entries, setEntries] = useState([]);
    const [countsByCat, setCountsByCat] = useState({});
    const [categoryFilter, setCategoryFilter] = useState('all');
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [feedback, setFeedback] = useState(null);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState({ category: 'skills', name: '', code: '', description: '' });

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback(null), 4000);
    };

    const loadMasterData = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/admin/ops/master-data', {
                params: { category: categoryFilter, search }
            });
            if (res.data?.success) {
                setEntries(res.data.data || []);
                setCountsByCat(res.data.countsByCategory || {});
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch (err) {
            if (!silent) showFeedback('error', err.response?.data?.error || 'Failed to fetch master data.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [categoryFilter, search]);

    useEffect(() => {
        loadMasterData();
    }, [loadMasterData]);

    useEffect(() => {
        if (!live) return;
        const id = setInterval(() => loadMasterData(true), 5000);
        return () => clearInterval(id);
    }, [live, loadMasterData]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingId) {
                const res = await api.put(`/admin/ops/master-data/${editingId}`, form);
                if (res.data?.success) {
                    setEditingId(null);
                    setForm({ category: 'skills', name: '', code: '', description: '' });
                    showFeedback('success', res.data.message);
                    loadMasterData(true);
                }
            } else {
                const res = await api.post('/admin/ops/master-data', form);
                if (res.data?.success) {
                    setForm((p) => ({ ...p, name: '', code: '', description: '' }));
                    showFeedback('success', res.data.message);
                    loadMasterData(true);
                }
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to save master entry.');
        }
    };

    const handleToggleActive = async (entry) => {
        try {
            await api.put(`/admin/ops/master-data/${entry._id}`, { isActive: !entry.isActive });
            showFeedback('success', `'${entry.name}' marked ${!entry.isActive ? 'Active' : 'Inactive'}.`);
            loadMasterData(true);
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Update failed.');
        }
    };

    const handleDelete = async (entry) => {
        try {
            await api.delete(`/admin/ops/master-data/${entry._id}`);
            showFeedback('success', `Deleted '${entry.name}'.`);
            loadMasterData(true);
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Delete failed.');
        }
    };

    return (
        <div className="space-y-5">
            <RealtimeHeader
                title="Master Data Management"
                subtitle="Centralized MongoDB taxonomy for Skills, Academic Branches, Courses, Industries, Job Types, and Placement Locations."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadMasterData(true)}
                refreshing={refreshing}
            />

            <FeedbackBanner feedback={feedback} />

            {/* Category Pills */}
            <div className="flex flex-wrap gap-2">
                {MASTER_CATEGORIES.map((cat) => {
                    const active = categoryFilter === cat.key;
                    const count = cat.key === 'all'
                        ? Object.values(countsByCat).reduce((s, c) => s + (c.total || 0), 0)
                        : (countsByCat[cat.key]?.total || 0);
                    return (
                        <button
                            key={cat.key}
                            type="button"
                            onClick={() => setCategoryFilter(cat.key)}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                                active
                                    ? 'bg-red-600 border-red-500 text-white'
                                    : 'bg-[#121212]/90 border-gray-800 text-gray-300 hover:border-gray-700'
                            }`}
                        >
                            {cat.label} ({count})
                        </button>
                    );
                })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <form onSubmit={handleSubmit} className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-5 space-y-3 h-fit">
                    <h3 className="text-sm font-bold text-white border-b border-gray-800 pb-3">
                        {editingId ? 'Edit Master Data Entry' : 'Add Master Data Entry'}
                    </h3>
                    <div className="space-y-2.5 text-xs">
                        <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#0a0a0a] border border-gray-800 text-white">
                            {MASTER_CATEGORIES.filter((c) => c.key !== 'all').map((c) => (
                                <option key={c.key} value={c.key}>{c.label}</option>
                            ))}
                        </select>
                        <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Entry Name * (e.g. TypeScript)" className="w-full px-3 py-2 rounded-xl bg-[#0a0a0a] border border-gray-800 text-white" />
                        <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="Code (e.g. SK-TS)" className="w-full px-3 py-2 rounded-xl bg-[#0a0a0a] border border-gray-800 text-white font-mono" />
                        <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description" className="w-full px-3 py-2 rounded-xl bg-[#0a0a0a] border border-gray-800 text-white" />
                    </div>
                    <div className="flex gap-2">
                        <button type="submit" className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer">
                            {editingId ? 'Save Update' : 'Add Entry'}
                        </button>
                        {editingId && (
                            <button
                                type="button"
                                onClick={() => { setEditingId(null); setForm({ category: 'skills', name: '', code: '', description: '' }); }}
                                className="px-3.5 py-2.5 rounded-xl bg-gray-800 text-xs font-semibold text-gray-200 cursor-pointer"
                            >
                                Cancel
                            </button>
                        )}
                    </div>
                </form>

                <div className="lg:col-span-2 bg-[#121212]/90 border border-gray-800 rounded-2xl p-5 space-y-3">
                    <div className="relative">
                        <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search master records by name, code, or description..."
                            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#0a0a0a] border border-gray-800 text-xs text-white"
                        />
                    </div>

                    <div className="space-y-2 max-h-[460px] overflow-y-auto slim-scrollbar">
                        {loading ? (
                            <p className="text-xs text-gray-400 py-8 text-center">Loading master taxonomy...</p>
                        ) : entries.length === 0 ? (
                            <p className="text-xs text-gray-400 py-8 text-center">No entries found.</p>
                        ) : entries.map((item) => (
                            <div key={item._id} className="p-3 rounded-xl bg-[#0a0a0a] border border-gray-800 flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="text-xs font-bold text-white">{item.name}</span>
                                        {item.code && <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-red-950/40 text-red-300">{item.code}</span>}
                                        <span className="text-[10px] uppercase text-blue-400 font-semibold">{item.category}</span>
                                    </div>
                                    {item.description && <p className="text-[11px] text-gray-400 truncate mt-0.5">{item.description}</p>}
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => handleToggleActive(item)}
                                        className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                                            item.isActive ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/30' : 'bg-gray-900 text-gray-400 border-gray-700'
                                        }`}
                                    >
                                        {item.isActive ? 'Active' : 'Inactive'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setEditingId(item._id);
                                            setForm({ category: item.category, name: item.name, code: item.code || '', description: item.description || '' });
                                        }}
                                        className="p-1.5 rounded-lg text-gray-400 hover:text-white cursor-pointer"
                                        title="Edit"
                                    >
                                        <Edit3 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleDelete(item)}
                                        className="p-1.5 rounded-lg text-gray-400 hover:text-rose-400 cursor-pointer"
                                        title="Delete"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

/* =========================================================
   7. SYSTEM HEALTH MONITORING MODULE
   ========================================================= */
export const SystemHealthModule = () => {
    const [health, setHealth] = useState(null);
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [error, setError] = useState('');

    const sampleHealth = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/admin/ops/system-health');
            if (res.data?.success && res.data.data) {
                const d = res.data.data;
                setHealth(d);
                setError('');
                setHistory((prev) => [
                    ...prev.slice(-19),
                    {
                        time: new Date(d.timestamp).toLocaleTimeString(),
                        dbPingMs: d.database?.pingMs || 0,
                        heapMb: d.memory?.heapUsedMb || 0,
                        lagMs: d.eventLoopLagMs || 0
                    }
                ]);
            }
        } catch (err) {
            setError(err.response?.data?.error || 'Telemetry probe failed.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        sampleHealth();
    }, [sampleHealth]);

    useEffect(() => {
        if (!live) return;
        const id = setInterval(() => sampleHealth(true), 3000);
        return () => clearInterval(id);
    }, [live, sampleHealth]);

    const formatUptime = (sec = 0) => {
        const hrs = Math.floor(sec / 3600);
        const mins = Math.floor((sec % 3600) / 60);
        const secs = sec % 60;
        return `${hrs}h ${mins}m ${secs}s`;
    };

    const maxPing = Math.max(10, ...history.map((h) => h.dbPingMs));

    return (
        <div className="space-y-5">
            <RealtimeHeader
                title="System Health Monitoring"
                subtitle="Live 3-second runtime telemetry from Node.js API server, MongoDB Atlas latency, heap memory, and service probes."
                live={live}
                setLive={setLive}
                intervalLabel="LIVE 3s"
                lastSync={health?.timestamp}
                onRefresh={() => sampleHealth(true)}
                refreshing={refreshing}
            />

            {error && (
                <div className="px-4 py-2.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-300 font-semibold">
                    {error}
                </div>
            )}

            {loading || !health ? (
                <div className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-10 text-center text-xs text-gray-400">
                    Sampling live runtime & MongoDB telemetry...
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        <div className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-4">
                            <div className="text-[11px] text-gray-400">Overall Cluster Status</div>
                            <div className="text-xl font-bold text-emerald-400 mt-1">{health.overallStatus}</div>
                            <div className="text-[11px] text-gray-500 mt-1">Uptime {formatUptime(health.uptimeSeconds)}</div>
                        </div>
                        <div className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-4">
                            <div className="text-[11px] text-gray-400">MongoDB Atlas Ping</div>
                            <div className="text-xl font-bold text-blue-400 mt-1">{health.database?.pingMs} ms</div>
                            <div className="text-[11px] text-gray-500 mt-1">{health.database?.objects} docs across {health.database?.collections} collections</div>
                        </div>
                        <div className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-4">
                            <div className="text-[11px] text-gray-400">Node Heap / RSS Memory</div>
                            <div className="text-xl font-bold text-amber-400 mt-1">{health.memory?.heapUsedMb} MB</div>
                            <div className="text-[11px] text-gray-500 mt-1">RSS: {health.memory?.rssMb} MB • Host RAM: {health.memory?.systemUsedPercent}%</div>
                        </div>
                        <div className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-4">
                            <div className="text-[11px] text-gray-400">Event Loop Lag</div>
                            <div className="text-xl font-bold text-white mt-1">{health.eventLoopLagMs} ms</div>
                            <div className="text-[11px] text-gray-500 mt-1">{health.cpuCount} CPU cores • Open Alerts: {health.activeAlertsCount}</div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                        {/* Service Health Probes */}
                        <div className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-5 space-y-3">
                            <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-gray-800 pb-3">
                                <Server className="w-4 h-4 text-red-400" />
                                <span>Live Service Health Matrix</span>
                            </h3>
                            <div className="space-y-2.5">
                                {(health.services || []).map((svc) => (
                                    <div key={svc.name} className="p-3.5 rounded-xl bg-[#0a0a0a] border border-gray-800 flex items-center justify-between gap-3">
                                        <div>
                                            <div className="text-xs font-bold text-white">{svc.name}</div>
                                            <div className="text-[11px] text-gray-400 mt-0.5">{svc.detail}</div>
                                        </div>
                                        <div className="text-right shrink-0">
                                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                                svc.status === 'Healthy' || svc.status === 'Operational'
                                                    ? 'bg-emerald-950/60 text-emerald-300'
                                                    : 'bg-amber-950/60 text-amber-300'
                                            }`}>
                                                {svc.status}
                                            </span>
                                            <div className="text-[10px] font-mono text-gray-500 mt-1">{svc.latencyMs} ms</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Live Ping Sparkline Bars */}
                        <div className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-5 space-y-4">
                            <div className="flex items-center justify-between border-b border-gray-800 pb-3">
                                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                                    <Activity className="w-4 h-4 text-emerald-400" />
                                    <span>Real-time DB Latency Stream (Last 20 Samples)</span>
                                </h3>
                                <span className="text-[11px] text-gray-400 font-mono">{health.platform}</span>
                            </div>

                            <div className="h-44 flex items-end gap-1.5 px-2 py-3 rounded-xl bg-[#0a0a0a] border border-gray-800">
                                {history.map((pt, idx) => {
                                    const pct = Math.max(10, Math.round((pt.dbPingMs / maxPing) * 100));
                                    return (
                                        <div key={idx} className="flex-1 flex flex-col items-center justify-end h-full group" title={`${pt.time}: ${pt.dbPingMs}ms | Heap ${pt.heapMb}MB`}>
                                            <div
                                                className="w-full rounded-t bg-gradient-to-t from-red-600 to-amber-400 transition-all duration-300"
                                                style={{ height: `${pct}%` }}
                                            />
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="grid grid-cols-3 gap-2 text-center text-xs">
                                <div className="p-2.5 rounded-xl bg-[#0a0a0a] border border-gray-800">
                                    <div className="text-[10px] text-gray-400">DB Data Size</div>
                                    <div className="font-bold text-white mt-0.5">{health.database?.dataSizeMb} MB</div>
                                </div>
                                <div className="p-2.5 rounded-xl bg-[#0a0a0a] border border-gray-800">
                                    <div className="text-[10px] text-gray-400">DB Storage</div>
                                    <div className="font-bold text-white mt-0.5">{health.database?.storageSizeMb} MB</div>
                                </div>
                                <div className="p-2.5 rounded-xl bg-[#0a0a0a] border border-gray-800">
                                    <div className="text-[10px] text-gray-400">Heap Limit</div>
                                    <div className="font-bold text-white mt-0.5">{health.memory?.heapTotalMb} MB</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

/* =========================================================
   8. DATA IMPORT & EXPORT MODULE
   ========================================================= */
const parseSimpleCsv = (csvText) => {
    const lines = csvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) return [];
    const splitCsvLine = (line) => {
        const result = [];
        let current = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (ch === '"') {
                if (inQuotes && line[i + 1] === '"') {
                    current += '"';
                    i++;
                } else {
                    inQuotes = !inQuotes;
                }
            } else if (ch === ',' && !inQuotes) {
                result.push(current.trim());
                current = '';
            } else {
                current += ch;
            }
        }
        result.push(current.trim());
        return result;
    };

    const headers = splitCsvLine(lines[0]);
    return lines.slice(1).map((line) => {
        const values = splitCsvLine(line);
        const row = {};
        headers.forEach((h, i) => {
            if (h) row[h] = values[i] ?? '';
        });
        return row;
    });
};

export const DataImportExportModule = () => {
    const [collections, setCollections] = useState([]);
    const [recentTransfers, setRecentTransfers] = useState([]);
    const [importTarget, setImportTarget] = useState('masterdataentries');
    const [rawPayload, setRawPayload] = useState('');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [importing, setImporting] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [feedback, setFeedback] = useState(null);

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback(null), 5000);
    };

    const loadSummary = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/admin/ops/data-transfer/summary');
            if (res.data?.success) {
                setCollections(res.data.collections || []);
                setRecentTransfers(res.data.recentTransfers || []);
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch (err) {
            if (!silent) showFeedback('error', err.response?.data?.error || 'Failed to load data transfer hub.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadSummary();
    }, [loadSummary]);

    useEffect(() => {
        if (!live) return;
        const id = setInterval(() => loadSummary(true), 5000);
        return () => clearInterval(id);
    }, [live, loadSummary]);

    const handleExport = async (colKey, format) => {
        try {
            const res = await api.get(`/admin/ops/data-transfer/export/${colKey}?format=${format}`);
            if (res.data?.success) {
                const body = format === 'csv' ? (res.data.content || '') : JSON.stringify(res.data.data || [], null, 2);
                const mime = format === 'csv' ? 'text/csv;charset=utf-8;' : 'application/json';
                const blob = new Blob([body], { type: mime });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${colKey}_${new Date().toISOString().slice(0, 10)}.${format}`;
                a.click();
                URL.revokeObjectURL(url);
                showFeedback('success', `Exported ${res.data.count || 0} records from ${colKey} as ${format.toUpperCase()}.`);
                loadSummary(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Export failed.');
        }
    };

    const handleFileUpload = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            setRawPayload(String(reader.result || ''));
        };
        reader.readAsText(file);
    };

    const fillSampleTemplate = () => {
        if (importTarget === 'masterdataentries') {
            setRawPayload(JSON.stringify([
                { category: 'skills', name: 'Docker & Kubernetes', code: 'SK-K8S', description: 'Container orchestration platform', isActive: true },
                { category: 'locations', name: 'Mumbai', code: 'BOM', description: 'Financial & enterprise corridor', isActive: true }
            ], null, 2));
        } else if (importTarget === 'industryroles') {
            setRawPayload(JSON.stringify([
                { title: 'Cloud DevOps Engineer', industry: 'IT', description: 'CI/CD automation, Kubernetes, and cloud infra' }
            ], null, 2));
        } else if (importTarget === 'institutiondepartments') {
            setRawPayload(JSON.stringify([
                { name: 'National Institute of Engineering', institutionCode: 'NIE01', type: 'Engineering College', city: 'Mysuru', state: 'Karnataka', contactEmail: 'tpo@nie.edu' }
            ], null, 2));
        } else {
            setRawPayload(JSON.stringify([
                { title: 'Campus Placement Orientation', message: 'All final-year students report at Seminar Hall A.', audience: 'student', category: 'general', priority: 'medium' }
            ], null, 2));
        }
    };

    const handleImport = async (e) => {
        e.preventDefault();
        const trimmed = rawPayload.trim();
        if (!trimmed) {
            showFeedback('error', 'Paste JSON/CSV content or upload a file first.');
            return;
        }
        let records = [];
        try {
            if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
                const parsed = JSON.parse(trimmed);
                records = Array.isArray(parsed) ? parsed : [parsed];
            } else {
                records = parseSimpleCsv(trimmed);
            }
        } catch (err) {
            showFeedback('error', `Invalid JSON/CSV payload: ${err.message}`);
            return;
        }
        if (records.length === 0) {
            showFeedback('error', 'No valid records parsed from input.');
            return;
        }

        setImporting(true);
        try {
            const res = await api.post('/admin/ops/data-transfer/import', {
                collection: importTarget,
                records
            });
            if (res.data?.success) {
                showFeedback('success', res.data.message);
                setRawPayload('');
                loadSummary(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Import failed.');
        } finally {
            setImporting(false);
        }
    };

    const importableOptions = collections.filter((c) => c.importable);

    return (
        <div className="space-y-5">
            <RealtimeHeader
                title="Data Import & Export"
                subtitle="Bulk import structured JSON or CSV datasets into MongoDB and export live platform collections on demand."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadSummary(true)}
                refreshing={refreshing}
            />

            <FeedbackBanner feedback={feedback} />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Export Collections Panel */}
                <div className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-5 space-y-3">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-gray-800 pb-3">
                        <Download className="w-4 h-4 text-blue-400" />
                        <span>Live Collection Exporter (JSON & CSV)</span>
                    </h3>
                    <div className="space-y-2 max-h-[450px] overflow-y-auto slim-scrollbar">
                        {loading ? (
                            <p className="text-xs text-gray-400 py-6 text-center">Loading export targets...</p>
                        ) : collections.map((col) => (
                            <div key={col.key} className="p-3 rounded-xl bg-[#0a0a0a] border border-gray-800 flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                    <div className="text-xs font-bold text-white truncate">{col.label}</div>
                                    <div className="text-[11px] text-gray-400 font-mono">{col.key} • {col.count} records</div>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => handleExport(col.key, 'json')}
                                        className="px-2.5 py-1.5 rounded-lg bg-[#121212] border border-gray-700 hover:border-blue-500/40 text-[11px] font-bold text-blue-300 inline-flex items-center gap-1 cursor-pointer"
                                    >
                                        <FileJson className="w-3.5 h-3.5" />
                                        <span>JSON</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleExport(col.key, 'csv')}
                                        className="px-2.5 py-1.5 rounded-lg bg-[#121212] border border-gray-700 hover:border-emerald-500/40 text-[11px] font-bold text-emerald-300 inline-flex items-center gap-1 cursor-pointer"
                                    >
                                        <FileSpreadsheet className="w-3.5 h-3.5" />
                                        <span>CSV</span>
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Bulk Import Panel */}
                <form onSubmit={handleImport} className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-5 space-y-3">
                    <div className="flex items-center justify-between border-b border-gray-800 pb-3">
                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                            <Upload className="w-4 h-4 text-emerald-400" />
                            <span>Bulk JSON / CSV Importer</span>
                        </h3>
                        <button
                            type="button"
                            onClick={fillSampleTemplate}
                            className="text-[11px] text-blue-400 hover:underline cursor-pointer"
                        >
                            Load Sample Template
                        </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <select
                            value={importTarget}
                            onChange={(e) => setImportTarget(e.target.value)}
                            className="px-3 py-2 rounded-xl bg-[#0a0a0a] border border-gray-800 text-white"
                        >
                            {(importableOptions.length > 0 ? importableOptions : [
                                { key: 'masterdataentries', label: 'Master Data Entries' },
                                { key: 'industryroles', label: 'Industry Roles & Taxonomy' },
                                { key: 'institutiondepartments', label: 'Institutions & Departments' },
                                { key: 'notifications', label: 'Circulars & Notifications' }
                            ]).map((opt) => (
                                <option key={opt.key} value={opt.key}>{opt.label}</option>
                            ))}
                        </select>

                        <label className="px-3 py-2 rounded-xl bg-[#0a0a0a] border border-gray-800 text-gray-300 cursor-pointer inline-flex items-center justify-center gap-2 hover:border-blue-500/40">
                            <Upload className="w-3.5 h-3.5 text-blue-400" />
                            <span>Upload .JSON / .CSV</span>
                            <input type="file" accept=".json,.csv,.txt" onChange={handleFileUpload} className="hidden" />
                        </label>
                    </div>

                    <textarea
                        rows={10}
                        value={rawPayload}
                        onChange={(e) => setRawPayload(e.target.value)}
                        placeholder='Paste JSON array (e.g. [{"category":"skills","name":"Go"}]) or CSV with header row...'
                        className="w-full p-3 rounded-xl bg-[#0a0a0a] border border-gray-800 text-xs font-mono text-white"
                    />

                    <button
                        type="submit"
                        disabled={importing}
                        className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                        <Upload className="w-4 h-4" />
                        <span>{importing ? 'Importing Batch...' : 'Execute Live Import'}</span>
                    </button>

                    {recentTransfers.length > 0 && (
                        <div className="pt-2 space-y-1.5 border-t border-gray-800">
                            <div className="text-[11px] font-bold text-gray-400">Recent Transfer Logs</div>
                            <div className="max-h-28 overflow-y-auto slim-scrollbar space-y-1">
                                {recentTransfers.slice(0, 5).map((t) => (
                                    <div key={t._id} className="text-[11px] text-gray-300 flex justify-between gap-2">
                                        <span className="truncate">{t.details}</span>
                                        <span className="text-gray-500 font-mono shrink-0">{new Date(t.createdAt).toLocaleTimeString()}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </form>
            </div>
        </div>
    );
};

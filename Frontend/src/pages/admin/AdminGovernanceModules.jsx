import React, { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import {
    Shield, Key, Users, CheckCircle2, AlertTriangle, RefreshCw, Plus, Save,
    Building2, MapPin, Mail, Phone, Edit3, Trash2, Power, Activity, Search,
    Clock, UserCheck, UserX, CheckSquare, GitPullRequest, XCircle, Layers, Radio
} from 'lucide-react';

const RealtimeHeader = ({ title, subtitle, live, setLive, lastSync, onRefresh, refreshing, extra }) => (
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
                    title="Toggle 5-second live polling"
                >
                    <Radio className={`w-3 h-3 ${live ? 'animate-pulse text-emerald-400' : 'text-gray-500'}`} />
                    <span>{live ? 'LIVE 5s' : 'PAUSED'}</span>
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
   1. ROLE & PERMISSION MANAGEMENT MODULE
   ========================================================= */
export const RolePermissionModule = () => {
    const [roles, setRoles] = useState([]);
    const [recentLogs, setRecentLogs] = useState([]);
    const [selectedRole, setSelectedRole] = useState('student');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [feedback, setFeedback] = useState(null);
    const [newPermKey, setNewPermKey] = useState('');
    const [searchPerm, setSearchPerm] = useState('');

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback(null), 4000);
    };

    const loadRoles = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/admin/ops/roles-permissions');
            if (res.data?.success) {
                setRoles(res.data.data || []);
                setRecentLogs(res.data.recentLogs || []);
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch (err) {
            if (!silent) showFeedback('error', err.response?.data?.error || 'Failed to load RBAC matrix.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadRoles();
    }, [loadRoles]);

    useEffect(() => {
        if (!live) return;
        const id = setInterval(() => loadRoles(true), 5000);
        return () => clearInterval(id);
    }, [live, loadRoles]);

    const currentRole = roles.find((r) => r.role === selectedRole) || roles[0];

    const handleTogglePermission = async (permKey) => {
        if (!currentRole) return;
        const updatedPerms = {
            ...(currentRole.permissions || {}),
            [permKey]: !currentRole.permissions?.[permKey]
        };
        setRoles((prev) => prev.map((r) => (r.role === currentRole.role ? { ...r, permissions: updatedPerms } : r)));
        setSaving(true);
        try {
            const res = await api.put(`/admin/ops/roles-permissions/${currentRole.role}`, { permissions: updatedPerms });
            if (res.data?.success) {
                showFeedback('success', `Updated '${permKey}' for ${currentRole.displayName}.`);
                loadRoles(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to save permission.');
            loadRoles(true);
        } finally {
            setSaving(false);
        }
    };

    const handleToggleRoleStatus = async (field) => {
        if (!currentRole) return;
        setSaving(true);
        try {
            const res = await api.put(`/admin/ops/roles-permissions/${currentRole.role}`, {
                [field]: !currentRole[field]
            });
            if (res.data?.success) {
                showFeedback('success', res.data.message);
                loadRoles(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to update role status.');
        } finally {
            setSaving(false);
        }
    };

    const handleAddPermission = async (e) => {
        e.preventDefault();
        if (!currentRole || !newPermKey.trim()) return;
        setSaving(true);
        try {
            const res = await api.post(`/admin/ops/roles-permissions/${currentRole.role}/add-permission`, {
                permissionKey: newPermKey.trim(),
                enabled: true
            });
            if (res.data?.success) {
                setNewPermKey('');
                showFeedback('success', res.data.message);
                loadRoles(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to add custom permission.');
        } finally {
            setSaving(false);
        }
    };

    const permissionEntries = Object.entries(currentRole?.permissions || {}).filter(([k]) =>
        !searchPerm.trim() || k.toLowerCase().includes(searchPerm.trim().toLowerCase())
    );

    return (
        <div className="space-y-5">
            <RealtimeHeader
                title="Role & Permission Management"
                subtitle="Configure real-time RBAC capabilities, custom permission keys, and portal enforcement across all 5 user roles."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadRoles(true)}
                refreshing={refreshing}
            />

            <FeedbackBanner feedback={feedback} />

            {/* Role Selector Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {roles.map((r) => {
                    const active = r.role === (currentRole?.role);
                    const enabledCount = Object.values(r.permissions || {}).filter(Boolean).length;
                    const totalCount = Object.keys(r.permissions || {}).length;
                    return (
                        <button
                            key={r.role}
                            type="button"
                            onClick={() => setSelectedRole(r.role)}
                            className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                                active
                                    ? 'bg-red-950/30 border-red-500/60 shadow-lg'
                                    : 'bg-[#121212]/90 border-gray-800 hover:border-gray-700'
                            }`}
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold uppercase tracking-wider text-red-400">{r.role}</span>
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    r.isEnabled ? 'bg-emerald-950/60 text-emerald-300' : 'bg-rose-950/60 text-rose-300'
                                }`}>
                                    {r.isEnabled ? 'Active' : 'Disabled'}
                                </span>
                            </div>
                            <div className="text-sm font-bold text-white mt-1.5 truncate">{r.displayName}</div>
                            <div className="flex items-center justify-between text-[11px] text-gray-400 mt-2">
                                <span>{r.userCount} accounts</span>
                                <span>{enabledCount}/{totalCount} perms</span>
                            </div>
                        </button>
                    );
                })}
            </div>

            {loading ? (
                <div className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-10 text-center text-xs text-gray-400">
                    Loading Role & Permission Matrix...
                </div>
            ) : currentRole && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                    <div className="lg:col-span-2 bg-[#121212]/90 border border-gray-800 rounded-2xl p-5 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-800 pb-4">
                            <div>
                                <h3 className="text-base font-bold text-white flex items-center gap-2">
                                    <Key className="w-4 h-4 text-red-400" />
                                    <span>{currentRole.displayName} Capabilities</span>
                                </h3>
                                <p className="text-xs text-gray-400 mt-0.5">{currentRole.description}</p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={() => handleToggleRoleStatus('isEnabled')}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                                        currentRole.isEnabled
                                            ? 'bg-emerald-950/50 text-emerald-300 border-emerald-500/40'
                                            : 'bg-rose-950/50 text-rose-300 border-rose-500/40'
                                    }`}
                                >
                                    {currentRole.isEnabled ? 'Role Enabled' : 'Role Disabled'}
                                </button>
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={() => handleToggleRoleStatus('isMaintenance')}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                                        currentRole.isMaintenance
                                            ? 'bg-amber-950/50 text-amber-300 border-amber-500/40'
                                            : 'bg-[#0a0a0a] text-gray-300 border-gray-700'
                                    }`}
                                >
                                    {currentRole.isMaintenance ? 'Maintenance ON' : 'Maintenance OFF'}
                                </button>
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3">
                            <div className="relative flex-1">
                                <Search className="w-3.5 h-3.5 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    value={searchPerm}
                                    onChange={(e) => setSearchPerm(e.target.value)}
                                    placeholder="Filter permission keys..."
                                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#0a0a0a] border border-gray-800 text-xs text-white focus:outline-none focus:border-red-500/50"
                                />
                            </div>
                            <form onSubmit={handleAddPermission} className="flex gap-2">
                                <input
                                    type="text"
                                    value={newPermKey}
                                    onChange={(e) => setNewPermKey(e.target.value)}
                                    placeholder="Add key e.g. canViewOffers"
                                    className="px-3 py-2 rounded-xl bg-[#0a0a0a] border border-gray-800 text-xs text-white focus:outline-none focus:border-red-500/50"
                                />
                                <button
                                    type="submit"
                                    disabled={saving || !newPermKey.trim()}
                                    className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                >
                                    <Plus className="w-3.5 h-3.5" />
                                    <span>Add</span>
                                </button>
                            </form>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {permissionEntries.map(([permKey, allowed]) => (
                                <div
                                    key={permKey}
                                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#0a0a0a] border border-gray-800"
                                >
                                    <div className="min-w-0">
                                        <div className="text-xs font-mono font-semibold text-white truncate">{permKey}</div>
                                        <div className="text-[10px] text-gray-400">
                                            {allowed ? 'Granted to role' : 'Restricted'}
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleTogglePermission(permKey)}
                                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer border transition-colors ${
                                            allowed
                                                ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40'
                                                : 'bg-gray-900 text-gray-400 border-gray-700'
                                        }`}
                                    >
                                        {allowed ? 'ON' : 'OFF'}
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Recent RBAC Changes */}
                    <div className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-5 space-y-3">
                        <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-gray-800 pb-3">
                            <Shield className="w-4 h-4 text-amber-400" />
                            <span>Live RBAC Audit Stream</span>
                        </h3>
                        <div className="space-y-2.5 max-h-[380px] overflow-y-auto slim-scrollbar">
                            {recentLogs.length === 0 ? (
                                <p className="text-xs text-gray-500 py-6 text-center">No permission changes recorded yet.</p>
                            ) : recentLogs.map((log) => (
                                <div key={log._id} className="p-3 rounded-xl bg-[#0a0a0a] border border-gray-800/80 text-xs space-y-1">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="font-bold text-red-400">{log.target}</span>
                                        <span className="text-[10px] text-gray-500 font-mono">
                                            {new Date(log.createdAt).toLocaleTimeString()}
                                        </span>
                                    </div>
                                    <p className="text-[11px] text-gray-300">{log.details}</p>
                                    <p className="text-[10px] text-gray-500">By {log.actorEmail}</p>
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
   2. DEPARTMENT & INSTITUTION MANAGEMENT MODULE
   ========================================================= */
export const DepartmentInstitutionModule = () => {
    const [institutions, setInstitutions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [search, setSearch] = useState('');
    const [feedback, setFeedback] = useState(null);
    const [showAddForm, setShowAddForm] = useState(false);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState({
        name: '', institutionCode: '', type: 'Engineering College', city: '', state: '', tpoName: '', contactEmail: ''
    });
    const [deptDraftByInst, setDeptDraftByInst] = useState({});

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback(null), 4000);
    };

    const loadInstitutions = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/admin/ops/institutions');
            if (res.data?.success) {
                setInstitutions(res.data.data || []);
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch (err) {
            if (!silent) showFeedback('error', err.response?.data?.error || 'Failed to load institutions.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadInstitutions();
    }, [loadInstitutions]);

    useEffect(() => {
        if (!live) return;
        const id = setInterval(() => loadInstitutions(true), 5000);
        return () => clearInterval(id);
    }, [live, loadInstitutions]);

    const handleCreateInstitution = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const res = await api.post('/admin/ops/institutions', form);
            if (res.data?.success) {
                setForm({ name: '', institutionCode: '', type: 'Engineering College', city: '', state: '', tpoName: '', contactEmail: '' });
                setShowAddForm(false);
                showFeedback('success', res.data.message);
                loadInstitutions(true);
            }
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to create institution.');
        } finally {
            setSaving(false);
        }
    };

    const handleToggleInstActive = async (inst) => {
        try {
            await api.put(`/admin/ops/institutions/${inst._id}`, { isActive: !inst.isActive });
            showFeedback('success', `${inst.name} marked ${!inst.isActive ? 'Active' : 'Inactive'}.`);
            loadInstitutions(true);
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to toggle institution.');
        }
    };

    const handleAddDepartment = async (inst) => {
        const draft = deptDraftByInst[inst._id] || {};
        if (!String(draft.name || '').trim()) return;
        const nextDepts = [
            ...(inst.departments || []),
            {
                name: draft.name.trim(),
                code: String(draft.code || draft.name.slice(0, 4)).trim().toUpperCase(),
                hodName: String(draft.hodName || '').trim(),
                intakeCapacity: Number(draft.intakeCapacity || 60),
                isActive: true
            }
        ];
        try {
            await api.put(`/admin/ops/institutions/${inst._id}`, { departments: nextDepts });
            setDeptDraftByInst((prev) => ({ ...prev, [inst._id]: { name: '', code: '', hodName: '', intakeCapacity: 60 } }));
            showFeedback('success', `Department added to ${inst.name}.`);
            loadInstitutions(true);
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to add department.');
        }
    };

    const handleRemoveDepartment = async (inst, deptIndex) => {
        const nextDepts = (inst.departments || []).filter((_, i) => i !== deptIndex);
        try {
            await api.put(`/admin/ops/institutions/${inst._id}`, { departments: nextDepts });
            showFeedback('success', `Department removed from ${inst.name}.`);
            loadInstitutions(true);
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to remove department.');
        }
    };

    const handleDeleteInstitution = async (inst) => {
        try {
            await api.delete(`/admin/ops/institutions/${inst._id}`);
            showFeedback('success', `Deleted ${inst.name}.`);
            loadInstitutions(true);
        } catch (err) {
            showFeedback('error', err.response?.data?.error || 'Failed to delete institution.');
        }
    };

    const filtered = institutions.filter((inst) => {
        if (!search.trim()) return true;
        const q = search.trim().toLowerCase();
        return (
            String(inst.name || '').toLowerCase().includes(q) ||
            String(inst.institutionCode || '').toLowerCase().includes(q) ||
            String(inst.city || '').toLowerCase().includes(q) ||
            (inst.departments || []).some((d) => String(d.name || '').toLowerCase().includes(q))
        );
    });

    const totalDepts = institutions.reduce((sum, i) => sum + (i.departments?.length || 0), 0);
    const totalStudents = institutions.reduce((sum, i) => sum + (i.stats?.students || 0), 0);

    return (
        <div className="space-y-5">
            <RealtimeHeader
                title="Department & Institution Management"
                subtitle="Manage partner universities, institutional codes, TPO contacts, academic departments, and live enrolled member counts."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadInstitutions(true)}
                refreshing={refreshing}
                extra={
                    <button
                        type="button"
                        onClick={() => setShowAddForm((v) => !v)}
                        className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{showAddForm ? 'Close Form' : 'Add Institution'}</span>
                    </button>
                }
            />

            <FeedbackBanner feedback={feedback} />

            {/* Summary KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-4">
                    <div className="text-[11px] text-gray-400">Total Institutions</div>
                    <div className="text-2xl font-bold text-white mt-1">{institutions.length}</div>
                </div>
                <div className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-4">
                    <div className="text-[11px] text-gray-400">Active Institutions</div>
                    <div className="text-2xl font-bold text-emerald-400 mt-1">{institutions.filter((i) => i.isActive).length}</div>
                </div>
                <div className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-4">
                    <div className="text-[11px] text-gray-400">Academic Departments</div>
                    <div className="text-2xl font-bold text-blue-400 mt-1">{totalDepts}</div>
                </div>
                <div className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-4">
                    <div className="text-[11px] text-gray-400">Mapped Students</div>
                    <div className="text-2xl font-bold text-amber-400 mt-1">{totalStudents}</div>
                </div>
            </div>

            {showAddForm && (
                <form onSubmit={handleCreateInstitution} className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-5 space-y-4">
                    <h3 className="text-sm font-bold text-white">Register New Institution</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                        <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Institution Name *" className="px-3 py-2 rounded-xl bg-[#0a0a0a] border border-gray-800 text-white" />
                        <input required value={form.institutionCode} onChange={(e) => setForm({ ...form, institutionCode: e.target.value.toUpperCase() })} placeholder="Institution Code * (e.g. LPU01)" className="px-3 py-2 rounded-xl bg-[#0a0a0a] border border-gray-800 text-white font-mono" />
                        <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="px-3 py-2 rounded-xl bg-[#0a0a0a] border border-gray-800 text-white">
                            <option value="Engineering College">Engineering College</option>
                            <option value="University">University</option>
                            <option value="Autonomous Institute">Autonomous Institute</option>
                            <option value="Business School">Business School</option>
                            <option value="Polytechnic">Polytechnic</option>
                            <option value="Other">Other</option>
                        </select>
                        <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="City" className="px-3 py-2 rounded-xl bg-[#0a0a0a] border border-gray-800 text-white" />
                        <input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} placeholder="State" className="px-3 py-2 rounded-xl bg-[#0a0a0a] border border-gray-800 text-white" />
                        <input value={form.tpoName} onChange={(e) => setForm({ ...form, tpoName: e.target.value })} placeholder="TPO Coordinator Name" className="px-3 py-2 rounded-xl bg-[#0a0a0a] border border-gray-800 text-white" />
                        <input type="email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} placeholder="Official Email" className="px-3 py-2 rounded-xl bg-[#0a0a0a] border border-gray-800 text-white" />
                        <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold cursor-pointer">
                            {saving ? 'Saving...' : 'Create Institution'}
                        </button>
                    </div>
                </form>
            )}

            <div className="relative">
                <Search className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search institutions, codes, cities, or departments..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#121212]/90 border border-gray-800 text-xs text-white focus:outline-none focus:border-red-500/50"
                />
            </div>

            {loading ? (
                <div className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-10 text-center text-xs text-gray-400">
                    Syncing Institutions & Departments from MongoDB...
                </div>
            ) : filtered.length === 0 ? (
                <div className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-10 text-center text-xs text-gray-400">
                    No matching institutions found.
                </div>
            ) : (
                <div className="space-y-4">
                    {filtered.map((inst) => {
                        const draft = deptDraftByInst[inst._id] || { name: '', code: '', hodName: '', intakeCapacity: 60 };
                        return (
                            <div key={inst._id} className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-5 space-y-4">
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-gray-800 pb-3">
                                    <div>
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <Building2 className="w-4 h-4 text-red-400" />
                                            <h3 className="text-base font-bold text-white">{inst.name}</h3>
                                            <span className="px-2 py-0.5 rounded-md bg-red-950/50 border border-red-500/30 text-[11px] font-mono text-red-300">
                                                {inst.institutionCode}
                                            </span>
                                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                inst.isActive ? 'bg-emerald-950/60 text-emerald-300' : 'bg-gray-800 text-gray-400'
                                            }`}>
                                                {inst.isActive ? 'Active' : 'Paused'}
                                            </span>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-gray-400 mt-1">
                                            <span>{inst.type}</span>
                                            {(inst.city || inst.state) && (
                                                <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" />{[inst.city, inst.state].filter(Boolean).join(', ')}</span>
                                            )}
                                            {inst.contactEmail && (
                                                <span className="inline-flex items-center gap-1"><Mail className="w-3 h-3" />{inst.contactEmail}</span>
                                            )}
                                            <span>Students: <strong className="text-white">{inst.stats?.students || 0}</strong></span>
                                            <span>Faculty: <strong className="text-white">{inst.stats?.faculty || 0}</strong></span>
                                            <span>TPOs: <strong className="text-white">{inst.stats?.tpo || 0}</strong></span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                        <button
                                            type="button"
                                            onClick={() => handleToggleInstActive(inst)}
                                            className="px-3 py-1.5 rounded-xl bg-[#0a0a0a] border border-gray-800 text-xs font-semibold text-gray-200 hover:border-amber-500/40 cursor-pointer"
                                        >
                                            {inst.isActive ? 'Deactivate' : 'Activate'}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDeleteInstitution(inst)}
                                            className="p-2 rounded-xl bg-rose-950/40 border border-rose-500/30 text-rose-300 hover:bg-rose-600 hover:text-white cursor-pointer"
                                            title="Delete institution"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                </div>

                                {/* Departments Grid */}
                                <div className="space-y-3">
                                    <div className="text-xs font-bold text-gray-300">
                                        Departments ({inst.departments?.length || 0})
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                                        {(inst.departments || []).map((dept, idx) => (
                                            <div key={`${dept._id || dept.code || idx}`} className="p-3 rounded-xl bg-[#0a0a0a] border border-gray-800 flex items-center justify-between gap-2">
                                                <div className="min-w-0">
                                                    <div className="text-xs font-bold text-white truncate">
                                                        {dept.name} {dept.code ? <span className="text-red-400 font-mono">({dept.code})</span> : ''}
                                                    </div>
                                                    <div className="text-[11px] text-gray-400 mt-0.5">
                                                        {dept.hodName ? `HOD: ${dept.hodName} • ` : ''}
                                                        Intake: {dept.intakeCapacity || 60} • Members: {dept.memberCount || 0}
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveDepartment(inst, idx)}
                                                    className="p-1.5 rounded-lg text-gray-400 hover:text-rose-400 cursor-pointer"
                                                    title="Remove department"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Quick Add Department */}
                                    <div className="flex flex-wrap items-center gap-2 pt-1">
                                        <input
                                            type="text"
                                            value={draft.name || ''}
                                            onChange={(e) => setDeptDraftByInst((prev) => ({ ...prev, [inst._id]: { ...draft, name: e.target.value } }))}
                                            placeholder="New Department Name (e.g. CSE)"
                                            className="flex-1 min-w-[180px] px-3 py-1.5 rounded-xl bg-[#0a0a0a] border border-gray-800 text-xs text-white"
                                        />
                                        <input
                                            type="text"
                                            value={draft.code || ''}
                                            onChange={(e) => setDeptDraftByInst((prev) => ({ ...prev, [inst._id]: { ...draft, code: e.target.value.toUpperCase() } }))}
                                            placeholder="Code"
                                            className="w-24 px-3 py-1.5 rounded-xl bg-[#0a0a0a] border border-gray-800 text-xs text-white font-mono"
                                        />
                                        <input
                                            type="text"
                                            value={draft.hodName || ''}
                                            onChange={(e) => setDeptDraftByInst((prev) => ({ ...prev, [inst._id]: { ...draft, hodName: e.target.value } }))}
                                            placeholder="HOD Name"
                                            className="w-40 px-3 py-1.5 rounded-xl bg-[#0a0a0a] border border-gray-800 text-xs text-white"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => handleAddDepartment(inst)}
                                            className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                                        >
                                            <Plus className="w-3.5 h-3.5" />
                                            <span>Add Dept</span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

/* =========================================================
   3. USER ACTIVITY MONITORING MODULE
   ========================================================= */
export const UserActivityModule = () => {
    const [summary, setSummary] = useState({ onlineRecentlyCount: 0, loginsLast24h: 0, totalAccounts: 0, suspendedAccounts: 0, eventsTracked: 0 });
    const [feed, setFeed] = useState([]);
    const [recentUsers, setRecentUsers] = useState([]);
    const [roleFilter, setRoleFilter] = useState('all');
    const [actionFilter, setActionFilter] = useState('all');
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [feedback, setFeedback] = useState(null);

    const loadActivity = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/admin/ops/user-activity', {
                params: { role: roleFilter, action: actionFilter, search }
            });
            if (res.data?.success) {
                setSummary(res.data.summary || {});
                setFeed(res.data.feed || []);
                setRecentUsers(res.data.recentUsers || []);
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch (err) {
            if (!silent) setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to load user activity.' });
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [roleFilter, actionFilter, search]);

    useEffect(() => {
        loadActivity();
    }, [loadActivity]);

    useEffect(() => {
        if (!live) return;
        const id = setInterval(() => loadActivity(true), 5000);
        return () => clearInterval(id);
    }, [live, loadActivity]);

    const handleToggleUser = async (u) => {
        try {
            const res = await api.patch(`/admin/ops/user-activity/${u._id}/toggle-status`);
            if (res.data?.success) {
                setFeedback({ type: 'success', text: res.data.message });
                setTimeout(() => setFeedback(null), 4000);
                loadActivity(true);
            }
        } catch (err) {
            setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to update account state.' });
        }
    };

    return (
        <div className="space-y-5">
            <RealtimeHeader
                title="User Activity Monitoring"
                subtitle="Real-time login/logout telemetry, live active sessions, operational events, and instant account suspension control."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadActivity(true)}
                refreshing={refreshing}
            />

            <FeedbackBanner feedback={feedback} />

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-4">
                    <div className="text-[11px] text-gray-400">Active (Last 15m)</div>
                    <div className="text-2xl font-bold text-emerald-400 mt-1">{summary.onlineRecentlyCount || 0}</div>
                </div>
                <div className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-4">
                    <div className="text-[11px] text-gray-400">Logins (Last 24h)</div>
                    <div className="text-2xl font-bold text-blue-400 mt-1">{summary.loginsLast24h || 0}</div>
                </div>
                <div className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-4">
                    <div className="text-[11px] text-gray-400">Tracked Events</div>
                    <div className="text-2xl font-bold text-white mt-1">{summary.eventsTracked || 0}</div>
                </div>
                <div className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-4">
                    <div className="text-[11px] text-gray-400">Suspended Accounts</div>
                    <div className="text-2xl font-bold text-rose-400 mt-1">{summary.suspendedAccounts || 0}</div>
                </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                    <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search by email, name, module, or action..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#121212]/90 border border-gray-800 text-xs text-white"
                    />
                </div>
                <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[#121212]/90 border border-gray-800 text-xs text-white">
                    <option value="all">All Roles</option>
                    <option value="student">Student</option>
                    <option value="faculty">Faculty</option>
                    <option value="tpo">TPO</option>
                    <option value="recruiter">Recruiter</option>
                    <option value="admin">Admin</option>
                </select>
                <select value={actionFilter} onChange={(e) => setActionFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[#121212]/90 border border-gray-800 text-xs text-white">
                    <option value="all">All Actions</option>
                    <option value="LOGIN">Login</option>
                    <option value="LOGOUT">Logout</option>
                    <option value="WORKFLOW">Workflow</option>
                    <option value="BACKUP">Backup</option>
                    <option value="IMPORT">Import</option>
                </select>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2 bg-[#121212]/90 border border-gray-800 rounded-2xl p-5 space-y-3">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-gray-800 pb-3">
                        <Activity className="w-4 h-4 text-red-400" />
                        <span>Live Chronological Activity Stream</span>
                    </h3>
                    <div className="space-y-2 max-h-[460px] overflow-y-auto slim-scrollbar">
                        {loading ? (
                            <p className="text-xs text-gray-500 py-8 text-center">Loading activity events...</p>
                        ) : feed.length === 0 ? (
                            <p className="text-xs text-gray-500 py-8 text-center">No matching activity records.</p>
                        ) : feed.map((item) => (
                            <div key={item._id} className="p-3 rounded-xl bg-[#0a0a0a] border border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                                            item.action === 'LOGIN'
                                                ? 'bg-emerald-950/60 text-emerald-300'
                                                : item.action === 'LOGOUT'
                                                ? 'bg-amber-950/60 text-amber-300'
                                                : 'bg-blue-950/60 text-blue-300'
                                        }`}>
                                            {item.action}
                                        </span>
                                        <span className="font-semibold text-white truncate">{item.email}</span>
                                        <span className="text-[10px] uppercase text-red-400 font-bold">{item.role}</span>
                                    </div>
                                    <p className="text-[11px] text-gray-400 mt-1">{item.details}</p>
                                </div>
                                <div className="text-[11px] text-gray-500 font-mono shrink-0">
                                    {item.timestamp ? new Date(item.timestamp).toLocaleString() : '—'}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-5 space-y-3">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-gray-800 pb-3">
                        <Users className="w-4 h-4 text-blue-400" />
                        <span>Active Accounts & Session Control</span>
                    </h3>
                    <div className="space-y-2.5 max-h-[460px] overflow-y-auto slim-scrollbar">
                        {recentUsers.map((u) => (
                            <div key={u._id} className="p-3 rounded-xl bg-[#0a0a0a] border border-gray-800 flex items-center justify-between gap-2 text-xs">
                                <div className="min-w-0">
                                    <div className="font-bold text-white truncate">{u.name}</div>
                                    <div className="text-[11px] text-gray-400 truncate">{u.email}</div>
                                    <div className="text-[10px] text-gray-500 mt-0.5">
                                        {String(u.role || '').toUpperCase()} • {u.lastLogin ? `Last login ${new Date(u.lastLogin).toLocaleDateString()}` : 'Never logged in'}
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleToggleUser(u)}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer shrink-0 ${
                                        u.isActive !== false
                                            ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40'
                                            : 'bg-rose-950/60 text-rose-300 border-rose-500/40'
                                    }`}
                                >
                                    {u.isActive !== false ? 'Active' : 'Suspended'}
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

/* =========================================================
   5. WORKFLOW & APPROVAL MANAGEMENT MODULE
   ========================================================= */
export const WorkflowApprovalModule = () => {
    const [summary, setSummary] = useState({ total: 0, pendingCount: 0, completedCount: 0, pendingUsers: 0, pendingDrives: 0, pendingTickets: 0 });
    const [items, setItems] = useState([]);
    const [kindFilter, setKindFilter] = useState('all');
    const [stageFilter, setStageFilter] = useState('pending');
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [live, setLive] = useState(true);
    const [lastSync, setLastSync] = useState(null);
    const [feedback, setFeedback] = useState(null);
    const [reasonMap, setReasonMap] = useState({});

    const loadWorkflows = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const res = await api.get('/admin/ops/workflows', {
                params: { kind: kindFilter, stage: stageFilter, search }
            });
            if (res.data?.success) {
                setSummary(res.data.summary || {});
                setItems(res.data.items || []);
                setLastSync(res.data.serverTime || new Date().toISOString());
            }
        } catch (err) {
            if (!silent) setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to load workflows.' });
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [kindFilter, stageFilter, search]);

    useEffect(() => {
        loadWorkflows();
    }, [loadWorkflows]);

    useEffect(() => {
        if (!live) return;
        const id = setInterval(() => loadWorkflows(true), 5000);
        return () => clearInterval(id);
    }, [live, loadWorkflows]);

    const handleDecision = async (item, decision) => {
        try {
            const res = await api.patch(`/admin/ops/workflows/${item.kind}/${item.id}`, {
                decision,
                reason: reasonMap[item.id] || ''
            });
            if (res.data?.success) {
                setFeedback({ type: 'success', text: res.data.message });
                setTimeout(() => setFeedback(null), 4000);
                loadWorkflows(true);
            }
        } catch (err) {
            setFeedback({ type: 'error', text: err.response?.data?.error || 'Action failed.' });
        }
    };

    return (
        <div className="space-y-5">
            <RealtimeHeader
                title="Workflow & Approval Management"
                subtitle="Unified live approval queue across Account Verifications, Campus Drives, TPO Escalations, and IGRS Grievances."
                live={live}
                setLive={setLive}
                lastSync={lastSync}
                onRefresh={() => loadWorkflows(true)}
                refreshing={refreshing}
            />

            <FeedbackBanner feedback={feedback} />

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-4">
                    <div className="text-[11px] text-gray-400">Pending Approvals</div>
                    <div className="text-2xl font-bold text-amber-400 mt-1">{summary.pendingCount || 0}</div>
                </div>
                <div className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-4">
                    <div className="text-[11px] text-gray-400">Pending Accounts</div>
                    <div className="text-2xl font-bold text-blue-400 mt-1">{summary.pendingUsers || 0}</div>
                </div>
                <div className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-4">
                    <div className="text-[11px] text-gray-400">Drives / Tickets Open</div>
                    <div className="text-2xl font-bold text-red-400 mt-1">{(summary.pendingDrives || 0) + (summary.pendingTickets || 0)}</div>
                </div>
                <div className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-4">
                    <div className="text-[11px] text-gray-400">Completed Workflows</div>
                    <div className="text-2xl font-bold text-emerald-400 mt-1">{summary.completedCount || 0}</div>
                </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                    <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search workflow title, email, college..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#121212]/90 border border-gray-800 text-xs text-white"
                    />
                </div>
                <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[#121212]/90 border border-gray-800 text-xs text-white">
                    <option value="pending">Pending Queue</option>
                    <option value="completed">Completed</option>
                    <option value="all">All Workflows</option>
                </select>
                <select value={kindFilter} onChange={(e) => setKindFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[#121212]/90 border border-gray-800 text-xs text-white">
                    <option value="all">All Types</option>
                    <option value="user">Account Verifications</option>
                    <option value="opportunity">Drives & Opportunities</option>
                    <option value="tpo_ticket">TPO Support Tickets</option>
                    <option value="grievance">IGRS Grievances</option>
                </select>
            </div>

            <div className="space-y-3">
                {loading ? (
                    <div className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-10 text-center text-xs text-gray-400">
                        Loading Workflow Queue...
                    </div>
                ) : items.length === 0 ? (
                    <div className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-10 text-center text-xs text-gray-400">
                        No workflows matching current filters.
                    </div>
                ) : items.map((item) => (
                    <div key={`${item.kind}_${item.id}`} className="bg-[#121212]/90 border border-gray-800 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="px-2 py-0.5 rounded-md bg-blue-950/60 border border-blue-500/30 text-[10px] font-bold text-blue-300">
                                    {item.kindLabel}
                                </span>
                                <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                                    item.isPending ? 'bg-amber-950/60 text-amber-300' : 'bg-emerald-950/60 text-emerald-300'
                                }`}>
                                    {item.status}
                                </span>
                                <span className="text-[11px] text-gray-500 font-mono">
                                    {item.createdAt ? new Date(item.createdAt).toLocaleString() : ''}
                                </span>
                            </div>
                            <h4 className="text-sm font-bold text-white truncate">{item.title}</h4>
                            <p className="text-xs text-gray-400 truncate">{item.subtitle}</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <input
                                type="text"
                                value={reasonMap[item.id] || ''}
                                onChange={(e) => setReasonMap((prev) => ({ ...prev, [item.id]: e.target.value }))}
                                placeholder="Decision remark (optional)"
                                className="px-3 py-1.5 rounded-xl bg-[#0a0a0a] border border-gray-800 text-xs text-white w-48"
                            />
                            <button
                                type="button"
                                onClick={() => handleDecision(item, 'approve')}
                                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Approve</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => handleDecision(item, 'reject')}
                                className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Reject</span>
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

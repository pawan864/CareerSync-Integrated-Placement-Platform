import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import {
    Plus, Trash2, Save, RotateCcw, ArrowUp, ArrowDown, Eye, EyeOff,
    CheckCircle2, AlertTriangle, Loader2, Upload, Newspaper, Users, Radio
} from 'lucide-react';

export const PLACEMENT_SHOWCASE_CACHE_KEY = 'careersync_placement_showcase_cache';
export const PLACEMENT_SHOWCASE_SYNC_KEY = 'careersync_placement_showcase_sync';

const BADGE_PRESETS = ['', 'NEW', 'FLASH', 'UPDATE', 'URGENT'];

const getBadgeClasses = (badge = '') => {
    const upper = String(badge).toUpperCase();
    if (upper === 'NEW') return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40';
    if (upper === 'FLASH') return 'bg-amber-500/15 text-amber-300 border-amber-500/40';
    if (upper === 'URGENT') return 'bg-rose-500/15 text-rose-300 border-rose-500/40';
    if (upper) return 'bg-blue-500/15 text-blue-300 border-blue-500/40';
    return 'bg-gray-800 text-gray-400 border-gray-700';
};

const emptyStudent = () => ({
    name: '',
    batch: '2026',
    degree: '',
    college: '',
    company: '',
    role: '',
    ctc: '',
    photo: '',
    isVisible: true
});

const emptyUpdate = () => ({
    text: '',
    badge: 'NEW',
    isActive: true
});

const PlacementShowcaseModule = () => {
    const [activeSection, setActiveSection] = useState('students'); // 'students' | 'updates' | 'headings'
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [resetting, setResetting] = useState(false);
    const [toast, setToast] = useState(null);
    const [config, setConfig] = useState({
        eyebrow: 'Placement Highlights · Class of 2026',
        heading: 'Notable Campus Placements',
        subtitle: 'Graduates securing full-time roles across engineering, product, analytics, and consulting.',
        ctaLabel: 'View placement drives',
        ctaLink: '/jobs',
        newsEyebrow: 'Campus Noticeboard',
        newsHeading: 'Placement News and Updates',
        newsDescription:
            'Stay informed with real-time selection announcements, upcoming recruitment drive schedules, pre-placement talk circulars, and final offer clearances published directly from the placement cell.',
        newsLinkLabel: 'View all notices',
        newsLinkHref: '/support',
        liveCardTitle: 'Placements',
        liveStatusLabel: 'Live Updates',
        scrollDurationSeconds: 20,
        students: [],
        updates: []
    });

    const showToast = (type, message) => {
        setToast({ type, message });
        setTimeout(() => setToast(null), 4000);
    };

    const syncLocalCache = (data) => {
        try {
            localStorage.setItem(PLACEMENT_SHOWCASE_CACHE_KEY, JSON.stringify(data));
            localStorage.setItem(PLACEMENT_SHOWCASE_SYNC_KEY, String(Date.now()));
            window.dispatchEvent(new CustomEvent('careersync_placement_showcase_updated', { detail: data }));
        } catch {}
    };

    useEffect(() => {
        const load = async () => {
            try {
                const res = await api.get('/placement-showcase');
                if (res.data?.success && res.data?.data) {
                    setConfig(res.data.data);
                }
            } catch (err) {
                showToast('error', err.response?.data?.error || 'Failed to load placement showcase configuration.');
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    const handleSave = async () => {
        setSaving(true);
        try {
            const res = await api.put('/placement-showcase', config);
            if (res.data?.success && res.data?.data) {
                setConfig(res.data.data);
                syncLocalCache(res.data.data);
                showToast('success', 'Saved! Homepage Placement News & Selections updated live.');
            } else {
                showToast('error', res.data?.error || 'Failed to save changes.');
            }
        } catch (err) {
            showToast('error', err.response?.data?.error || 'Error saving changes. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    const handleReset = async () => {
        if (!window.confirm('Reset all student selections, news headings, and live updates back to default content?')) {
            return;
        }
        setResetting(true);
        try {
            const res = await api.post('/placement-showcase/reset');
            if (res.data?.success && res.data?.data) {
                setConfig(res.data.data);
                syncLocalCache(res.data.data);
                showToast('success', 'Reset to default placement showcase content.');
            }
        } catch (err) {
            showToast('error', err.response?.data?.error || 'Failed to reset defaults.');
        } finally {
            setResetting(false);
        }
    };

    const updateField = (field, value) => {
        setConfig((prev) => ({ ...prev, [field]: value }));
    };

    const updateStudent = (index, field, value) => {
        setConfig((prev) => {
            const next = [...prev.students];
            next[index] = { ...next[index], [field]: value };
            return { ...prev, students: next };
        });
    };

    const moveItem = (key, index, dir) => {
        setConfig((prev) => {
            const arr = [...prev[key]];
            const target = index + dir;
            if (target < 0 || target >= arr.length) return prev;
            [arr[index], arr[target]] = [arr[target], arr[index]];
            return { ...prev, [key]: arr };
        });
    };

    const removeItem = (key, index) => {
        setConfig((prev) => ({
            ...prev,
            [key]: prev[key].filter((_, i) => i !== index)
        }));
    };

    const handlePhotoUpload = (index, file) => {
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            showToast('error', 'Please select a valid image file.');
            return;
        }
        if (file.size > 2 * 1024 * 1024) {
            showToast('error', 'Image should be under 2 MB.');
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === 'string') {
                updateStudent(index, 'photo', reader.result);
            }
        };
        reader.readAsDataURL(file);
    };

    const updateLiveItem = (index, field, value) => {
        setConfig((prev) => {
            const next = [...prev.updates];
            next[index] = { ...next[index], [field]: value };
            return { ...prev, updates: next };
        });
    };

    if (loading) {
        return (
            <div className="bg-[#121212]/80 border border-gray-800/60 rounded-2xl p-12 flex items-center justify-center gap-3 text-gray-300">
                <Loader2 className="w-5 h-5 animate-spin text-red-500" />
                <span className="text-sm font-medium">Loading Placement News &amp; Updates CMS...</span>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header & Primary Actions */}
            <div className="bg-[#121212]/90 border border-gray-800/70 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                    <h2 className="text-xl font-bold text-white flex items-center gap-2.5">
                        <Newspaper className="w-5 h-5 text-red-500" />
                        <span>Placement News &amp; Updates CMS</span>
                    </h2>
                    <p className="text-xs text-gray-400 mt-1">
                        Manage homepage student selection cards, editorial headings, and upward-scrolling live placement messages.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                    <button
                        type="button"
                        onClick={handleReset}
                        disabled={resetting || saving}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-gray-700 text-xs font-semibold text-gray-200 cursor-pointer transition-colors disabled:opacity-50"
                    >
                        {resetting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
                        <span>Reset Defaults</span>
                    </button>
                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={saving || resetting}
                        className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-xs font-bold text-white shadow-lg shadow-red-600/20 cursor-pointer transition-colors disabled:opacity-50"
                    >
                        {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                        <span>{saving ? 'Saving...' : 'Save Changes'}</span>
                    </button>
                </div>
            </div>

            {/* Toast Notification */}
            {toast && (
                <div
                    className={`px-4 py-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                        toast.type === 'success'
                            ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                            : 'bg-rose-950/60 border-rose-500/40 text-rose-300'
                    }`}
                >
                    {toast.type === 'success' ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{toast.message}</span>
                </div>
            )}

            {/* Sub-Tabs */}
            <div className="flex flex-wrap gap-2">
                {[
                    { id: 'students', label: `Selected Students (${config.students.length})`, icon: Users },
                    { id: 'updates', label: `Live Placement Messages (${config.updates.length})`, icon: Radio },
                    { id: 'headings', label: 'Headings & News Copy', icon: Newspaper }
                ].map((tab) => {
                    const Icon = tab.icon;
                    const active = activeSection === tab.id;
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveSection(tab.id)}
                            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                                active
                                    ? 'bg-red-500/15 text-red-300 border-red-500/40'
                                    : 'bg-[#121212]/70 text-gray-400 border-gray-800 hover:text-white hover:bg-white/5'
                            }`}
                        >
                            <Icon className="w-3.5 h-3.5" />
                            <span>{tab.label}</span>
                        </button>
                    );
                })}
            </div>

            {/* Section 1: Selected Students */}
            {activeSection === 'students' && (
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <p className="text-xs text-gray-400">
                            Cards appear in order inside the homepage horizontal slider (use arrows to reorder).
                        </p>
                        <button
                            type="button"
                            onClick={() => updateField('students', [emptyStudent(), ...config.students])}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer transition-colors"
                        >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add Student</span>
                        </button>
                    </div>

                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                        {config.students.map((student, idx) => (
                            <div
                                key={student._id || `student-${idx}`}
                                className={`bg-[#121212]/90 border rounded-2xl p-4 space-y-3 ${
                                    student.isVisible === false ? 'border-gray-800/40 opacity-60' : 'border-gray-800/80'
                                }`}
                            >
                                <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-800/70">
                                    <div className="flex items-center gap-3 min-w-0">
                                        {student.photo ? (
                                            <img
                                                src={student.photo}
                                                alt={student.name || 'Student'}
                                                className="w-12 h-9 object-cover rounded border border-gray-700 shrink-0"
                                            />
                                        ) : (
                                            <div className="w-12 h-9 rounded bg-gray-800 border border-gray-700 flex items-center justify-center text-[10px] text-gray-500 shrink-0">
                                                4:3
                                            </div>
                                        )}
                                        <span className="text-xs font-bold text-white truncate">
                                            #{idx + 1} · {student.name || 'New Student'}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-1 shrink-0">
                                        <button
                                            type="button"
                                            onClick={() => moveItem('students', idx, -1)}
                                            disabled={idx === 0}
                                            title="Move up"
                                            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 disabled:opacity-30 cursor-pointer"
                                        >
                                            <ArrowUp className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => moveItem('students', idx, 1)}
                                            disabled={idx === config.students.length - 1}
                                            title="Move down"
                                            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 disabled:opacity-30 cursor-pointer"
                                        >
                                            <ArrowDown className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => updateStudent(idx, 'isVisible', student.isVisible === false)}
                                            title={student.isVisible === false ? 'Show card' : 'Hide card'}
                                            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 cursor-pointer"
                                        >
                                            {student.isVisible === false ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5 text-emerald-400" />}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => removeItem('students', idx)}
                                            title="Delete student"
                                            className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 cursor-pointer"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                                    <label className="col-span-2 sm:col-span-2 space-y-1">
                                        <span className="text-[11px] text-gray-400">Full Name</span>
                                        <input
                                            type="text"
                                            value={student.name || ''}
                                            onChange={(e) => updateStudent(idx, 'name', e.target.value)}
                                            placeholder="e.g. Rishabh Nair"
                                            className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-gray-700 text-white focus:outline-none focus:border-red-500"
                                        />
                                    </label>
                                    <label className="space-y-1">
                                        <span className="text-[11px] text-gray-400">Batch Year</span>
                                        <input
                                            type="text"
                                            value={student.batch || ''}
                                            onChange={(e) => updateStudent(idx, 'batch', e.target.value)}
                                            placeholder="2026"
                                            className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-gray-700 text-white focus:outline-none focus:border-red-500"
                                        />
                                    </label>
                                    <label className="space-y-1">
                                        <span className="text-[11px] text-gray-400">Degree / Branch</span>
                                        <input
                                            type="text"
                                            value={student.degree || ''}
                                            onChange={(e) => updateStudent(idx, 'degree', e.target.value)}
                                            placeholder="B.Tech CSE"
                                            className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-gray-700 text-white focus:outline-none focus:border-red-500"
                                        />
                                    </label>
                                    <label className="space-y-1">
                                        <span className="text-[11px] text-gray-400">College / Institute</span>
                                        <input
                                            type="text"
                                            value={student.college || ''}
                                            onChange={(e) => updateStudent(idx, 'college', e.target.value)}
                                            placeholder="DTU Delhi"
                                            className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-gray-700 text-white focus:outline-none focus:border-red-500"
                                        />
                                    </label>
                                    <label className="space-y-1">
                                        <span className="text-[11px] text-gray-400">CTC / Package</span>
                                        <input
                                            type="text"
                                            value={student.ctc || ''}
                                            onChange={(e) => updateStudent(idx, 'ctc', e.target.value)}
                                            placeholder="₹24 LPA"
                                            className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-gray-700 text-white focus:outline-none focus:border-red-500"
                                        />
                                    </label>
                                    <label className="space-y-1">
                                        <span className="text-[11px] text-gray-400">Company</span>
                                        <input
                                            type="text"
                                            value={student.company || ''}
                                            onChange={(e) => updateStudent(idx, 'company', e.target.value)}
                                            placeholder="Microsoft"
                                            className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-gray-700 text-white focus:outline-none focus:border-red-500"
                                        />
                                    </label>
                                    <label className="col-span-2 space-y-1">
                                        <span className="text-[11px] text-gray-400">Role / Designation</span>
                                        <input
                                            type="text"
                                            value={student.role || ''}
                                            onChange={(e) => updateStudent(idx, 'role', e.target.value)}
                                            placeholder="Software Engineer"
                                            className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-gray-700 text-white focus:outline-none focus:border-red-500"
                                        />
                                    </label>
                                    <div className="col-span-2 sm:col-span-3 space-y-1">
                                        <span className="text-[11px] text-gray-400 block">Photo URL or Upload (4:3 works best)</span>
                                        <div className="flex gap-2">
                                            <input
                                                type="text"
                                                value={student.photo || ''}
                                                onChange={(e) => updateStudent(idx, 'photo', e.target.value)}
                                                placeholder="/selection-rishabh.jpg or https://..."
                                                className="flex-1 px-3 py-2 rounded-lg bg-[#0a0a0a] border border-gray-700 text-white focus:outline-none focus:border-red-500"
                                            />
                                            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-gray-700 text-gray-200 cursor-pointer shrink-0">
                                                <Upload className="w-3.5 h-3.5" />
                                                <span>Upload</span>
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    className="hidden"
                                                    onChange={(e) => handlePhotoUpload(idx, e.target.files?.[0])}
                                                />
                                            </label>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Section 2: Live Flashing Placement Messages */}
            {activeSection === 'updates' && (
                <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <p className="text-xs text-gray-400">
                            Flashing badges (<span className="text-amber-300 font-semibold">NEW</span>, <span className="text-amber-300 font-semibold">FLASH</span>, <span className="text-amber-300 font-semibold">UPDATE</span>, or custom text) appear at the <strong>end</strong> of each message.
                        </p>
                        <button
                            type="button"
                            onClick={() => updateField('updates', [emptyUpdate(), ...config.updates])}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer transition-colors shrink-0"
                        >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add Message</span>
                        </button>
                    </div>

                    <div className="space-y-3">
                        {config.updates.map((item, idx) => (
                            <div
                                key={item._id || `update-${idx}`}
                                className={`bg-[#121212]/90 border rounded-2xl p-4 space-y-3 ${
                                    item.isActive === false ? 'border-gray-800/40 opacity-60' : 'border-gray-800/80'
                                }`}
                            >
                                <div className="flex flex-col lg:flex-row lg:items-start gap-3">
                                    <div className="flex-1 space-y-2">
                                        <div className="flex items-center gap-2 text-[11px] text-gray-400">
                                            <span className="font-bold text-gray-300">Message #{idx + 1}</span>
                                            {item.badge && (
                                                <span className={`px-1.5 py-0.5 rounded border text-[9px] font-bold uppercase tracking-wider ${getBadgeClasses(item.badge)}`}>
                                                    {item.badge}
                                                </span>
                                            )}
                                        </div>
                                        <textarea
                                            rows={2}
                                            value={item.text || ''}
                                            onChange={(e) => updateLiveItem(idx, 'text', e.target.value)}
                                            placeholder="Enter placement update message..."
                                            className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-gray-700 text-xs text-white focus:outline-none focus:border-red-500 resize-none"
                                        />
                                    </div>
                                    <div className="lg:w-52 space-y-1.5 text-xs">
                                        <span className="text-[11px] text-gray-400 block">End Flashing Badge</span>
                                        <input
                                            type="text"
                                            maxLength={14}
                                            value={item.badge || ''}
                                            onChange={(e) => updateLiveItem(idx, 'badge', e.target.value.toUpperCase())}
                                            placeholder="None / NEW / FLASH"
                                            className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-gray-700 text-white focus:outline-none focus:border-red-500 uppercase"
                                        />
                                        <div className="flex flex-wrap gap-1 pt-0.5">
                                            {BADGE_PRESETS.map((preset) => (
                                                <button
                                                    key={preset || 'NONE'}
                                                    type="button"
                                                    onClick={() => updateLiveItem(idx, 'badge', preset)}
                                                    className={`px-2 py-0.5 rounded text-[9px] font-bold border cursor-pointer transition-colors ${
                                                        (item.badge || '') === preset
                                                            ? 'bg-red-600 text-white border-red-500'
                                                            : 'bg-white/5 text-gray-400 border-gray-700 hover:text-white'
                                                    }`}
                                                >
                                                    {preset || 'NONE'}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="flex lg:flex-col items-center gap-1 shrink-0 pt-1">
                                        <button
                                            type="button"
                                            onClick={() => moveItem('updates', idx, -1)}
                                            disabled={idx === 0}
                                            title="Move up"
                                            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 disabled:opacity-30 cursor-pointer"
                                        >
                                            <ArrowUp className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => moveItem('updates', idx, 1)}
                                            disabled={idx === config.updates.length - 1}
                                            title="Move down"
                                            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 disabled:opacity-30 cursor-pointer"
                                        >
                                            <ArrowDown className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => updateLiveItem(idx, 'isActive', item.isActive === false)}
                                            title={item.isActive === false ? 'Activate' : 'Hide'}
                                            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 cursor-pointer"
                                        >
                                            {item.isActive === false ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5 text-emerald-400" />}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => removeItem('updates', idx)}
                                            title="Delete message"
                                            className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 cursor-pointer"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Section 3: Headings & Copy */}
            {activeSection === 'headings' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
                    {/* Top Selection Slider Header */}
                    <div className="bg-[#121212]/90 border border-gray-800/80 rounded-2xl p-5 space-y-3.5">
                        <h3 className="text-sm font-bold text-white border-b border-gray-800 pb-2">
                            Student Selection Section Header
                        </h3>
                        <label className="block space-y-1">
                            <span className="text-[11px] text-gray-400">Eyebrow Label</span>
                            <input
                                type="text"
                                value={config.eyebrow || ''}
                                onChange={(e) => updateField('eyebrow', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-gray-700 text-white focus:outline-none focus:border-red-500"
                            />
                        </label>
                        <label className="block space-y-1">
                            <span className="text-[11px] text-gray-400">Main Heading</span>
                            <input
                                type="text"
                                value={config.heading || ''}
                                onChange={(e) => updateField('heading', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-gray-700 text-white focus:outline-none focus:border-red-500"
                            />
                        </label>
                        <label className="block space-y-1">
                            <span className="text-[11px] text-gray-400">Subtitle</span>
                            <textarea
                                rows={2}
                                value={config.subtitle || ''}
                                onChange={(e) => updateField('subtitle', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-gray-700 text-white focus:outline-none focus:border-red-500 resize-none"
                            />
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                            <label className="block space-y-1">
                                <span className="text-[11px] text-gray-400">CTA Link Text</span>
                                <input
                                    type="text"
                                    value={config.ctaLabel || ''}
                                    onChange={(e) => updateField('ctaLabel', e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-gray-700 text-white focus:outline-none focus:border-red-500"
                                />
                            </label>
                            <label className="block space-y-1">
                                <span className="text-[11px] text-gray-400">CTA Link Route</span>
                                <input
                                    type="text"
                                    value={config.ctaLink || ''}
                                    onChange={(e) => updateField('ctaLink', e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-gray-700 text-white focus:outline-none focus:border-red-500"
                                />
                            </label>
                        </div>
                    </div>

                    {/* Left News Copy + Right Live Card Settings */}
                    <div className="bg-[#121212]/90 border border-gray-800/80 rounded-2xl p-5 space-y-3.5">
                        <h3 className="text-sm font-bold text-white border-b border-gray-800 pb-2">
                            Placement News Text &amp; Live Card Settings
                        </h3>
                        <label className="block space-y-1">
                            <span className="text-[11px] text-gray-400">Left Eyebrow Label</span>
                            <input
                                type="text"
                                value={config.newsEyebrow || ''}
                                onChange={(e) => updateField('newsEyebrow', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-gray-700 text-white focus:outline-none focus:border-red-500"
                            />
                        </label>
                        <label className="block space-y-1">
                            <span className="text-[11px] text-gray-400">Left Heading</span>
                            <input
                                type="text"
                                value={config.newsHeading || ''}
                                onChange={(e) => updateField('newsHeading', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-gray-700 text-white focus:outline-none focus:border-red-500"
                            />
                        </label>
                        <label className="block space-y-1">
                            <span className="text-[11px] text-gray-400">Left Description</span>
                            <textarea
                                rows={3}
                                value={config.newsDescription || ''}
                                onChange={(e) => updateField('newsDescription', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-gray-700 text-white focus:outline-none focus:border-red-500 resize-none"
                            />
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                            <label className="block space-y-1">
                                <span className="text-[11px] text-gray-400">Notice Link Text</span>
                                <input
                                    type="text"
                                    value={config.newsLinkLabel || ''}
                                    onChange={(e) => updateField('newsLinkLabel', e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-gray-700 text-white focus:outline-none focus:border-red-500"
                                />
                            </label>
                            <label className="block space-y-1">
                                <span className="text-[11px] text-gray-400">Notice Link Route</span>
                                <input
                                    type="text"
                                    value={config.newsLinkHref || ''}
                                    onChange={(e) => updateField('newsLinkHref', e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-gray-700 text-white focus:outline-none focus:border-red-500"
                                />
                            </label>
                        </div>
                        <div className="grid grid-cols-3 gap-3 pt-1">
                            <label className="block space-y-1">
                                <span className="text-[11px] text-gray-400">Right Card Title</span>
                                <input
                                    type="text"
                                    value={config.liveCardTitle || ''}
                                    onChange={(e) => updateField('liveCardTitle', e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-gray-700 text-white focus:outline-none focus:border-red-500"
                                />
                            </label>
                            <label className="block space-y-1">
                                <span className="text-[11px] text-gray-400">Status Text</span>
                                <input
                                    type="text"
                                    value={config.liveStatusLabel || ''}
                                    onChange={(e) => updateField('liveStatusLabel', e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-gray-700 text-white focus:outline-none focus:border-red-500"
                                />
                            </label>
                            <label className="block space-y-1">
                                <span className="text-[11px] text-gray-400">Scroll Speed (s)</span>
                                <input
                                    type="number"
                                    min={8}
                                    max={90}
                                    value={config.scrollDurationSeconds ?? 20}
                                    onChange={(e) => updateField('scrollDurationSeconds', Number(e.target.value))}
                                    className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-gray-700 text-white focus:outline-none focus:border-red-500"
                                />
                            </label>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PlacementShowcaseModule;

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Menu, Edit3, Trash2, Plus, RefreshCw, Save, CheckCircle, 
    AlertTriangle, ExternalLink, ShieldCheck, Lock, Unlock, 
    Search, ChevronRight, Eye, Layers, ArrowRight, CornerDownRight
} from 'lucide-react';
import api from '../../services/api';

const NavbarCMSModule = () => {
    const [navItems, setNavItems] = useState([]);
    const [activeTabName, setActiveTabName] = useState('Home');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [toastMessage, setToastMessage] = useState('');
    const [toastType, setToastType] = useState('success');
    const [searchQuery, setSearchQuery] = useState('');

    // Modal state for editing or adding link
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState('edit'); // 'edit' | 'add'
    const [activeColIndex, setActiveColIndex] = useState(0);
    const [activeSecIndex, setActiveSecIndex] = useState(0);
    const [activeLinkIndex, setActiveLinkIndex] = useState(0);
    const [linkForm, setLinkForm] = useState({
        title: '',
        link: '',
        description: '',
        cardId: '',
        requiresAuth: false
    });

    const showToast = (msg, type = 'success') => {
        setToastMessage(msg);
        setToastType(type);
        setTimeout(() => setToastMessage(''), 4500);
    };

    // Load navbar items
    const fetchNavbarConfig = async () => {
        setLoading(true);
        try {
            const res = await api.get('/navbar-config');
            if (res.data?.success && Array.isArray(res.data.data)) {
                setNavItems(res.data.data);
                if (res.data.data.length > 0 && !res.data.data.some(i => i.name === activeTabName)) {
                    setActiveTabName(res.data.data[0].name);
                }
            }
        } catch (error) {
            console.error('Failed to load navbar config:', error);
            showToast('Failed to load navbar config from server', 'error');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchNavbarConfig();
    }, []);

    // Active Item
    const activeItem = navItems.find(i => i.name === activeTabName) || navItems[0];

    // Open Edit Modal
    const handleOpenEditModal = (colIdx, secIdx, linkIdx, linkItem) => {
        setModalMode('edit');
        setActiveColIndex(colIdx);
        setActiveSecIndex(secIdx);
        setActiveLinkIndex(linkIdx);
        setLinkForm({
            title: linkItem.title || '',
            link: linkItem.link || '',
            description: linkItem.description || '',
            cardId: linkItem.cardId || '',
            requiresAuth: Boolean(linkItem.requiresAuth)
        });
        setIsEditModalOpen(true);
    };

    // Open Add Link Modal
    const handleOpenAddModal = (colIdx, secIdx) => {
        setModalMode('add');
        setActiveColIndex(colIdx);
        setActiveSecIndex(secIdx);
        setActiveLinkIndex(-1);
        setLinkForm({
            title: '',
            link: '/',
            description: '',
            cardId: '',
            requiresAuth: false
        });
        setIsEditModalOpen(true);
    };

    // Save Link from Modal
    const handleSaveLink = () => {
        if (!linkForm.title.trim()) {
            alert('Please enter a link title.');
            return;
        }

        const updated = JSON.parse(JSON.stringify(navItems));
        const item = updated.find(i => i.name === activeTabName);
        if (!item) return;

        if (modalMode === 'edit') {
            const target = item.columns[activeColIndex].sections[activeSecIndex].links[activeLinkIndex];
            target.title = linkForm.title.trim();
            target.link = linkForm.link.trim() || '#';
            target.description = linkForm.description.trim();
            target.cardId = linkForm.cardId.trim();
            target.requiresAuth = Boolean(linkForm.requiresAuth);
            showToast(`Updated "${linkForm.title}" link.`);
        } else {
            item.columns[activeColIndex].sections[activeSecIndex].links.push({
                title: linkForm.title.trim(),
                link: linkForm.link.trim() || '#',
                description: linkForm.description.trim(),
                cardId: linkForm.cardId.trim(),
                requiresAuth: Boolean(linkForm.requiresAuth)
            });
            showToast(`Added new link "${linkForm.title}".`);
        }

        setNavItems(updated);
        setIsEditModalOpen(false);
    };

    // Delete Link
    const handleDeleteLink = (colIdx, secIdx, linkIdx, linkTitle) => {
        if (!window.confirm(`Are you sure you want to remove "${linkTitle}"?`)) return;

        const updated = JSON.parse(JSON.stringify(navItems));
        const item = updated.find(i => i.name === activeTabName);
        if (item) {
            item.columns[colIdx].sections[secIdx].links.splice(linkIdx, 1);
            setNavItems(updated);
            showToast(`Removed "${linkTitle}". Click "Save to Database" to persist.`);
        }
    };

    // Save entire configuration to DB
    const handleSaveAllToDB = async () => {
        setSaving(true);
        try {
            const res = await api.put('/navbar-config', { items: navItems });
            if (res.data?.success) {
                showToast('All navbar card items and links saved to MongoDB successfully!');
            }
        } catch (error) {
            console.error('Error saving navbar config:', error);
            showToast('Error saving changes to database', 'error');
        } finally {
            setSaving(false);
        }
    };

    // Reset to defaults
    const handleResetDefaults = async () => {
        if (!window.confirm('Reset all 10 navbar dropdown cards to system factory defaults? Any custom links will be restored.')) return;
        setSaving(true);
        try {
            const res = await api.post('/navbar-config/reset');
            if (res.data?.success) {
                setNavItems(res.data.data);
                showToast('Navbar configuration reset to factory default successfully!');
            }
        } catch (error) {
            console.error('Error resetting navbar config:', error);
            showToast('Failed to reset navbar config', 'error');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* Header & Controls Bar */}
            <div className="bg-[#121212]/90 backdrop-blur-xl border border-gray-800/80 rounded-2xl p-5 sm:p-6 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                    <div className="flex items-center space-x-2.5 mb-1.5">
                        <span className="p-2 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20">
                            <Menu className="w-5 h-5" />
                        </span>
                        <h2 className="text-xl font-bold text-white tracking-tight">Navbar Cards CMS & Redirection Manager</h2>
                    </div>
                    <p className="text-xs text-gray-400 max-w-2xl leading-relaxed">
                        Control every dropdown card across all 10 navbar items. Update link titles, descriptions, target redirection URLs, and enforce login authorization in real time.
                    </p>
                </div>

                <div className="flex items-center space-x-3">
                    <button
                        onClick={handleResetDefaults}
                        disabled={saving}
                        className="px-3.5 py-2 rounded-xl text-xs font-semibold text-gray-300 hover:text-white bg-gray-800/80 hover:bg-gray-800 border border-gray-700/60 transition-all flex items-center space-x-1.5"
                    >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Reset Defaults</span>
                    </button>

                    <button
                        onClick={handleSaveAllToDB}
                        disabled={saving}
                        className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 shadow-lg shadow-blue-600/25 active:scale-95 transition-all flex items-center space-x-2"
                    >
                        <Save className="w-4 h-4" />
                        <span>{saving ? 'Saving to DB...' : 'Save All Changes'}</span>
                    </button>
                </div>
            </div>

            {/* Toast Notification */}
            {toastMessage && (
                <div className={`p-4 rounded-xl border text-xs font-semibold flex items-center space-x-2.5 shadow-lg ${toastType === 'error' ? 'bg-red-500/15 border-red-500/30 text-red-300' : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'}`}>
                    <CheckCircle className="w-4 h-4 shrink-0" />
                    <span>{toastMessage}</span>
                </div>
            )}

            {/* Tab Navigation for 10 Navbar Icons */}
            <div className="bg-[#121212]/90 backdrop-blur-xl border border-gray-800/80 rounded-2xl p-3 shadow-xl overflow-x-auto">
                <div className="flex items-center space-x-1.5 min-w-max">
                    {navItems.map((item) => {
                        const isActive = item.name === activeTabName;
                        // Count total links in this card
                        const totalLinks = item.columns?.reduce((acc, col) => 
                            acc + (col.sections?.reduce((sAcc, sec) => sAcc + (sec.links?.length || 0), 0) || 0)
                        , 0) || 0;

                        return (
                            <button
                                key={item.name}
                                onClick={() => setActiveTabName(item.name)}
                                className={`px-4 py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center space-x-2 cursor-pointer ${
                                    isActive
                                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                                        : 'text-gray-400 hover:text-white hover:bg-gray-800/60'
                                }`}
                            >
                                <span>{item.name}</span>
                                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${isActive ? 'bg-blue-700 text-blue-100' : 'bg-gray-800 text-gray-400'}`}>
                                    {totalLinks}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Active Card Content Explorer */}
            {activeItem && (
                <div className="bg-[#121212]/90 backdrop-blur-xl border border-gray-800/80 rounded-2xl p-5 sm:p-6 shadow-xl space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-800">
                        <div>
                            <h3 className="text-lg font-bold text-white flex items-center space-x-2">
                                <span>Card Contents:</span>
                                <span className="text-blue-400 underline decoration-blue-500/50 underline-offset-4">{activeItem.name}</span>
                            </h3>
                            <p className="text-xs text-gray-400 mt-0.5">
                                Multi-column structure matching user dropdown view. Direct link clicks, descriptions, and auth requirements can be tuned here.
                            </p>
                        </div>

                        {/* Search Filter */}
                        <div className="relative w-full sm:w-64">
                            <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                placeholder={`Search links in ${activeItem.name}...`}
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-9 pr-3 py-2 bg-black/40 border border-gray-800 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                            />
                        </div>
                    </div>

                    {/* Columns Grid */}
                    <div className={`grid grid-cols-1 ${activeItem.columns?.length === 4 ? 'lg:grid-cols-4' : activeItem.columns?.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-2'} gap-5`}>
                        {activeItem.columns?.map((col, colIdx) => (
                            <div key={colIdx} className="bg-black/30 border border-gray-800/80 rounded-xl p-4 space-y-5">
                                <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400 pb-2 border-b border-gray-800 flex items-center justify-between">
                                    <span>Column {colIdx + 1}</span>
                                    <span className="text-gray-500 font-mono text-[10px]">{col.sections?.length || 0} Sections</span>
                                </div>

                                {col.sections?.map((sec, secIdx) => {
                                    const filteredLinks = sec.links?.filter(l => 
                                        !searchQuery || 
                                        l.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                                        (l.link && l.link.toLowerCase().includes(searchQuery.toLowerCase()))
                                    );

                                    return (
                                        <div key={secIdx} className="space-y-3 bg-[#0a0a0a]/60 p-3 rounded-lg border border-gray-800/50">
                                            {/* Section Header */}
                                            <div className="flex items-center justify-between pb-1.5 border-b border-gray-800/80">
                                                <div className="flex items-center space-x-1.5">
                                                    <span className="text-[10px] text-gray-500 font-mono">^</span>
                                                    <span className="text-xs font-bold text-gray-200">{sec.header || 'Untitled Section'}</span>
                                                </div>
                                                <button
                                                    onClick={() => handleOpenAddModal(colIdx, secIdx)}
                                                    className="p-1 rounded-md bg-blue-600/10 text-blue-400 hover:bg-blue-600 hover:text-white transition-all text-[10px] font-semibold flex items-center space-x-1 cursor-pointer"
                                                    title="Add link to this section"
                                                >
                                                    <Plus className="w-3 h-3" />
                                                    <span>Add</span>
                                                </button>
                                            </div>

                                            {/* Links List */}
                                            <div className="space-y-2">
                                                {filteredLinks?.map((linkItem, linkIdx) => (
                                                    <div
                                                        key={linkIdx}
                                                        className="p-2.5 rounded-lg bg-gray-900/60 border border-gray-800/70 hover:border-gray-700 transition-all group flex flex-col justify-between space-y-1.5"
                                                    >
                                                        <div className="flex items-start justify-between gap-2">
                                                            <div className="space-y-0.5 flex-1 min-w-0">
                                                                <div className="flex items-center space-x-1.5">
                                                                    <span className="text-gray-400 text-xs shrink-0">•</span>
                                                                    <span className="text-xs font-semibold text-white truncate">{linkItem.title}</span>
                                                                </div>

                                                                {linkItem.description && (
                                                                    <p className="text-[11px] text-gray-400 pl-3 line-clamp-1">{linkItem.description}</p>
                                                                )}

                                                                <div className="pl-3 flex items-center space-x-2 text-[10px] text-gray-400 font-mono truncate">
                                                                    <CornerDownRight className="w-2.5 h-2.5 text-gray-500 shrink-0" />
                                                                    <span className="text-blue-400 truncate">{linkItem.link || '#'}</span>
                                                                </div>
                                                            </div>

                                                            <div className="flex items-center space-x-1 shrink-0 opacity-80 group-hover:opacity-100 transition-opacity">
                                                                <button
                                                                    onClick={() => handleOpenEditModal(colIdx, secIdx, linkIdx, linkItem)}
                                                                    className="p-1.5 rounded-md text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
                                                                    title="Edit link & redirection"
                                                                >
                                                                    <Edit3 className="w-3.5 h-3.5" />
                                                                </button>
                                                                <button
                                                                    onClick={() => handleDeleteLink(colIdx, secIdx, linkIdx, linkItem.title)}
                                                                    className="p-1.5 rounded-md text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                                                                    title="Remove link"
                                                                >
                                                                    <Trash2 className="w-3.5 h-3.5" />
                                                                </button>
                                                            </div>
                                                        </div>

                                                        {/* Auth & Card Badges */}
                                                        <div className="flex items-center space-x-1.5 pl-3 pt-1">
                                                            {linkItem.requiresAuth ? (
                                                                <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/20 flex items-center gap-1">
                                                                    <Lock className="w-2.5 h-2.5" />
                                                                    Login Required
                                                                </span>
                                                            ) : (
                                                                <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 flex items-center gap-1">
                                                                    <Unlock className="w-2.5 h-2.5" />
                                                                    Public
                                                                </span>
                                                            )}

                                                            {linkItem.cardId && (
                                                                <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-purple-500/10 text-purple-300 border border-purple-500/20">
                                                                    Modal: {linkItem.cardId}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}

                                                {filteredLinks?.length === 0 && (
                                                    <div className="py-4 text-center text-gray-500 text-xs">
                                                        No links match search.
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Edit / Add Modal */}
            <AnimatePresence>
                {isEditModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-[#141414] border border-gray-800 rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-5"
                        >
                            <div className="flex items-center justify-between pb-3 border-b border-gray-800">
                                <h3 className="text-base font-bold text-white flex items-center space-x-2">
                                    <Edit3 className="w-4 h-4 text-blue-400" />
                                    <span>{modalMode === 'edit' ? 'Edit Navbar Card Link' : 'Add New Link'}</span>
                                </h3>
                                <button
                                    onClick={() => setIsEditModalOpen(false)}
                                    className="p-1 rounded-md text-gray-400 hover:text-white"
                                >
                                    ✕
                                </button>
                            </div>

                            <div className="space-y-4 text-xs">
                                <div>
                                    <label className="block font-semibold text-gray-300 mb-1.5">Link Title *</label>
                                    <input
                                        type="text"
                                        value={linkForm.title}
                                        onChange={(e) => setLinkForm({ ...linkForm, title: e.target.value })}
                                        placeholder="e.g. Real-Time Placement Metrics"
                                        className="w-full px-3 py-2.5 bg-black/50 border border-gray-800 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 text-xs"
                                    />
                                </div>

                                <div>
                                    <label className="block font-semibold text-gray-300 mb-1.5">Redirection Link / Target URL *</label>
                                    <input
                                        type="text"
                                        value={linkForm.link}
                                        onChange={(e) => setLinkForm({ ...linkForm, link: e.target.value })}
                                        placeholder="e.g. /jobs, /institution, /profile, https://..."
                                        className="w-full px-3 py-2.5 bg-black/50 border border-gray-800 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 text-xs font-mono"
                                    />
                                    <p className="text-[10px] text-gray-500 mt-1">
                                        Where the user is redirected upon clicking this item in the navbar card.
                                    </p>
                                </div>

                                <div>
                                    <label className="block font-semibold text-gray-300 mb-1.5">Description (Optional subtext)</label>
                                    <textarea
                                        rows={2}
                                        value={linkForm.description}
                                        onChange={(e) => setLinkForm({ ...linkForm, description: e.target.value })}
                                        placeholder="Brief tooltip or sub-description"
                                        className="w-full px-3 py-2.5 bg-black/50 border border-gray-800 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 text-xs"
                                    />
                                </div>

                                <div className="p-3 bg-gray-900/60 border border-gray-800 rounded-xl flex items-center justify-between">
                                    <div>
                                        <div className="font-semibold text-white">Require User Login (Protected Route)</div>
                                        <p className="text-[11px] text-gray-400">If enabled, unauthenticated guests are automatically redirected to /login.</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setLinkForm({ ...linkForm, requiresAuth: !linkForm.requiresAuth })}
                                        className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${linkForm.requiresAuth ? 'bg-blue-600 justify-end' : 'bg-gray-700 justify-start'}`}
                                    >
                                        <div className="w-4 h-4 rounded-full bg-white shadow-md"></div>
                                    </button>
                                </div>

                                <div>
                                    <label className="block font-semibold text-gray-300 mb-1.5">Modal Trigger Card ID (Optional)</label>
                                    <input
                                        type="text"
                                        value={linkForm.cardId}
                                        onChange={(e) => setLinkForm({ ...linkForm, cardId: e.target.value })}
                                        placeholder="e.g. home-features, student-mock-interviews (Leave empty if none)"
                                        className="w-full px-3 py-2.5 bg-black/50 border border-gray-800 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 text-xs font-mono"
                                    />
                                </div>
                            </div>

                            <div className="flex items-center justify-end space-x-3 pt-3 border-t border-gray-800">
                                <button
                                    onClick={() => setIsEditModalOpen(false)}
                                    className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-400 hover:text-white"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleSaveLink}
                                    className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 shadow-lg shadow-blue-600/30 transition-all"
                                >
                                    Apply Changes
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default NavbarCMSModule;

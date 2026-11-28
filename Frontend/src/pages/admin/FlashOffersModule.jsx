import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Flame, Plus, Trash2, Edit3, CheckCircle, Tag, Eye, 
    ArrowRight, Bell, Target, Clock, ShieldCheck, Power,
    Radio, Sparkles, Filter, ExternalLink, RefreshCw, Lock, ShieldAlert, AlertCircle
} from 'lucide-react';
import api from '../../services/api';

const FlashOffersModule = () => {
    const [offers, setOffers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState('create'); // 'create' | 'edit'
    const [selectedOfferId, setSelectedOfferId] = useState(null);
    const [toastMessage, setToastMessage] = useState('');
    const [toastType, setToastType] = useState('success');
    const [filterAudience, setFilterAudience] = useState('all');

    // Form state
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        badge: 'EXCLUSIVE OFFER',
        actionText: 'Claim Now',
        actionUrl: '/jobs',
        targetAudience: ['all'],
        discountTag: '50% OFF',
        themeColor: 'blue',
        priority: 1,
        isMandatory: false
    });

    const audienceOptions = [
        { id: 'all', label: 'All Dashboards (Global Broadcast)' },
        { id: 'student', label: 'Student Dashboard' },
        { id: 'recruiter', label: 'Recruiter / Employer Dashboard' },
        { id: 'tpo', label: 'TPO / Institution Dashboard' },
        { id: 'faculty', label: 'Faculty Dashboard' },
        { id: 'admin', label: 'Admin Dashboard' },
        { id: 'public', label: 'Public / Guest Pages' }
    ];

    const themeColors = [
        { id: 'blue', label: 'Royal Blue', bg: 'bg-blue-600', ring: 'ring-blue-500' },
        { id: 'indigo', label: 'Deep Indigo', bg: 'bg-indigo-600', ring: 'ring-indigo-500' },
        { id: 'emerald', label: 'Emerald Green', bg: 'bg-emerald-600', ring: 'ring-emerald-500' },
        { id: 'purple', label: 'Purple Neon', bg: 'bg-purple-600', ring: 'ring-purple-500' },
        { id: 'rose', label: 'Rose Red', bg: 'bg-rose-600', ring: 'ring-rose-500' },
        { id: 'amber', label: 'Amber Gold', bg: 'bg-amber-600', ring: 'ring-amber-500' }
    ];

    const showToast = (msg, type = 'success') => {
        setToastMessage(msg);
        setToastType(type);
        setTimeout(() => setToastMessage(''), 4500);
    };

    const fetchOffers = async () => {
        setLoading(true);
        try {
            const res = await api.get('/flash-offers/admin');
            if (res.data?.success && Array.isArray(res.data.data)) {
                setOffers(res.data.data);
            }
        } catch (error) {
            console.error('Failed to fetch flash offers:', error);
            showToast('Failed to load flash offers', 'error');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOffers();
    }, []);

    const handleOpenCreateModal = () => {
        setModalMode('create');
        setSelectedOfferId(null);
        setFormData({
            title: '',
            description: '',
            badge: '🔥 HOT LAUNCH',
            actionText: 'Explore Now',
            actionUrl: '/jobs',
            targetAudience: ['all'],
            discountTag: '',
            themeColor: 'blue',
            priority: 1,
            isMandatory: false
        });
        setIsModalOpen(true);
    };

    const handleOpenEditModal = (offer) => {
        setModalMode('edit');
        setSelectedOfferId(offer._id);
        setFormData({
            title: offer.title || '',
            description: offer.description || '',
            badge: offer.badge || 'EXCLUSIVE OFFER',
            actionText: offer.actionText || 'View Details',
            actionUrl: offer.actionUrl || '/jobs',
            targetAudience: Array.isArray(offer.targetAudience) ? offer.targetAudience : ['all'],
            discountTag: offer.discountTag || '',
            themeColor: offer.themeColor || 'blue',
            priority: offer.priority || 1,
            isMandatory: Boolean(offer.isMandatory)
        });
        setIsModalOpen(true);
    };

    const handleAudienceToggle = (audId) => {
        if (audId === 'all') {
            setFormData(prev => ({ ...prev, targetAudience: ['all'] }));
            return;
        }

        setFormData(prev => {
            let next = prev.targetAudience.filter(a => a !== 'all');
            if (next.includes(audId)) {
                next = next.filter(a => a !== audId);
            } else {
                next.push(audId);
            }
            if (next.length === 0) next = ['all'];
            return { ...prev, targetAudience: next };
        });
    };

    const handleSaveOffer = async (e) => {
        e.preventDefault();
        if (!formData.title.trim() || !formData.description.trim()) {
            alert('Please provide title and description.');
            return;
        }

        try {
            if (modalMode === 'create') {
                const res = await api.post('/flash-offers/admin', formData);
                if (res.data?.success) {
                    showToast('New flash offer card launched across targeted dashboards!');
                    fetchOffers();
                }
            } else {
                const res = await api.put(`/flash-offers/admin/${selectedOfferId}`, formData);
                if (res.data?.success) {
                    showToast('Flash offer card updated successfully!');
                    fetchOffers();
                }
            }
            setIsModalOpen(false);
        } catch (error) {
            console.error('Error saving flash offer:', error);
            showToast('Error saving flash offer to server', 'error');
        }
    };

    const handleToggleStatus = async (id, currentStatus) => {
        try {
            const res = await api.patch(`/flash-offers/admin/${id}/toggle`);
            if (res.data?.success) {
                showToast(`Offer ${!currentStatus ? 'activated & broadcasting live' : 'paused'}`);
                setOffers(prev => prev.map(o => o._id === id ? { ...o, isActive: !currentStatus } : o));
            }
        } catch (error) {
            console.error('Error toggling offer:', error);
            showToast('Failed to toggle status', 'error');
        }
    };

    const handleDelete = async (id, title) => {
        if (!window.confirm(`Delete flash card "${title}" permanently?`)) return;
        try {
            const res = await api.delete(`/flash-offers/admin/${id}`);
            if (res.data?.success) {
                showToast('Flash offer card deleted.');
                setOffers(prev => prev.filter(o => o._id !== id));
            }
        } catch (error) {
            console.error('Error deleting offer:', error);
            showToast('Failed to delete offer', 'error');
        }
    };

    const filteredOffers = offers.filter(o => {
        if (filterAudience === 'all') return true;
        return o.targetAudience?.includes('all') || o.targetAudience?.includes(filterAudience);
    });

    const activeCount = offers.filter(o => o.isActive).length;

    return (
        <div className="space-y-6">
            {/* Top Banner & Action */}
            <div className="bg-[#121212]/90 backdrop-blur-xl border border-gray-800/80 rounded-2xl p-5 sm:p-6 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                    <div className="flex items-center space-x-2.5 mb-1.5">
                        <span className="p-2 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
                            <Flame className="w-5 h-5 animate-pulse" />
                        </span>
                        <h2 className="text-xl font-bold text-white tracking-tight">Flash Card & Offer Broadcast Engine</h2>
                    </div>
                    <p className="text-xs text-gray-400 max-w-2xl leading-relaxed">
                        Create, launch, and control interactive promotional flash cards displayed across user dashboards. Choose exact target audiences (Students, Recruiters, TPOs, Faculty, or All).
                    </p>
                </div>

                <div className="flex items-center space-x-3">
                    <button
                        onClick={fetchOffers}
                        className="p-2.5 rounded-xl bg-gray-800 text-gray-400 hover:text-white border border-gray-700/60 transition-colors"
                        title="Refresh"
                    >
                        <RefreshCw className="w-4 h-4" />
                    </button>
                    <button
                        onClick={handleOpenCreateModal}
                        className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-amber-600 via-orange-600 to-red-600 hover:from-amber-500 hover:to-red-500 shadow-lg shadow-orange-600/30 active:scale-95 transition-all flex items-center space-x-2 cursor-pointer"
                    >
                        <Plus className="w-4 h-4" />
                        <span>Launch New Flash Offer</span>
                    </button>
                </div>
            </div>

            {/* Notification Toast */}
            {toastMessage && (
                <div className={`p-4 rounded-xl border text-xs font-semibold flex items-center space-x-2.5 shadow-lg ${toastType === 'error' ? 'bg-red-500/15 border-red-500/30 text-red-300' : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'}`}>
                    <CheckCircle className="w-4 h-4 shrink-0" />
                    <span>{toastMessage}</span>
                </div>
            )}

            {/* Live Analytics Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-[#121212]/80 border border-gray-800/80 rounded-xl p-4">
                    <span className="text-[11px] text-gray-400 font-medium">Total Flash Campaigns</span>
                    <div className="text-2xl font-black text-white mt-1">{offers.length}</div>
                </div>
                <div className="bg-[#121212]/80 border border-gray-800/80 rounded-xl p-4">
                    <span className="text-[11px] text-emerald-400 font-medium">Broadcasting Live</span>
                    <div className="text-2xl font-black text-emerald-400 mt-1">{activeCount}</div>
                </div>
                <div className="bg-[#121212]/80 border border-gray-800/80 rounded-xl p-4">
                    <span className="text-[11px] text-amber-400 font-medium">Student Targeted</span>
                    <div className="text-2xl font-black text-amber-400 mt-1">
                        {offers.filter(o => o.targetAudience?.includes('all') || o.targetAudience?.includes('student')).length}
                    </div>
                </div>
                <div className="bg-[#121212]/80 border border-gray-800/80 rounded-xl p-4">
                    <span className="text-[11px] text-purple-400 font-medium">Recruiter / TPO</span>
                    <div className="text-2xl font-black text-purple-400 mt-1">
                        {offers.filter(o => o.targetAudience?.includes('recruiter') || o.targetAudience?.includes('tpo')).length}
                    </div>
                </div>
            </div>

            {/* Filter Bar */}
            <div className="bg-[#121212]/90 backdrop-blur-xl border border-gray-800/80 rounded-2xl p-4 shadow-xl flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center space-x-2">
                    <Filter className="w-4 h-4 text-gray-500" />
                    <span className="text-xs font-semibold text-gray-300">Audience Filter:</span>
                </div>

                <div className="flex items-center space-x-1.5 flex-wrap gap-y-1.5">
                    {['all', 'student', 'recruiter', 'tpo', 'faculty'].map(aud => (
                        <button
                            key={aud}
                            onClick={() => setFilterAudience(aud)}
                            className={`px-3 py-1 rounded-lg text-xs font-medium transition-all capitalize cursor-pointer ${
                                filterAudience === aud
                                    ? 'bg-amber-600 text-white font-semibold shadow-xs'
                                    : 'text-gray-400 hover:text-white bg-gray-900 border border-gray-800'
                            }`}
                        >
                            {aud === 'all' ? 'All Audiences' : aud}
                        </button>
                    ))}
                </div>
            </div>

            {/* Offers Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredOffers.map((offer) => {
                    const isLive = offer.isActive;
                    return (
                        <div
                            key={offer._id}
                            className={`bg-[#121212]/95 border rounded-2xl p-5 shadow-xl transition-all relative flex flex-col justify-between space-y-4 ${
                                isLive ? 'border-amber-500/40 shadow-amber-500/5' : 'border-gray-800/80 opacity-70'
                            }`}
                        >
                            {/* Card Header */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center space-x-1.5 flex-wrap gap-1">
                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                                            <Flame className="w-3 h-3 text-amber-400" />
                                            {offer.badge || 'OFFER'}
                                        </span>
                                        {offer.isMandatory && (
                                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-red-500/20 text-red-300 border border-red-500/30 flex items-center gap-1">
                                                <Lock className="w-2.5 h-2.5 text-red-400" />
                                                MANDATORY
                                            </span>
                                        )}
                                    </div>

                                    {/* Status Switch */}
                                    <button
                                        onClick={() => handleToggleStatus(offer._id, isLive)}
                                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center space-x-1.5 transition-all cursor-pointer ${
                                            isLive 
                                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' 
                                                : 'bg-gray-800 text-gray-400 border border-gray-700'
                                        }`}
                                    >
                                        <span className={`w-1.5 h-1.5 rounded-full ${isLive ? 'bg-emerald-400 animate-ping' : 'bg-gray-500'}`}></span>
                                        <span>{isLive ? 'BROADCASTING' : 'PAUSED'}</span>
                                    </button>
                                </div>

                                <div>
                                    <h4 className="text-sm font-bold text-white tracking-tight">{offer.title}</h4>
                                    <p className="text-xs text-gray-400 mt-1 line-clamp-2">{offer.description}</p>
                                </div>

                                {offer.discountTag && (
                                    <div className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-white/10 text-white text-[11px] font-bold font-mono">
                                        <Tag className="w-3 h-3 text-amber-400" />
                                        <span>{offer.discountTag}</span>
                                    </div>
                                )}
                            </div>

                            {/* Card Footer: Target + Action + Admin Buttons */}
                            <div className="pt-3 border-t border-gray-800/80 space-y-3">
                                <div className="flex items-center justify-between text-[11px] text-gray-400">
                                    <div className="flex items-center space-x-1">
                                        <Target className="w-3.5 h-3.5 text-gray-500" />
                                        <span className="capitalize font-medium text-gray-300">
                                            {offer.targetAudience?.join(', ')}
                                        </span>
                                    </div>
                                    <div className="text-[10px] text-blue-400 font-mono truncate max-w-[120px]">
                                        {offer.actionUrl}
                                    </div>
                                </div>

                                <div className="flex items-center justify-between gap-2 pt-1">
                                    <div className="flex items-center space-x-1.5">
                                        <button
                                            onClick={() => handleOpenEditModal(offer)}
                                            className="p-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white transition-colors"
                                            title="Edit offer card"
                                        >
                                            <Edit3 className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(offer._id, offer.title)}
                                            className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors"
                                            title="Delete offer"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    </div>

                                    <div className="px-3 py-1 rounded-lg text-xs font-semibold bg-gray-800 text-gray-200 flex items-center space-x-1">
                                        <span>{offer.actionText || 'View'}</span>
                                        <ArrowRight className="w-3 h-3 text-gray-400" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}

                {filteredOffers.length === 0 && !loading && (
                    <div className="col-span-full py-16 text-center bg-[#121212]/50 border border-gray-800/60 rounded-2xl">
                        <Flame className="w-10 h-10 text-gray-600 mx-auto mb-3" />
                        <h4 className="text-base font-bold text-white mb-1">No Flash Offers Found</h4>
                        <p className="text-xs text-gray-500 max-w-sm mx-auto mb-4">
                            Click "Launch New Flash Offer" to broadcast special offers, new drive launches, or important discounts directly to user dashboards.
                        </p>
                        <button
                            onClick={handleOpenCreateModal}
                            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-amber-600 hover:bg-amber-500 transition-all"
                        >
                            Launch First Flash Card
                        </button>
                    </div>
                )}
            </div>

            {/* Create / Edit Modal */}
            <AnimatePresence>
                {isModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-[#141414] border border-gray-800 rounded-2xl p-6 max-w-xl w-full shadow-2xl space-y-5 my-8"
                        >
                            <div className="flex items-center justify-between pb-3 border-b border-gray-800">
                                <h3 className="text-base font-bold text-white flex items-center space-x-2">
                                    <Flame className="w-4 h-4 text-amber-500" />
                                    <span>{modalMode === 'create' ? 'Launch New Flash Card' : 'Edit Flash Card'}</span>
                                </h3>
                                <button
                                    onClick={() => setIsModalOpen(false)}
                                    className="p-1 rounded-md text-gray-400 hover:text-white"
                                >
                                    ✕
                                </button>
                            </div>

                            <form onSubmit={handleSaveOffer} className="space-y-4 text-xs">
                                <div>
                                    <label className="block font-semibold text-gray-300 mb-1">Offer Title *</label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.title}
                                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                        placeholder="e.g. Placement Season Kickoff: 50% Off Partner Pass"
                                        className="w-full px-3 py-2.5 bg-black/50 border border-gray-800 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-amber-500 text-xs"
                                    />
                                </div>

                                <div>
                                    <label className="block font-semibold text-gray-300 mb-1">Offer Description *</label>
                                    <textarea
                                        required
                                        rows={2}
                                        value={formData.description}
                                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                        placeholder="e.g. Exclusive access to 40+ mock interviews, dream-company question banks, and instant resume certifications."
                                        className="w-full px-3 py-2.5 bg-black/50 border border-gray-800 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-amber-500 text-xs"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block font-semibold text-gray-300 mb-1">Badge Tag</label>
                                        <input
                                            type="text"
                                            value={formData.badge}
                                            onChange={(e) => setFormData({ ...formData, badge: e.target.value })}
                                            placeholder="e.g. LIMITED OFFER, HOT DEAL, NEW DRIVE"
                                            className="w-full px-3 py-2 bg-black/50 border border-gray-800 rounded-xl text-white text-xs"
                                        />
                                    </div>
                                    <div>
                                        <label className="block font-semibold text-gray-300 mb-1">Discount Tag (Optional)</label>
                                        <input
                                            type="text"
                                            value={formData.discountTag}
                                            onChange={(e) => setFormData({ ...formData, discountTag: e.target.value })}
                                            placeholder="e.g. 50% OFF, FREE PASS"
                                            className="w-full px-3 py-2 bg-black/50 border border-gray-800 rounded-xl text-white text-xs font-mono"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block font-semibold text-gray-300 mb-1">Action Button Text</label>
                                        <input
                                            type="text"
                                            value={formData.actionText}
                                            onChange={(e) => setFormData({ ...formData, actionText: e.target.value })}
                                            placeholder="e.g. Claim Now, View Roles, Apply"
                                            className="w-full px-3 py-2 bg-black/50 border border-gray-800 rounded-xl text-white text-xs"
                                        />
                                    </div>
                                    <div>
                                        <label className="block font-semibold text-gray-300 mb-1">Action Redirection Link</label>
                                        <input
                                            type="text"
                                            value={formData.actionUrl}
                                            onChange={(e) => setFormData({ ...formData, actionUrl: e.target.value })}
                                            placeholder="e.g. /jobs, /institution, /register"
                                            className="w-full px-3 py-2 bg-black/50 border border-gray-800 rounded-xl text-white text-xs font-mono"
                                        />
                                    </div>
                                </div>

                                {/* Target Audience Selector */}
                                <div>
                                    <label className="block font-semibold text-gray-300 mb-1.5">
                                        Target Audience (Select Dashboards to Display Flash Card) *
                                    </label>
                                    <div className="grid grid-cols-2 gap-2 bg-black/40 p-3 rounded-xl border border-gray-800">
                                        {audienceOptions.map((aud) => {
                                            const isSelected = formData.targetAudience?.includes(aud.id);
                                            return (
                                                <button
                                                    key={aud.id}
                                                    type="button"
                                                    onClick={() => handleAudienceToggle(aud.id)}
                                                    className={`px-3 py-2 rounded-lg text-left text-xs font-medium border transition-all flex items-center justify-between cursor-pointer ${
                                                        isSelected
                                                            ? 'bg-amber-500/20 border-amber-500/50 text-amber-200'
                                                            : 'bg-gray-900/60 border-gray-800 text-gray-400 hover:text-white'
                                                    }`}
                                                >
                                                    <span>{aud.label}</span>
                                                    {isSelected && <CheckCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 ml-1.5" />}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Theme Color Selector */}
                                <div>
                                    <label className="block font-semibold text-gray-300 mb-1.5">Theme Palette</label>
                                    <div className="flex items-center space-x-3">
                                        {themeColors.map(tc => (
                                            <button
                                                key={tc.id}
                                                type="button"
                                                onClick={() => setFormData({ ...formData, themeColor: tc.id })}
                                                className={`w-7 h-7 rounded-full ${tc.bg} transition-all cursor-pointer ${
                                                    formData.themeColor === tc.id ? 'ring-2 ring-white scale-110 shadow-lg' : 'opacity-70 hover:opacity-100'
                                                }`}
                                                title={tc.label}
                                            />
                                        ))}
                                    </div>
                                </div>

                                {/* Mandatory Action Card Toggle */}
                                <div className="p-3.5 bg-black/40 rounded-xl border border-gray-800 space-y-2">
                                    <div className="flex items-center justify-between gap-3">
                                        <div>
                                            <div className="font-semibold text-white text-xs flex items-center space-x-1.5">
                                                <ShieldAlert className="w-4 h-4 text-amber-400" />
                                                <span>Mandatory Action Card (Blocking / Non-Dismissible)</span>
                                            </div>
                                            <p className="text-[11px] text-gray-400 mt-0.5 leading-relaxed">
                                                User cannot close ('✕') or cancel this card until they complete or click the action button. The entire dashboard remains blurred.
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setFormData(prev => ({ ...prev, isMandatory: !prev.isMandatory }))}
                                            className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
                                                formData.isMandatory ? 'bg-amber-600 justify-end' : 'bg-gray-800 justify-start'
                                            }`}
                                        >
                                            <motion.div
                                                layout
                                                className="w-4 h-4 rounded-full bg-white shadow-md"
                                            />
                                        </button>
                                    </div>
                                    {formData.isMandatory && (
                                        <div className="text-[10px] text-amber-300 font-medium bg-amber-500/10 border border-amber-500/20 px-2.5 py-1.5 rounded-lg flex items-center gap-1.5">
                                            <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                            <span>Active: User must interact with this card to unlock their dashboard.</span>
                                        </div>
                                    )}
                                </div>

                                {/* Live Preview Box */}
                                <div className="p-3 bg-black/60 rounded-xl border border-gray-800/80 space-y-1.5">
                                    <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1">
                                        <Eye className="w-3 h-3 text-gray-400" />
                                        <span>User Live Preview:</span>
                                    </div>
                                    <div className="p-3 rounded-xl bg-slate-900 border border-amber-500/30 flex items-center justify-between gap-3">
                                        <div>
                                            <div className="flex items-center space-x-2 mb-0.5">
                                                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/20 text-amber-300">
                                                    {formData.badge || 'FLASH OFFER'}
                                                </span>
                                                {formData.isMandatory && (
                                                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-red-500/20 text-red-300 border border-red-500/30 flex items-center gap-0.5">
                                                        <Lock className="w-2.5 h-2.5 text-red-400" />
                                                        MANDATORY
                                                    </span>
                                                )}
                                                {formData.discountTag && (
                                                    <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-white text-slate-900">
                                                        {formData.discountTag}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="font-bold text-white text-xs">{formData.title || 'Offer Title Preview'}</div>
                                            <div className="text-[11px] text-gray-400 line-clamp-1">{formData.description || 'Description will appear here...'}</div>
                                        </div>
                                        <div className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-bold text-xs shrink-0 flex items-center space-x-1">
                                            <span>{formData.actionText || 'Claim'}</span>
                                            <ArrowRight className="w-3 h-3" />
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center justify-end space-x-3 pt-3 border-t border-gray-800">
                                    <button
                                        type="button"
                                        onClick={() => setIsModalOpen(false)}
                                        className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-400 hover:text-white"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-amber-600 hover:bg-amber-500 shadow-lg shadow-amber-600/30 transition-all cursor-pointer"
                                    >
                                        {modalMode === 'create' ? 'Launch Flash Offer' : 'Save Changes'}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default FlashOffersModule;

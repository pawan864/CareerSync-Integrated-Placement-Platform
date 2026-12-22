import React, { useState, useContext, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Flame, Sparkles, X, ArrowRight, Tag, Lock, AlertCircle, 
    ShieldAlert, CheckCircle2, ChevronLeft, ChevronRight, Target, Clock
} from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';
import usePolling from '../hooks/usePolling';

const DISMISSED_FLASH_STORAGE_KEY = 'careersync_dismissed_flash_offers';

const readDismissedOffers = () => {
    try {
        const parsed = JSON.parse(sessionStorage.getItem(DISMISSED_FLASH_STORAGE_KEY) || '[]');
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
};

const FlashOfferBanner = () => {
    const { user } = useContext(AuthContext);
    const location = useLocation();
    const navigate = useNavigate();

    const [offers, setOffers] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [dismissedIds, setDismissedIds] = useState(() => readDismissedOffers());

    // Don't show modal on auth / onboarding forms
    const isAuthRoute = 
        location.pathname === '/login' || 
        location.pathname === '/register' || 
        location.pathname === '/forgot-password' || 
        location.pathname === '/admin-login' || 
        location.pathname === '/github/callback';

    const userRole = user?.role || 'public';
    const userIdentifier = user?._id || user?.id || user?.email || '';

    const fetchOffers = useCallback(async (signal) => {
        try {
            const res = await api.get(`/flash-offers/active?role=${userRole}&userId=${userIdentifier}`, { signal });
            
            if (res.data?.success && Array.isArray(res.data.data) && res.data.data.length > 0) {
                const eligibleOffers = res.data.data.filter(offer => {
                    const completedLocally = 
                        localStorage.getItem(`completed_flash_action_${userIdentifier}_${offer._id}`) ||
                        localStorage.getItem(`completed_flash_action_${offer._id}`);
                    return !completedLocally;
                });

                setOffers(eligibleOffers);
                setCurrentIndex((prev) => (prev < eligibleOffers.length ? prev : 0));
            } else {
                setOffers([]);
            }
        } catch (err) {
            if (err?.name !== 'CanceledError' && err?.name !== 'AbortError' && err?.code !== 'ERR_CANCELED') {
                setOffers([]);
            }
        }
    }, [userRole, userIdentifier]);

    usePolling(fetchOffers, 30000, !isAuthRoute, [userRole, userIdentifier]);

    const visibleOffers = offers.filter((o) => !dismissedIds.includes(o._id));

    if (isAuthRoute || visibleOffers.length === 0) {
        return null;
    }

    const currentOffer = visibleOffers[currentIndex % visibleOffers.length] || visibleOffers[0];

    const handleLaterOn = () => {
        if (!currentOffer?._id) return;
        setDismissedIds((prev) => {
            const next = prev.includes(currentOffer._id) ? prev : [...prev, currentOffer._id];
            try {
                sessionStorage.setItem(DISMISSED_FLASH_STORAGE_KEY, JSON.stringify(next));
            } catch {}
            return next;
        });
    };

    // User clicked the Primary Action button:
    // Action is taken! Permanently records that this user took the action.
    // This card will NEVER be shown again to this user!
    const handleTakeAction = async () => {
        const userIdentifier = user?._id || user?.id || user?.email || 'authenticated_user';
        
        // 1. Immediately record in localStorage so it never pops up again for this user on this browser
        try {
            localStorage.setItem(`completed_flash_action_${userIdentifier}_${currentOffer._id}`, 'true');
            localStorage.setItem(`completed_flash_action_${currentOffer._id}`, 'true');
        } catch (_) {}

        // 2. Persist in database so it never shows up again even across other devices
        try {
            await api.post(`/flash-offers/${currentOffer._id}/action-taken`, { userId: userIdentifier });
        } catch (err) {
            console.error('Failed to record action in database:', err);
        }

        setIsDismissed(true);

        // 3. Navigate to the offer action URL
        if (currentOffer?.actionUrl) {
            if (currentOffer.actionUrl.startsWith('http://') || currentOffer.actionUrl.startsWith('https://')) {
                window.open(currentOffer.actionUrl, '_blank', 'noopener,noreferrer');
            } else {
                navigate(currentOffer.actionUrl);
            }
        }
    };

    const handleBackdropClick = (e) => {
        if (e.target === e.currentTarget) {
            handleLaterOn();
        }
    };

    const getThemeStyles = (color) => {
        switch (color) {
            case 'emerald':
                return {
                    bgGradient: 'from-emerald-950/95 via-slate-900/98 to-slate-950/98',
                    border: 'border-emerald-500/40',
                    headerGlow: 'from-emerald-600/30 via-emerald-500/10 to-transparent',
                    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
                    btn: 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/30',
                    accentText: 'text-emerald-400'
                };
            case 'purple':
                return {
                    bgGradient: 'from-purple-950/95 via-slate-900/98 to-slate-950/98',
                    border: 'border-purple-500/40',
                    headerGlow: 'from-purple-600/30 via-purple-500/10 to-transparent',
                    badge: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
                    btn: 'bg-purple-600 hover:bg-purple-500 text-white shadow-lg shadow-purple-600/30',
                    accentText: 'text-purple-400'
                };
            case 'amber':
                return {
                    bgGradient: 'from-amber-950/95 via-slate-900/98 to-slate-950/98',
                    border: 'border-amber-500/40',
                    headerGlow: 'from-amber-600/30 via-amber-500/10 to-transparent',
                    badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
                    btn: 'bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white shadow-lg shadow-amber-600/30',
                    accentText: 'text-amber-400'
                };
            case 'rose':
                return {
                    bgGradient: 'from-rose-950/95 via-slate-900/98 to-slate-950/98',
                    border: 'border-rose-500/40',
                    headerGlow: 'from-rose-600/30 via-rose-500/10 to-transparent',
                    badge: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
                    btn: 'bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/30',
                    accentText: 'text-rose-400'
                };
            case 'indigo':
                return {
                    bgGradient: 'from-indigo-950/95 via-slate-900/98 to-slate-950/98',
                    border: 'border-indigo-500/40',
                    headerGlow: 'from-indigo-600/30 via-indigo-500/10 to-transparent',
                    badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40',
                    btn: 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30',
                    accentText: 'text-indigo-400'
                };
            default:
                return {
                    bgGradient: 'from-blue-950/95 via-slate-900/98 to-slate-950/98',
                    border: 'border-blue-500/40',
                    headerGlow: 'from-blue-600/30 via-blue-500/10 to-transparent',
                    badge: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
                    btn: 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/30',
                    accentText: 'text-blue-400'
                };
        }
    };

    const theme = getThemeStyles(currentOffer.themeColor);

    return (
        <AnimatePresence>
            {!isDismissed && (
                <div 
                    onClick={handleBackdropClick}
                    className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-md transition-all duration-300 overflow-y-auto"
                >
                    <motion.div
                        initial={{ opacity: 0, scale: 0.88, y: 30 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 20 }}
                        transition={{ duration: 0.35, ease: 'easeOut' }}
                        className={`relative w-full max-w-lg bg-gradient-to-b ${theme.bgGradient} border ${theme.border} rounded-3xl shadow-[0_25px_60px_-15px_rgba(0,0,0,0.7)] overflow-hidden my-auto`}
                    >
                        {/* Top Ambient Glow Accent */}
                        <div className={`absolute top-0 inset-x-0 h-36 bg-gradient-to-b ${theme.headerGlow} pointer-events-none`}></div>

                        {/* Modal Header */}
                        <div className="relative z-10 px-6 pt-6 pb-2 flex items-center justify-between gap-3">
                            <div className="flex items-center space-x-2 flex-wrap gap-y-1.5">
                                <span className={`px-2.5 py-1 rounded-full text-[11px] font-black tracking-wider uppercase border flex items-center gap-1.5 shadow-sm ${theme.badge}`}>
                                    <Flame className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                                    {currentOffer.badge || 'EXCLUSIVE OFFER'}
                                </span>

                                {currentOffer.discountTag && (
                                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-white text-slate-900 tracking-tight flex items-center gap-1 shadow-sm font-mono">
                                        <Tag className="w-3 h-3 text-blue-600" />
                                        {currentOffer.discountTag}
                                    </span>
                                )}

                                {currentOffer.isMandatory && (
                                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-red-500/20 text-red-300 border border-red-500/40 flex items-center gap-1 animate-pulse">
                                        <Lock className="w-3 h-3 text-red-400" />
                                        MANDATORY
                                    </span>
                                )}
                            </div>

                            {/* Top Right: Close Icon */}
                            <button
                                onClick={handleLaterOn}
                                className="p-1.5 rounded-full text-slate-400 hover:text-white bg-white/5 hover:bg-white/15 border border-white/10 transition-all cursor-pointer"
                                title="Later on (✕)"
                                aria-label="Close"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="relative z-10 px-6 py-4 space-y-4">
                            <div>
                                <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight leading-snug">
                                    {currentOffer.title}
                                </h3>
                                <p className="text-sm text-slate-300 leading-relaxed mt-2.5">
                                    {currentOffer.description}
                                </p>
                            </div>

                            {/* Target Dashboard Badge */}
                            <div className="flex items-center justify-between text-xs text-slate-400 bg-white/5 border border-white/10 rounded-xl px-3.5 py-2">
                                <div className="flex items-center space-x-2">
                                    <Target className="w-3.5 h-3.5 text-slate-400" />
                                    <span>Target Dashboards:</span>
                                    <span className="text-white capitalize font-medium">
                                        {Array.isArray(currentOffer.targetAudience) 
                                            ? currentOffer.targetAudience.join(', ') 
                                            : (currentOffer.targetAudience || 'All')}
                                    </span>
                                </div>

                                {offers.length > 1 && (
                                    <div className="flex items-center space-x-1 text-slate-400 font-mono text-[11px]">
                                        <button 
                                            onClick={() => setCurrentIndex(prev => (prev - 1 + offers.length) % offers.length)}
                                            className="p-1 hover:text-white"
                                            title="Previous card"
                                        >
                                            <ChevronLeft className="w-3.5 h-3.5" />
                                        </button>
                                        <span>{currentIndex + 1} / {offers.length}</span>
                                        <button 
                                            onClick={() => setCurrentIndex(prev => (prev + 1) % offers.length)}
                                            className="p-1 hover:text-white"
                                            title="Next card"
                                        >
                                            <ChevronRight className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Info Banner for Mandatory Cards */}
                            {currentOffer.isMandatory && (
                                <div className="p-3 bg-red-950/40 border border-red-500/30 rounded-xl flex items-start space-x-2.5 text-red-200 text-xs">
                                    <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                                    <p className="leading-relaxed">
                                        This is a mandatory action notice. You can choose <strong>"Later On"</strong> to postpone it for now (it will show again on your next visit), or click <strong>"{currentOffer.actionText || 'Take Action'}"</strong> to complete it permanently.
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Modal Footer Controls */}
                        <div className="relative z-10 px-6 py-5 bg-white/[0.03] border-t border-white/10 flex items-center justify-end gap-3 flex-wrap sm:flex-nowrap">
                            {/* Later On Button */}
                            <button
                                type="button"
                                onClick={handleLaterOn}
                                className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-semibold text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-colors flex items-center justify-center space-x-1.5 cursor-pointer"
                            >
                                <Clock className="w-3.5 h-3.5 text-slate-400" />
                                <span>Later On</span>
                            </button>

                            {/* Take Action Button */}
                            <button
                                type="button"
                                onClick={handleTakeAction}
                                className={`w-full sm:w-auto px-6 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 active:scale-95 transition-all cursor-pointer ${theme.btn}`}
                            >
                                <span>{currentOffer.actionText || 'Take Action'}</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

export default FlashOfferBanner;

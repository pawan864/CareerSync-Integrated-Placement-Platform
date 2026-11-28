import React, { useState, useEffect, useContext } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, X, ArrowRight, Tag, Bell, Flame, ChevronRight, Minimize2, Maximize2 } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';

const FlashOfferBanner = () => {
    const { user } = useContext(AuthContext);
    const location = useLocation();
    const [offers, setOffers] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isDismissed, setIsDismissed] = useState(false);
    const [isMinimized, setIsMinimized] = useState(false);

    // Fetch active offers for current role
    useEffect(() => {
        const fetchOffers = async () => {
            try {
                const userRole = user?.role || 'public';
                const res = await api.get(`/flash-offers/active?role=${userRole}`);
                if (res.data?.success && Array.isArray(res.data.data) && res.data.data.length > 0) {
                    setOffers(res.data.data);
                } else {
                    setOffers([]);
                }
            } catch (err) {
                // Silently fallback if no offers
                setOffers([]);
            }
        };

        fetchOffers();
        const interval = setInterval(fetchOffers, 30000); // Poll every 30s for live updates
        return () => clearInterval(interval);
    }, [user, location.pathname]);

    if (offers.length === 0 || isDismissed) {
        return null;
    }

    const currentOffer = offers[currentIndex] || offers[0];

    const getThemeClasses = (color) => {
        switch (color) {
            case 'emerald':
                return {
                    bg: 'bg-emerald-950/95 border-emerald-500/40 text-emerald-100',
                    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
                    btn: 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/30',
                    accent: 'text-emerald-400'
                };
            case 'purple':
                return {
                    bg: 'bg-purple-950/95 border-purple-500/40 text-purple-100',
                    badge: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
                    btn: 'bg-purple-600 hover:bg-purple-500 text-white shadow-purple-600/30',
                    accent: 'text-purple-400'
                };
            case 'amber':
                return {
                    bg: 'bg-amber-950/95 border-amber-500/40 text-amber-100',
                    badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
                    btn: 'bg-amber-600 hover:bg-amber-500 text-white shadow-amber-600/30',
                    accent: 'text-amber-400'
                };
            case 'rose':
                return {
                    bg: 'bg-rose-950/95 border-rose-500/40 text-rose-100',
                    badge: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
                    btn: 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/30',
                    accent: 'text-rose-400'
                };
            case 'indigo':
                return {
                    bg: 'bg-indigo-950/95 border-indigo-500/40 text-indigo-100',
                    badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40',
                    btn: 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/30',
                    accent: 'text-indigo-400'
                };
            default:
                return {
                    bg: 'bg-slate-900/95 border-blue-500/40 text-slate-100',
                    badge: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
                    btn: 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-600/30',
                    accent: 'text-blue-400'
                };
        }
    };

    const theme = getThemeClasses(currentOffer.themeColor);

    return (
        <aside aria-label="Special Offers and Announcements">
        <AnimatePresence>
            {!isDismissed && (
                <motion.div
                    initial={{ opacity: 0, y: 50, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 50, scale: 0.95 }}
                    transition={{ duration: 0.35, ease: 'easeOut' }}
                    className="fixed bottom-4 right-4 z-50 max-w-sm sm:max-w-md w-[calc(100vw-2rem)] shadow-2xl"
                >
                    <div className={`backdrop-blur-xl border rounded-2xl p-4 sm:p-5 relative shadow-2xl transition-all duration-300 ${theme.bg}`}>
                        {/* Glow indicator */}
                        <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-ping pointer-events-none"></div>

                        {/* Top controls: Badge + Minimize + Close */}
                        <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center space-x-2">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase border flex items-center gap-1 ${theme.badge}`}>
                                    <Flame className="w-3 h-3 text-amber-400 animate-pulse" />
                                    {currentOffer.badge || 'FLASH OFFER'}
                                </span>
                                {currentOffer.discountTag && (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-white text-slate-900 tracking-tight flex items-center gap-1 shadow-xs">
                                        <Tag className="w-2.5 h-2.5 text-blue-600" />
                                        {currentOffer.discountTag}
                                    </span>
                                )}
                            </div>

                            <div className="flex items-center space-x-1">
                                <button
                                    onClick={() => setIsMinimized(prev => !prev)}
                                    className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                                    title={isMinimized ? "Expand" : "Minimize"}
                                >
                                    {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
                                </button>
                                <button
                                    onClick={() => setIsDismissed(true)}
                                    className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                                    title="Dismiss Offer"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>

                        {/* Card Content (Hide on minimized) */}
                        {!isMinimized ? (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                            >
                                <h4 className="text-sm sm:text-base font-bold text-white tracking-tight leading-snug mb-1">
                                    {currentOffer.title}
                                </h4>
                                <p className="text-xs text-slate-300 leading-relaxed mb-3.5 line-clamp-2">
                                    {currentOffer.description}
                                </p>

                                <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/10">
                                    <div className="text-[11px] text-slate-400">
                                        Target: <span className="text-slate-200 capitalize font-medium">{currentOffer.targetAudience?.join(', ')}</span>
                                    </div>

                                    <div className="flex items-center space-x-2">
                                        {offers.length > 1 && (
                                            <span className="text-[10px] text-slate-400 font-mono">
                                                {currentIndex + 1}/{offers.length}
                                            </span>
                                        )}
                                        <Link
                                            to={currentOffer.actionUrl || '/jobs'}
                                            onClick={() => setIsDismissed(true)}
                                            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 shadow-md active:scale-95 transition-all ${theme.btn}`}
                                        >
                                            <span>{currentOffer.actionText || 'Claim Offer'}</span>
                                            <ArrowRight className="w-3 h-3" />
                                        </Link>
                                    </div>
                                </div>
                            </motion.div>
                        ) : (
                            <div className="flex items-center justify-between text-xs text-white">
                                <span className="font-semibold truncate mr-2">{currentOffer.title}</span>
                                <Link
                                    to={currentOffer.actionUrl || '/jobs'}
                                    className={`px-2 py-0.5 rounded text-[11px] font-semibold shrink-0 ${theme.btn}`}
                                >
                                    {currentOffer.actionText || 'View'}
                                </Link>
                            </div>
                        )}
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
        </aside>
    );
};

export default FlashOfferBanner;

import React from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Megaphone, FileText, Download, Phone, HelpCircle, LayoutGrid, X } from 'lucide-react';

/**
 * Reusable right-side vertical social icons + hover Quick Links card + bottom close (X) button.
 */
const QuickSocialPanel = ({ isOpen, onClose, surface = 'dark', side = 'right' }) => {
    const isLight = surface === 'light';
    const isLeft = side === 'left';
    const dividerClass = isLight ? 'bg-slate-300/90' : 'bg-white/30';
    const closeBtnClass = isLight
        ? 'bg-white/95 hover:bg-slate-100 text-slate-700 border border-slate-300 shadow-lg'
        : 'bg-white/15 hover:bg-white/25 backdrop-blur-md text-white border border-white/25 shadow-md';

    return (
        <div
            className={`hidden lg:flex fixed ${isLeft ? 'left-4' : 'right-4'} top-1/2 -translate-y-1/2 z-40 flex-col items-center gap-3 pointer-events-none`}
        >
            <AnimatePresence initial={false}>
                {isOpen && (
                    <motion.div
                        key="right-social-stack"
                        initial={{ opacity: 0, x: isLeft ? -24 : 24, scale: 0.94 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        exit={{ opacity: 0, x: isLeft ? -24 : 24, scale: 0.94 }}
                        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                        className="flex flex-col items-center gap-3 pointer-events-auto"
                    >
                        {/* Vertical Social Media Icons */}
                        <div className="flex flex-col items-center gap-2.5">
                            <a
                                href="https://www.linkedin.com"
                                target="_blank"
                                rel="noopener noreferrer"
                                title="LinkedIn"
                                aria-label="LinkedIn"
                                className="w-9 h-9 rounded-full bg-[#0A66C2] text-white flex items-center justify-center shadow-md hover:scale-110 transition-transform"
                            >
                                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5C4.14 3.5 3.25 4.39 3.25 5.5C3.25 6.6 4.14 7.5 5.25 7.5C6.35 7.5 7.25 6.6 7.25 5.5C7.25 4.39 6.35 3.5 5.25 3.5ZM20.44 13.02C20.44 9.88 18.76 8.22 16.53 8.22C14.72 8.22 13.91 9.21 13.46 9.91V8.5H10.09C10.14 9.48 10.09 19.5 10.09 19.5H13.46V13.36C13.46 13.02 13.49 12.69 13.59 12.45C13.86 11.78 14.47 11.09 15.51 11.09C16.86 11.09 17.4 12.12 17.4 13.63V19.5H20.77V13.02H20.44Z" />
                                </svg>
                            </a>
                            <a
                                href="https://www.youtube.com"
                                target="_blank"
                                rel="noopener noreferrer"
                                title="YouTube"
                                aria-label="YouTube"
                                className="w-9 h-9 rounded-full bg-[#FF0000] text-white flex items-center justify-center shadow-md hover:scale-110 transition-transform"
                            >
                                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M21.58 7.19C21.35 6.33 20.67 5.65 19.81 5.42C18.25 5 12 5 12 5C12 5 5.75 5 4.19 5.42C3.33 5.65 2.65 6.33 2.42 7.19C2 8.75 2 12 2 12C2 12 2 15.25 2.42 16.81C2.65 17.67 3.33 18.35 4.19 18.58C5.75 19 12 19 12 19C12 19 18.25 19 19.81 18.58C20.67 18.35 21.35 17.67 21.58 16.81C22 15.25 22 12 22 12C22 12 22 8.75 21.58 7.19ZM10 15V9L15.2 12L10 15Z" />
                                </svg>
                            </a>
                            <a
                                href="https://www.instagram.com"
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Instagram"
                                aria-label="Instagram"
                                className="w-9 h-9 rounded-full text-white flex items-center justify-center shadow-md hover:scale-110 transition-transform"
                                style={{ background: 'linear-gradient(45deg, #F58529 0%, #DD2A7B 50%, #8134AF 78%, #515BD4 100%)' }}
                            >
                                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                                </svg>
                            </a>
                            <a
                                href="https://www.facebook.com"
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Facebook"
                                aria-label="Facebook"
                                className="w-9 h-9 rounded-full bg-[#1877F2] text-white flex items-center justify-center shadow-md hover:scale-110 transition-transform"
                            >
                                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M14 13.5H16.5L17.5 9.5H14V7.5C14 6.47 14 5.5 16 5.5H17.5V2.14C17.17 2.1 15.94 2 14.64 2C11.93 2 10 3.66 10 6.7V9.5H7V13.5H10V22H14V13.5Z" />
                                </svg>
                            </a>
                            <a
                                href="https://x.com"
                                target="_blank"
                                rel="noopener noreferrer"
                                title="X"
                                aria-label="X"
                                className="w-9 h-9 rounded-full bg-black text-white flex items-center justify-center shadow-md border border-white/20 hover:scale-110 transition-transform"
                            >
                                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M18.244 2.25H21.552L14.325 10.51L22.827 21.75H16.17L10.956 14.933L4.99 21.75H1.68L9.41 12.915L1.254 2.25H8.08L12.793 8.481L18.244 2.25ZM17.083 19.77H18.916L7.084 4.126H5.117L17.083 19.77Z" />
                                </svg>
                            </a>
                        </div>

                        {/* Divider */}
                        <div className={`w-5 h-px ${dividerClass}`} />

                        {/* Quick Links Icon (opens card on hover / focus) */}
                        <div className="relative group/quicklinks">
                            <button
                                type="button"
                                aria-label="Quick Links"
                                title="Quick Links"
                                className="w-9 h-9 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center shadow-md border border-white/25 hover:scale-110 transition-all cursor-pointer"
                            >
                                <LayoutGrid className="w-4 h-4" />
                            </button>

                            <div
                                className={`absolute ${
                                    isLeft ? 'left-full pl-2.5 -translate-x-2' : 'right-full pr-2.5 translate-x-2'
                                } top-1/2 -translate-y-1/2 opacity-0 invisible pointer-events-none group-hover/quicklinks:opacity-100 group-hover/quicklinks:visible group-hover/quicklinks:translate-x-0 group-hover/quicklinks:pointer-events-auto group-focus-within/quicklinks:opacity-100 group-focus-within/quicklinks:visible group-focus-within/quicklinks:translate-x-0 group-focus-within/quicklinks:pointer-events-auto transition-all duration-200 ease-out`}
                            >
                                <div className="w-48 bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl shadow-2xl py-2 px-2 space-y-0.5">
                                    <p className="px-2.5 pt-1 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 mb-1">
                                        Quick Links
                                    </p>
                                    <Link
                                        to="/jobs"
                                        className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-[#3b4a7a] hover:bg-indigo-50 hover:text-indigo-900 transition-colors"
                                    >
                                        <Megaphone className="w-4 h-4 shrink-0 text-[#4c5a8a]" />
                                        <span className="truncate">Latest Drives</span>
                                    </Link>
                                    <Link
                                        to="/faq"
                                        className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-[#3b4a7a] hover:bg-indigo-50 hover:text-indigo-900 transition-colors"
                                    >
                                        <FileText className="w-4 h-4 shrink-0 text-[#4c5a8a]" />
                                        <span className="truncate">Placement Policies</span>
                                    </Link>
                                    <a
                                        href="/CareerSync_User_Manual.pdf"
                                        download
                                        className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-[#3b4a7a] hover:bg-indigo-50 hover:text-indigo-900 transition-colors"
                                    >
                                        <Download className="w-4 h-4 shrink-0 text-[#4c5a8a]" />
                                        <span className="truncate">Downloads</span>
                                    </a>
                                    <Link
                                        to="/contact"
                                        className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-[#3b4a7a] hover:bg-indigo-50 hover:text-indigo-900 transition-colors"
                                    >
                                        <Phone className="w-4 h-4 shrink-0 text-[#4c5a8a]" />
                                        <span className="truncate">Contact Us</span>
                                    </Link>
                                    <Link
                                        to="/faq"
                                        className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-[#3b4a7a] hover:bg-indigo-50 hover:text-indigo-900 transition-colors"
                                    >
                                        <HelpCircle className="w-4 h-4 shrink-0 text-[#4c5a8a]" />
                                        <span className="truncate">FAQs</span>
                                    </Link>
                                </div>
                            </div>
                        </div>

                        {/* Bottom Cross Icon to Hide Right Panel */}
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Close social and quick links"
                            title="Hide icons"
                            className={`w-9 h-9 rounded-full flex items-center justify-center hover:scale-110 transition-all cursor-pointer shrink-0 ${closeBtnClass}`}
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default QuickSocialPanel;

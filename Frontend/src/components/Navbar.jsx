import React, { useContext, useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext, PORTAL_TAB_STORAGE_KEYS } from '../context/AuthContext';
import { GraduationCap, Menu, X, ChevronDown, Eye, EyeOff, User, LayoutDashboard, Settings, LogOut } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import NavShowcaseModal from './NavShowcaseModal';
import QuickSocialPanel from './QuickSocialPanel';
import { navCardsData } from '../data/navCardsData';
import api from '../services/api';

const NAVBAR_CONFIG_CACHE_KEY = 'careersync_navbar_config_cache';

const readCachedNavbarConfig = () => {
    try {
        const raw = localStorage.getItem(NAVBAR_CONFIG_CACHE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
    } catch {
        return null;
    }
};

const Navbar = () => {
    const { user, logout } = useContext(AuthContext);
    const navigate = useNavigate();
    const location = useLocation();

    const [scrolled, setScrolled] = useState(() => (typeof window !== 'undefined' ? window.scrollY > 20 : false));
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [mobileExpandedItem, setMobileExpandedItem] = useState(null);
    const [navTheme, setNavTheme] = useState(() => {
        try {
            return localStorage.getItem('globalTheme') || 'indigo';
        } catch {
            return 'indigo';
        }
    });
    const [isSliderPaused, setIsSliderPaused] = useState(false);
    const [activeShowcaseCard, setActiveShowcaseCard] = useState(null);
    const [activeNavDropdown, setActiveNavDropdown] = useState(null);
    const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
    const [showQuickPanel, setShowQuickPanel] = useState(false);
    const [customNavItems, setCustomNavItems] = useState(() => readCachedNavbarConfig());

    useEffect(() => {
        const fetchNavConfig = async () => {
            try {
                const res = await api.get('/navbar-config');
                if (res.data?.success && Array.isArray(res.data.data) && res.data.data.length > 0) {
                    const incoming = res.data.data;
                    const incomingJson = JSON.stringify(incoming);
                    setCustomNavItems((prev) => {
                        if (prev && JSON.stringify(prev) === incomingJson) return prev;
                        return incoming;
                    });
                    try {
                        localStorage.setItem(NAVBAR_CONFIG_CACHE_KEY, incomingJson);
                    } catch {}
                }
            } catch (err) {
                // Silently fallback to cached/defaultNavItems
            }
        };
        fetchNavConfig();
    }, []);

    useEffect(() => {
        const handleDocClick = (e) => {
            if (!e.target.closest('.nav-menu-wrapper')) {
                setActiveNavDropdown(null);
            }
            if (!e.target.closest('.user-menu-wrapper')) {
                setIsUserMenuOpen(false);
            }
        };
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                setActiveNavDropdown(null);
                setIsUserMenuOpen(false);
            }
        };
        document.addEventListener('click', handleDocClick);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('click', handleDocClick);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, []);

    const getRoleMenuTargets = (role) => {
        const normalized = (role || '').toLowerCase();
        if (normalized === 'admin') {
            return {
                dashboard: '/admin-dashboard?tab=Overview',
                profileSettings: '/admin-dashboard?tab=Profile',
                tabKey: PORTAL_TAB_STORAGE_KEYS.admin,
                dashboardTab: 'Overview',
                profileTab: 'Profile',
            };
        }
        if (normalized === 'tpo') {
            return {
                dashboard: '/tpo-dashboard?tab=overview',
                profileSettings: '/tpo-dashboard?tab=profile',
                tabKey: PORTAL_TAB_STORAGE_KEYS.tpo,
                dashboardTab: 'overview',
                profileTab: 'profile',
            };
        }
        if (normalized === 'faculty') {
            return {
                dashboard: '/faculty-dashboard?tab=Overview',
                profileSettings: '/faculty-dashboard?tab=Profile',
                tabKey: PORTAL_TAB_STORAGE_KEYS.faculty,
                dashboardTab: 'Overview',
                profileTab: 'Profile',
            };
        }
        if (normalized === 'recruiter' || normalized === 'industry') {
            return {
                dashboard: '/recruiter-dashboard?tab=overview',
                profileSettings: '/recruiter-dashboard?tab=profile',
                tabKey: PORTAL_TAB_STORAGE_KEYS.recruiter,
                dashboardTab: 'overview',
                profileTab: 'profile',
            };
        }
        return {
            dashboard: '/student-dashboard?tab=home',
            profileSettings: '/student-dashboard?tab=profile',
            tabKey: PORTAL_TAB_STORAGE_KEYS.student,
            dashboardTab: 'home',
            profileTab: 'profile',
        };
    };

    const handleRoleMenuNavigate = (targetType) => {
        const targets = getRoleMenuTargets(user?.role);
        setIsUserMenuOpen(false);
        setIsMobileMenuOpen(false);
        try {
            if (targets.tabKey) {
                sessionStorage.setItem(
                    targets.tabKey,
                    targetType === 'profile' ? targets.profileTab : targets.dashboardTab
                );
            }
        } catch {}
        navigate(targetType === 'profile' ? targets.profileSettings : targets.dashboard);
    };

    const isProtectedDashboardLink = (link, title = '') => {
        if (!link && !title) return false;
        const normalizedTitle = (title || '').toLowerCase();
        const normalizedLink = link || '';

        // 1. All protected portal & dashboard route prefixes
        const protectedPrefixes = [
            '/tpo-dashboard',
            '/recruiter-dashboard',
            '/institution',
            '/employer',
            '/faculty-dashboard',
            '/admin-dashboard',
            '/student-dashboard',
            '/profile',
            '/skill-gap',
            '/forgot-password'
        ];
        if (protectedPrefixes.some(prefix => normalizedLink === prefix || normalizedLink.startsWith(prefix + '/') || normalizedLink.startsWith(prefix + '?'))) {
            return true;
        }

        // 2. Specific portal actions/modules in card that strictly require user authentication
        if (
            normalizedTitle.includes('password') ||
            normalizedTitle.includes('status tracker') ||
            normalizedTitle.includes('offer letter download') ||
            normalizedTitle.includes('acceptance') ||
            normalizedTitle.includes('resume builder') ||
            normalizedTitle.includes('document verification') ||
            normalizedTitle.includes('credentials')
        ) {
            return true;
        }

        return false;
    };

    const handleItemClick = (e, detail) => {
        setActiveNavDropdown(null);
        setIsMobileMenuOpen(false);

        if (detail.cardId && navCardsData[detail.cardId]) {
            e.preventDefault();
            setActiveShowcaseCard(navCardsData[detail.cardId]);
            return;
        }

        if (!user && isProtectedDashboardLink(detail.link, detail.title)) {
            e.preventDefault();
            navigate('/login');
            return;
        }
    };

    useEffect(() => {
        if (!isMobileMenuOpen) {
            setMobileExpandedItem(null);
        }
    }, [isMobileMenuOpen]);

    useEffect(() => {
        const handleSlideChange = (e) => {
            // Only cycle navbar colors if user is at the top of the page
            if (window.scrollY <= 20) {
                const themes = ['blue', 'indigo', 'orange'];
                const nextTheme = themes[e.detail.slide] || 'blue';
                setNavTheme((prev) => (prev === nextTheme ? prev : nextTheme));
            }
        };

        // Initialize from localStorage
        const savedTheme = localStorage.getItem('globalTheme');
        if (savedTheme) {
            setNavTheme(savedTheme);
        }

        const handlePauseState = (e) => {
            if (e.detail && e.detail.isPaused !== undefined) {
                setIsSliderPaused(e.detail.isPaused);
            }
        };

        window.addEventListener('heroSlideChange', handleSlideChange);
        window.addEventListener('pageThemeChange', handlePauseState);
        
        return () => {
            window.removeEventListener('heroSlideChange', handleSlideChange);
            window.removeEventListener('pageThemeChange', handlePauseState);
        };
    }, []);

    useEffect(() => {
        let ticking = false;
        const handleScroll = () => {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(() => {
                const nextScrolled = window.scrollY > 20;
                setScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled));
                ticking = false;
            });
        };
        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const handleLogout = async () => {
        const currentPath = location.pathname;
        if (currentPath.startsWith('/profile') || currentPath.startsWith('/skill-gap')) {
            navigate('/', { replace: true });
        }
        await logout();
    };

    const dynamicStyles = {
        blue: { bg: "from-white via-[#e6e9f0] to-[#d0d6e3]", shadow: "hover:shadow-slate-200", syncText: "text-[#020817]", loginBtn: "text-[#020817] border-[#020817]", loginHoverBg: "bg-[#020817]", signupBtn: "bg-[#020817] border-[#020817]", signupTextHover: "hover:text-[#020817]", linkHover: "hover:text-[#020817]", logoBg: "bg-[#020817]", logoBorder: "border-[#020817]", logoText: "text-white" },
        indigo: { bg: "from-white via-[#f5e6e1] to-[#e8d5ce]", shadow: "hover:shadow-amber-200", syncText: "text-[#431407]", loginBtn: "text-[#431407] border-[#431407]", loginHoverBg: "bg-[#431407]", signupBtn: "bg-[#431407] border-[#431407]", signupTextHover: "hover:text-[#431407]", linkHover: "hover:text-[#431407]", logoBg: "bg-[#431407]", logoBorder: "border-[#431407]", logoText: "text-white" },
        orange: { bg: "from-white via-[#e3ebf7] to-[#c6d7f0]", shadow: "hover:shadow-blue-200", syncText: "text-blue-800", loginBtn: "text-blue-800 border-blue-800", loginHoverBg: "bg-blue-800", signupBtn: "bg-blue-800 border-blue-800", signupTextHover: "hover:text-blue-800", linkHover: "hover:text-blue-800", logoBg: "bg-blue-800", logoBorder: "border-blue-800", logoText: "text-white" }
    };

    const themeClasses = {
        blue: "bg-slate-200/95 border-slate-300 shadow-sm",
        indigo: "bg-slate-200/95 border-slate-300 shadow-sm",
        orange: "bg-slate-200/95 border-slate-300 shadow-sm"
    };

    const currentTheme = (scrolled && !isSliderPaused) ? 'blue' : navTheme;

    const activeNavClass = scrolled 
        ? `${themeClasses[currentTheme]} backdrop-blur-md shadow-md border-b`
        : "bg-slate-200 shadow-sm border-b border-gray-200";

    const defaultNavItems = [
        {
            name: 'Home',
            href: '/',
            columns: [
                {
                    sections: [
                        {
                            header: 'Platform Overview',
                            links: [
                                { title: 'Central Ecosystem Overview', link: '/' },
                                { title: 'Real-Time Placement Metrics', cardId: 'home-features' },
                                { title: 'University & College Portals', link: '/institution' },
                                { title: 'Corporate Recruiter Network', link: '/employer' }
                            ]
                        },
                        {
                            header: 'Platform Credentials',
                            links: [
                                { title: 'Institutional Accreditation', link: '/about' },
                                { title: 'Security & Turnstile Gateway', link: '/login' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Flagship Modules',
                            links: [
                                { title: 'AI Skill Gap & Readiness Matrix', link: '/skill-gap' },
                                { title: 'Automated Campus Hiring Drives', cardId: 'careers-drives' },
                                { title: 'Verified Candidate Portfolios', link: '/profile' },
                                { title: 'Interactive Assessment Sandbox', cardId: 'student-mock-interviews' },
                                { title: 'Offer Rollout & Tracking Desk', link: '/jobs' },
                                { title: 'Real-Time TPO Broadcast Engine', link: '/tpo-dashboard' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Placement Community & Impact',
                            links: [
                                { title: 'Alumni Success Dossiers', cardId: 'home-success' },
                                { title: 'Academic Dean & TPO Testimonials', cardId: 'home-testimonials' },
                                { title: 'Tier-1 Tech Partner Tie-Ups', link: '/employer' },
                                { title: 'Dream vs Super-Dream Offers', link: '/jobs' },
                                { title: 'Annual Placement Statistics', cardId: 'institution-reports' },
                                { title: 'Student Placement Code of Conduct', link: '/support?type=faq' }
                            ]
                        }
                    ]
                }
            ]
        },
        {
            name: 'About',
            href: '/',
            columns: [
                {
                    sections: [
                        {
                            header: 'About CareerSync',
                            links: [
                                { title: 'Mission, Vision & Roadmap', cardId: 'about-mission' },
                                { title: 'Executive Leadership & Advisory', cardId: 'about-team' },
                                { title: 'Higher Education Governance', link: '/institution' },
                                { title: 'Institutional Quality Cell (IQAC)', link: '/about' }
                            ]
                        },
                        {
                            header: 'Core Standards',
                            links: [
                                { title: 'NIRF & NAAC Placement Framework', cardId: 'institution-reports' },
                                { title: 'AICTE Approved Operations', link: '/about' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Academic Ecosystem',
                            links: [
                                { title: 'Central University Placement Grid', link: '/institution' },
                                { title: 'Autonomous College Affiliation', link: '/institution' },
                                { title: 'Department Conversion Analytics', cardId: 'institution-reports' },
                                { title: 'Verified Student Roster Protocol', cardId: 'institution-roster' },
                                { title: 'Industry-Academia Council', link: '/employer' },
                                { title: 'Enterprise Partnership Desk', link: '/support?type=partnerships' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Connect & Careers',
                            links: [
                                { title: 'Careers at CareerSync HQ', link: '/jobs' },
                                { title: 'Media & Press Releases', link: '/support?type=faq' },
                                { title: 'Research & Whitepapers', cardId: 'about-mission' },
                                { title: 'University Map & Campus Tours', link: '/about' },
                                { title: 'Support Desk & Headquarters', link: '/support?type=helpdesk' },
                                { title: 'IGRS Grievance Resolution Desk', link: '/support?type=igrs' }
                            ]
                        }
                    ]
                }
            ]
        },
        {
            name: 'Product',
            href: '/skill-gap',
            columns: [
                {
                    sections: [
                        {
                            header: 'Core Platform Suite',
                            links: [
                                { title: 'CareerSync Unified Suite', cardId: 'product-suite' },
                                { title: 'AI Skill Mapping & Gap Engine', cardId: 'product-skill-engine' },
                                { title: 'Verified Resume & Portfolio Builder', link: '/profile' },
                                { title: 'Live Mock Interview Sandbox', cardId: 'student-mock-interviews' }
                            ]
                        },
                        {
                            header: 'Security & Architecture',
                            links: [
                                { title: 'RBAC & Multi-Tenant Isolation', cardId: 'product-suite' },
                                { title: 'Turnstile & OTP Auth Gateway', link: '/login' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Campus & Placement Tools',
                            links: [
                                { title: 'TPO Automated Drive Manager', cardId: 'careers-drives' },
                                { title: 'Student Eligibility & Shortlisting', link: '/tpo-dashboard' },
                                { title: 'Drive Attendance & Round Tracker', link: '/tpo-dashboard' },
                                { title: 'Faculty Mentorship & Evaluation', link: '/faculty-dashboard' },
                                { title: 'IGRS Grievance Redressal Desk', link: '/support?type=igrs' },
                                { title: 'NAAC / NIRF Placement Analytics', cardId: 'institution-reports' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Recruiter & Enterprise Tools',
                            links: [
                                { title: 'Corporate Talent Acquisition Hub', cardId: 'employers-search' },
                                { title: 'Automated Candidate Filtering', link: '/recruiter-dashboard' },
                                { title: 'Interview Scheduling & Slots', link: '/employer' },
                                { title: 'Digital Offer Rollout Workflow', link: '/jobs' },
                                { title: 'Admin Visibility & CMS Console', link: '/admin-dashboard' },
                                { title: 'Real-Time Circulars & Flash Alerts', cardId: 'home-features' }
                            ]
                        }
                    ]
                }
            ]
        },
        {
            name: 'Students',
            href: '/register',
            columns: [
                {
                    sections: [
                        {
                            header: 'Profile & Readiness',
                            links: [
                                { title: 'AI Resume Builder & Verification', link: '/profile' },
                                { title: 'Skill Gap Benchmark Matrix', link: '/skill-gap' },
                                { title: 'Verified Portfolio & GitHub Sync', link: '/profile' },
                                { title: 'Academic Honors & Certifications', link: '/profile' }
                            ]
                        },
                        {
                            header: 'Security & Account',
                            links: [
                                { title: 'Change Student Portal Password', link: '/forgot-password' },
                                { title: 'Two-Factor & OTP Authentication', link: '/login' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Placement Drives & Jobs',
                            links: [
                                { title: 'Active Campus Recruitment Drives', link: '/jobs' },
                                { title: 'Apply for Full-Time Positions', link: '/jobs' },
                                { title: 'Industrial & Summer Internships', link: '/jobs?type=internship' },
                                { title: 'Application Status Tracker', link: '/jobs' },
                                { title: 'Shortlisted Candidates Notice Board', cardId: 'careers-drives' },
                                { title: 'Offer Letter Download & Acceptance', link: '/jobs' },
                                { title: 'Pre-Placement Talk (PPT) Schedule', cardId: 'events-fairs' },
                                { title: 'Dream Job Eligibility Status', link: '/skill-gap' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Preparation & Practice',
                            links: [
                                { title: 'AI Mock Interview Simulator', cardId: 'student-mock-interviews' },
                                { title: 'Live Code Sandbox & Compiler', cardId: 'student-mock-interviews' },
                                { title: 'Quantitative Aptitude Tests', link: '/skill-gap' },
                                { title: 'Technical MCQ Practice Hub', link: '/skill-gap' },
                                { title: 'HR & Behavioral Question Bank', cardId: 'student-mock-interviews' },
                                { title: 'GD & Soft Skills Video Modules', cardId: 'events-workshops' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Guidelines & Support',
                            links: [
                                { title: 'Placement Code of Conduct', link: '/support?type=faq' },
                                { title: 'Drive Attendance & Debarment Policy', link: '/support?type=faq' },
                                { title: 'Duplicate ID / Placement Card', link: '/support?type=helpdesk' },
                                { title: 'Academic Document Verification', link: '/profile' },
                                { title: 'Grievance Redressal (IGRS Cell)', link: '/support?type=igrs' },
                                { title: '24x7 Student Helpdesk Ticket', link: '/support?type=helpdesk' }
                            ]
                        }
                    ]
                }
            ]
        },
        {
            name: 'Institutions',
            href: '/institution',
            columns: [
                {
                    sections: [
                        {
                            header: 'TPO Administration',
                            links: [
                                { title: 'Central TPO Command Dashboard', link: '/tpo-dashboard' },
                                { title: 'Institutional Placement Policy', link: '/institution' },
                                { title: 'Batch & Branch Roster Control', cardId: 'institution-roster' },
                                { title: 'Student Eligibility Rules Engine', link: '/tpo-dashboard' }
                            ]
                        },
                        {
                            header: 'Credential Management',
                            links: [
                                { title: 'Change TPO Master Password', link: '/forgot-password' },
                                { title: 'Institution Code Configuration', link: '/login' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Recruitment Operations',
                            links: [
                                { title: 'Schedule On-Campus & Virtual Drives', link: '/tpo-dashboard' },
                                { title: 'Corporate JD Approvals & Publishing', link: '/tpo-dashboard' },
                                { title: 'Interview Slot & Lab Allocation', link: '/tpo-dashboard' },
                                { title: 'Instant Student Broadcast Alerts', link: '/tpo-dashboard' },
                                { title: 'Attendance & Shortlist Validation', link: '/tpo-dashboard' },
                                { title: 'Offer Letter Repository & Vetting', cardId: 'institution-reports' },
                                { title: 'Drive Rescheduling & Notices', link: '/tpo-dashboard' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Analytics & Accreditation',
                            links: [
                                { title: 'Real-Time Placement Conversion Rate', cardId: 'institution-reports' },
                                { title: 'NIRF / NAAC / NBA Data Export', cardId: 'institution-reports' },
                                { title: 'Branch-Wise Package Distribution', cardId: 'institution-reports' },
                                { title: 'Dream vs Non-Dream Offers Audit', link: '/tpo-dashboard' },
                                { title: 'Alumni Placement Engagement', cardId: 'institution-alumni' },
                                { title: 'Historical Trends (2018 - 2026)', cardId: 'institution-reports' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Governance & Helpdesk',
                            links: [
                                { title: 'Faculty Coordination & Approvals', link: '/faculty-dashboard' },
                                { title: 'Institutional Grievance (IGRS Desk)', link: '/tpo-dashboard' },
                                { title: 'Policy & Guidelines Formats', link: '/tpo-dashboard' },
                                { title: 'Emergency Higher Authority Contacts', link: '/support?type=helpdesk' },
                                { title: 'IT & Turnstile Turnaround Support', link: '/support?type=helpdesk' },
                                { title: 'Download Placement Formats & Circulars', link: '/tpo-dashboard' }
                            ]
                        }
                    ]
                }
            ]
        },
        {
            name: 'Employers',
            href: '/employer',
            columns: [
                {
                    sections: [
                        {
                            header: 'Recruiter Console',
                            links: [
                                { title: 'Industry Recruiter Dashboard', link: '/recruiter-dashboard' },
                                { title: 'Post Full-Time Roles & JDs', link: '/recruiter-dashboard' },
                                { title: 'Post Paid Internship Openings', link: '/recruiter-dashboard' },
                                { title: 'Company Profile & Culture Hub', link: '/employer' }
                            ]
                        },
                        {
                            header: 'Account Settings',
                            links: [
                                { title: 'Corporate Password Reset', link: '/forgot-password' },
                                { title: 'Work Email & Domain Vetting', link: '/login' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Talent Acquisition',
                            links: [
                                { title: 'AI-Filtered Verified Talent Search', cardId: 'employer-talent-search' },
                                { title: 'Batch & Branch Specific Filters', cardId: 'employer-talent-search' },
                                { title: 'Direct Student Profile Review', cardId: 'employer-talent-search' },
                                { title: 'Technical Assessment Scorecards', cardId: 'employer-analytics' },
                                { title: 'Candidate Project Portfolios', cardId: 'employer-talent-search' },
                                { title: 'Shortlisting & Stage Pipeline', link: '/recruiter-dashboard' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Campus Engagement',
                            links: [
                                { title: 'Slot & Venue Booking Requests', link: '/recruiter-dashboard' },
                                { title: 'Pre-Placement Talk (PPT) Booking', cardId: 'events-fairs' },
                                { title: 'Virtual Interview Room Setup', link: '/recruiter-dashboard' },
                                { title: 'Hackathon & Challenge Sponsorship', cardId: 'events-hackathons' },
                                { title: 'Direct TPO Coordination Channel', link: '/recruiter-dashboard' },
                                { title: 'Recruitment Policy & Ethics Code', link: '/support?type=faq' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Offers & Analytics',
                            links: [
                                { title: 'Instant Offer Letter Generation', link: '/recruiter-dashboard' },
                                { title: 'Acceptance & Joining Tracker', link: '/recruiter-dashboard' },
                                { title: 'Hiring Velocity & Conversion Metrics', cardId: 'employer-analytics' },
                                { title: 'Recruiter Support & Helpline', link: '/support?type=helpdesk' },
                                { title: 'Employer Partnership Inquiries', link: '/support?type=partnerships' },
                                { title: 'Download Candidate Dossiers', link: '/recruiter-dashboard' }
                            ]
                        }
                    ]
                }
            ]
        },
        {
            name: 'Jobs',
            href: '/jobs',
            columns: [
                {
                    sections: [
                        {
                            header: 'Engineering & Tech',
                            links: [
                                { title: 'Full-Stack Software Engineers', link: '/jobs' },
                                { title: 'Cloud, DevOps & Infrastructure', link: '/jobs' },
                                { title: 'Data Engineering & Analytics', link: '/jobs' },
                                { title: 'Machine Learning & AI Specialists', link: '/jobs' }
                            ]
                        },
                        {
                            header: 'Core Engineering',
                            links: [
                                { title: 'Electronics & Embedded Systems', link: '/jobs' },
                                { title: 'Mechanical, Robotics & Auto', link: '/jobs' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Internships & Programs',
                            links: [
                                { title: 'Summer Industrial Internships', link: '/jobs?type=internship' },
                                { title: '6-Month Final Semester Internships', link: '/jobs?type=internship' },
                                { title: 'Research & Lab Internships', link: '/jobs?type=internship' },
                                { title: 'Remote Technical Apprenticeships', link: '/jobs?type=internship' },
                                { title: 'Fast-Track PPO Opportunities', link: '/jobs?type=internship' },
                                { title: 'Diversity & Inclusion Programs', link: '/jobs' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Application Console',
                            links: [
                                { title: 'Saved Opportunities & Bookmarks', link: '/jobs' },
                                { title: 'Submitted Applications Status', link: '/jobs' },
                                { title: 'Screening & Online Test Invites', link: '/jobs' },
                                { title: 'Technical Interview Calls', link: '/jobs' },
                                { title: 'Offer Letters & CTC Breakdown', link: '/jobs' },
                                { title: 'Application History Archive', link: '/jobs' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Rules & Guidelines',
                            links: [
                                { title: 'One-Student One-Offer Policy', link: '/support?type=faq' },
                                { title: 'Dream Offer Threshold Guidelines', link: '/support?type=faq' },
                                { title: 'Debarment & Disciplinary Rules', link: '/support?type=faq' },
                                { title: 'Resume Formatting Standard', link: '/profile' },
                                { title: 'Compensation & Bond Policy', link: '/support?type=faq' },
                                { title: 'Student Placement Grievance Desk', link: '/support?type=igrs' }
                            ]
                        }
                    ]
                }
            ]
        },
        {
            name: 'Mentorship',
            href: '/register',
            columns: [
                {
                    sections: [
                        {
                            header: 'Find a Mentor',
                            links: [
                                { title: 'Tier-1 Tech Software Engineers', cardId: 'mentorship-find' },
                                { title: 'Product Management Coaches', cardId: 'mentorship-find' },
                                { title: 'Core Engineering Veterans', cardId: 'mentorship-find' },
                                { title: 'Global Tech Alumni Network', cardId: 'mentorship-find' }
                            ]
                        },
                        {
                            header: 'Alumni Connection',
                            links: [
                                { title: 'Connect with Alumni Mentors', cardId: 'institution-alumni' },
                                { title: 'Campus to Corporate Transition', cardId: 'mentorship-programs' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Structured Programs',
                            links: [
                                { title: '6-Week Placement Preparation', cardId: 'mentorship-programs' },
                                { title: '1-on-1 Mock Interview Series', cardId: 'student-mock-interviews' },
                                { title: 'Resume & Portfolio Review Pods', cardId: 'mentorship-programs' },
                                { title: 'System Design & Architecture', cardId: 'events-workshops' },
                                { title: 'Behavioral & Leadership Coaching', cardId: 'mentorship-programs' },
                                { title: 'International MS / Career Advice', cardId: 'mentorship-programs' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Mentor Engagement',
                            links: [
                                { title: 'Apply to Become a Mentor', cardId: 'mentorship-become' },
                                { title: 'Corporate Mentorship Partnering', link: '/support?type=partnerships' },
                                { title: 'Mentee Feedback & Ratings', cardId: 'mentorship-success' },
                                { title: 'Successful Mentorship Stories', cardId: 'mentorship-success' },
                                { title: 'Mentorship Guidelines & Ethics', link: '/support?type=faq' },
                                { title: 'Community Support Desk', link: '/support?type=helpdesk' }
                            ]
                        }
                    ]
                }
            ]
        },
        {
            name: 'Events',
            href: '/jobs',
            columns: [
                {
                    sections: [
                        {
                            header: 'Campus Drives & Fairs',
                            links: [
                                { title: 'Annual Mega Placement Fair 2026', cardId: 'events-fairs' },
                                { title: 'Pooled University Hiring Drives', cardId: 'careers-drives' },
                                { title: 'Startup Hiring Expo', cardId: 'events-fairs' },
                                { title: 'FinTech & Banking Conclave', cardId: 'events-fairs' }
                            ]
                        },
                        {
                            header: 'Pre-Placement Talks',
                            links: [
                                { title: 'Corporate Orientation Schedules', cardId: 'events-webinars' },
                                { title: 'Leadership Keynote Sessions', cardId: 'events-webinars' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Technical Workshops',
                            links: [
                                { title: 'Advanced DSA & Dynamic Programming', cardId: 'events-workshops' },
                                { title: 'Full-Stack Web Development Bootcamp', cardId: 'events-workshops' },
                                { title: 'Cloud Architecture & AWS / GCP', cardId: 'events-workshops' },
                                { title: 'AI, ML & Large Language Models', cardId: 'events-workshops' },
                                { title: 'DevOps, Docker & Kubernetes', cardId: 'events-workshops' },
                                { title: 'Quantitative Aptitude Marathon', cardId: 'events-workshops' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Hackathons & Contests',
                            links: [
                                { title: 'CareerSync 24H National Hackathon', cardId: 'events-hackathons' },
                                { title: 'Algorithmic Speed Coding Cup', cardId: 'events-hackathons' },
                                { title: 'Open Source Bounty Sprint', cardId: 'events-hackathons' },
                                { title: 'Live Leaderboard & Prize Distribution', cardId: 'events-hackathons' },
                                { title: 'Event Pass & Verification', cardId: 'events-fairs' },
                                { title: 'Code of Conduct for Participants', link: '/support?type=faq' }
                            ]
                        }
                    ]
                }
            ]
        },
        {
            name: 'Careers',
            href: '/jobs',
            columns: [
                {
                    sections: [
                        {
                            header: 'Placement Pathways',
                            links: [
                                { title: 'On-Campus Recruitment Drives', cardId: 'careers-drives' },
                                { title: 'Off-Campus Pool Opportunities', link: '/jobs' },
                                { title: 'Industrial Internship Openings', link: '/jobs?type=internship' },
                                { title: 'Research & Teaching Fellowships', link: '/jobs' }
                            ]
                        },
                        {
                            header: 'Technical Profiles',
                            links: [
                                { title: 'Software Development Engineer (SDE)', link: '/jobs' },
                                { title: 'Data Analyst & Business Insights', link: '/jobs' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Skill Benchmark Matrix',
                            links: [
                                { title: 'AI Skill Gap Assessment Engine', link: '/skill-gap' },
                                { title: 'Required Industry Tech Stack', link: '/skill-gap' },
                                { title: 'Salary & CTC Benchmark Index', link: '/jobs' },
                                { title: 'Tier-1 Placement Readiness Score', link: '/skill-gap' },
                                { title: 'Verified Credentials Showcase', link: '/profile' },
                                { title: 'Company-Specific Test Pattern', cardId: 'student-mock-interviews' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Careers at CareerSync HQ',
                            links: [
                                { title: 'Full-Stack React / Node Engineers', link: '/jobs' },
                                { title: 'Product Designers & UI/UX Leads', link: '/jobs' },
                                { title: 'Campus Relationship Managers', link: '/jobs' },
                                { title: 'Machine Learning Engineers', link: '/jobs' },
                                { title: 'Student Campus Ambassadors', link: '/support?type=partnerships' },
                                { title: 'Apply to Join CareerSync HQ', link: '/support?type=helpdesk' }
                            ]
                        }
                    ]
                }
            ]
        },
        {
            name: 'Contact',
            href: '/support',
            columns: [
                {
                    sections: [
                        {
                            header: 'Help & Support Desks',
                            links: [
                                { title: 'Student Support Helpdesk', link: '/support?type=helpdesk' },
                                { title: 'TPO & Institution Dedicated Desk', link: '/support?type=helpdesk' },
                                { title: 'Corporate Recruiter Assistance', link: '/support?type=helpdesk' },
                                { title: 'Technical & Turnstile Verification', link: '/support?type=helpdesk' }
                            ]
                        },
                        {
                            header: 'Urgent Assistance',
                            links: [
                                { title: 'Placement Emergency Helpline', link: '/support?type=helpdesk' },
                                { title: 'Head Office Working Hours', link: '/support?type=helpdesk' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Grievance Redressal (IGRS)',
                            links: [
                                { title: 'Submit IGRS Placement Grievance', link: '/support?type=igrs' },
                                { title: 'Track Grievance Resolution Status', link: '/support?type=igrs' },
                                { title: 'Anti-Ragging & Anti-Harassment Cell', link: '/support?type=igrs' },
                                { title: 'Disciplinary Appeals Committee', link: '/support?type=igrs' },
                                { title: 'Institutional Compliance Office', link: '/support?type=igrs' },
                                { title: 'Escalation to Higher Authorities', link: '/support?type=igrs' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Enterprise & Policies',
                            links: [
                                { title: 'Corporate Enterprise Sales', link: '/support?type=partnerships' },
                                { title: 'University MoUs & Partnerships', link: '/support?type=partnerships' },
                                { title: 'Institutional Privacy & Data Security', link: '/support?type=faq' },
                                { title: 'Terms of Placement Service', link: '/support?type=faq' },
                                { title: 'Knowledgebase & FAQs', link: '/support?type=faq' },
                                { title: 'Post Feedback or Feature Request', link: '/support?type=helpdesk' }
                            ]
                        }
                    ]
                }
            ]
        }
    ];

    const navItems = customNavItems || defaultNavItems;

    const getDropdownAlignment = (name) => {
        switch (name) {
            case 'Home':
                return 'left-0';
            case 'About':
                return '-left-8 xl:-left-16';
            case 'Product':
                return '-left-16 xl:-left-24';
            case 'Students':
                return '-left-24 xl:-left-36';
            case 'Institutions':
                return '-left-40 xl:-left-56';
            case 'Employers':
                return '-left-56 xl:-left-76';
            case 'Jobs':
                return 'left-1/2 -translate-x-1/2';
            case 'Mentorship':
                return '-right-40 xl:-right-52';
            case 'Events':
                return '-right-24 xl:-right-32';
            case 'Careers':
                return 'right-0';
            case 'Contact':
                return 'right-0';
            default:
                return 'left-0';
        }
    };

    const getDropdownWidth = (item) => {
        if (item.columns?.length === 4) return 'w-[760px] xl:w-[820px]';
        if (item.columns?.length === 3) return 'w-[710px] xl:w-[770px]';
        return 'w-[660px] xl:w-[710px]';
    };

    return (
        <>
            <div className="h-16 w-full shrink-0 md:hidden"></div>
            <nav
            className={`fixed w-full top-0 z-50 transition-colors duration-300 ${activeNavClass}`}
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <motion.div
                    initial={{ x: '-100%', opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                    className="flex justify-between h-16"
                >
                    <div className="flex items-center">
                        <Link to="/" className="flex items-center text-teal-600 mr-2 md:mr-4 xl:mr-6 shrink-0">
                            <motion.div 
                                animate={{ rotateY: 360 }}
                                transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                                style={{ transformStyle: "preserve-3d" }}
                                className="w-8 h-8 relative mr-3"
                            >
                                {/* Front Face (Original) */}
                                <div 
                                    style={{ backfaceVisibility: "hidden" }}
                                    className={`absolute inset-0 ${dynamicStyles[currentTheme].logoBg} rounded-lg flex items-center justify-center border ${dynamicStyles[currentTheme].logoBorder} transition-colors duration-500`}
                                >
                                    <GraduationCap className={`w-5 h-5 ${dynamicStyles[currentTheme].logoText} transition-colors duration-500`} />
                                </div>
                                {/* Back Face (New Color) */}
                                <div 
                                    style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
                                    className={`absolute inset-0 ${dynamicStyles[currentTheme].logoBg} rounded-lg flex items-center justify-center border ${dynamicStyles[currentTheme].logoBorder} transition-colors duration-500`}
                                >
                                    <GraduationCap className={`w-5 h-5 ${dynamicStyles[currentTheme].logoText} transition-colors duration-500`} />
                                </div>
                            </motion.div>
                            <span className="font-bold text-xl tracking-tight">
                                <span className="text-slate-800">Career</span>
                                <span className={`${dynamicStyles[currentTheme].syncText} transition-colors duration-500`}>Sync</span>
                            </span>
                        </Link>
                        
                        {/* Public Navigation Links Container with Dynamic Moving Dropdown Cards */}
                        <div className="nav-menu-wrapper hidden lg:flex items-center border-l pl-3 xl:pl-4 border-gray-200 h-full">
                            <div className="inline-flex items-center p-0.5 rounded-lg border border-gray-300 bg-gray-100/90 shadow-xs">
                                {navItems.map((item, idx) => (
                                    <React.Fragment key={item.name}>
                                        <div
                                            className="group relative flex items-center"
                                            onMouseEnter={() => setActiveNavDropdown(item.name)}
                                            onMouseLeave={() => setActiveNavDropdown(null)}
                                        >
                                            <button 
                                                type="button"
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    setActiveNavDropdown(prev => prev === item.name ? null : item.name);
                                                }}
                                                className={`font-semibold transition-colors duration-150 px-1.5 xl:px-2 py-1 rounded-md text-[11px] xl:text-[13px] leading-tight inline-flex items-center whitespace-nowrap cursor-pointer ${
                                                    activeNavDropdown === item.name 
                                                    ? 'bg-blue-600 text-white shadow-sm' 
                                                    : 'text-slate-700 hover:text-blue-800 hover:bg-white/70'
                                                }`}
                                            >
                                                {item.name}
                                            </button>

                                            {/* Floating Dropdown Card attached to EACH item that MOVES as user switches icons */}
                                            <div 
                                                className={`absolute ${getDropdownAlignment(item.name)} ${getDropdownWidth(item)} top-full pt-3 z-50 transition-all duration-200 ${
                                                    activeNavDropdown === item.name 
                                                    ? 'opacity-100 visible translate-y-0 pointer-events-auto' 
                                                    : 'opacity-0 invisible pointer-events-none group-hover:opacity-100 group-hover:visible group-hover:pointer-events-auto group-hover:translate-y-0'
                                                }`}
                                            >
                                                <div className="bg-white rounded-none border border-gray-300 shadow-2xl p-4 transition-all text-left">
                                                    <div className={`grid ${item.columns.length === 4 ? 'grid-cols-4' : item.columns.length === 3 ? 'grid-cols-3' : 'grid-cols-2'} divide-x divide-gray-200`}>
                                                        {item.columns.map((col, colIdx) => (
                                                            <div key={colIdx} className="px-3.5 first:pl-1 last:pr-1 space-y-3.5">
                                                                {col.sections.map((section, secIdx) => (
                                                                    <div key={secIdx}>
                                                                        {section.header && (
                                                                            <div className="flex items-center text-[12.5px] font-bold text-gray-900 border-b border-gray-300 pb-1 mb-2">
                                                                                <span className="text-[10px] text-gray-500 mr-1.5 font-mono select-none">^</span>
                                                                                <span className="tracking-tight">{section.header}</span>
                                                                            </div>
                                                                        )}
                                                                        <ul className="space-y-1">
                                                                            {section.links.map((linkItem, linkIdx) => (
                                                                                <li key={linkIdx}>
                                                                                    <Link
                                                                                        to={(!user && isProtectedDashboardLink(linkItem.link, linkItem.title)) ? '/login' : (linkItem.link || '#')}
                                                                                        onClick={(e) => {
                                                                                            handleItemClick(e, linkItem);
                                                                                        }}
                                                                                        className="flex items-start group/item py-0.5 text-[13px] text-gray-700 hover:text-blue-800 leading-snug transition-colors"
                                                                                    >
                                                                                        <span className="text-black text-xs mr-1.5 font-normal select-none shrink-0 leading-none mt-0.5">•</span>
                                                                                        <span className="group-hover/item:underline">{linkItem.title}</span>
                                                                                    </Link>
                                                                                </li>
                                                                            ))}
                                                                        </ul>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        {idx < navItems.length - 1 && (
                                            <span aria-hidden="true" className="w-px h-3.5 bg-gray-300 mx-0.5 shrink-0" />
                                        )}
                                    </React.Fragment>
                                ))}
                            </div>
                        </div>                    </div>
                    <div className="relative flex items-center space-x-2 xl:space-x-4 shrink-0">
                        {user ? (
                            <div className="relative user-menu-wrapper">
                                <button
                                    type="button"
                                    onClick={() => setIsUserMenuOpen((prev) => !prev)}
                                    aria-label="Account menu"
                                    aria-expanded={isUserMenuOpen}
                                    aria-haspopup="menu"
                                    title={user.name || 'Account'}
                                    className={`w-9 h-9 md:w-10 md:h-10 rounded-full flex items-center justify-center border transition-all duration-200 cursor-pointer shadow-xs ${
                                        isUserMenuOpen
                                            ? `${dynamicStyles[currentTheme].logoBg} text-white ${dynamicStyles[currentTheme].logoBorder} ring-2 ring-slate-400/40`
                                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-900 hover:text-white hover:border-slate-900'
                                    }`}
                                >
                                    <User className="w-5 h-5" />
                                </button>

                                <AnimatePresence>
                                    {isUserMenuOpen && (
                                        <motion.div
                                            role="menu"
                                            initial={{ opacity: 0, y: 8, scale: 0.96 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={{ opacity: 0, y: 6, scale: 0.96 }}
                                            transition={{ duration: 0.15 }}
                                            className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-2xl border border-slate-200 py-2 z-50 ring-1 ring-black/5"
                                        >
                                            <div className="px-4 py-2 border-b border-slate-100 mb-1">
                                                <p className="text-sm font-semibold text-slate-800 truncate">
                                                    {user.name || 'User'}
                                                </p>
                                                <p className="text-xs text-slate-500 capitalize truncate">
                                                    {user.role || 'member'}
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                role="menuitem"
                                                onClick={() => handleRoleMenuNavigate('dashboard')}
                                                className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 transition-colors flex items-center gap-2.5 cursor-pointer font-medium"
                                            >
                                                <LayoutDashboard className="w-4 h-4 text-blue-600 shrink-0" />
                                                <span>Dashboard</span>
                                            </button>
                                            <button
                                                type="button"
                                                role="menuitem"
                                                onClick={() => handleRoleMenuNavigate('profile')}
                                                className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 transition-colors flex items-center gap-2.5 cursor-pointer font-medium"
                                            >
                                                <Settings className="w-4 h-4 text-slate-500 shrink-0" />
                                                <span>Profile Settings</span>
                                            </button>
                                            <div className="my-1 border-t border-slate-100"></div>
                                            <button
                                                type="button"
                                                role="menuitem"
                                                onClick={async () => {
                                                    setIsUserMenuOpen(false);
                                                    await handleLogout();
                                                }}
                                                className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors flex items-center gap-2.5 cursor-pointer font-medium"
                                            >
                                                <LogOut className="w-4 h-4 text-red-500 shrink-0" />
                                                <span>Logout</span>
                                            </button>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        ) : (
                            <>
                                <Link
                                    to="/login"
                                    className={`group relative overflow-hidden px-2.5 py-1 md:px-4 md:py-1.5 text-xs md:text-sm font-normal bg-transparent border rounded-none md:rounded-md transition-all duration-500 hover:text-white ${dynamicStyles[currentTheme].loginBtn}`}
                                >
                                    <span className={`absolute inset-0 w-full h-full -translate-x-full group-hover:translate-x-0 transition-transform duration-300 ease-out z-0 ${dynamicStyles[currentTheme].loginHoverBg}`}></span>
                                    <span className="relative z-10 whitespace-nowrap">Log in</span>
                                </Link>
                                <Link
                                    to="/register"
                                    className={`ml-2 md:ml-3 group relative overflow-hidden px-2.5 py-1 md:px-4 md:py-1.5 text-xs md:text-sm font-normal text-white border rounded-none md:rounded-md transition-all duration-500 ${dynamicStyles[currentTheme].signupBtn} ${dynamicStyles[currentTheme].signupTextHover}`}
                                >
                                    <span className="absolute inset-0 w-full h-full bg-white -translate-x-full group-hover:translate-x-0 transition-transform duration-300 ease-out z-0"></span>
                                    <span className="relative z-10 whitespace-nowrap">Sign up</span>
                                </Link>
                            </>
                        )}
                        {/* Desktop Quick Social & Links Eye Toggle (anchored right next to Sign up without shifting flex layout) */}
                        <button
                            type="button"
                            onClick={() => setShowQuickPanel((prev) => !prev)}
                            aria-label={showQuickPanel ? 'Hide social and quick links' : 'Show social and quick links'}
                            aria-pressed={showQuickPanel}
                            title={showQuickPanel ? 'Hide quick links' : 'Show quick links'}
                            className={`hidden lg:flex absolute left-full ml-3 top-1/2 -translate-y-1/2 z-50 w-8 h-8 rounded-full items-center justify-center border transition-all duration-200 cursor-pointer ${
                                showQuickPanel
                                    ? 'bg-indigo-600 text-white border-indigo-500 shadow-[0_0_12px_rgba(79,70,229,0.65)] ring-2 ring-indigo-300/80 scale-105'
                                    : 'bg-white/85 text-slate-600 border-slate-300 hover:bg-white hover:text-slate-900'
                            }`}
                        >
                            {showQuickPanel ? (
                                <Eye className="w-4 h-4" strokeWidth={2.3} />
                            ) : (
                                <EyeOff className="w-4 h-4" strokeWidth={2.1} />
                            )}
                        </button>
                        {/* Mobile Hamburger Icon */}
                        <button 
                            className="lg:hidden ml-2 md:ml-4 w-8 h-8 flex items-center justify-center text-gray-700 hover:text-black rounded-none md:rounded-md border border-gray-300 md:border-none md:w-auto md:h-auto hover:bg-black/5 transition"
                            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                        >
                            {isMobileMenuOpen ? <X className="w-5 h-5 md:w-6 md:h-6" /> : <Menu className="w-5 h-5 md:w-6 md:h-6" />}
                        </button>
                    </div>
                </motion.div>
            </div>

            {/* Mobile Dropdown Menu for Android & Touch Devices */}
            <AnimatePresence>
                {isMobileMenuOpen && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.25 }}
                        className="lg:hidden border-t border-gray-200 bg-white shadow-2xl overflow-y-auto max-h-[calc(100dvh-4rem)] overscroll-contain"
                    >
                        <div className="px-4 py-3 divide-y divide-gray-100">
                            {navItems.map((item) => {
                                const isExpanded = mobileExpandedItem === item.name;
                                return (
                                    <div key={item.name} className="py-1">
                                        <button
                                            type="button"
                                            onClick={() => setMobileExpandedItem(prev => prev === item.name ? null : item.name)}
                                            className="w-full py-2.5 px-2 flex items-center justify-between text-left rounded-lg active:bg-slate-100 transition-colors"
                                        >
                                            <span className={`text-[15px] font-semibold transition-colors ${isExpanded ? 'text-blue-800' : 'text-black hover:text-blue-800'}`}>
                                                {item.name}
                                            </span>
                                            <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isExpanded ? 'rotate-180 text-blue-600' : 'text-slate-400'}`} />
                                        </button>

                                        <AnimatePresence>
                                            {isExpanded && (
                                                <motion.div
                                                    initial={{ opacity: 0, height: 0 }}
                                                    animate={{ opacity: 1, height: 'auto' }}
                                                    exit={{ opacity: 0, height: 0 }}
                                                    transition={{ duration: 0.2 }}
                                                    className="overflow-hidden pt-1 pb-2 space-y-1.5 pl-1 pr-1"
                                                >
                                                    {item.columns.map((col, colIdx) => (
                                                        <div key={colIdx} className="space-y-3 pb-1 border-b border-gray-100 last:border-b-0">
                                                            {col.sections.map((section, secIdx) => (
                                                                <div key={secIdx}>
                                                                    {section.header && (
                                                                        <div className="flex items-center text-xs font-bold text-gray-900 border-b border-gray-200 pb-1 mb-1.5">
                                                                            <span className="text-[10px] text-gray-500 mr-1 font-mono">^</span>
                                                                            <span>{section.header}</span>
                                                                        </div>
                                                                    )}
                                                                    <ul className="space-y-1 pl-1">
                                                                        {section.links.map((linkItem, linkIdx) => (
                                                                            <li key={linkIdx}>
                                                                                <Link
                                                                                    to={(!user && isProtectedDashboardLink(linkItem.link, linkItem.title)) ? '/login' : (linkItem.link || '#')}
                                                                                    onClick={(e) => {
                                                                                        handleItemClick(e, linkItem);
                                                                                        setMobileExpandedItem(null);
                                                                                    }}
                                                                                    className="flex items-start py-0.5 text-[13px] text-gray-700 active:text-blue-600"
                                                                                >
                                                                                    <span className="text-black text-xs mr-1.5 shrink-0">•</span>
                                                                                    <span>{linkItem.title}</span>
                                                                                </Link>
                                                                            </li>
                                                                        ))}
                                                                    </ul>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    ))}
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Mobile Auth Bottom Bar */}
                        <div className="p-4 bg-slate-50 border-t border-slate-200/80 mb-6">
                            {user ? (
                                <div className="space-y-2">
                                    <div className="flex items-center gap-2.5 pb-2 border-b border-slate-200/80">
                                        <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center shrink-0">
                                            <User className="w-4 h-4" />
                                        </div>
                                        <div className="text-xs min-w-0">
                                            <div className="font-bold text-slate-800 truncate">{user.name}</div>
                                            <div className="text-slate-500 capitalize truncate">{user.role}</div>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => handleRoleMenuNavigate('dashboard')}
                                            className="w-full py-2 px-3 text-left text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-md flex items-center gap-2 active:bg-slate-100"
                                        >
                                            <LayoutDashboard className="w-4 h-4 text-blue-600 shrink-0" />
                                            <span>Dashboard</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleRoleMenuNavigate('profile')}
                                            className="w-full py-2 px-3 text-left text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-md flex items-center gap-2 active:bg-slate-100"
                                        >
                                            <Settings className="w-4 h-4 text-slate-500 shrink-0" />
                                            <span>Profile Settings</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={async () => {
                                                setIsMobileMenuOpen(false);
                                                await handleLogout();
                                            }}
                                            className="w-full py-2 px-3 text-left text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-md flex items-center gap-2 active:bg-red-100"
                                        >
                                            <LogOut className="w-4 h-4 text-red-500 shrink-0" />
                                            <span>Logout</span>
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="grid grid-cols-2 gap-2">
                                    <Link
                                        to="/login"
                                        onClick={() => setIsMobileMenuOpen(false)}
                                        className="py-2 text-center text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-md shadow-xs active:bg-slate-100"
                                    >
                                        Log in
                                    </Link>
                                    <Link
                                        to="/register"
                                        onClick={() => setIsMobileMenuOpen(false)}
                                        className="py-2 text-center text-xs font-semibold text-white bg-blue-600 rounded-md shadow-xs active:bg-blue-700"
                                    >
                                        Sign up
                                    </Link>
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </nav>

        {/* Rectangular Long Card Showcase Modal for Navbar Details */}
        <NavShowcaseModal
            isOpen={Boolean(activeShowcaseCard)}
            onClose={() => setActiveShowcaseCard(null)}
            cardData={activeShowcaseCard}
        />

        {/* Collapsible Social Icons & Quick Links Panel (left side on Homepage only, right elsewhere) */}
        <QuickSocialPanel
            isOpen={showQuickPanel}
            onClose={() => setShowQuickPanel(false)}
            surface="light"
            side={
                location.pathname === '/' || location.pathname === '/home' || location.pathname === '/careersync'
                    ? 'left'
                    : 'right'
            }
        />
        </>
    );
};

export default Navbar;















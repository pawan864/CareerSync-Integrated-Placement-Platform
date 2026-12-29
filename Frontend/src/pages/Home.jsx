/**
 * CareerSync Capstone Project
 * 
 * @module Frontend/Home
 * @description Landing page showcasing the platform's value proposition for students, institutions, and employers.
 */
/**
 * Landing Page Component (Home.jsx)
 * 
 * Features:
 * - Responsive UI using Tailwind CSS
 * - Interactive Framer Motion animations
 * - Dynamic rendering based on role/portal selection
 * - Unified typography and interactive states
 */
import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useInView } from 'framer-motion';
import { Bot, BookOpen, GraduationCap, Briefcase, Users, CheckCircle, BarChart, UserPlus, FileText, ArrowRight, ArrowUpRight, Cookie, X, ChevronDown, ChevronLeft, ChevronRight, Search, Mail, Settings, Star, Send, Play, Pause, Volume2, VolumeX } from 'lucide-react';
import { roleWorkflows } from '../data/roleWorkflows';
import api from '../services/api';

const PLACEMENT_SHOWCASE_CACHE_KEY = 'careersync_placement_showcase_cache';
const PLACEMENT_SHOWCASE_SYNC_KEY = 'careersync_placement_showcase_sync';

const DEFAULT_PLACEMENT_SHOWCASE = {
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
    students: [
        {
            name: 'Rishabh Nair',
            batch: '2026',
            degree: 'B.Tech CSE',
            college: 'DTU Delhi',
            company: 'Microsoft',
            role: 'Software Engineer',
            ctc: '₹24 LPA',
            photo: '/selection-rishabh.jpg',
            isVisible: true
        },
        {
            name: 'Ananya Kulkarni',
            batch: '2026',
            degree: 'B.Tech IT',
            college: 'VIT Vellore',
            company: 'Atlassian',
            role: 'Product Analyst',
            ctc: '₹19.5 LPA',
            photo: '/selection-ananya.jpg',
            isVisible: true
        },
        {
            name: 'Karthik Subramanian',
            batch: '2026',
            degree: 'M.Tech ECE',
            college: 'NIT Surathkal',
            company: 'Qualcomm',
            role: 'Embedded Engineer',
            ctc: '₹16.8 LPA',
            photo: '/selection-karthik.jpg',
            isVisible: true
        },
        {
            name: 'Megha Deshmukh',
            batch: '2026',
            degree: 'MCA',
            college: 'Pune University',
            company: 'Deloitte',
            role: 'Tech Analyst',
            ctc: '₹11.5 LPA',
            photo: '/selection-megha.jpg',
            isVisible: true
        },
        {
            name: 'Vikramaditya Joshi',
            batch: '2026',
            degree: 'B.Tech CSE',
            college: 'IIIT Hyderabad',
            company: 'Google',
            role: 'Software Engineer',
            ctc: '₹28 LPA',
            photo: '/selection-vikramaditya.jpg',
            isVisible: true
        },
        {
            name: 'Neha Sharma',
            batch: '2026',
            degree: 'B.Tech ECE',
            college: 'BITS Pilani',
            company: 'Adobe',
            role: 'UI Engineer',
            ctc: '₹21 LPA',
            photo: '/selection-neha.jpg',
            isVisible: true
        },
        {
            name: 'Siddharth Rao',
            batch: '2026',
            degree: 'MBA Analytics',
            college: 'IIM Indore',
            company: 'Amazon',
            role: 'Business Analyst',
            ctc: '₹22 LPA',
            photo: '/selection-siddharth.jpg',
            isVisible: true
        },
        {
            name: 'Pooja Iyer',
            batch: '2026',
            degree: 'B.Tech Data Sci.',
            college: 'IIT Madras',
            company: 'Uber',
            role: 'Data Engineer',
            ctc: '₹26 LPA',
            photo: '/selection-pooja.jpg',
            isVisible: true
        }
    ],
    updates: [
        {
            text: 'Vikramaditya Joshi (B.Tech CSE, IIIT Hyderabad) selected at Google as Software Engineer — ₹28 LPA.',
            badge: 'NEW',
            isActive: true
        },
        {
            text: 'Pooja Iyer (B.Tech Data Sci., IIT Madras) secured Data Engineer offer at Uber — ₹26 LPA.',
            badge: 'NEW',
            isActive: true
        },
        {
            text: 'Rishabh Nair (B.Tech CSE, DTU Delhi) placed at Microsoft — Software Engineer (₹24 LPA).',
            badge: 'FLASH',
            isActive: true
        },
        {
            text: 'Siddharth Rao (MBA Analytics, IIM Indore) selected as Business Analyst at Amazon — ₹22 LPA.',
            badge: '',
            isActive: true
        },
        {
            text: 'Neha Sharma (B.Tech ECE, BITS Pilani) offered UI Engineer role at Adobe — ₹21 LPA.',
            badge: '',
            isActive: true
        },
        {
            text: 'Ananya Kulkarni (B.Tech IT, VIT Vellore) selected at Atlassian — Product Analyst (₹19.5 LPA).',
            badge: 'FLASH',
            isActive: true
        },
        {
            text: 'Karthik Subramanian (M.Tech ECE, NIT Surathkal) joined Qualcomm as Embedded Engineer — ₹16.8 LPA.',
            badge: '',
            isActive: true
        },
        {
            text: 'Megha Deshmukh (MCA, Pune University) offered Tech Analyst position at Deloitte — ₹11.5 LPA.',
            badge: '',
            isActive: true
        }
    ]
};

const getPlacementBadgeClass = (badge = '') => {
    const upper = String(badge).toUpperCase();
    if (upper === 'NEW') return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
    if (upper === 'FLASH') return 'bg-amber-50 text-amber-800 border border-amber-200';
    if (upper === 'URGENT') return 'bg-rose-50 text-rose-700 border border-rose-200';
    return 'bg-blue-50 text-blue-700 border border-blue-200';
};

const loadCachedPlacementShowcase = () => {
    try {
        const raw = localStorage.getItem(PLACEMENT_SHOWCASE_CACHE_KEY);
        if (!raw) return DEFAULT_PLACEMENT_SHOWCASE;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
            return {
                ...DEFAULT_PLACEMENT_SHOWCASE,
                ...parsed,
                students: Array.isArray(parsed.students) ? parsed.students : DEFAULT_PLACEMENT_SHOWCASE.students,
                updates: Array.isArray(parsed.updates) ? parsed.updates : DEFAULT_PLACEMENT_SHOWCASE.updates
            };
        }
    } catch {}
    return DEFAULT_PLACEMENT_SHOWCASE;
};


/**
 * Smooth viewport-triggered count-up number display for statistics tiles.
 */
const AnimatedStatNumber = ({ end, suffix = '', duration = 1600 }) => {
    const [count, setCount] = useState(0);
    const ref = useRef(null);
    const isInView = useInView(ref, { once: true, margin: '-20px' });

    useEffect(() => {
        if (!isInView) return;
        let frameId;
        let startTime = null;

        const step = (timestamp) => {
            if (!startTime) startTime = timestamp;
            const elapsed = timestamp - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            setCount(Math.round(eased * end));
            if (progress < 1) {
                frameId = requestAnimationFrame(step);
            }
        };

        frameId = requestAnimationFrame(step);
        return () => cancelAnimationFrame(frameId);
    }, [isInView, end, duration]);

    return (
        <span ref={ref} className="tabular-nums">
            {count}{suffix}
        </span>
    );
};

/**
 * Scroll-triggered looping typewriter effect with zero layout shift (reserves exact text height).
 */
const TypewriterText = ({
    text,
    startDelay = 750,
    speed = 68,
    pauseDuration = 1800,
    loop = true,
    showCursor = true,
    cursorClassName = 'bg-slate-900',
}) => {
    const ref = useRef(null);
    const isInView = useInView(ref, { once: true, amount: 0.25 });
    const [charCount, setCharCount] = useState(0);
    const [cursorVisible, setCursorVisible] = useState(showCursor);

    useEffect(() => {
        if (!isInView) return undefined;
        let typingTimer;
        let isCancelled = false;

        const runCycle = (delay, count) => {
            typingTimer = setTimeout(() => {
                if (isCancelled) return;
                if (count < text.length) {
                    setCharCount(count + 1);
                    runCycle(speed, count + 1);
                } else if (loop) {
                    typingTimer = setTimeout(() => {
                        if (isCancelled) return;
                        setCharCount(0);
                        runCycle(400, 0);
                    }, pauseDuration);
                } else {
                    typingTimer = setTimeout(() => {
                        if (!isCancelled) setCursorVisible(false);
                    }, 650);
                }
            }, delay);
        };

        setCharCount(0);
        setCursorVisible(showCursor);
        runCycle(startDelay, 0);

        return () => {
            isCancelled = true;
            clearTimeout(typingTimer);
        };
    }, [isInView, text, startDelay, speed, pauseDuration, loop, showCursor]);

    const visibleText = text.slice(0, charCount);

    return (
        <span ref={ref} className="relative inline-block">
            <span aria-hidden="true" className="invisible select-none">
                {text}
            </span>
            <span className="absolute inset-0">
                {visibleText}
                {showCursor && isInView && cursorVisible && (
                    <span
                        aria-hidden="true"
                        className={`inline-block w-[2px] h-[0.9em] ml-0.5 align-[-0.1em] animate-pulse ${cursorClassName}`}
                    />
                )}
            </span>
        </span>
    );
};

const heroSlides = [
    {
        id: 1,
        tagline: "The Future of Campus Placements",
        title1: "Connecting Top Campus Talent",
        title2: "With Industry Leaders",
        description: "Empowering students with AI-driven skill mapping, connecting industries with top-tier verified talent, and providing TPOs with real-time placement analytics.",
        button1: "Join as Student",
        button1Link: "/register",
        button2: "Explore Opportunities",
        button2Link: "/login",
        gradient: "from-white via-white/80 to-transparent",
        taglineBg: "bg-slate-200 text-[#020817] border-slate-300",
          btn1Color: "bg-[#020817] hover:bg-black",
          btn2Color: "border-[#020817] text-[#020817] hover:bg-slate-100",
        pillGlow: "hover:border-[#020817] border border-transparent hover:shadow-[0_0_12px_rgba(2,8,23,0.3)]",
        activeDot: "bg-[#020817] w-5",
        iconHover: "hover:text-blue-600",
        watermarkQuote: "Innovating the future of campus hiring.",
        middleQuote: "CareerSync: Bridging the gap between raw potential and industry demands.",
        bgImage: "https://images.unsplash.com/photo-1562774053-701939374585?q=60&w=1280&auto=format&fit=crop",
        imageSrc: "/hero-student-transparent.jpg?v=13",
        imageAlt: "Isolated Indian college student boy",
        rightPolygonColor: "bg-[#020817]",
        rightQuote: "Celebrating success, enabling futures.",
        rightBullets: ["Verified Student Profiles", "AI Skill Matching", "Seamless Recruitment", "Direct Industry Access"]
    },
    {
        id: 2,
        tagline: "Empowering Your Career Journey",
        title1: "Discover Your True Potential",
        title2: "With AI-Powered Insights",
        description: "Build a dynamic profile, instantly match with top employers, and jumpstart your career through CareerSync's intelligent placement engine.",
        button1: "Get Started Now",
        button1Link: "/register",
        button2: "Learn More",
        button2Link: "/login",
        gradient: "from-white via-white/80 to-transparent",
        taglineBg: "bg-amber-100 text-[#431407] border-amber-200",
        btn1Color: "bg-[#431407] hover:bg-[#2a0c04]",
        btn2Color: "border-[#431407] text-[#431407] hover:bg-amber-50",
        pillGlow: "hover:border-[#431407] border border-transparent hover:shadow-[0_0_12px_rgba(67,20,7,0.3)]",
        activeDot: "bg-[#431407] w-5",
        iconHover: "hover:text-indigo-600",
        watermarkQuote: "Discover opportunities tailored for you.",
        middleQuote: "Your dream career is just one intelligent match away with CareerSync.",
        bgImage: "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?q=60&w=1280&auto=format&fit=crop",
        imageSrc: "/hero-girl-transparent.jpg",
        imageAlt: "Isolated female student",
        rightPolygonColor: "bg-[#431407]",
        rightQuote: "Empowering over 10,000+ graduates seamlessly.",
        rightBullets: ["Dynamic AI Resume", "One-Click Apply", "Skill Analytics", "Direct Interview Invites"]
    },
    {
        id: 3,
        tagline: "Celebrate Your Achievements",
        title1: "Launch Your Career",
        title2: "With Total Confidence",
        description: "From campus convocation to corporate success. CareerSync transforms your academic milestones into real-world career opportunities seamlessly.",
        button1: "Start Your Journey",
        button1Link: "/register",
        button2: "View Placements",
        button2Link: "/login",
        gradient: "from-white via-white/80 to-transparent",
        taglineBg: "bg-blue-100 text-blue-900 border-blue-200",
        btn1Color: "bg-blue-800 hover:bg-blue-900",
          btn2Color: "border-blue-800 text-blue-800 hover:bg-blue-50",
        pillGlow: "hover:border-blue-800 border border-transparent hover:shadow-[0_0_12px_rgba(30,64,175,0.3)]",
        activeDot: "bg-blue-800 w-5",
        iconHover: "hover:text-orange-600",
        watermarkQuote: "Where ambition meets opportunity.",
        middleQuote: "Your bridge from campus to corporate success.",
        bgImage: "/campus-girl.jpg",
        imageSrc: "/hero-convocation-student.jpg",
        imageAlt: "Graduation caps thrown in the air during convocation",
        rightPolygonColor: "bg-[#0B1B33]",
        rightQuote: "Building the next generation of tech leaders.",
        rightBullets: ["High Placement Rates", "Top-Tier University Partners", "Global Corporate Tie-ups", "Lifelong Alumni Network"]
    }
];

const quickQueries = ["Jobs", "Placements", "Internships", "Registration", "Login", "Dashboard", "Resume/CV", "Skill Match", "Interviews", "Helpline", "Corporate", "Other Queries"];


const faqs = [
    {
        question: "Is CareerSync free for students?",
        answer: "Yes! CareerSync is completely free for all students. You can create a profile, parse your resume using our AI tools, and apply to unlimited jobs without any hidden charges."
    },
    {
        question: "How does the AI Skill Matching work?",
        answer: "Our intelligent matching engine analyzes your uploaded Resume/CV against live job descriptions. It scores your technical stack and instantly recommends the roles you are most qualified for."
    },
    {
        question: "Can recruiters conduct interviews on the platform?",
        answer: "Absolutely. Corporate Recruiters and HRs can schedule, manage, and execute video interviews directly through the CareerSync dashboard, streamlining the entire hiring pipeline."
    },
    {
        question: "How do universities track student placements?",
        answer: "Training and Placement Officers (TPOs) get a dedicated analytics dashboard to monitor student registrations, application statuses, and successful placement rates in real-time."
    },
    {
        question: "Who can I contact for technical support?",
        answer: "If you encounter any issues, you can click the 'Visit Support Page' link in the AI Assistant chatbot, or navigate to our Contact Us page. Our support team is available Monday to Friday."
    }
];

const Home = () => {
    const [currentSlide, setCurrentSlide] = useState(0);
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
    const [openFaq, setOpenFaq] = useState(null);
    const [isPaused, setIsPaused] = useState(false);
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [showQuickSettings, setShowQuickSettings] = useState(false);
    const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
    const [feedbackRating, setFeedbackRating] = useState(0);
    const [feedbackData, setFeedbackData] = useState({
        name: '',
        email: '',
        category: 'General Feedback',
        message: ''
    });
    const [feedbackStatus, setFeedbackStatus] = useState('idle');
    const [feedbackError, setFeedbackError] = useState('');

    const handleFeedbackSubmit = async (e) => {
        e.preventDefault();
        if (!feedbackData.name.trim() || !feedbackData.email.trim() || !feedbackData.message.trim()) return;
        setFeedbackError('');
        setFeedbackStatus('submitting');
        try {
            const res = await api.post('/engagement/feedback', {
                name: feedbackData.name.trim(),
                email: feedbackData.email.trim(),
                category: feedbackData.category,
                rating: feedbackRating,
                message: feedbackData.message.trim()
            });
            if (res.data?.success) {
                setFeedbackStatus('success');
                setFeedbackData({ name: '', email: '', category: 'General Feedback', message: '' });
                setFeedbackRating(0);
            } else {
                setFeedbackStatus('idle');
                setFeedbackError(res.data?.error || 'Could not save feedback. Please try again.');
            }
        } catch (err) {
            setFeedbackStatus('idle');
            setFeedbackError(err.response?.data?.error || 'Unable to reach server. Please try again.');
        }
    };
    const [showWorkflowModal, setShowWorkflowModal] = useState(false);
    const [activeWorkflowRole, setActiveWorkflowRole] = useState('student');
    const [activeTestimonial, setActiveTestimonial] = useState(null);
    const selectionsTrackRef = useRef(null);
    const [canScrollSelectionsLeft, setCanScrollSelectionsLeft] = useState(false);
    const [canScrollSelectionsRight, setCanScrollSelectionsRight] = useState(true);
    const promoVideoRef = useRef(null);
    const [isVideoPlaying, setIsVideoPlaying] = useState(true);
    const [isVideoMuted, setIsVideoMuted] = useState(true);
    const [videoProgress, setVideoProgress] = useState(0);
    const [userManuallyMuted, setUserManuallyMuted] = useState(false);

    useEffect(() => {
        const video = promoVideoRef.current;
        if (!video) return;

        // Try playing with sound immediately when browser permits, otherwise fall back to muted autoplay
        const tryPlay = () => {
            if (!video) return;
            if (!userManuallyMuted) {
                video.muted = false;
                video.play()
                    .then(() => {
                        setIsVideoMuted(false);
                        setIsVideoPlaying(true);
                    })
                    .catch(() => {
                        video.muted = true;
                        setIsVideoMuted(true);
                        video.play().then(() => setIsVideoPlaying(true)).catch(() => setIsVideoPlaying(false));
                    });
            } else {
                video.play().then(() => setIsVideoPlaying(true)).catch(() => setIsVideoPlaying(false));
            }
        };

        // Unmute automatically on the very first user click/tap anywhere on the page (except explicit video buttons)
        const handleFirstInteraction = (e) => {
            if (!promoVideoRef.current || userManuallyMuted) return;
            if (e?.target?.closest?.('button, a, input, select, textarea')) return;
            const rect = promoVideoRef.current.getBoundingClientRect();
            const isVisible = rect.bottom > 80 && rect.top < window.innerHeight - 80;
            if (isVisible && promoVideoRef.current.muted) {
                promoVideoRef.current.muted = false;
                promoVideoRef.current.play().then(() => {
                    setIsVideoMuted(false);
                    setIsVideoPlaying(true);
                }).catch(() => {});
            }
        };

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (!promoVideoRef.current) return;
                if (entry.isIntersecting) {
                    tryPlay();
                } else {
                    promoVideoRef.current.pause();
                    setIsVideoPlaying(false);
                }
            },
            { threshold: 0.35 }
        );

        observer.observe(video);
        window.addEventListener('pointerdown', handleFirstInteraction, { passive: true });
        return () => {
            observer.disconnect();
            window.removeEventListener('pointerdown', handleFirstInteraction);
        };
    }, [userManuallyMuted]);

    const toggleVideoPlay = () => {
        const video = promoVideoRef.current;
        if (!video) return;
        if (video.paused) {
            video.play().catch(() => {});
            setIsVideoPlaying(true);
        } else {
            video.pause();
            setIsVideoPlaying(false);
        }
    };

    const toggleVideoMute = () => {
        const video = promoVideoRef.current;
        if (!video) return;
        const nextMuted = !isVideoMuted;
        video.muted = nextMuted;
        setIsVideoMuted(nextMuted);
        setUserManuallyMuted(nextMuted);
        if (!nextMuted && video.paused) {
            video.play().then(() => setIsVideoPlaying(true)).catch(() => {});
        }
    };

    const handleVideoTimeUpdate = () => {
        const video = promoVideoRef.current;
        if (!video || !video.duration) return;
        setVideoProgress((video.currentTime / video.duration) * 100);
    };
    const [placementShowcase, setPlacementShowcase] = useState(loadCachedPlacementShowcase);

    const visibleStudents = (placementShowcase.students || []).filter((s) => s && s.isVisible !== false && s.name);
    const activeUpdates = (placementShowcase.updates || []).filter((u) => u && u.isActive !== false && u.text);
    const scrollDurationSec = Math.max(6, Math.min(90, Number(placementShowcase.scrollDurationSeconds) || 20));

    useEffect(() => {
        let isMounted = true;

        const applyShowcaseData = (data) => {
            if (!isMounted || !data || typeof data !== 'object') return;
            const merged = {
                ...DEFAULT_PLACEMENT_SHOWCASE,
                ...data,
                students: Array.isArray(data.students) ? data.students : DEFAULT_PLACEMENT_SHOWCASE.students,
                updates: Array.isArray(data.updates) ? data.updates : DEFAULT_PLACEMENT_SHOWCASE.updates
            };
            setPlacementShowcase((prev) => {
                if (JSON.stringify(prev) === JSON.stringify(merged)) return prev;
                return merged;
            });
            try {
                localStorage.setItem(PLACEMENT_SHOWCASE_CACHE_KEY, JSON.stringify(merged));
            } catch {}
        };

        api.get('/placement-showcase')
            .then((res) => {
                if (res.data?.success && res.data?.data) {
                    applyShowcaseData(res.data.data);
                }
            })
            .catch(() => {
                // Keep cached/default placement showcase quietly
            });

        const handleCustomUpdate = (e) => {
            if (e?.detail) applyShowcaseData(e.detail);
        };
        const handleStorage = (e) => {
            if (e.key === PLACEMENT_SHOWCASE_CACHE_KEY || e.key === PLACEMENT_SHOWCASE_SYNC_KEY) {
                try {
                    const cached = localStorage.getItem(PLACEMENT_SHOWCASE_CACHE_KEY);
                    if (cached) applyShowcaseData(JSON.parse(cached));
                } catch {}
            }
        };

        window.addEventListener('careersync_placement_showcase_updated', handleCustomUpdate);
        window.addEventListener('storage', handleStorage);
        return () => {
            isMounted = false;
            window.removeEventListener('careersync_placement_showcase_updated', handleCustomUpdate);
            window.removeEventListener('storage', handleStorage);
        };
    }, []);

    const updateSelectionsScrollState = () => {
        const el = selectionsTrackRef.current;
        if (!el) return;
        setCanScrollSelectionsLeft(el.scrollLeft > 4);
        setCanScrollSelectionsRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    };

    const scrollSelections = (direction) => {
        const el = selectionsTrackRef.current;
        if (!el) return;
        const firstCard = el.querySelector('article');
        const step = firstCard ? firstCard.getBoundingClientRect().width + 24 : el.clientWidth * 0.8;
        el.scrollBy({ left: direction * step, behavior: 'smooth' });
    };

    useEffect(() => {
        updateSelectionsScrollState();
        const rafId = requestAnimationFrame(updateSelectionsScrollState);
        window.addEventListener('resize', updateSelectionsScrollState);
        return () => {
            cancelAnimationFrame(rafId);
            window.removeEventListener('resize', updateSelectionsScrollState);
        };
    }, [visibleStudents.length]);

    useEffect(() => {
        if (window.innerWidth >= 768) return;
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.focus({ preventScroll: true });
                }
            });
        }, { threshold: 0.7 });
        
        const cards = document.querySelectorAll('.feature-card');
        cards.forEach(card => observer.observe(card));
        
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth < 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);
    const [chatInput, setChatInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);

    const [messages, setMessages] = useState(() => {
        const saved = localStorage.getItem('chatMessages');
        if (saved) {
            try {
                return JSON.parse(saved);
            } catch (e) {
                console.error("Failed to parse chat messages from localStorage");
            }
        }
        return [
            { sender: 'bot', text: "Hello. I am your specialized <b>CareerSync Assistant</b>.<br/><br/>I am here to help you navigate the platform, discover top jobs, and manage placements. How can I assist you today?" }
        ];
    });

    useEffect(() => {
        localStorage.setItem('chatMessages', JSON.stringify(messages));
    }, [messages]);
    const chatEndRef = React.useRef(null);
    
    const chatBodyRef = React.useRef(null);
    const chatTimeoutRef = React.useRef(null);
    useEffect(() => {
        return () => {
            if (chatTimeoutRef.current) clearTimeout(chatTimeoutRef.current);
        };
    }, []);
    useEffect(() => {
        if (chatBodyRef.current) {
            chatBodyRef.current.scrollTo({
                top: chatBodyRef.current.scrollHeight,
                behavior: 'smooth'
            });
        }
    }, [messages, isTyping]);
    
    const handleSendMessage = async (e, quickQuery = null) => {
        if (e) e.preventDefault();
        
        
        const userMsg = quickQuery || chatInput.trim();
        if (!userMsg) return;
        setMessages(prev => [...prev, { sender: 'user', text: userMsg }]);
        if (!quickQuery) setChatInput('');
        setIsTyping(true);
        
        try {
            // Local Specialized CareerSync AI (100% Reliable, Offline Mode)
            if (chatTimeoutRef.current) clearTimeout(chatTimeoutRef.current);
            chatTimeoutRef.current = setTimeout(() => {
                let botResponse = "";
                const input = userMsg.toLowerCase();
                
                if (input === "jobs" || input === "placements" || input.includes("job") || input.includes("placement")) {
                      botResponse = "CareerSync connects students directly with top-tier companies. You can explore active hiring drives, apply for jobs, and use our AI to match your skills with specific placements! <br/><br/>Log in to explore our active placement drives.<br/><br/><a href='/login' class='text-blue-600 underline font-semibold hover:text-blue-800 transition-colors'>Log In</a>";
                  } else if (input === "internships" || input.includes("internship")) {
                      botResponse = "CareerSync's upcoming Internships portal connects ambitious students with exclusive summer and winter internship programs at top global firms. Get ready to kickstart your career early!<br/><br/>Log in to explore upcoming internship opportunities.<br/><br/><a href='/login' class='text-blue-600 underline font-semibold hover:text-blue-800 transition-colors'>Log In</a>";
                  } else if (input === "registration" || input.includes("register") || input.includes("sign up")) {
                      botResponse = "To register, simply click the link below to head to our registration page. You can register as a Student, University TPO, or Corporate Recruiter. <br/><br/><a href='/register' class='text-blue-600 underline font-semibold hover:text-blue-800 transition-colors'>Create an Account</a>";
                  } else if (input === "login" || input.includes("log in") || input.includes("logged in") || input === "dashboard") {
                      botResponse = "Your personalized CareerSync Dashboard is your central command center! It gives you a real-time, comprehensive overview of your job applications, upcoming interviews, and AI skill-match scores.<br/><br/>Log in to access your personalized dashboard.<br/><br/><a href='/login' class='text-blue-600 underline font-semibold hover:text-blue-800 transition-colors'>Log In</a>";
                  } else if (input === "resume/cv" || input.includes("resume") || input.includes("cv")) {
                      botResponse = "Your Resume/CV is your first impression! CareerSync allows you to build a professional profile that highlights your education, projects, and technical skills to top recruiters.<br/><br/>Log in to build and update your professional Resume/CV.<br/><br/><a href='/login' class='text-blue-600 underline font-semibold hover:text-blue-800 transition-colors'>Log In</a>";
                  } else if (input === "skill match" || input.includes("skill")) {
                      botResponse = "CareerSync leverages cutting-edge AI to instantly parse your Resume/CV and automatically match your unique tech stack with the exact companies looking to hire you. Stop searching and start matching!<br/><br/>Log in to explore your AI skill-match scores.<br/><br/><a href='/login' class='text-blue-600 underline font-semibold hover:text-blue-800 transition-colors'>Log In</a>";
                  } else if (input === "interviews" || input.includes("interview")) {
                      botResponse = "CareerSync streamlines the entire hiring pipeline! Corporate recruiters can effortlessly schedule, manage, and conduct interviews directly through our seamless integrated platform, saving valuable time and resources.<br/><br/>Log in to manage your interview schedules.<br/><br/><a href='/login' class='text-blue-600 underline font-semibold hover:text-blue-800 transition-colors'>Log In</a>";
                  } else if (input === "helpline" || input.includes("help") || input.includes("support")) {
                      botResponse = "For technical support, you can reach our helpline at <b>+91-123-456-7890</b> or email us at <b>support@careersync.com</b>. We are available Monday to Friday, 9 AM - 6 PM.<br/><br/><a href='/support' class='text-blue-600 underline font-semibold hover:text-blue-800 transition-colors'>Visit Support Page</a>";
                  } else if (input === "corporate") {
                      botResponse = "CareerSync is the ultimate Corporate Hiring Portal. We empower HR teams and Recruiters to seamlessly manage talent pipelines, track applicant metrics, and roll out offers with unprecedented efficiency.<br/><br/>Log in to access the Corporate Hiring Portal.<br/><br/><a href='/login' class='text-blue-600 underline font-semibold hover:text-blue-800 transition-colors'>Log In</a>";
                  } else if (input === "other queries" || input.includes("other")) {
                      botResponse = "For any other queries or technical assistance, please visit our dedicated support center. We are available Monday to Friday, 9 AM - 6 PM.<br/><br/><a href='/support' class='text-blue-600 underline font-semibold hover:text-blue-800 transition-colors'>Visit Support Page</a>";
                  } else if (input.match(/(hi|hello|hey|greetings)/)) {
                      botResponse = "Hello. I am your specialized CareerSync Assistant. <br/><br/><b>CareerSync</b> is an advanced platform designed to bridge the gap between academia and industry. We provide a seamless ecosystem for <b>Students</b> to discover opportunities, <b>Universities</b> to manage placement drives, and <b>Recruiters</b> to hire top talent.<br/><br/>I can quickly assist you with questions regarding:<br/>• Jobs & Placements<br/>• Registration & Log In<br/>• Helpline & Support<br/><br/>How can I help you navigate the portal today?";
                  } else {
                      botResponse = "I am a specialized CareerSync assistant. I am here to help you with jobs, placements, registration, login, helpline details, or any other issue related to the portal. Could you please rephrase your question regarding one of those topics?";
                  }
                
                setMessages(prev => [...prev, { sender: 'bot', text: botResponse }]);
                setIsTyping(false);
            }, 600);
        } catch (error) {
            console.error("Chat error:", error);
            setIsTyping(false);
        }
    };
    const [pageTheme, setPageTheme] = useState('blue');
    const [showCookieConsent, setShowCookieConsent] = useState(() => {
        return localStorage.getItem('careerSyncCookieConsent') === null;
    });
    const [showPolicyModal, setShowPolicyModal] = useState(null);


    const handleCookieConsent = (type) => {
        localStorage.setItem('careerSyncCookieConsent', type);
        setShowCookieConsent(false);
    };

    useEffect(() => {
        if (isPaused) {
            const themes = ['blue', 'indigo', 'orange'];
            setPageTheme(themes[currentSlide]);
        } else {
            setPageTheme('blue'); // Default back to blue when playing
        }
    }, [isPaused, currentSlide]);

    useEffect(() => {
        localStorage.setItem('globalTheme', pageTheme);
        window.dispatchEvent(new CustomEvent('pageThemeChange', { detail: { theme: pageTheme, isPaused } }));
    }, [pageTheme, isPaused]);

    const pageStyles = {
        blue: { bgDark: "bg-blue-500", textDark: "text-blue-950", cardBg: "bg-blue-50", iconBg: "bg-blue-100", iconText: "text-blue-600", borderHover: "hover:border-blue-200", btnBg: "bg-blue-900 hover:bg-blue-600", ctaGradient: "from-white via-blue-100 to-blue-300", textLight: "text-white", syncText: "text-blue-900", glowBorder: "hover:border-blue-500 hover:shadow-[0_0_25px_rgba(59,130,246,0.5)]" },
        indigo: { bgDark: "bg-indigo-500", textDark: "text-indigo-950", cardBg: "bg-[#f3f0fc]", iconBg: "bg-indigo-100", iconText: "text-indigo-600", borderHover: "hover:border-indigo-100", btnBg: "bg-indigo-900 hover:bg-indigo-600", ctaGradient: "from-white via-indigo-100 to-indigo-300", textLight: "text-white", syncText: "text-indigo-900", glowBorder: "hover:border-indigo-500 hover:shadow-[0_0_25px_rgba(99,102,241,0.5)]" },
        orange: { bgDark: "bg-orange-200", textDark: "text-amber-950", cardBg: "bg-[#fdfbf5]", iconBg: "bg-orange-100", iconText: "text-orange-600", borderHover: "hover:border-orange-200", btnBg: "bg-orange-900 hover:bg-orange-600", ctaGradient: "from-white via-orange-50 to-orange-100", textLight: "text-orange-900", syncText: "text-orange-900", glowBorder: "hover:border-orange-500 hover:shadow-[0_0_25px_rgba(249,115,22,0.5)]" }
    };


    useEffect(() => {
        window.dispatchEvent(new CustomEvent('heroSlideChange', { detail: { slide: currentSlide } }));
    }, [currentSlide]);

    useEffect(() => {
        heroSlides.forEach(slide => {
            const img = new Image();
            img.src = slide.bgImage;
        });
    }, []);

    useEffect(() => {
        if (isPaused) return;
        const timer = setInterval(() => {
            if (typeof document === 'undefined' || !document.hidden) {
                setCurrentSlide((prev) => (prev === 2 ? 0 : prev + 1));
            }
        }, 3000);
        return () => clearInterval(timer);
    }, [isPaused]);
    return (
        <>
        <motion.div initial={{ opacity: 0.95 }} animate={{ opacity: 1 }} transition={{ duration: 0.16, ease: "easeOut" }} className="bg-white"
        >
            {/* Hero Section */}
                        {/* Hero Section Slideshow */}
            <div id="tour-hero" className="relative mt-0 md:mt-20 w-full min-h-[calc(100dvh-4rem)] flex items-center border-b border-gray-200 overflow-hidden bg-white [contain:paint]">
                <AnimatePresence initial={false}>
                    <motion.div
                        key={currentSlide}
                        initial={{ x: '100%', opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        exit={{ x: 0, opacity: 0 }}
                        transition={{ duration: 0.7, ease: "easeInOut" }}
                        className={`absolute inset-0 flex items-center will-change-transform [transform:translateZ(0)]`}
                    >
                        {/* Full screen background image */}
                        <div className="absolute inset-0 bg-cover bg-center bg-no-repeat z-0" style={{ backgroundImage: `url(${heroSlides[currentSlide].bgImage})` }}></div>
                        {/* Left white gradient overlay */}
                        <div className={`absolute inset-0 bg-gradient-to-r ${heroSlides[currentSlide].gradient} z-[1] w-full md:w-3/4 lg:w-[50%]`}></div>
                        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full relative z-10 h-full flex items-center">
                            <div className="flex flex-col md:flex-row items-center justify-between w-full">
                                {/* Left Content */}
                                <div className="md:w-1/2 text-left mb-12 md:mb-0 pr-0 md:pr-10">
                                    <div className={`inline-block px-4 py-1 rounded-full font-semibold text-sm mb-6 border ${heroSlides[currentSlide].taglineBg}`}>
                                        {heroSlides[currentSlide].tagline}
                                    </div>
                                    <h1 id="tour-hero-heading" className="text-xl md:text-3xl tracking-tight font-extrabold text-gray-900 sm:text-4xl xl:text-[44px] mb-6">
                                        <span className="block md:whitespace-nowrap">{heroSlides[currentSlide].title1}</span>
                                        <span className="block text-gray-900 mt-2 md:whitespace-nowrap">{heroSlides[currentSlide].title2}</span>
                                    </h1>
                                    <p className="text-sm text-gray-500 font-normal italic leading-relaxed tracking-wide mb-3 max-w-xl">
                                        {heroSlides[currentSlide].description}
                                    </p>
                                    <p className={`border-l-[3px] pl-4 text-[14px] font-bold italic leading-relaxed tracking-wide mb-8 max-w-xl drop-shadow-sm ${currentSlide === 0 ? 'text-[#020817] border-[#020817]' : currentSlide === 1 ? 'text-[#431407] border-[#431407]' : 'text-blue-800 border-blue-800'}`}>
                                        "{heroSlides[currentSlide].middleQuote}"
                                    </p>
                                    
                                    <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4 mb-10" onMouseEnter={() => setIsPaused(true)} onMouseLeave={() => setIsPaused(false)}>
                                        <Link to={heroSlides[currentSlide].button1Link} className={`group relative overflow-hidden flex items-center justify-center px-6 py-2.5 border border-transparent text-sm font-bold rounded-md text-white shadow-lg transition-all duration-300 transform hover:-translate-y-1 ${heroSlides[currentSlide].btn1Color}`}>
                                            <span className="absolute inset-0 w-full h-full bg-black/20 -translate-x-full group-hover:translate-x-0 transition-transform duration-500 ease-out z-0"></span>
                                            <span className="relative z-10">{heroSlides[currentSlide].button1}</span>
                                        </Link>
                                        <Link to={heroSlides[currentSlide].button2Link} className={`group relative overflow-hidden flex items-center justify-center px-6 py-2.5 border-2 text-sm font-bold rounded-md bg-white shadow transition-all duration-300 transform hover:-translate-y-1 ${heroSlides[currentSlide].btn2Color}`}>
                                            <span className="absolute inset-0 w-full h-full bg-gray-100 -translate-x-full group-hover:translate-x-0 transition-transform duration-500 ease-out z-0"></span>
                                            <span className="relative z-10">{heroSlides[currentSlide].button2}</span>
                                        </Link>
                                    </div>
                                </div>
                                
                                {/* Right Content Spacer */}
                                <div className="md:w-1/2 hidden md:block"></div>
                            </div>
                        </div>

                        

                        

                        {/* Right dark diagonal polygon */}
                        <div className={`hidden md:block absolute top-0 right-0 h-full w-[38%] ${heroSlides[currentSlide].rightPolygonColor} z-[10] transition-colors duration-700`} style={{ clipPath: 'polygon(15% 0, 100% 0, 100% 100%, 0% 100%)' }}>
                            {/* Top Right Little Quote */}
                            <div className="absolute top-24 right-16 lg:right-20 z-20 opacity-70 text-right pointer-events-none">
                                <p className={`text-lg md:text-xl font-bold leading-relaxed tracking-wide drop-shadow-md ${currentSlide === 0 ? 'text-blue-400' : currentSlide === 1 ? 'text-indigo-300' : 'text-orange-400'}`}>
                                    {currentSlide === 0 ? '"Your professional journey begins here."' : currentSlide === 1 ? '"Accelerate your career growth today."' : '"Unlock your true professional potential."'}
                                </p>
                            </div>
                            {/* Background Watermark Icon */}
                            <div className="absolute inset-0 flex items-center justify-center opacity-5 pointer-events-none overflow-hidden z-0 pl-16">
                                <GraduationCap className="w-96 h-96 text-white transform rotate-12 scale-150" strokeWidth={0.8} />
                            </div>
                            <div className="absolute inset-0 flex flex-col justify-center items-start pl-12 lg:pl-16 pr-6 text-white z-10">
                                <ul className="space-y-5 mb-10">
                                    {heroSlides[currentSlide].rightBullets?.map((bullet, idx) => (
                                        <li key={idx} className="flex items-center space-x-4">
                                            <span className="bg-white/10 text-white/90 p-2 rounded-full"><CheckCircle className="w-5 h-5" /></span>
                                            <span className="text-gray-100 font-medium tracking-wide text-sm lg:text-base">{bullet}</span>
                                        </li>
                                    ))}
                                </ul>
                                <div className="border-t border-white/40 pt-6 mt-2">
                                    <p className="text-white/70 italic text-sm font-medium tracking-wide">
                                        "{heroSlides[currentSlide].rightQuote}"
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Interactive Watermark in bottom right */}
                        <div className="hidden md:flex absolute bottom-12 right-12 flex-col items-end select-none cursor-default group transition-all duration-500 hover:-translate-y-1 hover:scale-105 z-20">
                            <div className="text-4xl font-serif text-white/90 mb-1 drop-shadow-[0_0_15px_rgba(255,255,255,0.6)]">CareerSync</div>
                            <div className="text-[13px] font-medium italic text-white/70 tracking-wide drop-shadow-[0_0_10px_rgba(255,255,255,0.3)]">{heroSlides[currentSlide].watermarkQuote}</div>
                        </div>
                    </motion.div>
                </AnimatePresence>

                {/* Slideshow Indicators */}
                <div className={`absolute bottom-10 left-1/2 transform -translate-x-1/2 flex items-center space-x-2 z-20 bg-white/10 hover:bg-white/20 backdrop-blur-md px-4 py-2 sm:px-5 sm:py-2.5 rounded-full border border-white/20 shadow-sm transition-all duration-500 cursor-pointer group ${heroSlides[currentSlide].pillGlow}`}>
                    
                    {/* Dots */}
                    <div className="flex space-x-1.5 border-l border-gray-400/30 pl-2">
                        {heroSlides.map((_, idx) => (
                            <button
                                key={idx}
                                onClick={() => {
                                    setCurrentSlide(idx);
                                    setIsPaused(true);
                                }}
                                className={`h-1.5 rounded-full transition-all duration-300 ${currentSlide === idx ? heroSlides[currentSlide].activeDot : 'bg-gray-500/80 hover:bg-gray-700 w-1.5'}`}
                                aria-label={`Go to slide ${idx + 1}`}
                            />
                        ))}
                    </div>
                </div>
                
                

                
            </div>

            
            {/* Global Impact / Statistics Section */}
            <div className="bg-white py-12 border-b border-gray-100">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center divide-x divide-gray-100">
                        {[
                            { end: 500, suffix: '+', label: 'Top Companies', delay: 0.1 },
                            { end: 50, suffix: '+', label: 'Universities', delay: 0.2 },
                            { end: 25, suffix: 'k+', label: 'Students Placed', delay: 0.3 },
                            { end: 98, suffix: '%', label: 'Success Rate', delay: 0.4 }
                        ].map((stat) => (
                            <motion.div
                                key={stat.label}
                                initial={{ opacity: 0, y: 55 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true, amount: 0.15 }}
                                transition={{ duration: 0.95, delay: stat.delay, ease: [0.22, 1, 0.36, 1] }}
                                className="px-4"
                            >
                                <h4 className={`text-3xl sm:text-4xl font-extrabold transition-colors duration-500 mb-2 ${pageStyles[pageTheme].textDark || 'text-slate-900'}`}>
                                    <AnimatedStatNumber end={stat.end} suffix={stat.suffix} />
                                </h4>
                                <p className="text-xs sm:text-sm font-medium text-gray-500 uppercase tracking-wide">{stat.label}</p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Integrated Platform Showcase (Below 500+ Top Companies & 50+ Universities) */}
            <section className="bg-white py-16 lg:py-24 border-b border-gray-200 overflow-x-clip">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
                        {/* Left Editorial Story - slides in from left */}
                        <motion.div
                            initial={{ opacity: 0, x: -70 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true, amount: 0.15 }}
                            transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
                            className="lg:col-span-6 space-y-6 pr-0 lg:pr-8"
                        >
                            <p className="text-xs font-semibold tracking-wider text-amber-700">
                                Building Smarter Careers Tomorrow
                            </p>
                            <h2 className="font-serif text-2xl sm:text-3xl lg:text-[34px] leading-[1.2] font-normal text-slate-900 tracking-tight">
                                <TypewriterText
                                    text="Amongst India's Leading Integrated Campus Placement Platforms"
                                    startDelay={750}
                                    speed={68}
                                    cursorClassName="bg-amber-700"
                                />
                            </h2>
                            <div className="space-y-4 text-sm text-slate-600 leading-relaxed max-w-xl">
                                <p>
                                    Engineered for students, Training &amp; Placement Officers (TPOs), faculty mentors, and enterprise recruiters, CareerSync unifies the complete campus hiring lifecycle — from verified academic records and AI skill mapping to live drives and final offer clearance.
                                </p>
                                <p>
                                    Whether coordinating university-wide mega drives, multi-round technical assessments, smart candidate shortlisting, or onboarding workflows, teams collaborate with real-time eligibility controls, structured scorecards, and transparent placement analytics.
                                </p>
                            </div>
                            <div className="pt-2">
                                <Link
                                    to="/register"
                                    className="group relative overflow-hidden inline-flex items-center gap-3 px-6 py-3 border border-slate-300 hover:border-blue-900 text-xs font-bold tracking-[0.16em] uppercase text-slate-900 hover:text-white transition-all duration-300"
                                >
                                    <span
                                        aria-hidden="true"
                                        className="absolute inset-0 -translate-x-full group-hover:translate-x-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-700"
                                    />
                                    <span className="relative z-10">Know More</span>
                                    <ChevronRight className="relative z-10 w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                                </Link>
                            </div>
                        </motion.div>

                        {/* Right 3-Interlocking Circles Callout Diagram - slides in from right */}
                        <motion.div
                            initial={{ opacity: 0, x: 70, scale: 0.94 }}
                            whileInView={{ opacity: 1, x: 0, scale: 1 }}
                            viewport={{ once: true, amount: 0.15 }}
                            transition={{ duration: 1.0, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
                            className="lg:col-span-6"
                        >
                            {/* Desktop / Tablet Interlocking Venn Geometry */}
                            <div className="hidden sm:block relative w-[520px] h-[390px] mx-auto scale-[0.88] md:scale-100 origin-center">
                                {/* Top Circle: AI Skill Mapping (#c59b5f Gold Ring) */}
                                <motion.div
                                    initial={{ rotate: 0 }}
                                    whileInView={{ rotate: 360 }}
                                    viewport={{ once: true, amount: 0.15 }}
                                    transition={{ duration: 1.15, delay: 1.0, ease: [0.22, 1, 0.36, 1] }}
                                    className="absolute left-[176px] top-[20px] w-[168px] h-[168px] rounded-full p-[3px] shadow-lg bg-white z-20 transition-transform duration-500 hover:scale-105"
                                >
                                    <motion.div
                                        animate={{ rotate: 360 }}
                                        transition={{ duration: 8, repeat: Infinity, ease: 'linear', delay: 2.15 }}
                                        className="absolute inset-0 rounded-full border-[11px] border-[#c59b5f] border-t-amber-200 pointer-events-none"
                                    />
                                    <div className="relative w-full h-full rounded-full overflow-hidden border-[8px] border-transparent">
                                        <img
                                            src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?q=70&w=600&auto=format&fit=crop"
                                            alt="AI Skill Mapping Studio"
                                            className="w-full h-full object-cover"
                                        />
                                    </div>
                                </motion.div>
                                {/* Top Circle Right Callout */}
                                <div className="absolute left-[337px] top-[98px] flex items-start z-30">
                                    <div className="flex items-center mt-1 shrink-0">
                                        <span className="w-3 h-3 rounded-full border-2 border-[#c59b5f] bg-white shadow-xs" />
                                        <span className="w-9 h-[1.5px] bg-[#c59b5f]" />
                                    </div>
                                    <div className="ml-2.5 max-w-[145px]">
                                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-900">AI Skill Mapping</p>
                                        <p className="text-[11px] text-slate-600 leading-snug mt-0.5">Interactive skill gap &amp; smart talent engine</p>
                                    </div>
                                </div>

                                {/* Bottom-Left Circle: TPO & Drive Sync (#365395 Royal Blue Ring) */}
                                <motion.div
                                    initial={{ rotate: 0 }}
                                    whileInView={{ rotate: -360 }}
                                    viewport={{ once: true, amount: 0.15 }}
                                    transition={{ duration: 1.15, delay: 1.18, ease: [0.22, 1, 0.36, 1] }}
                                    className="absolute left-[112px] top-[164px] w-[168px] h-[168px] rounded-full p-[3px] shadow-lg bg-white z-10 transition-transform duration-500 hover:scale-105"
                                >
                                    <motion.div
                                        animate={{ rotate: -360 }}
                                        transition={{ duration: 10, repeat: Infinity, ease: 'linear', delay: 2.33 }}
                                        className="absolute inset-0 rounded-full border-[11px] border-[#365395] border-t-sky-300 pointer-events-none"
                                    />
                                    <div className="relative w-full h-full rounded-full overflow-hidden border-[8px] border-transparent">
                                        <img
                                            src="https://images.unsplash.com/photo-1562774053-701939374585?q=70&w=600&auto=format&fit=crop"
                                            alt="Campus Placement Drives"
                                            className="w-full h-full object-cover"
                                        />
                                    </div>
                                </motion.div>
                                {/* Bottom-Left Callout */}
                                <div className="absolute left-[-12px] top-[292px] flex items-start z-30">
                                    <div className="mr-2.5 text-right w-[132px]">
                                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-900">Drive Planning</p>
                                        <p className="text-[11px] text-slate-600 leading-snug mt-0.5">Smart eligibility, rounds &amp; TPO verification</p>
                                    </div>
                                    <div className="flex items-center mt-1 shrink-0">
                                        <span className="w-8 h-[1.5px] bg-[#365395]" />
                                        <span className="w-3 h-3 rounded-full border-2 border-[#365395] bg-white shadow-xs" />
                                    </div>
                                </div>

                                {/* Bottom-Right Circle: Hiring & Offers (#2c7b6f Teal Ring) */}
                                <motion.div
                                    initial={{ rotate: 0 }}
                                    whileInView={{ rotate: 360 }}
                                    viewport={{ once: true, amount: 0.15 }}
                                    transition={{ duration: 1.15, delay: 1.36, ease: [0.22, 1, 0.36, 1] }}
                                    className="absolute left-[244px] top-[164px] w-[168px] h-[168px] rounded-full p-[3px] shadow-lg bg-white z-30 transition-transform duration-500 hover:scale-105"
                                >
                                    <motion.div
                                        animate={{ rotate: 360 }}
                                        transition={{ duration: 9, repeat: Infinity, ease: 'linear', delay: 2.51 }}
                                        className="absolute inset-0 rounded-full border-[11px] border-[#2c7b6f] border-t-emerald-200 pointer-events-none"
                                    />
                                    <div className="relative w-full h-full rounded-full overflow-hidden border-[8px] border-transparent">
                                        <img
                                            src="https://images.unsplash.com/photo-1541339907198-e08756dedf3f?q=70&w=600&auto=format&fit=crop"
                                            alt="Campus Offers and Onboarding"
                                            className="w-full h-full object-cover"
                                        />
                                    </div>
                                </motion.div>
                                {/* Bottom-Right Callout */}
                                <div className="absolute left-[378px] top-[292px] flex items-start z-40">
                                    <div className="flex items-center mt-1 shrink-0">
                                        <span className="w-3 h-3 rounded-full border-2 border-[#2c7b6f] bg-white shadow-xs" />
                                        <span className="w-8 h-[1.5px] bg-[#2c7b6f]" />
                                    </div>
                                    <div className="ml-2.5 max-w-[140px]">
                                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-900">Hiring &amp; Offers</p>
                                        <p className="text-[11px] text-slate-600 leading-snug mt-0.5">Live interviews, offers &amp; onboarding QA</p>
                                    </div>
                                </div>
                            </div>

                            {/* Mobile Compact Stack */}
                            <div className="sm:hidden grid grid-cols-1 gap-4">
                                {[
                                    {
                                        title: 'AI Skill Mapping',
                                        desc: 'Interactive skill gap & smart talent engine',
                                        border: 'border-[#c59b5f]',
                                        img: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?q=70&w=600&auto=format&fit=crop'
                                    },
                                    {
                                        title: 'Drive Planning',
                                        desc: 'Smart eligibility, rounds & TPO verification',
                                        border: 'border-[#365395]',
                                        img: 'https://images.unsplash.com/photo-1562774053-701939374585?q=70&w=600&auto=format&fit=crop'
                                    },
                                    {
                                        title: 'Hiring & Offers',
                                        desc: 'Live interviews, offers & onboarding QA',
                                        border: 'border-[#2c7b6f]',
                                        img: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?q=70&w=600&auto=format&fit=crop'
                                    }
                                ].map((item, idx) => (
                                    <div key={item.title} className="flex items-center gap-4 p-3 rounded-2xl border border-gray-200 bg-gray-50/70">
                                        <motion.img
                                            src={item.img}
                                            alt={item.title}
                                            initial={{ rotate: 0 }}
                                            whileInView={{ rotate: idx === 1 ? -360 : 360 }}
                                            viewport={{ once: true, amount: 0.2 }}
                                            transition={{ duration: 1.1, delay: 0.9 + idx * 0.15, ease: [0.22, 1, 0.36, 1] }}
                                            className={`w-16 h-16 rounded-full object-cover border-[5px] ${item.border} shrink-0`}
                                        />
                                        <div>
                                            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-900">{item.title}</p>
                                            <p className="text-xs text-slate-600 mt-0.5">{item.desc}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* Editorial Platform Film Showcase (Below Building Smarter Careers Tomorrow) */}
            <section className="bg-[#f8f9fb] pt-6 pb-5 lg:pt-8 lg:pb-6 border-b border-slate-200 overflow-x-clip">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <motion.div
                        initial={{ opacity: 0, x: -65 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
                        className="flex flex-col md:flex-row md:items-end md:justify-between gap-2 mb-3.5 pb-3 border-b border-slate-200"
                    >
                        <div>
                            <h2 className="font-serif text-xl sm:text-2xl font-normal tracking-tight text-slate-900">
                                Inside CareerSync
                            </h2>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-600 max-w-md md:text-right leading-relaxed">
                            A quick look at how students, placement cells, and recruiters work together on one campus platform.
                        </p>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 85, scale: 0.92, clipPath: 'inset(10% 0% 0% 0%)' }}
                        whileInView={{ opacity: 1, y: 0, scale: 1, clipPath: 'inset(0% 0% 0% 0%)' }}
                        viewport={{ once: true, amount: 0.12 }}
                        transition={{ duration: 1.05, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                        className="group relative w-full h-[220px] sm:h-[300px] md:h-[380px] lg:h-[460px] bg-slate-950 border border-slate-300/90 shadow-[0_20px_50px_-24px_rgba(15,23,42,0.35)] overflow-hidden flex items-center justify-center transition-shadow duration-500 hover:shadow-[0_30px_70px_-20px_rgba(15,23,42,0.45)]"
                    >
                        {/* Inner exact 16:9 wrapper so overlays lock tightly onto the actual video frame */}
                        <div className="relative h-full max-w-full aspect-video">
                            <video
                                ref={promoVideoRef}
                                src="/careersync-promo.mp4"
                                autoPlay
                                muted={isVideoMuted}
                                loop
                                playsInline
                                preload="metadata"
                                onPlay={() => setIsVideoPlaying(true)}
                                onPause={() => setIsVideoPlaying(false)}
                                onTimeUpdate={handleVideoTimeUpdate}
                                onClick={toggleVideoPlay}
                                className="w-full h-full object-contain bg-slate-950 cursor-pointer"
                                aria-label="CareerSync promotional overview video"
                            />

                            {/* CareerSync "C" brand bug placed squarely over the bottom-right corner watermark */}
                            <div
                                title="CareerSync"
                                aria-hidden="true"
                                className="pointer-events-none absolute bottom-6 right-6 sm:bottom-8 sm:right-8 md:bottom-9 md:right-9 w-11 h-11 sm:w-14 sm:h-14 md:w-16 md:h-16 bg-[#0B1B33] border border-white/15 rounded-xs shadow-md flex items-center justify-center z-20"
                            >
                                <span className="font-serif text-xl sm:text-2xl md:text-3xl font-bold text-white leading-none tracking-tight select-none">
                                    C
                                </span>
                            </div>
                        </div>

                        {/* Subtle bottom gradient strictly for crisp control contrast */}
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/50 via-black/15 to-transparent" />

                        {/* Center play cue shown only when paused */}
                        {!isVideoPlaying && (
                            <button
                                type="button"
                                onClick={toggleVideoPlay}
                                aria-label="Play video"
                                className="absolute inset-0 m-auto w-14 h-14 bg-white/95 hover:bg-white text-slate-900 shadow-lg flex items-center justify-center transition-transform duration-200 hover:scale-105 cursor-pointer"
                            >
                                <Play className="w-6 h-6 ml-0.5 fill-slate-900" />
                            </button>
                        )}

                        {/* Always-accessible minimal bottom-left control bar */}
                        <div className="absolute bottom-3.5 left-3.5 sm:left-5 flex items-center gap-1.5 z-10">
                            <button
                                type="button"
                                onClick={toggleVideoPlay}
                                aria-label={isVideoPlaying ? 'Pause video' : 'Play video'}
                                title={isVideoPlaying ? 'Pause' : 'Play'}
                                className="w-9 h-9 bg-slate-950/75 hover:bg-slate-950 text-white backdrop-blur-sm border border-white/15 flex items-center justify-center transition-colors cursor-pointer"
                            >
                                {isVideoPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                            </button>
                            <button
                                type="button"
                                onClick={toggleVideoMute}
                                aria-label={isVideoMuted ? 'Unmute video' : 'Mute video'}
                                title={isVideoMuted ? 'Unmute' : 'Mute'}
                                className="h-9 px-3 bg-slate-950/75 hover:bg-slate-950 text-white backdrop-blur-sm border border-white/15 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider transition-colors cursor-pointer"
                            >
                                {isVideoMuted ? (
                                    <>
                                        <VolumeX className="w-4 h-4" />
                                        <span className="hidden sm:inline">Unmute</span>
                                    </>
                                ) : (
                                    <>
                                        <Volume2 className="w-4 h-4" />
                                        <span className="hidden sm:inline">Sound On</span>
                                    </>
                                )}
                            </button>
                        </div>

                        {/* Hairline bottom progress bar */}
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-white/25 z-10">
                            <div
                                className="h-full bg-white transition-[width] duration-150 ease-linear"
                                style={{ width: `${videoProgress}%` }}
                            />
                        </div>
                    </motion.div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] uppercase tracking-[0.14em] text-slate-500">
                        <span>CareerSync Integrated Campus Hiring</span>
                        <button
                            type="button"
                            onClick={toggleVideoMute}
                            className="inline-flex items-center gap-1.5 hover:text-slate-900 transition-colors cursor-pointer"
                        >
                            {isVideoMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                            <span>{isVideoMuted ? 'Sound Off — Click to Unmute' : 'Sound On'}</span>
                        </button>
                    </div>
                </div>
            </section>

            {/* Campus Noticeboard: Placement News and Updates Text (Left) + Live Upward-Scrolling Placements Card (Right) */}
            <section className="bg-white border-t border-slate-200 py-14 lg:py-16 overflow-x-clip">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
                        <style>{`
                            @keyframes placementScrollUp {
                                0% { transform: translate3d(0, 0, 0); }
                                100% { transform: translate3d(0, -50%, 0); }
                            }
                            .placement-scroll-track {
                                animation: placementScrollUp 20s linear infinite;
                                will-change: transform;
                            }
                            .placement-scroll-box:hover .placement-scroll-track {
                                animation-play-state: paused;
                            }
                            @keyframes newsFlashBadge {
                                0%, 49% { opacity: 1; }
                                50%, 100% { opacity: 0.35; }
                            }
                            .placement-flash {
                                animation: newsFlashBadge 1.4s ease-in-out infinite;
                            }
                        `}</style>

                        {/* Left Side: Editorial Text (No Card) */}
                        <motion.div
                            initial={{ opacity: 0, x: -40 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true, amount: 0.15 }}
                            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                            className="flex flex-col justify-center space-y-4 lg:pr-10"
                        >
                            {placementShowcase.newsEyebrow && (
                                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                                    {placementShowcase.newsEyebrow}
                                </p>
                            )}
                            <h3 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 leading-tight">
                                {placementShowcase.newsHeading}
                            </h3>
                            <p className="text-sm text-slate-600 leading-relaxed max-w-lg">
                                {placementShowcase.newsDescription}
                            </p>
                            {placementShowcase.newsLinkLabel && (
                                <div className="pt-2 flex flex-wrap items-center gap-6">
                                    {/^https?:\/\//i.test(placementShowcase.newsLinkHref || '') ? (
                                        <a
                                            href={placementShowcase.newsLinkHref}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-slate-900 hover:text-blue-900 border-b border-slate-300 hover:border-blue-900 pb-1 transition-colors"
                                        >
                                            <span>{placementShowcase.newsLinkLabel}</span>
                                            <ArrowUpRight className="w-3.5 h-3.5" />
                                        </a>
                                    ) : (
                                        <Link
                                            to={placementShowcase.newsLinkHref || '/support'}
                                            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-slate-900 hover:text-blue-900 border-b border-slate-300 hover:border-blue-900 pb-1 transition-colors"
                                        >
                                            <span>{placementShowcase.newsLinkLabel}</span>
                                            <ArrowUpRight className="w-3.5 h-3.5" />
                                        </Link>
                                    )}
                                </div>
                            )}
                        </motion.div>

                        {/* Right Card: Placements (Upward Scrolling Flashing Messages) */}
                        <motion.div
                            initial={{ opacity: 0, x: 40 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true, amount: 0.15 }}
                            transition={{ duration: 0.75, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                            className="bg-white border border-slate-300 rounded-sm shadow-sm flex flex-col overflow-hidden"
                        >
                            <div className="px-5 py-3 bg-[#1e3a8a] text-white flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2">
                                    <Briefcase className="w-4 h-4 text-amber-300 shrink-0" />
                                    <h3 className="text-xs font-bold uppercase tracking-[0.16em]">
                                        {placementShowcase.liveCardTitle || 'Placements'}
                                    </h3>
                                </div>
                                {placementShowcase.liveStatusLabel && (
                                    <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-amber-200">
                                        <span className="w-2 h-2 rounded-full bg-amber-400 placement-flash" />
                                        {placementShowcase.liveStatusLabel}
                                    </span>
                                )}
                            </div>

                            <div className="placement-scroll-box relative h-[272px] overflow-hidden bg-slate-50/40">
                                {/* Top & bottom subtle fade edges */}
                                <div className="pointer-events-none absolute top-0 left-0 right-0 h-8 bg-gradient-to-b from-white to-transparent z-10" />
                                <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-white to-transparent z-10" />

                                {activeUpdates.length > 0 ? (
                                    <div
                                        className="placement-scroll-track"
                                        style={{ animationDuration: `${scrollDurationSec}s` }}
                                    >
                                        {[...Array(2)].map((_, copyIdx) => (
                                            <ul key={copyIdx} className="divide-y divide-slate-200">
                                                {activeUpdates.map((update, idx) => (
                                                    <li
                                                        key={update._id ? `${copyIdx}-${update._id}` : `${copyIdx}-${idx}`}
                                                        className="px-5 py-3.5 flex items-start gap-3 hover:bg-white transition-colors"
                                                    >
                                                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-blue-700 shrink-0 placement-flash" />
                                                        <p className="text-[13px] text-slate-800 leading-relaxed flex-1">
                                                            <span>{update.text}</span>
                                                            {update.badge && (
                                                                <span
                                                                    className={`inline-block ml-2 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider rounded-xs align-middle placement-flash ${getPlacementBadgeClass(update.badge)}`}
                                                                >
                                                                    {update.badge}
                                                                </span>
                                                            )}
                                                        </p>
                                                    </li>
                                                ))}
                                            </ul>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="h-full flex items-center justify-center px-6 text-center text-xs text-slate-500">
                                        No live placement announcements at the moment.
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* Features Workflow Section */}

            <motion.div initial={{ opacity: 0, y: 95 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }} id="tour-features" className="bg-gray-50 py-16">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center max-w-3xl mx-auto mb-12">
                        <h2 className="text-sm font-bold tracking-widest text-black uppercase">
                            End-to-End Placement Ecosystem
                        </h2>
                        <p className={`mt-3 text-sm font-normal italic leading-relaxed tracking-wide max-w-2xl mx-auto transition-colors duration-500 ${isPaused ? pageStyles[pageTheme].syncText : 'text-blue-900'}`}>
                            Eight specialized capabilities empowering students, universities, and recruiters from skill mapping to final offer.
                        </p>
                    </div>
                    
                    {[
                        [
                            { num: '01', title: 'AI-Driven Skill Mapping', desc: 'Students can analyze their resumes instantly to identify skill gaps and receive personalized learning paths to become industry-ready.', Icon: FileText },
                            { num: '02', title: 'TPOal Verification', desc: 'TPOs can securely verify student profiles and academic records, creating a trusted and highly credible talent pool for recruiters.', Icon: CheckCircle },
                            { num: '03', title: 'Smart Job Matching', desc: 'Recruiters use our advanced NLP algorithms to automatically match their job requirements with the most qualified campus talent.', Icon: BarChart },
                            { num: '04', title: 'Placement Analytics', desc: 'Comprehensive real-time dashboards allow TPOs to track hiring pipelines, placement rates, and ongoing recruitment drives.', Icon: UserPlus }
                        ],
                        [
                            { num: '05', title: 'Resume Building', desc: 'Automatically generate ATS-friendly professional resumes based on your verified skills, projects, and academic records.', Icon: FileText },
                            { num: '06', title: 'Mock Interviews', desc: 'Practice your technical and behavioral skills with our AI interviewer to gain confidence before real industry interviews.', Icon: Users },
                            { num: '07', title: 'One-Click Apply', desc: 'Apply to top-tier verified internships and full-time positions with a single click, directly from your personalized dashboard.', Icon: Briefcase },
                            { num: '08', title: 'Alumni Mentorship', desc: 'Connect with successfully placed alumni from your TPO for 1-on-1 career guidance and industry referrals.', Icon: BookOpen }
                        ]
                    ].map((row, rowIdx) => (
                        <React.Fragment key={rowIdx}>
                            {/* Timeline Line */}
                            <div className={`hidden md:flex justify-between items-center relative mb-12 px-10 ${rowIdx > 0 ? 'mt-16' : ''}`}>
                                <div className={`absolute left-0 right-0 h-1 transition-colors duration-500 ${isPaused ? pageStyles[pageTheme].bgDark : 'bg-blue-900'} top-1/2 transform -translate-y-1/2 z-0`}></div>
                                {row.map((item, itemIdx) => (
                                    <motion.div
                                        key={item.num}
                                        initial={{ opacity: 0, scale: 0.5 }}
                                        whileInView={{ opacity: 1, scale: 1 }}
                                        viewport={{ once: true, amount: 0.2 }}
                                        transition={{ duration: 0.5, delay: itemIdx * 0.1, ease: [0.22, 1, 0.36, 1] }}
                                        className="relative z-10 bg-gray-50 text-black rounded-full h-10 w-10 flex items-center justify-center font-extrabold text-lg"
                                    >
                                        {item.num}
                                    </motion.div>
                                ))}
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                                {row.map(({ num, title, desc, Icon }, cardIdx) => (
                                    <motion.div
                                        key={num}
                                        initial={{ opacity: 0, y: 40 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={{ once: true, amount: 0.15 }}
                                        transition={{ duration: 0.65, delay: cardIdx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                                        tabIndex="0"
                                        className="feature-card group relative h-[168px] px-6 py-6 focus:outline-none rounded-2xl bg-white border-2 border-gray-100/50 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.05)] hover:-translate-y-1.5 focus:-translate-y-1.5 hover:border-slate-900 focus:border-slate-900 hover:shadow-2xl focus:shadow-2xl transition-all duration-300 overflow-hidden cursor-pointer flex items-center justify-center"
                                    >
                                        {/* Curtain Back Layer: Full description revealed underneath as front curtain lifts up */}
                                        <div className="absolute inset-0 px-6 py-5 bg-gradient-to-b from-slate-50 to-white flex flex-col items-center justify-center text-center translate-y-4 opacity-0 group-hover:translate-y-0 group-focus:translate-y-0 group-hover:opacity-100 group-focus:opacity-100 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] z-10">
                                            <h4 className="text-xs font-bold tracking-widest text-blue-900 mb-2">{title}</h4>
                                            <p className="text-xs text-gray-600 font-normal italic leading-relaxed tracking-wide line-clamp-4">
                                                {desc}
                                            </p>
                                        </div>
                                        {/* Front Curtain Layer: Centered icon + title lifts straight UP from bottom to top on hover/focus */}
                                        <div className="absolute inset-0 px-6 py-6 bg-white flex flex-col items-center justify-center text-center translate-y-0 group-hover:-translate-y-full group-focus:-translate-y-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] z-20 will-change-transform border-b-2 border-slate-200/80">
                                            <Icon className="h-7 w-7 text-gray-600 mb-3.5 stroke-[1.75]" />
                                            <h3 className="text-sm font-bold tracking-widest text-black leading-snug max-w-[180px]">{title}</h3>
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        </React.Fragment>
                    ))}
                </div>
            </motion.div>

            {/* Recent Student Selections (Editorial Placement Showcase) */}
            <section className="bg-white border-t border-slate-200 py-16 lg:py-20 overflow-x-clip">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <motion.div
                        initial={{ opacity: 0, x: -45 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                        className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-8 mb-10 border-b border-slate-200"
                    >
                        <div>
                            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                                {placementShowcase.eyebrow}
                            </p>
                            <h2 className="mt-2 font-serif text-xl sm:text-2xl lg:text-[26px] font-bold tracking-tight text-slate-900">
                                {placementShowcase.heading}
                            </h2>
                            <p className="mt-2 text-sm text-slate-600 max-w-xl">
                                {placementShowcase.subtitle}
                            </p>
                        </div>
                        {placementShowcase.ctaLabel && (
                            /^https?:\/\//i.test(placementShowcase.ctaLink || '') ? (
                                <a
                                    href={placementShowcase.ctaLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-slate-800 hover:text-blue-900 border-b border-slate-300 hover:border-blue-900 pb-1 w-fit transition-colors shrink-0"
                                >
                                    <span>{placementShowcase.ctaLabel}</span>
                                    <ArrowUpRight className="w-3.5 h-3.5" />
                                </a>
                            ) : (
                                <Link
                                    to={placementShowcase.ctaLink || '/jobs'}
                                    className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-slate-800 hover:text-blue-900 border-b border-slate-300 hover:border-blue-900 pb-1 w-fit transition-colors shrink-0"
                                >
                                    <span>{placementShowcase.ctaLabel}</span>
                                    <ArrowUpRight className="w-3.5 h-3.5" />
                                </Link>
                            )
                        )}
                    </motion.div>

                    {visibleStudents.length > 0 && (
                        <div className="relative sm:mx-8 xl:mx-0">
                            {/* Left Arrow Button */}
                            <button
                                type="button"
                                onClick={() => scrollSelections(-1)}
                                disabled={!canScrollSelectionsLeft}
                                aria-label="Previous selected students"
                                title="Previous"
                                className={`hidden sm:flex absolute -left-6 lg:-left-14 top-[38%] -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white border border-slate-300 shadow-md items-center justify-center transition-all duration-200 ${
                                    canScrollSelectionsLeft
                                        ? 'text-slate-800 hover:bg-slate-900 hover:text-white hover:border-slate-900 cursor-pointer hover:scale-105'
                                        : 'text-slate-300 border-slate-200 opacity-50 cursor-not-allowed'
                                }`}
                            >
                                <ChevronLeft className="w-5 h-5" />
                            </button>

                            {/* Right Arrow Button */}
                            <button
                                type="button"
                                onClick={() => scrollSelections(1)}
                                disabled={!canScrollSelectionsRight}
                                aria-label="Next selected students"
                                title="Next"
                                className={`hidden sm:flex absolute -right-6 lg:-right-14 top-[38%] -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white border border-slate-300 shadow-md items-center justify-center transition-all duration-200 ${
                                    canScrollSelectionsRight
                                        ? 'text-slate-800 hover:bg-slate-900 hover:text-white hover:border-slate-900 cursor-pointer hover:scale-105'
                                        : 'text-slate-300 border-slate-200 opacity-50 cursor-not-allowed'
                                }`}
                            >
                                <ChevronRight className="w-5 h-5" />
                            </button>

                            <div
                                ref={selectionsTrackRef}
                                onScroll={updateSelectionsScrollState}
                                className="flex gap-6 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-2"
                            >
                                {visibleStudents.map((student, idx) => {
                                    const batchText = String(student.batch || '').trim();
                                    return (
                                        <motion.article
                                            key={student._id || `${student.name}-${idx}`}
                                            initial={{ opacity: 0, y: 36, scale: 0.96 }}
                                            whileInView={{ opacity: 1, y: 0, scale: 1 }}
                                            viewport={{ once: true, amount: 0.12 }}
                                            transition={{ duration: 0.65, delay: Math.min(idx, 3) * 0.08, ease: [0.22, 1, 0.36, 1] }}
                                            className="group relative shrink-0 snap-start w-[82%] sm:w-[calc(50%-12px)] lg:w-[calc(25%-18px)] flex flex-col bg-white pb-3 border-b border-transparent transition-transform duration-300 ease-out hover:-translate-y-1.5"
                                        >
                                            <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 rounded-sm border border-slate-200 group-hover:border-slate-400 group-hover:shadow-md transition-all duration-300">
                                                <img
                                                    src={student.photo || '/selection-rishabh.jpg'}
                                                    alt={`${student.name}${student.company ? `, placed at ${student.company}` : ''}`}
                                                    loading="lazy"
                                                    decoding="async"
                                                    className="w-full h-full object-cover object-center transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                                                />
                                            </div>

                                            <div className="pt-3.5 flex flex-col flex-1">
                                                <div className="flex items-baseline justify-between gap-2">
                                                    <h3 className="text-[15px] font-semibold text-slate-900 tracking-tight truncate group-hover:text-blue-950 transition-colors">
                                                        {student.name}
                                                    </h3>
                                                    {batchText && (
                                                        <span className="text-[11px] font-medium text-slate-400 tabular-nums shrink-0">
                                                            &rsquo;{batchText.slice(-2)}
                                                        </span>
                                                    )}
                                                </div>
                                                {(student.degree || student.college) && (
                                                    <p className="mt-0.5 text-xs text-slate-500 truncate">
                                                        {[student.degree, student.college].filter(Boolean).join(' · ')}
                                                    </p>
                                                )}

                                                <div className="mt-3 pt-3 border-t border-slate-200 flex items-baseline justify-between gap-2">
                                                    <div className="min-w-0">
                                                        <p className="text-xs font-semibold text-slate-900 truncate">
                                                            {student.company}
                                                        </p>
                                                        <p className="text-[11px] text-slate-500 truncate">
                                                            {student.role}
                                                        </p>
                                                    </div>
                                                    {student.ctc && (
                                                        <span className="text-xs font-semibold text-slate-800 tabular-nums shrink-0">
                                                            {student.ctc}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Subtle left-to-right hairline sweep on hover */}
                                            <span
                                                aria-hidden="true"
                                                className="pointer-events-none absolute left-0 right-0 bottom-0 h-[2px] bg-slate-900 origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                                            />
                                        </motion.article>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            </section>

            {/* Our Partners Section (Infinite Marquee) */}
            <div id="tour-marquee" className="bg-gray-100 py-12 border-b border-gray-200 overflow-hidden relative flex flex-col items-center shadow-inner">
                <motion.div
                    initial={{ opacity: 0, x: 65 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                    className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8 text-center z-10"
                >
                    <p id="tour-marquee-container" className="text-sm font-bold tracking-widest text-black uppercase">Trusted by industry leaders & top universities</p>
                </motion.div>
                
                {/* Gradient Masks for smooth fade on edges */}
                <div className="absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-gray-100 to-transparent z-10 pointer-events-none"></div>
                <div className="absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-gray-100 to-transparent z-10 pointer-events-none"></div>

                <div className="flex overflow-hidden group w-full">
                    <div className="animate-marquee group-hover:pause flex items-center space-x-16 px-8">
                        {[...Array(2)].map((_, i) => (
                            <React.Fragment key={i}>
                                <div className="flex items-center space-x-3 transition-transform hover:scale-110 cursor-pointer">
                                    <img src="https://upload.wikimedia.org/wikipedia/commons/9/96/Microsoft_logo_%282012%29.svg" className="w-6 h-6 object-cover object-left" alt="Microsoft" />
                                    <span className="text-lg md:text-xl font-semibold tracking-tight text-[#737373]">Microsoft</span>
                                </div>
                                <div className="flex items-center space-x-3 transition-transform hover:scale-110 cursor-pointer">
                                    <GraduationCap className="w-8 h-8 text-blue-900" />
                                    <span className="text-xl md:text-2xl font-bold font-serif text-blue-900">IIT Bombay</span>
                                </div>
                                <div className="flex items-center space-x-3 transition-transform hover:scale-110 cursor-pointer">
                                    <img src="https://upload.wikimedia.org/wikipedia/commons/c/c1/Google_%22G%22_logo.svg" className="w-6 h-6 object-contain" alt="Google" />
                                    <span className="text-xl md:text-2xl font-medium tracking-tighter"><span className="text-[#4285F4]">G</span><span className="text-[#EA4335]">o</span><span className="text-[#FBBC05]">o</span><span className="text-[#4285F4]">g</span><span className="text-[#34A853]">l</span><span className="text-[#EA4335]">e</span></span>
                                </div>
                                <div className="flex items-center space-x-3 transition-transform hover:scale-110 cursor-pointer">
                                    <GraduationCap className="w-8 h-8 text-red-800" />
                                    <span className="text-xl md:text-2xl font-black tracking-tight text-red-800">BITS Pilani</span>
                                </div>
                                <div className="flex items-center space-x-3 transition-transform hover:scale-110 cursor-pointer">
                                    <span className="text-2xl font-black text-[#a100ff]">&gt;</span>
                                    <span className="text-xl md:text-2xl font-bold tracking-tight text-[#000000]">accenture</span>
                                </div>
                                <div className="flex items-center space-x-3 transition-transform hover:scale-110 cursor-pointer">
                                    <GraduationCap className="w-8 h-8 text-indigo-900" />
                                    <span className="text-xl md:text-2xl font-bold font-sans text-indigo-900">NIT Trichy</span>
                                </div>
                                <div className="flex items-center space-x-3 transition-transform hover:scale-110 cursor-pointer">
                                    <img src="https://upload.wikimedia.org/wikipedia/commons/a/a0/Wipro_Primary_Logo_Color_RGB.svg" className="h-6 md:h-8 object-contain" alt="Wipro" />
                                </div>
                                <div className="flex items-center space-x-3 transition-transform hover:scale-110 cursor-pointer">
                                    <GraduationCap className="w-8 h-8 text-teal-800" />
                                    <span className="text-xl md:text-2xl font-bold font-serif text-teal-800">VIT Vellore</span>
                                </div>
                                <div className="flex items-center space-x-3 transition-transform hover:scale-110 cursor-pointer">
                                    <span className="text-xl md:text-2xl font-semibold tracking-wide text-[#007cc3]">Infosys</span>
                                </div>
                                <div className="flex items-center space-x-3 transition-transform hover:scale-110 cursor-pointer">
                                    <GraduationCap className="w-8 h-8 text-gray-800" />
                                    <span className="text-xl md:text-2xl font-bold font-serif text-gray-800">IIT Delhi</span>
                                </div>
                                <div className="flex items-center space-x-3 transition-transform hover:scale-110 cursor-pointer">
                                    <img src="https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg" className="h-6 md:h-7 pt-1 object-contain" alt="Amazon" />
                                </div>
                                <div className="flex items-center space-x-3 transition-transform hover:scale-110 cursor-pointer">
                                    <GraduationCap className="w-8 h-8 text-blue-700" />
                                    <span className="text-xl md:text-2xl font-black tracking-tighter text-blue-700">SRM University</span>
                                </div>
                                <div className="flex items-center space-x-3 transition-transform hover:scale-110 cursor-pointer">
                                    <img src="https://upload.wikimedia.org/wikipedia/commons/5/51/IBM_logo.svg" className="h-7 md:h-8 object-contain" alt="IBM" />
                                </div>
                                <div className="flex items-center space-x-3 transition-transform hover:scale-110 cursor-pointer">
                                    <GraduationCap className="w-8 h-8 text-orange-900" />
                                    <span className="text-xl md:text-2xl font-bold font-sans text-orange-900">DTU Delhi</span>
                                </div>
                              </React.Fragment>
                        ))}
                    </div>
                </div>
            </div>

            {/* Vision to Placement Workflow Strip (Clean Light Editorial Section) */}
            <section className="bg-white py-12 sm:py-16 md:py-20 border-b border-gray-200 overflow-x-clip">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    {/* Centered Editorial Callout Header - slides in from left and settles in place */}
                    <motion.div
                        initial={{ opacity: 0, x: -90 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
                        className="max-w-3xl mx-auto text-center space-y-3.5 sm:space-y-4 mb-10 sm:mb-12"
                    >
                        <div className="flex items-center justify-center gap-2 sm:gap-3">
                            <span className={`h-px w-4 sm:w-6 shrink-0 ${pageStyles[pageTheme].bgDark}`} />
                            <p className={`text-[10px] sm:text-[11px] font-bold tracking-[0.12em] sm:tracking-[0.2em] uppercase whitespace-nowrap transition-colors duration-500 ${isPaused ? pageStyles[pageTheme].syncText : 'text-blue-700'}`}>
                                Have a career goal in mind?
                            </p>
                            <span className={`h-px w-4 sm:w-6 shrink-0 ${pageStyles[pageTheme].bgDark}`} />
                        </div>
                        <h2 className="font-serif text-2xl sm:text-4xl lg:text-[42px] leading-[1.2] sm:leading-[1.15] font-normal text-blue-950 tracking-tight px-2 sm:px-0">
                            <TypewriterText
                                text="Let's bring your vision to life."
                                startDelay={800}
                                speed={85}
                                showCursor={false}
                            />
                        </h2>
                        <div className="pt-1 sm:pt-2">
                            <Link
                                to="/support"
                                className={`group relative overflow-hidden inline-flex items-center justify-center gap-2.5 px-6 py-3 border text-xs sm:text-sm font-semibold transition-all duration-500 active:scale-[0.98] hover:shadow-[0_10px_25px_-8px_rgba(30,58,138,0.45)] ${isPaused ? `${pageStyles[pageTheme].syncText} border-current hover:text-white` : 'text-blue-900 border-blue-900/35 hover:border-blue-800 hover:text-white'}`}
                            >
                                <span
                                    aria-hidden="true"
                                    className={`absolute inset-0 -translate-x-full group-hover:translate-x-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${isPaused ? (pageTheme === 'orange' ? 'bg-gradient-to-r from-orange-800 to-amber-700' : pageTheme === 'indigo' ? 'bg-gradient-to-r from-indigo-900 to-indigo-700' : 'bg-gradient-to-r from-blue-900 to-blue-700') : 'bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-700'}`}
                                />
                                <span
                                    aria-hidden="true"
                                    className="absolute inset-0 -translate-x-[160%] group-hover:translate-x-[220%] transition-transform duration-700 ease-out bg-gradient-to-r from-transparent via-white/25 to-transparent -skew-x-12 pointer-events-none"
                                />
                                <span className="relative z-10">Start a Conversation</span>
                                <ArrowUpRight className="relative z-10 w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                            </Link>
                        </div>
                    </motion.div>

                    {/* 3-Step Horizontal Text Row (Symmetrical centered stack on Android, 3-col on desktop) */}
                    <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8">
                        {[
                            {
                                num: '01',
                                title: 'Profile & Mapping',
                                desc: 'Share your academic record, projects, and let AI map your core career strengths.'
                            },
                            {
                                num: '02',
                                title: 'Drive & Shortlisting',
                                desc: 'Live eligibility matching, direct TPO circulars, and seamless recruiter interviews.'
                            },
                            {
                                num: '03',
                                title: 'Selection & Offer',
                                desc: 'Verified skill evaluations, digital offer acceptance, and onboarding tracking.'
                            }
                        ].map((step, stepIdx) => (
                            <motion.div
                                key={step.num}
                                initial={{ opacity: 0, x: -55 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                viewport={{ once: true, amount: 0.2 }}
                                transition={{ duration: 0.75, delay: 0.12 + stepIdx * 0.15, ease: [0.22, 1, 0.36, 1] }}
                                className="space-y-2.5 sm:space-y-3 text-center sm:text-left pb-5 border-b border-gray-100 last:border-b-0 last:pb-0 sm:border-b-0 sm:pb-0"
                            >
                                <div className="flex items-center justify-center sm:justify-start gap-3">
                                    <span className="h-px w-8 bg-blue-200 sm:hidden" />
                                    <span className={`font-serif text-xl sm:text-2xl leading-none font-normal transition-colors duration-500 ${isPaused ? pageStyles[pageTheme].syncText : 'text-blue-700'}`}>
                                        {step.num}
                                    </span>
                                    <span className="h-px w-8 sm:w-auto sm:flex-1 bg-blue-200" />
                                </div>
                                <h3 className="text-sm font-bold text-slate-900 tracking-wide">
                                    {step.title}
                                </h3>
                                <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed max-w-xs mx-auto sm:max-w-none sm:mx-0">
                                    {step.desc}
                                </p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Success Stories / Testimonials */}
            <motion.div initial={{ opacity: 0, y: 95 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }} id="tour-testimonials" className="bg-gray-50 py-20 border-t border-gray-100 overflow-x-clip">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center max-w-3xl mx-auto mb-16">
                        <h2 id="tour-testimonials-heading" className="text-sm font-bold tracking-widest text-black uppercase">
                            Success Stories
                        </h2>
                        <p className={`mt-4 text-sm font-normal italic leading-relaxed tracking-wide max-w-2xl mx-auto transition-colors duration-500 ${isPaused ? pageStyles[pageTheme].syncText : 'text-blue-900'}`}>
                            Don't just take our word for it. Discover how we're helping graduates land their dream roles and companies hire their next top performers.
                        </p>
                    </div>

                    
                    <div
                        className="max-w-5xl mx-auto"
                        onMouseLeave={() => setActiveTestimonial(null)}
                    >
                        {(() => {
                            const stories = [
                                {
                                    id: 'aryan',
                                    name: 'Aryan Sharma',
                                    role: 'Placed at TechCorp',
                                    img: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=facearea&facepad=2&w=150&h=150&q=60',
                                    quote: "Honestly, the platform made applying for jobs so much less stressful. It instantly flagged missing keywords in my resume before I applied, which ended up getting me my first big internship.",
                                    ring: 'ring-blue-500 border-blue-500'
                                },
                                {
                                    id: 'priya',
                                    name: 'Priya Reddy',
                                    role: 'Talent Acquisition, InnovateInc',
                                    img: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=facearea&facepad=2.2&w=150&h=150&q=60',
                                    quote: "We used to spend weeks filtering through unverified campus applications. Now, we just set our requirements and the system hands us a pipeline of vetted students ready for interviews.",
                                    ring: 'ring-amber-500 border-amber-500'
                                },
                                {
                                    id: 'manish',
                                    name: 'Dr. Manish Kumar',
                                    role: 'TPO Head, Global Institute',
                                    img: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=facearea&facepad=2&w=150&h=150&q=60',
                                    quote: "It completely modernized our placement cell. I can see exactly which companies are viewing our students' profiles and generate placement reports for the dean with one click.",
                                    ring: 'ring-emerald-500 border-emerald-500'
                                },
                                {
                                    id: 'rohan',
                                    name: 'Rohan Mehta',
                                    role: 'Software Engineer, CloudScale',
                                    img: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=facearea&facepad=2&w=150&h=150&q=60',
                                    quote: "The AI mock interviews and real-time drive alerts kept me ahead of every round. Going from campus prep to my final offer letter felt completely organized and transparent.",
                                    ring: 'ring-indigo-500 border-indigo-500'
                                },
                                {
                                    id: 'sneha',
                                    name: 'Sneha Verma',
                                    role: 'Data Analyst, FinEdge Labs',
                                    img: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=facearea&facepad=2&w=150&h=150&q=60',
                                    quote: "Skill-gap insights showed me the exact SQL and analytics projects I was missing. Within two months of fixing those gaps, I cleared three consecutive recruiter shortlists.",
                                    ring: 'ring-rose-500 border-rose-500'
                                }
                            ];
                            const selectedStory = stories.find((s) => s.id === activeTestimonial) || null;

                            return (
                                <>
                                    {/* Circular profile avatars only (no rectangular card wrapper) */}
                                    <div className="flex flex-wrap items-start justify-center gap-8 sm:gap-10 md:gap-14">
                                        {stories.map((story, idx) => {
                                            const isActive = activeTestimonial === story.id;
                                            return (
                                                <motion.button
                                                    key={story.id}
                                                    type="button"
                                                    initial={{ opacity: 0, y: 30, scale: 0.9 }}
                                                    whileInView={{ opacity: 1, y: 0, scale: 1 }}
                                                    viewport={{ once: true, amount: 0.2 }}
                                                    transition={{ duration: 0.65, delay: idx * 0.12, ease: [0.22, 1, 0.36, 1] }}
                                                    onMouseEnter={() => setActiveTestimonial(story.id)}
                                                    onFocus={() => setActiveTestimonial(story.id)}
                                                    onClick={() => setActiveTestimonial((prev) => (prev === story.id ? null : story.id))}
                                                    className="group flex flex-col items-center text-center cursor-pointer focus:outline-none"
                                                >
                                                    <div
                                                        className={`w-24 h-24 sm:w-28 sm:h-28 rounded-full p-1 transition-all duration-300 ${
                                                            isActive
                                                                ? `scale-110 ring-4 ring-offset-2 ring-offset-gray-50 shadow-xl ${story.ring}`
                                                                : 'border-2 border-white shadow-md hover:scale-105 hover:shadow-lg'
                                                        }`}
                                                    >
                                                        <img
                                                            src={story.img}
                                                            alt={story.name}
                                                            loading="lazy"
                                                            decoding="async"
                                                            className="w-full h-full object-cover rounded-full"
                                                        />
                                                    </div>
                                                    <h4 className={`mt-4 text-sm font-bold tracking-widest transition-colors duration-200 ${isActive ? 'text-blue-900' : 'text-black'}`}>
                                                        {story.name}
                                                    </h4>
                                                    <p className="mt-0.5 text-xs text-gray-500 font-normal italic max-w-[160px]">
                                                        {story.role}
                                                    </p>
                                                </motion.button>
                                            );
                                        })}
                                    </div>

                                    {/* Horizontal Quote Card Revealed on Hover / Tap */}
                                    <div className="min-h-[120px] mt-8 sm:mt-10 flex items-start justify-center">
                                        <AnimatePresence mode="wait">
                                            {selectedStory && (
                                                <motion.div
                                                    key={selectedStory.id}
                                                    initial={{ opacity: 0, x: -28, scale: 0.98 }}
                                                    animate={{ opacity: 1, x: 0, scale: 1 }}
                                                    exit={{ opacity: 0, x: 28, scale: 0.98 }}
                                                    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                                                    className="w-full max-w-3xl bg-white rounded-2xl border border-gray-200 shadow-lg px-6 py-5 sm:px-8 sm:py-6 flex flex-col sm:flex-row items-center gap-5 sm:gap-6 text-center sm:text-left"
                                                >
                                                    <img
                                                        src={selectedStory.img}
                                                        alt={selectedStory.name}
                                                        className={`w-16 h-16 rounded-full object-cover border-2 shrink-0 shadow-sm ${selectedStory.ring}`}
                                                    />
                                                    <div className="min-w-0 flex-1">
                                                        <p className="text-gray-700 italic leading-relaxed text-sm font-medium">
                                                            &ldquo;{selectedStory.quote}&rdquo;
                                                        </p>
                                                        <div className="mt-3 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 justify-center sm:justify-start">
                                                            <span className="text-xs font-bold tracking-widest text-black uppercase">
                                                                {selectedStory.name}
                                                            </span>
                                                            <span className="hidden sm:inline text-gray-300">|</span>
                                                            <span className="text-xs text-gray-500 italic">
                                                                {selectedStory.role}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                </>
                            );
                        })()}
                    </div>
                    {/* Unified Placement Ecosystem Card with Premium Hover Effects */}
                    <motion.div 
                        initial={{ opacity: 0, x: 85 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true, amount: 0.12 }}
                        transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
                        className="mt-12 md:mt-16 relative overflow-hidden rounded-none bg-[#07183d] border border-blue-900/50 hover:border-blue-400/60 shadow-[0_25px_60px_-15px_rgba(2,10,35,0.75)] hover:shadow-[0_30px_80px_-10px_rgba(2,10,35,0.95),0_0_50px_rgba(59,130,246,0.25)] transition-all duration-500 hover:-translate-y-1.5 group/card"
                    >
                        {/* Shimmering Top Accent Line on Card Hover */}
                        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-blue-400/0 group-hover/card:via-blue-400/80 to-transparent transition-all duration-700 pointer-events-none z-20" />

                        {/* Ambient royal dark blue & warm radial glow */}
                        <div className="absolute top-1/2 left-[60%] -translate-x-1/2 -translate-y-1/2 w-[540px] h-[380px] bg-gradient-to-r from-blue-600/25 via-indigo-500/15 to-transparent blur-3xl pointer-events-none rounded-full group-hover/card:from-blue-500/35 group-hover/card:scale-110 transition-all duration-700" />
                        <div className="absolute top-0 right-0 w-80 h-80 bg-blue-500/10 group-hover/card:bg-blue-400/20 blur-2xl pointer-events-none rounded-full transition-all duration-700" />

                        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-12 items-center p-5 sm:p-10 md:p-14 lg:p-16">
                            {/* Left Column: Heading, Description & Action */}
                            <div className="lg:col-span-6 flex flex-col items-start max-w-xl">
                                <h3 className="text-2xl sm:text-3xl md:text-4xl lg:text-[40px] font-serif font-bold text-white group-hover/card:text-amber-50/95 tracking-tight leading-[1.15] transition-colors duration-300">
                                    Who should enroll?
                                </h3>
                                <p className="mt-2.5 sm:mt-4 md:mt-5 text-xs sm:text-sm md:text-base text-zinc-300 font-normal leading-relaxed">
                                    An integrated campus placement ecosystem designed for every stakeholder — empowering students, faculty mentors, placement officers, and corporate recruiters.
                                </p>
                                <button 
                                    onClick={() => { setActiveWorkflowRole('student'); setShowWorkflowModal(true); }}
                                    className="mt-4 sm:mt-6 md:mt-8 px-5 py-2 sm:px-6 sm:py-2.5 rounded-full border border-white/40 hover:border-amber-300 text-white hover:text-amber-200 text-xs sm:text-sm font-medium tracking-wide transition-all duration-300 hover:bg-amber-400/10 hover:shadow-[0_0_20px_rgba(242,206,133,0.25)] active:scale-95 inline-flex items-center gap-2 group cursor-pointer"
                                >
                                    <span>How it works</span>
                                    <ArrowRight className="w-4 h-4 text-amber-300 group-hover:translate-x-1 transition-transform" />
                                </button>
                            </div>

                            {/* Right Column: 2x2 Grid of Students, Faculty, TPO, Recruiter */}
                            <div className="lg:col-span-6 w-full max-w-md mx-auto lg:max-w-none grid grid-cols-2">
                                {/* Top-Left: Students */}
                                <button 
                                    onClick={() => { setActiveWorkflowRole('student'); setShowWorkflowModal(true); }}
                                    className="border-r border-b border-white/15 py-3.5 px-3 sm:py-6 md:py-8 sm:px-6 flex items-center justify-center cursor-pointer group hover:bg-amber-400/[0.08] hover:shadow-[inset_0_0_30px_rgba(242,206,133,0.12)] transition-all duration-300"
                                >
                                    <span className="font-serif font-bold text-base sm:text-xl md:text-2xl lg:text-3xl tracking-tight text-[#F2CE85] group-hover:text-[#FFE3A8] drop-shadow-[0_2px_12px_rgba(242,206,133,0.25)] group-hover:drop-shadow-[0_4px_22px_rgba(242,206,133,0.5)] select-none group-hover:scale-105 transition-all duration-300">
                                        Students
                                    </span>
                                </button>

                                {/* Top-Right: Faculty */}
                                <button 
                                    onClick={() => { setActiveWorkflowRole('faculty'); setShowWorkflowModal(true); }}
                                    className="border-b border-white/15 py-3.5 px-3 sm:py-6 md:py-8 sm:px-6 flex items-center justify-center cursor-pointer group hover:bg-amber-400/[0.08] hover:shadow-[inset_0_0_30px_rgba(242,206,133,0.12)] transition-all duration-300"
                                >
                                    <span className="font-serif font-bold text-base sm:text-xl md:text-2xl lg:text-3xl tracking-tight text-[#F2CE85] group-hover:text-[#FFE3A8] drop-shadow-[0_2px_12px_rgba(242,206,133,0.25)] group-hover:drop-shadow-[0_4px_22px_rgba(242,206,133,0.5)] select-none group-hover:scale-105 transition-all duration-300">
                                        Faculty
                                    </span>
                                </button>

                                {/* Bottom-Left: TPO */}
                                <button 
                                    onClick={() => { setActiveWorkflowRole('tpo'); setShowWorkflowModal(true); }}
                                    className="border-r border-white/15 py-3.5 px-3 sm:py-6 md:py-8 sm:px-6 flex items-center justify-center cursor-pointer group hover:bg-amber-400/[0.08] hover:shadow-[inset_0_0_30px_rgba(242,206,133,0.12)] transition-all duration-300"
                                >
                                    <span className="font-serif font-bold text-base sm:text-xl md:text-2xl lg:text-3xl tracking-tight text-[#F2CE85] group-hover:text-[#FFE3A8] drop-shadow-[0_2px_12px_rgba(242,206,133,0.25)] group-hover:drop-shadow-[0_4px_22px_rgba(242,206,133,0.5)] select-none group-hover:scale-105 transition-all duration-300">
                                        TPO
                                    </span>
                                </button>

                                {/* Bottom-Right: Recruiter */}
                                <button 
                                    onClick={() => { setActiveWorkflowRole('recruiter'); setShowWorkflowModal(true); }}
                                    className="py-3.5 px-3 sm:py-6 md:py-8 sm:px-6 flex items-center justify-center cursor-pointer group hover:bg-amber-400/[0.08] hover:shadow-[inset_0_0_30px_rgba(242,206,133,0.12)] transition-all duration-300"
                                >
                                    <span className="font-serif font-bold text-base sm:text-xl md:text-2xl lg:text-3xl tracking-tight text-[#F2CE85] group-hover:text-[#FFE3A8] drop-shadow-[0_2px_12px_rgba(242,206,133,0.25)] group-hover:drop-shadow-[0_4px_22px_rgba(242,206,133,0.5)] select-none group-hover:scale-105 transition-all duration-300">
                                        Recruiter
                                    </span>
                                </button>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </motion.div>

            {/* FAQ Section */}
            <motion.section 
                initial={{ opacity: 0, y: 95 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
                className="py-24 bg-slate-50 relative overflow-hidden"
            >
                <div className="max-w-4xl mx-auto px-4 md:px-8 relative z-10">
                    <div className="text-center max-w-3xl mx-auto mb-16">
                        <h2 className="text-sm font-bold tracking-widest text-black uppercase">
                            Frequently Asked Questions
                        </h2>
                        <p className={`mt-4 text-sm font-normal italic leading-relaxed tracking-wide max-w-2xl mx-auto transition-colors duration-500 ${isPaused ? pageStyles[pageTheme].syncText : 'text-blue-900'}`}>
                            Everything you need to know about CareerSync and how it can accelerate your placement journey.
                        </p>
                    </div>

                    <div className="space-y-4">
                        {faqs.map((faq, index) => (
                            <div 
                                key={index} 
                                className={`group relative border rounded-2xl overflow-hidden transition-all duration-500 cursor-pointer ${openFaq === index ? 'bg-white border-blue-900/20 shadow-[0_8px_30px_-10px_rgba(30,58,138,0.25)] scale-[1.01]' : 'bg-white/80 border-gray-100 shadow-sm hover:shadow-md hover:border-blue-900/30 hover:-translate-y-1'}`}
                            >
                                <div className={`absolute top-0 left-0 h-full w-1.5 bg-gradient-to-b from-blue-800 to-blue-950 transition-all duration-500 ${openFaq === index ? 'opacity-100' : 'opacity-0 group-hover:opacity-40'}`}></div>
                                <button
                                    onClick={() => setOpenFaq(openFaq === index ? null : index)}
                                    className="w-full px-7 py-6 flex items-center justify-between text-left focus:outline-none"
                                >
                                    <span className={`font-bold text-sm md:text-base tracking-tight pr-4 transition-colors duration-300 ${openFaq === index ? 'text-blue-900' : 'text-gray-900 group-hover:text-blue-900'}`}>
                                        {faq.question}
                                    </span>
                                    <div className={`flex items-center justify-center w-8 h-8 rounded-full transition-all duration-500 flex-shrink-0 ${openFaq === index ? 'bg-blue-900 text-white rotate-180 shadow-md shadow-blue-900/30' : 'bg-gray-50 text-gray-400 group-hover:bg-blue-900/10 group-hover:text-blue-900'}`}>
                                        <ChevronDown className="w-4 h-4 stroke-[3]" />
                                    </div>
                                </button>
                                <AnimatePresence>
                                    {openFaq === index && (
                                        <motion.div
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: "auto", opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            transition={{ duration: 0.3, ease: "easeInOut" }}
                                        >
                                            <div className={`px-6 pb-6 border-t border-blue-100/50 pt-4 text-sm font-normal italic leading-relaxed tracking-wide transition-colors duration-500 ${isPaused ? pageStyles[pageTheme].syncText : 'text-blue-900'}`}>
                                                {faq.answer}
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        ))}
                    </div>
                </div>
            </motion.section>

            {/* Career With Us Section */}
            <section className="bg-[#f6f7f9] border-t border-slate-200/80 py-16 lg:py-20 overflow-x-clip">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                    <motion.h2
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                        className="text-center text-xl sm:text-2xl font-bold tracking-[0.06em] text-slate-800 uppercase mb-10 sm:mb-12"
                    >
                        Career With Us
                    </motion.h2>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                        <motion.div
                            initial={{ opacity: 0, x: -35 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true, amount: 0.15 }}
                            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                            className="lg:col-span-6 flex items-center justify-center"
                        >
                            <img
                                src="/career-with-us.png"
                                alt="Join the CareerSync Team"
                                loading="lazy"
                                decoding="async"
                                className="w-full max-w-lg h-auto object-contain select-none"
                            />
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, x: 35 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true, amount: 0.15 }}
                            transition={{ duration: 0.75, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                            className="lg:col-span-6 space-y-8 text-left"
                        >
                            <p className="text-[15px] sm:text-base text-slate-600 leading-relaxed">
                                We are committed to quality and integrity, and strongly believe the success of our students depends greatly on the competence and attitude of our experts. If you feel that you have the right mindset and also passion and dedication, do contact us. We always welcome fresh talent.
                            </p>

                            <div className="space-y-2">
                                <p className="text-[15px] text-slate-700 leading-relaxed">
                                    To become a part of CareerSync Team, please send your resume to
                                </p>
                                <a
                                    href="mailto:talent@careersync.com"
                                    className="inline-flex items-center gap-2 text-sm sm:text-[15px] font-semibold text-indigo-700 hover:text-indigo-900 hover:underline transition-colors"
                                >
                                    <Mail className="w-4 h-4 shrink-0" />
                                    <span>talent@careersync.com</span>
                                </a>
                            </div>
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* CTA Banner Styled like Hero */}
            <motion.div initial={{ opacity: 0, scale: 0.92, y: 40 }} whileInView={{ opacity: 1, scale: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }} className={`group/cta mt-8 sm:mt-16 mx-4 sm:mx-8 lg:mx-16 rounded-2xl sm:rounded-3xl overflow-hidden shadow-xl mb-12 sm:mb-20 relative transition-all duration-700 hover:scale-[1.02] hover:shadow-2xl focus:shadow-2xl h-[280px] sm:h-[360px] md:h-[450px]`}>
                
                {/* 1. Full screen background image */}
                <div 
                    className="absolute inset-0 bg-cover bg-center bg-no-repeat z-0 transition-transform duration-1000 group-hover/cta:scale-110"
                    style={{ backgroundImage: `url(https://images.unsplash.com/photo-1522071820081-009f0129c71c?q=60&w=1280&auto=format&fit=crop)` }}
                ></div>

                {/* 2. Left white gradient overlay for readability */}
                <div className="absolute inset-0 bg-gradient-to-r from-white via-white/95 to-transparent z-10 w-full sm:w-2/3 md:w-1/2"></div>

                {/* 3. Right dark diagonal polygon (matching Hero slide 1 style) */}
                <div className="hidden md:block absolute top-0 right-0 h-full w-1/2 bg-[#020817] z-10" style={{ clipPath: 'polygon(15% 0, 100% 0, 100% 100%, 0% 100%)' }}>
                    {/* Top Right Little Quote */}
                            <div className="absolute top-24 right-16 lg:right-20 z-20 opacity-70 text-right pointer-events-none">
                                <p className={`text-lg md:text-xl font-bold leading-relaxed tracking-wide drop-shadow-md ${currentSlide === 0 ? 'text-blue-400' : currentSlide === 1 ? 'text-indigo-300' : 'text-orange-400'}`}>
                                    {currentSlide === 0 ? '"Your professional journey begins here."' : currentSlide === 1 ? '"Accelerate your career growth today."' : '"Unlock your true professional potential."'}
                                </p>
                            </div>
                            {/* Background Watermark Icon */}
                            <div className="absolute inset-0 flex items-center justify-center opacity-5 pointer-events-none overflow-hidden z-0 pl-16">
                                <GraduationCap className="w-96 h-96 text-white transform rotate-12 scale-150" strokeWidth={0.8} />
                            </div>
                            <div className="absolute inset-0 flex flex-col justify-center items-start pl-12 lg:pl-16 pr-6 text-white z-10">
                        <ul className="space-y-5">
                            <li className="flex items-center space-x-4">
                                <span className="bg-blue-600/20 text-blue-400 p-2 rounded-full"><CheckCircle className="w-5 h-5" /></span>
                                <span className="text-gray-100 font-medium tracking-wide">AI-Driven Profile Matching</span>
                            </li>
                            <li className="flex items-center space-x-4">
                                <span className="bg-blue-600/20 text-blue-400 p-2 rounded-full"><CheckCircle className="w-5 h-5" /></span>
                                <span className="text-gray-100 font-medium tracking-wide">Verified Academic Records</span>
                            </li>
                            <li className="flex items-center space-x-4">
                                <span className="bg-blue-600/20 text-blue-400 p-2 rounded-full"><CheckCircle className="w-5 h-5" /></span>
                                <span className="text-gray-100 font-medium tracking-wide">Instant Corporate Connect</span>
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="absolute inset-0 px-5 sm:px-8 md:px-12 lg:px-20 py-6 sm:py-10 md:py-16 flex flex-col justify-center z-20">
                    <div className="w-full md:w-1/2 lg:w-[38%] max-w-lg">
                        <h2 className="text-2xl sm:text-3xl md:text-5xl font-extrabold text-gray-900 leading-tight mb-2 sm:mb-4 md:mb-6 tracking-tight">
                            Start Connecting<br className="hidden sm:inline" /> With Industry<br className="hidden sm:inline" /> Today
                        </h2>
                        
                        <p className="text-xs sm:text-sm md:text-base text-gray-600 font-medium leading-relaxed tracking-wide mb-3 sm:mb-6 md:mb-8 line-clamp-2 sm:line-clamp-none">
                            CareerSync bridges the gap between ambition and opportunity. Empower your future with AI-driven insights and instant access to a verified talent pool.
                        </p>
                        
                        <Link to="/register" className={`inline-flex items-center text-white font-semibold px-5 py-2.5 sm:px-8 sm:py-4 text-xs sm:text-sm md:text-base rounded-full shadow-xl transition-all duration-300 transform hover:-translate-y-1 bg-blue-900 hover:bg-blue-800 hover:shadow-2xl focus:shadow-2xl`}>
                            <span>Get Started Now</span>
                            <ArrowRight className="w-4 h-4 md:w-5 md:h-5 ml-1.5 md:ml-2" />
                        </Link>
                    </div>
                </div>
            </motion.div>

        </motion.div>

        {/* Global Persistent Floating AI Chatbot */}

                {/* AI Chatbot Window */}
                <AnimatePresence>
                    {isChatOpen && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className="fixed bottom-4 sm:bottom-6 md:bottom-24 right-4 sm:right-6 md:right-12 w-[calc(100vw-2rem)] sm:w-80 md:w-96 max-h-[min(520px,calc(100dvh-7rem))] bg-white z-[150] rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.25)] border border-gray-100 overflow-hidden flex flex-col"
                        >
                            {/* Chat Header */}
                            <div className={`p-4 flex justify-between items-center bg-gradient-to-r ${heroSlides[currentSlide].gradient}`}>
                                <div className="flex items-center space-x-2">
                                    <div className="bg-white p-1.5 rounded-full shadow-sm">
                                        <Bot className={`w-4 h-4 ${['text-[#020817]', 'text-[#431407]', 'text-blue-800'][currentSlide]}`} />
                                    </div>
                                    <span className={`font-bold text-white tracking-tight px-3 py-1 rounded-md text-sm shadow-sm transition-colors duration-500 ${currentSlide === 0 ? 'bg-[#020817]' : currentSlide === 1 ? 'bg-[#431407]' : 'bg-blue-800'}`}>CareerSync Assistant</span>
                                </div>
                                <button onClick={() => { 
                                    // If chat was ended, wipe history so it starts fresh next time
                                    if (messages.length > 0 && messages[messages.length - 1].text.includes("Thank you for connecting")) {
                                        setMessages([
                                            { sender: 'bot', text: "Hello. I am your specialized <b>CareerSync Assistant</b>.<br/><br/>I am here to help you navigate the platform, discover top jobs, and manage placements. How can I assist you today?" }
                                        ]);
                                    }
                                    setIsChatOpen(false); 
                                    setIsPaused(false); 
                                }} className="text-gray-800 hover:bg-black/10 p-1 rounded-full transition">
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                            
                            {/* Chat Body */}
                            <div ref={chatBodyRef} className="h-72 p-4 bg-gray-50 overflow-y-auto flex flex-col space-y-4">
                                <div className="text-xs text-center text-gray-400 font-medium my-1">Today</div>
                                {messages.map((msg, idx) => (
                                    <React.Fragment key={idx}>
                                        <div className={`p-3 rounded-2xl text-sm leading-relaxed shadow-sm max-w-[85%] ${msg.sender === 'user' ? 'bg-gray-800 text-white self-end rounded-tr-sm' : 'bg-white border border-gray-100 text-gray-700 self-start rounded-tl-sm'}`}>
                                            {msg.sender === 'user' ? (
                                                msg.text.split('\n').map((line, i) => (
                                                    <React.Fragment key={i}>
                                                        {line}
                                                        {i !== msg.text.split('\n').length - 1 && <br />}
                                                    </React.Fragment>
                                                ))
                                            ) : (
                                                <div dangerouslySetInnerHTML={{ __html: msg.text }} />
                                            )}
                                        </div>
                                        {msg.sender === 'bot' && idx === 0 && (
                                            <div className="grid grid-cols-3 gap-2 w-full max-w-[95%] self-start mt-2">
                                                {quickQueries.map((query, i) => (
                                                    <button 
                                                        key={i}
                                                        type="button"
                                                        disabled={isTyping}
                                                        onClick={() => handleSendMessage(null, query)}
                                                        className="text-[10px] px-1 py-1.5 bg-white border border-blue-500 text-blue-600 font-semibold rounded-lg shadow-sm hover:bg-blue-600 hover:text-white transition-colors disabled:opacity-50 flex items-center justify-center text-center leading-tight whitespace-normal"
                                                    >
                                                        {query}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                        {msg.sender === 'bot' && idx > 0 && idx === messages.length - 1 && !isTyping && !msg.text.includes("Thank you for connecting") && (
                                            <button 
                                                onClick={() => {
                                                    setMessages(prev => [...prev, { sender: 'bot', text: "Thank you for connecting with CareerSync! Have a great day." }]);
                                                }}
                                                className="flex items-center space-x-1 text-[10px] text-red-500 hover:text-white hover:bg-red-500 transition-all duration-200 mt-2 mb-2 self-start bg-white border border-red-500 rounded-full px-3 py-1.5 outline-none shadow-sm"
                                            >
                                                <X className="w-3 h-3" />
                                                <span className="font-medium tracking-wide">Close Chat</span>
                                            </button>
                                        )}
                                    </React.Fragment>
                                ))}
                                {isTyping && (
                                    <div className="bg-white p-4 rounded-2xl rounded-tl-sm border border-gray-100 shadow-sm self-start flex items-center space-x-1">
                                        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                                        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                                        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                                    </div>
                                )}
                                <div ref={chatEndRef} />
                            </div>
                            
                            
                            {/* Chat Input or Placeholder Banners */}
                              {messages.length > 0 && messages[messages.length - 1].text.includes("Thank you for connecting") ? (
                                  <div className="p-4 border-t border-gray-100 bg-gray-50 flex items-center justify-center text-center">
                                      <p className="text-[10px] text-gray-400 font-light tracking-wider">Chat closed. I hope your queries were resolved.</p>
                                  </div>
                              ) : messages.length === 1 ? (
                                  <div className="p-4 border-t border-gray-100 bg-gray-50 flex items-center justify-center text-center">
                                      <p className="text-[10px] text-gray-400 font-light tracking-wider">No conversation. Click on an icon above to proceed to chat.</p>
                                  </div>
                              ) : (
                                  <form onSubmit={(e) => handleSendMessage(e)} className="p-3 border-t border-gray-100 bg-white flex items-center space-x-2">
                                      <input 
                                          type="text" 
                                          value={chatInput}
                                          onChange={(e) => setChatInput(e.target.value)}
                                          placeholder="Ask me anything..." 
                                          className="flex-1 bg-gray-100 border-transparent focus:bg-white focus:border-gray-300 focus:ring-0 rounded-full px-4 py-2 text-sm transition outline-none" 
                                      />
                                      <button type="submit" disabled={!chatInput.trim() || isTyping} className={`p-2 rounded-full text-white shadow-md hover:shadow-lg transition disabled:opacity-50 disabled:cursor-not-allowed ${['bg-blue-600 hover:bg-blue-700', 'bg-indigo-600 hover:bg-indigo-700', 'bg-amber-800 hover:bg-amber-900'][currentSlide]}`}>
                                          <ArrowRight className="w-4 h-4" />
                                      </button>
                                  </form>
                              )}
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* On-Screen Feedback Card */}
                <AnimatePresence>
                    {isFeedbackOpen && (
                        <motion.div
                            initial={{ opacity: 0, y: 18, scale: 0.94 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 18, scale: 0.94 }}
                            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                            className="fixed bottom-16 sm:bottom-20 md:bottom-24 right-4 sm:right-6 md:right-24 w-[calc(100vw-2rem)] sm:w-[360px] max-h-[calc(100dvh-7rem)] bg-white rounded-2xl shadow-[0_24px_60px_-12px_rgba(15,23,42,0.35)] border border-slate-200 overflow-hidden z-[160] flex flex-col"
                        >
                            {/* Card Header */}
                            <div className="px-5 py-4 bg-[#374151] text-white flex items-center justify-between gap-3">
                                <div>
                                    <h3 className="text-sm font-bold tracking-tight">Share Your Feedback</h3>
                                    <p className="text-[11px] text-slate-300 mt-0.5">Help us make CareerSync better for you.</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsFeedbackOpen(false);
                                        if (feedbackStatus === 'success') setFeedbackStatus('idle');
                                    }}
                                    aria-label="Close feedback card"
                                    className="p-1.5 rounded-full hover:bg-white/15 transition-colors cursor-pointer"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>

                            {/* Card Body */}
                            <div className="p-5 overflow-y-auto">
                                {feedbackStatus === 'success' ? (
                                    <div className="py-6 text-center space-y-3">
                                        <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto">
                                            <CheckCircle className="w-6 h-6 text-emerald-600" />
                                        </div>
                                        <h4 className="text-base font-bold text-slate-900">Thank you for your feedback!</h4>
                                        <p className="text-xs text-slate-500 leading-relaxed max-w-[260px] mx-auto">
                                            We appreciate you taking the time to share your thoughts with the CareerSync team.
                                        </p>
                                        <div className="pt-2 flex items-center justify-center gap-2.5">
                                            <button
                                                type="button"
                                                onClick={() => setFeedbackStatus('idle')}
                                                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                                            >
                                                Send Another
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setIsFeedbackOpen(false);
                                                    setFeedbackStatus('idle');
                                                }}
                                                className="px-4 py-2 text-xs font-semibold text-white bg-[#4034be] hover:bg-[#352aa3] rounded-lg transition-colors cursor-pointer"
                                            >
                                                Done
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <form onSubmit={handleFeedbackSubmit} className="space-y-3.5">
                                        {feedbackError && (
                                            <div className="px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-medium">
                                                {feedbackError}
                                            </div>
                                        )}
                                        {/* Rating */}
                                        <div>
                                            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                                                Rate your experience
                                            </label>
                                            <div className="flex items-center gap-1.5">
                                                {[1, 2, 3, 4, 5].map((star) => (
                                                    <button
                                                        key={star}
                                                        type="button"
                                                        onClick={() => setFeedbackRating(star)}
                                                        aria-label={`Rate ${star} stars`}
                                                        className="p-1 transition-transform hover:scale-110 cursor-pointer"
                                                    >
                                                        <Star
                                                            className={`w-5 h-5 ${
                                                                star <= feedbackRating
                                                                    ? 'fill-amber-400 text-amber-400'
                                                                    : 'text-slate-300'
                                                            }`}
                                                        />
                                                    </button>
                                                ))}
                                                <span className="ml-1 text-xs font-semibold text-slate-500">
                                                    {feedbackRating > 0 ? `${feedbackRating}/5` : 'Tap to rate'}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Category Pills */}
                                        <div>
                                            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                                                Category
                                            </label>
                                            <div className="flex flex-wrap gap-1.5">
                                                {['General Feedback', 'Bug Report', 'Feature Request', 'UI / Design'].map((cat) => (
                                                    <button
                                                        key={cat}
                                                        type="button"
                                                        onClick={() => setFeedbackData((prev) => ({ ...prev, category: cat }))}
                                                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                                                            feedbackData.category === cat
                                                                ? 'bg-[#374151] text-white border-[#374151]'
                                                                : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
                                                        }`}
                                                    >
                                                        {cat}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Name & Email (Required) */}
                                        <div className="grid grid-cols-2 gap-2.5">
                                            <div>
                                                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                                                    Name <span className="text-rose-500">*</span>
                                                </label>
                                                <input
                                                    type="text"
                                                    required
                                                    value={feedbackData.name}
                                                    onChange={(e) => setFeedbackData((prev) => ({ ...prev, name: e.target.value }))}
                                                    placeholder="Your name"
                                                    className="w-full px-3 py-2 text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                                                    Email <span className="text-rose-500">*</span>
                                                </label>
                                                <input
                                                    type="email"
                                                    required
                                                    value={feedbackData.email}
                                                    onChange={(e) => setFeedbackData((prev) => ({ ...prev, email: e.target.value }))}
                                                    placeholder="Your email"
                                                    className="w-full px-3 py-2 text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                                                />
                                            </div>
                                        </div>

                                        {/* Message */}
                                        <div>
                                            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                                                Message <span className="text-rose-500">*</span>
                                            </label>
                                            <textarea
                                                rows={3}
                                                required
                                                value={feedbackData.message}
                                                onChange={(e) => setFeedbackData((prev) => ({ ...prev, message: e.target.value }))}
                                                placeholder="Tell us what you think or what we can improve..."
                                                className="w-full px-3 py-2 text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                                            />
                                        </div>

                                        <button
                                            type="submit"
                                            disabled={feedbackStatus === 'submitting' || !feedbackData.name.trim() || !feedbackData.email.trim() || !feedbackData.message.trim()}
                                            className="w-full py-2.5 px-4 rounded-xl bg-[#4034be] hover:bg-[#352aa3] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer"
                                        >
                                            <Send className="w-3.5 h-3.5" />
                                            <span>{feedbackStatus === 'submitting' ? 'Submitting...' : 'Submit Feedback'}</span>
                                        </button>
                                    </form>
                                )}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Hero Floating Action Stack (Bottom Right) */}
                <AnimatePresence>
                {!isChatOpen && (
                    <motion.div
                        initial={{ scale: 0.85, opacity: 0, y: 16 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.85, opacity: 0, y: 16 }}
                        transition={{ delay: 0.1, type: "spring", stiffness: 220, damping: 20 }}
                        className="fixed bottom-16 sm:bottom-20 md:bottom-24 right-4 sm:right-6 md:right-8 z-[150] flex flex-col items-center gap-3"
                    >
                        {/* 1. Top: Dark Slate Feedback Icon (opens on-screen card) */}
                        <button
                            type="button"
                            onClick={() => {
                                setShowQuickSettings(false);
                                setIsFeedbackOpen((prev) => !prev);
                            }}
                            aria-label="Send Feedback"
                            aria-expanded={isFeedbackOpen}
                            className={`relative w-12 h-12 sm:w-[50px] sm:h-[50px] rounded-full bg-[#4b5563] hover:bg-[#3e4754] text-white shadow-[0_6px_18px_-2px_rgba(75,85,99,0.45)] hover:shadow-[0_10px_24px_-2px_rgba(75,85,99,0.55)] transition-all duration-300 hover:scale-110 flex items-center justify-center group cursor-pointer ${isFeedbackOpen ? 'ring-2 ring-offset-2 ring-[#4b5563]' : ''}`}
                        >
                            {!isFeedbackOpen && (
                                <span className="absolute right-full mr-3 top-1/2 -translate-y-1/2 bg-gray-900 text-white text-[11px] font-medium px-2.5 py-1 rounded-md opacity-0 group-hover:opacity-100 group-focus:opacity-100 transition-opacity whitespace-nowrap pointer-events-none shadow-lg">
                                    Feedback
                                </span>
                            )}
                            <svg className="w-[22px] h-[22px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8l-4 3.2V17H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" />
                                <circle cx="8.5" cy="11" r="0.9" fill="currentColor" stroke="none" />
                                <circle cx="12" cy="11" r="0.9" fill="currentColor" stroke="none" />
                                <circle cx="15.5" cy="11" r="0.9" fill="currentColor" stroke="none" />
                            </svg>
                        </button>

                        {/* 2. Middle: Blue Settings Gear Icon */}
                        <div className="relative">
                            <AnimatePresence>
                                {showQuickSettings && (
                                    <motion.div
                                        initial={{ opacity: 0, x: 10, scale: 0.95 }}
                                        animate={{ opacity: 1, x: 0, scale: 1 }}
                                        exit={{ opacity: 0, x: 10, scale: 0.95 }}
                                        transition={{ duration: 0.18 }}
                                        className="absolute right-full mr-3 top-1/2 -translate-y-1/2 w-48 bg-white border border-slate-200 rounded-xl shadow-xl p-2 z-20"
                                    >
                                        <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                            Quick Settings
                                        </p>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setIsPaused((prev) => !prev);
                                                setShowQuickSettings(false);
                                            }}
                                            className="w-full text-left px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                                        >
                                            {isPaused ? 'Resume Hero Slides' : 'Pause Hero Slides'}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setShowCookieConsent(true);
                                                setShowQuickSettings(false);
                                            }}
                                            className="w-full text-left px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                                        >
                                            Cookie Preferences
                                        </button>
                                        <Link
                                            to="/support?view=support"
                                            onClick={() => setShowQuickSettings(false)}
                                            className="block w-full text-left px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                                        >
                                            Help Center
                                        </Link>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            <button
                                type="button"
                                onClick={() => {
                                    setIsFeedbackOpen(false);
                                    setShowQuickSettings((prev) => !prev);
                                }}
                                aria-label="Quick Settings"
                                aria-expanded={showQuickSettings}
                                className="relative w-12 h-12 sm:w-[50px] sm:h-[50px] rounded-full bg-[#0084cf] hover:bg-[#0071b3] text-white shadow-[0_6px_18px_-2px_rgba(0,132,207,0.45)] hover:shadow-[0_10px_24px_-2px_rgba(0,132,207,0.55)] transition-all duration-300 hover:scale-110 flex items-center justify-center group"
                            >
                                {!showQuickSettings && (
                                    <span className="absolute right-full mr-3 top-1/2 -translate-y-1/2 bg-gray-900 text-white text-[11px] font-medium px-2.5 py-1 rounded-md opacity-0 group-hover:opacity-100 group-focus:opacity-100 transition-opacity whitespace-nowrap pointer-events-none shadow-lg">
                                        Quick Settings
                                    </span>
                                )}
                                <Settings className={`w-[23px] h-[23px] stroke-[1.85] transition-transform duration-300 ${showQuickSettings ? 'rotate-90' : 'group-hover:rotate-45'}`} />
                            </button>
                        </div>

                        {/* 3. Bottom: Indigo-Violet CareerSync AI Assistant Icon */}
                        <button
                            type="button"
                            aria-label="CareerSync AI Assistant"
                            onClick={() => {
                                setShowQuickSettings(false);
                                setIsFeedbackOpen(false);
                                setIsChatOpen(true);
                                setIsPaused(true);
                            }}
                            className="relative w-12 h-12 sm:w-[52px] sm:h-[52px] rounded-full bg-[#4034be] hover:bg-[#352aa3] text-white shadow-[0_8px_22px_-2px_rgba(64,52,190,0.55)] hover:shadow-[0_12px_28px_-2px_rgba(64,52,190,0.65)] transition-all duration-300 hover:scale-110 flex items-center justify-center group"
                        >
                            <span className="absolute right-full mr-3 top-1/2 -translate-y-1/2 bg-gray-900 text-white text-[11px] font-medium px-2.5 py-1 rounded-md opacity-0 group-hover:opacity-100 group-focus:opacity-100 transition-opacity whitespace-nowrap pointer-events-none shadow-lg">
                                CareerSync Assistant
                            </span>
                            <svg className="w-[26px] h-[26px]" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                                {/* Top handle arc */}
                                <path d="M10.5 7.5V6.2C10.5 4.98 11.48 4 12.7 4h2.6c1.22 0 2.2.98 2.2 2.2v1.3" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
                                {/* Filled rounded bot speech bubble */}
                                <path d="M8.5 7.5h11a4.5 4.5 0 0 1 4.5 4.5v4.5a4.5 4.5 0 0 1-4.5 4.5h-6.6l-4.2 3.1a.6.6 0 0 1-.95-.48V20.8A4.5 4.5 0 0 1 4 16.5V12a4.5 4.5 0 0 1 4.5-4.5z" fill="currentColor" />
                                {/* Two vertical pill eyes matching the reference icon */}
                                <rect x="10.2" y="12" width="2.4" height="4.5" rx="1.2" fill="#4034be" />
                                <rect x="15.4" y="12" width="2.4" height="4.5" rx="1.2" fill="#4034be" />
                            </svg>
                        </button>
                    </motion.div>
                )}
                </AnimatePresence>

        {/* Professional Cookie Consent Banner (Horizontal) */}
        <AnimatePresence>
            {showCookieConsent && (
                <motion.div
                    initial={{ opacity: 0, y: 50, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 20, scale: 0.95 }}
                    transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                    className="fixed bottom-2 md:bottom-6 left-1/2 -translate-x-1/2 z-[100] w-[94%] md:w-[calc(100%-48px)] max-w-4xl bg-white border border-gray-200 shadow-[0_20px_40px_rgba(0,0,0,0.12)] rounded-sm md:rounded-2xl px-4 py-3 md:px-6 md:py-4 flex flex-col md:flex-row items-center justify-between gap-3 md:gap-6"
                >
                    <button onClick={() => setShowCookieConsent(false)} className="absolute top-2 right-2 md:hidden text-gray-400 hover:text-gray-600 p-1"><X className="w-4 h-4" /></button>
                      <div className="flex items-center gap-4 flex-1">
                        <div className="flex-shrink-0 w-8 h-8 md:w-10 md:h-10 bg-gray-100 rounded-full flex items-center justify-center">
                            <Cookie className="w-4 h-4 md:w-5 md:h-5 text-gray-700" />
                        </div>
                        <div>
                            <h3 className="text-gray-900 font-bold text-xs md:text-sm tracking-tight m-0">We value your privacy</h3>
                            <p className="text-gray-500 text-[10px] md:text-xs leading-snug md:leading-relaxed m-0 mt-0.5 md:mt-1 max-w-3xl pr-4">
                                We use cookies and similar technologies to enhance your browsing experience, serve personalized content, and analyze our traffic. By clicking "Accept all", you consent to our use of these technologies. You can learn more about how we protect your data in our <a href="#" onClick={(e) => { e.preventDefault(); setShowPolicyModal('privacy'); }} className="text-gray-900 underline font-medium hover:text-black">Privacy Policy</a> and <a href="#" onClick={(e) => { e.preventDefault(); setShowPolicyModal('terms'); }} className="text-gray-900 underline font-medium hover:text-black">Terms of Service</a>.
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 w-full md:w-auto">
                        <button 
                            onClick={() => handleCookieConsent('essential')}
                            className="flex-1 md:flex-none px-4 py-2 md:px-6 md:py-2.5 bg-white hover:bg-gray-100 hover:text-black hover:border-gray-400 hover:shadow-md text-gray-700 border border-gray-300 text-xs font-semibold rounded-lg transition-all shadow-sm active:scale-95"
                        >
                            Reject all
                        </button>
                        <button 
                            onClick={() => handleCookieConsent('all')}
                            className="flex-1 md:flex-none px-4 py-2 md:px-6 md:py-2.5 bg-gray-900 hover:bg-blue-600 hover:shadow-lg hover:-translate-y-0.5 text-white text-xs font-semibold rounded-lg transition-all shadow-sm active:scale-95"
                        >
                            Accept all
                        </button>
                        <button onClick={() => setShowCookieConsent(false)} className="hidden md:flex text-gray-400 hover:text-gray-600 transition-colors p-1 ml-2">
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>

        {/* Policy Modals */}
        <AnimatePresence>
            {showPolicyModal && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        transition={{ duration: 0.3 }}
                        className="relative w-full max-w-2xl bg-white border border-gray-200 shadow-[0_20px_60px_rgba(0,0,0,0.15)] rounded-2xl p-6 md:p-8 max-h-[80vh] overflow-y-auto"
                    >
                        <button onClick={() => setShowPolicyModal(null)} className="absolute top-6 right-6 text-gray-400 hover:text-gray-600 transition-colors bg-gray-50 hover:bg-gray-100 rounded-full p-2">
                            <X className="w-5 h-5" />
                        </button>
                        <h3 className="text-gray-900 font-bold text-xl tracking-tight mb-4">
                            {showPolicyModal === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
                        </h3>
                        <div className="text-gray-500 text-sm leading-relaxed space-y-4">
                            {showPolicyModal === 'privacy' ? (
                                <>
                                    <p>At CareerSync, we take your privacy seriously. This Privacy Policy describes how we collect, use, and protect your personal data when you use our platform.</p>
                                    <h4 className="font-bold text-gray-900 text-sm mt-6 mb-2">1. Information We Collect</h4>
                                    <p>We collect information you provide directly to us, such as when you create or modify your account, request on-demand services, contact customer support, or otherwise communicate with us. This information may include: name, email, phone number, academic records, and resume data.</p>
                                    <h4 className="font-bold text-gray-900 text-sm mt-6 mb-2">2. How We Use Your Data</h4>
                                    <p>We use the information we collect to provide, maintain, and improve our services. We may also use the information to connect students with potential recruiters and academic faculty.</p>
                                    <h4 className="font-bold text-gray-900 text-sm mt-6 mb-2">3. Data Security</h4>
                                    <p>We implement appropriate technical and organizational measures to protect the personal data that we collect and process about you. The measures we use are designed to provide a level of security appropriate to the risk of processing your personal information.</p>
                                    <h4 className="font-bold text-gray-900 text-sm mt-6 mb-2">4. Your Data Rights</h4>
                                    <p>Depending on your location, you may have certain rights regarding your personal information, including the right to access, correct, update, or request deletion of your data. You can manage these preferences directly from your account dashboard.</p>
                                    <h4 className="font-bold text-gray-900 text-sm mt-6 mb-2">5. Third-Party Services</h4>
                                    <p>We may employ third-party companies and individuals to facilitate our service, provide the service on our behalf, or assist us in analyzing how our service is used. These third parties have access to your personal data only to perform these tasks on our behalf.</p>
                                </>
                            ) : (
                                <>
                                    <p>Welcome to CareerSync. By accessing or using our platform, you agree to be bound by these Terms of Service and our Privacy Policy.</p>
                                    <h4 className="font-bold text-gray-900 text-sm mt-6 mb-2">1. User Responsibilities</h4>
                                    <p>You must provide accurate and complete information when creating an account. You are responsible for safeguarding the password that you use to access the service and for any activities or actions under your password.</p>
                                    <h4 className="font-bold text-gray-900 text-sm mt-6 mb-2">2. Acceptable Use</h4>
                                    <p>You agree not to engage in any of the following prohibited activities: copying, distributing, or disclosing any part of the service in any medium; using any automated system to access the service; attempting to interfere with the servers running the service.</p>
                                    <h4 className="font-bold text-gray-900 text-sm mt-6 mb-2">3. Termination</h4>
                                    <p>We may terminate or suspend your account immediately, without prior notice or liability, for any reason whatsoever, including without limitation if you breach the Terms. Upon termination, your right to use the Service will immediately cease.</p>
                                    <h4 className="font-bold text-gray-900 text-sm mt-6 mb-2">4. Intellectual Property</h4>
                                    <p>The Service and its original content, features, and functionality are and will remain the exclusive property of CareerSync and its licensors. The Service is protected by copyright, trademark, and other laws.</p>
                                    <h4 className="font-bold text-gray-900 text-sm mt-6 mb-2">5. Limitation of Liability</h4>
                                    <p>In no event shall CareerSync, nor its directors, employees, partners, agents, suppliers, or affiliates, be liable for any indirect, incidental, special, consequential or punitive damages, including without limitation, loss of profits, data, or other intangible losses, resulting from your access to or use of the Service.</p>
                                </>
                            )}
                        </div>
                        <div className="mt-8 pt-5 border-t border-gray-100 flex justify-end">
                            <button onClick={() => setShowPolicyModal(null)} className="px-6 py-2.5 bg-gray-900 hover:bg-black text-white text-xs font-semibold rounded-lg transition-all shadow-sm active:scale-95">
                                I Understand
                            </button>
                        </div>
                    </motion.div>






                </div>
            )}
        </AnimatePresence>        {/* Role Workflow Modal ("How it works") */}
        <AnimatePresence>
            {showWorkflowModal && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center p-3 sm:p-4 md:p-6 bg-black/75 backdrop-blur-md">
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        transition={{ duration: 0.3 }}
                        className="relative w-full max-w-4xl bg-white border border-gray-200 shadow-[0_25px_70px_rgba(0,0,0,0.35)] rounded-2xl md:rounded-3xl flex flex-col max-h-[90vh] overflow-hidden"
                    >
                        {/* Header */}
                        <div className="p-5 sm:p-6 md:p-7 border-b border-gray-100 flex items-start justify-between bg-gradient-to-r from-gray-50 via-white to-gray-50">
                            <div>
                                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-900 border border-amber-200/60 mb-2">
                                    <span>Stakeholder Lifecycle & Operations</span>
                                </div>
                                <h3 className="text-xl sm:text-2xl md:text-3xl font-serif font-bold text-gray-900 tracking-tight">
                                    How CareerSync Works
                                </h3>
                                <p className="text-xs sm:text-sm text-gray-500 mt-1 max-w-xl">
                                    Select any role below to view their step-by-step end-to-end placement workflow.
                                </p>
                            </div>
                            <button 
                                onClick={() => setShowWorkflowModal(false)}
                                className="p-2 text-gray-400 hover:text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-full transition-colors flex-shrink-0 cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Role Tabs */}
                        <div className="px-5 sm:px-7 pt-4 pb-3 border-b border-gray-100 bg-white flex items-center gap-2 overflow-x-auto">
                            {[
                                { id: 'student', label: 'Students', icon: GraduationCap },
                                { id: 'faculty', label: 'Faculty', icon: BookOpen },
                                { id: 'tpo', label: 'TPO (Placement)', icon: Briefcase },
                                { id: 'recruiter', label: 'Recruiter', icon: Users },
                            ].map((roleTab) => {
                                const IconComponent = roleTab.icon;
                                const isActive = activeWorkflowRole === roleTab.id;
                                return (
                                    <button
                                        key={roleTab.id}
                                        onClick={() => setActiveWorkflowRole(roleTab.id)}
                                        className={`flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl whitespace-nowrap transition-all duration-200 cursor-pointer ${
                                            isActive
                                                ? 'bg-gray-900 text-white shadow-md shadow-black/10 scale-[1.02]'
                                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-900'
                                        }`}
                                    >
                                        <IconComponent className={`w-4 h-4 ${isActive ? 'text-[#F2CE85]' : 'text-gray-500'}`} />
                                        <span>{roleTab.label}</span>
                                    </button>
                                );
                            })}
                        </div>

                        {/* Active Role Content Body */}
                        <div className="p-5 sm:p-7 md:p-8 overflow-y-auto flex-1 bg-gray-50/60">
                            {roleWorkflows[activeWorkflowRole] && (
                                <div>
                                    {/* Role Banner */}
                                    <div className="bg-white border border-gray-200/80 rounded-2xl p-5 sm:p-6 mb-6 shadow-xs">
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
                                            <h4 className="text-lg sm:text-xl font-serif font-bold text-gray-900">
                                                {roleWorkflows[activeWorkflowRole].title}
                                            </h4>
                                            <span className={`inline-flex items-center text-[11px] font-bold px-3 py-1 rounded-full border self-start sm:self-auto ${roleWorkflows[activeWorkflowRole].badgeColor}`}>
                                                {roleWorkflows[activeWorkflowRole].badge}
                                            </span>
                                        </div>
                                        <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                                            {roleWorkflows[activeWorkflowRole].summary}
                                        </p>
                                    </div>

                                    {/* Workflow Steps Timeline */}
                                    <div className="space-y-4">
                                        {roleWorkflows[activeWorkflowRole].steps.map((st, idx) => (
                                            <div 
                                                key={idx}
                                                className="bg-white border border-gray-200/80 hover:border-gray-300 rounded-2xl p-4 sm:p-5 shadow-xs transition-all duration-200 flex items-start gap-4"
                                            >
                                                {/* Step Number Badge */}
                                                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gray-900 text-white font-bold text-xs sm:text-sm flex items-center justify-center flex-shrink-0 shadow-sm mt-0.5">
                                                    {st.step}
                                                </div>

                                                {/* Step Details */}
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1.5">
                                                        <h5 className="text-sm sm:text-base font-bold text-gray-900">
                                                            {st.title}
                                                        </h5>
                                                        <span className="text-[10px] font-semibold text-gray-500 bg-gray-100 px-2 py-0.5 rounded self-start sm:self-auto">
                                                            {st.highlight}
                                                        </span>
                                                    </div>
                                                    <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                                                        {st.description}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Footer */}
                        <div className="p-4 px-6 sm:px-7 border-t border-gray-100 bg-white flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-500">
                            <span className="text-center sm:text-left">
                                Role: <strong className="text-gray-900">{roleWorkflows[activeWorkflowRole]?.roleName}</strong> • {roleWorkflows[activeWorkflowRole]?.steps?.length} Stages Workflow
                            </span>
                            <div className="flex items-center gap-3 w-full sm:w-auto">
                                <Link
                                    to={activeWorkflowRole === 'student' ? '/register' : '/login'}
                                    onClick={() => setShowWorkflowModal(false)}
                                    className="flex-1 sm:flex-none px-5 py-2 bg-gray-900 hover:bg-black text-white font-medium rounded-xl transition-all text-center inline-flex items-center justify-center gap-1.5"
                                >
                                    <span>Enter Portal</span>
                                    <ArrowRight className="w-3.5 h-3.5" />
                                </Link>
                                <button
                                    onClick={() => setShowWorkflowModal(false)}
                                    className="px-5 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-xl transition-all cursor-pointer"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>

        </>
    );
};

export default Home;


































































































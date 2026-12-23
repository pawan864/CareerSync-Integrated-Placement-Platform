/**
 * CareerSync Capstone Project
 * 
 * @module Frontend/App
 * @description Main application routing and context provider wrapper.
 */
import React, { Suspense, lazy, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, useNavigationType, useNavigate } from 'react-router-dom';
import api from './services/api';
import { Lock, Eye, EyeOff, AlertTriangle, AlertCircle, ArrowLeft } from 'lucide-react';
import Navbar from './components/Navbar';
import NotificationTicker from './components/NotificationTicker';
import Home from './pages/Home';
import {
  AuthProvider,
  AuthContext,
  ACTIVE_PORTAL_STORAGE_KEY,
  isPortalDashboardPath,
  recordLastActivity,
  isSessionInactive,
} from './context/AuthContext';
import Footer from './components/Footer';
import FlashOfferBanner from './components/FlashOfferBanner';

// Eagerly bundle lightweight public & auth routes so new users never hit lazy-load spinner delays
import Login from './pages/Login';
import AdminLogin from './pages/AdminLogin';
import Register from './pages/Register';
import Support from './pages/Support';
import Profile from './pages/Profile';
import SkillGap from './pages/SkillGap';
import JobBoard from './pages/JobBoard';
import ForgotPassword from './pages/ForgotPassword';
import GithubCallback from './pages/GithubCallback';

// Keep heavy role dashboards lazy-loaded for fast initial landing page load, then idle-preload for logged-in users
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const EmployerDashboard = lazy(() => import('./pages/EmployerDashboard'));
const FacultyDashboard = lazy(() => import('./pages/FacultyDashboard'));
const StudentDashboard = lazy(() => import('./pages/student/StudentDashboard'));
const InstitutionDashboard = lazy(() => import('./pages/InstitutionDashboard'));

const RouteFallback = () => (
  <div className="flex-grow flex items-center justify-center min-h-[50vh]">
    <div className="w-7 h-7 border-2 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
  </div>
);

const SITE_STATUS_CACHE_KEY = 'careersync_site_status_cache';
const DEFAULT_CLOSURE_SUBTITLE = 'This website is currently closed by the administrator. Please try again later.';
const DEFAULT_CLOSED_PORTALS = { student: false, faculty: false, tpo: false, recruiter: false };

const resolvePortalKeyFromLocation = (location) => {
  const path = String(location?.pathname || '').toLowerCase();
  if (path.startsWith('/student-dashboard')) return 'student';
  if (path.startsWith('/faculty-dashboard')) return 'faculty';
  if (path.startsWith('/tpo-dashboard') || path.startsWith('/institution')) return 'tpo';
  if (path.startsWith('/recruiter-dashboard') || path.startsWith('/employer')) return 'recruiter';
  if (path === '/login' || path === '/register') {
    const searchPortal = new URLSearchParams(location?.search || '').get('portal');
    const rawPortal = String(searchPortal || location?.state?.portal || '').trim().toLowerCase();
    if (rawPortal === 'student') return 'student';
    if (rawPortal === 'faculty') return 'faculty';
    if (rawPortal === 'tpo') return 'tpo';
    if (rawPortal === 'recruiter' || rawPortal === 'industry') return 'recruiter';
  }
  return null;
};

const readCachedSiteStatus = () => {
  try {
    const raw = localStorage.getItem(SITE_STATUS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.isSiteClosed === 'boolean') {
      return {
        isSiteClosed: parsed.isSiteClosed,
        closedPortals: { ...DEFAULT_CLOSED_PORTALS, ...(parsed.closedPortals || {}) },
        closureSubtitle: parsed.closureSubtitle || DEFAULT_CLOSURE_SUBTITLE,
        closureReason: parsed.closureReason || ''
      };
    }
  } catch {}
  return null;
};

const writeCachedSiteStatus = (statusObj) => {
  try {
    localStorage.setItem(SITE_STATUS_CACHE_KEY, JSON.stringify({
      isSiteClosed: Boolean(statusObj?.isSiteClosed),
      closedPortals: { ...DEFAULT_CLOSED_PORTALS, ...(statusObj?.closedPortals || {}) },
      closureSubtitle: statusObj?.closureSubtitle || DEFAULT_CLOSURE_SUBTITLE,
      closureReason: statusObj?.closureReason || ''
    }));
  } catch {}
};

const AppContent = () => {
  const location = useLocation();
  const navigationType = useNavigationType();
  const navigate = useNavigate();
  const { user, updateUser, logout, loading: authLoading } = useContext(AuthContext);
  const prevPathnameRef = useRef(location.pathname);
  const lastAccessibleUrlRef = useRef('/');
  const [siteStatus, setSiteStatus] = useState(() => readCachedSiteStatus() || { isSiteClosed: false, closedPortals: { ...DEFAULT_CLOSED_PORTALS }, closureSubtitle: DEFAULT_CLOSURE_SUBTITLE, closureReason: '' });
  const [showAdminContactLogin, setShowAdminContactLogin] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminPw, setShowAdminPw] = useState(false);
  const [adminOtpStep, setAdminOtpStep] = useState(false);
  const [adminOtpToken, setAdminOtpToken] = useState('');
  const [adminOtpArray, setAdminOtpArray] = useState(['', '', '', '', '']);
  const [otpWrong, setOtpWrong] = useState(false);
  const [otpNoticeVisible, setOtpNoticeVisible] = useState(true);
  const [adminLoginError, setAdminLoginError] = useState('');
  const [adminLoggingIn, setAdminLoggingIn] = useState(false);
  const otpBoxRefs = useRef([]);

  const handleOtpBoxChange = (idx, rawValue) => {
    const digit = rawValue.replace(/\D/g, '').slice(-1);
    setAdminOtpArray((prev) => {
      const next = [...prev];
      next[idx] = digit;
      return next;
    });
    if (otpWrong) {
      setAdminLoginError('Resend new OTP');
      return;
    }
    setAdminLoginError('');
    if (digit && idx < 4) {
      otpBoxRefs.current[idx + 1]?.focus();
    }
  };

  const handleOtpBoxKeyDown = (idx, e) => {
    if (e.key === 'Backspace') {
      if (adminOtpArray[idx]) {
        setAdminOtpArray((prev) => {
          const next = [...prev];
          next[idx] = '';
          return next;
        });
      } else if (idx > 0) {
        otpBoxRefs.current[idx - 1]?.focus();
      }
      if (otpWrong) {
        setAdminLoginError('Resend new OTP');
      }
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      otpBoxRefs.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowRight' && idx < 4) {
      otpBoxRefs.current[idx + 1]?.focus();
    }
  };

  const handleOtpBoxPaste = (e) => {
    const pasted = (e.clipboardData?.getData('text') || '').replace(/\D/g, '').slice(0, 5);
    if (!pasted) return;
    e.preventDefault();
    setAdminOtpArray(Array.from({ length: 5 }, (_, i) => pasted[i] || ''));
    if (otpWrong) {
      setAdminLoginError('Resend new OTP');
      return;
    }
    setAdminLoginError('');
    const focusIdx = Math.min(pasted.length, 4);
    otpBoxRefs.current[focusIdx]?.focus();
  };

  const resetUnavailableAdminForm = () => {
    setAdminOtpStep(false);
    setAdminOtpToken('');
    setAdminOtpArray(['', '', '', '', '']);
    setOtpWrong(false);
    setOtpNoticeVisible(true);
    setAdminLoginError('');
    setShowAdminPw(false);
  };

  const handleResendUnavailableOtp = async () => {
    setAdminLoggingIn(true);
    setAdminLoginError('');
    try {
      const res = await api.post('/admin/emergency-login/resend-otp', {
        verificationToken: adminOtpToken
      });
      if (res.data?.success && res.data?.verificationToken) {
        setAdminOtpToken(res.data.verificationToken);
        setAdminOtpArray(['', '', '', '', '']);
        setOtpWrong(false);
        setOtpNoticeVisible(true);
        setTimeout(() => {
          otpBoxRefs.current[0]?.focus();
        }, 0);
      } else {
        setAdminLoginError(res.data?.error || 'Verification session expired. Please verify again.');
      }
    } catch (err) {
      setAdminLoginError(err.response?.data?.error || 'Verification session expired. Please verify again.');
    } finally {
      setAdminLoggingIn(false);
    }
  };

  const handleUnavailableAdminLogin = async (e) => {
    e.preventDefault();
    setAdminLoginError('');
    if (!adminEmail.trim() || !adminPassword) {
      setAdminLoginError('Please enter administrator email and password.');
      return;
    }
    setAdminLoggingIn(true);
    try {
      const res = await api.post('/admin/emergency-login', {
        email: adminEmail.trim(),
        password: adminPassword
      });
      if (res.data?.success && res.data?.otpRequired && res.data?.verificationToken) {
        setAdminOtpToken(res.data.verificationToken);
        setAdminOtpArray(['', '', '', '', '']);
        setOtpWrong(false);
        setOtpNoticeVisible(true);
        setAdminOtpStep(true);
      } else {
        setAdminLoginError(res.data?.error || 'Verification failed.');
      }
    } catch (err) {
      setAdminLoginError(err.response?.data?.error || 'Invalid administrator email or password.');
    } finally {
      setAdminLoggingIn(false);
    }
  };

  const handleUnavailableAdminOtpVerify = async (e) => {
    e.preventDefault();
    if (otpWrong) {
      setAdminLoginError('Resend new OTP');
      return;
    }
    setAdminLoginError('');
    setOtpNoticeVisible(false);
    const otpValue = adminOtpArray.join('').trim();
    if (!/^\d{5}$/.test(otpValue)) {
      setAdminLoginError('Incorrect 5-digit OTP.');
      setOtpWrong(true);
      return;
    }
    setAdminLoggingIn(true);
    try {
      const res = await api.post('/admin/emergency-login/verify-otp', {
        verificationToken: adminOtpToken,
        otp: otpValue
      });
      if (res.data?.success && res.data?.token) {
        localStorage.setItem('token', res.data.token);
        recordLastActivity();
        if (res.data.user) {
          try {
            localStorage.setItem('careersync_user_cache', JSON.stringify({
              token: res.data.token,
              user: res.data.user
            }));
          } catch {}
          updateUser(res.data.user);
        }
        setAdminEmail('');
        setAdminPassword('');
        resetUnavailableAdminForm();
        setShowAdminContactLogin(false);
        navigate('/admin-dashboard', { replace: true });
      } else {
        setAdminLoginError(res.data?.error || 'Incorrect 5-digit OTP.');
        setOtpWrong(true);
      }
    } catch (err) {
      setAdminLoginError(err.response?.data?.error || 'Incorrect 5-digit OTP.');
      setOtpWrong(true);
    } finally {
      setAdminLoggingIn(false);
    }
  };

  useEffect(() => {
    if (!adminLoginError) return;
    const timer = setTimeout(() => {
      setAdminLoginError('');
    }, 5000);
    return () => clearTimeout(timer);
  }, [adminLoginError]);

  const siteStatusInFlightRef = useRef(false);
  const siteStatusAbortRef = useRef(null);

  const fetchSiteStatus = useCallback(async () => {
    if (siteStatusInFlightRef.current) return;
    siteStatusInFlightRef.current = true;
    if (siteStatusAbortRef.current) siteStatusAbortRef.current.abort();
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    siteStatusAbortRef.current = controller;
    try {
      const res = await api.get('/admin/site-status', { timeout: 8000, signal: controller?.signal });
      if (res.data?.success && res.data?.data) {
        const nextStatus = {
          isSiteClosed: Boolean(res.data.data.isSiteClosed),
          closedPortals: { ...DEFAULT_CLOSED_PORTALS, ...(res.data.data.closedPortals || {}) },
          closureSubtitle: res.data.data.closureSubtitle || DEFAULT_CLOSURE_SUBTITLE,
          closureReason: res.data.data.closureReason || ''
        };
        setSiteStatus(nextStatus);
        writeCachedSiteStatus(nextStatus);
      }
    } catch {
      // Fail open so first-time visitors never stall on cold backend / network check
    } finally {
      siteStatusInFlightRef.current = false;
    }
  }, []);

  useEffect(() => {
    fetchSiteStatus();
    const handleSiteUpdate = (e) => {
      if (e?.detail) {
        const nextStatus = {
          isSiteClosed: Boolean(e.detail.isSiteClosed),
          closedPortals: { ...DEFAULT_CLOSED_PORTALS, ...(e.detail.closedPortals || {}) },
          closureSubtitle: e.detail.closureSubtitle || DEFAULT_CLOSURE_SUBTITLE,
          closureReason: e.detail.closureReason || ''
        };
        setSiteStatus(nextStatus);
        writeCachedSiteStatus(nextStatus);
      } else {
        fetchSiteStatus();
      }
    };
    const handleStorage = (e) => {
      if (e.key === 'careersync_site_status_sync') {
        fetchSiteStatus();
      }
    };
    const handleFocus = () => fetchSiteStatus();

    window.addEventListener('careersync_site_status_updated', handleSiteUpdate);
    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', handleFocus);
    const interval = setInterval(() => {
      if (typeof document === 'undefined' || !document.hidden) {
        fetchSiteStatus();
      }
    }, 10000);

    return () => {
      window.removeEventListener('careersync_site_status_updated', handleSiteUpdate);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', handleFocus);
      clearInterval(interval);
    };
  }, [fetchSiteStatus]);

  useEffect(() => {
    const currentPath = location.pathname;
    const prevPath = prevPathnameRef.current;
    const hasSession = Boolean(user || localStorage.getItem('token'));

    if (isPortalDashboardPath(currentPath)) {
      if (hasSession) {
        try {
          sessionStorage.setItem(ACTIVE_PORTAL_STORAGE_KEY, '1');
        } catch {}
      }
    } else if (navigationType === 'POP' && hasSession && prevPath !== currentPath) {
      let hadActivePortal = false;
      try {
        hadActivePortal = sessionStorage.getItem(ACTIVE_PORTAL_STORAGE_KEY) === '1';
      } catch {}

      if (isPortalDashboardPath(prevPath) || hadActivePortal) {
        logout();
      }
    }

    prevPathnameRef.current = currentPath;
  }, [location.pathname, navigationType, user, logout]);
  const isAuthPage = location.pathname === '/login' || location.pathname === '/github/callback' || location.pathname === '/register' || location.pathname === '/forgot-password' || location.pathname === '/admin-login' || location.pathname === '/otp-verify' || location.pathname === '/student-dashboard' || location.pathname === '/admin-dashboard' || location.pathname === '/faculty-dashboard' || location.pathname === '/tpo-dashboard' || location.pathname === '/institution' || location.pathname === '/employer' || location.pathname === '/recruiter-dashboard';
  const showNav = !isAuthPage;

  const cachedAdminSession = useMemo(() => {
    try {
      const token = localStorage.getItem('token');
      if (!token || isSessionInactive()) return false;
      const raw = localStorage.getItem('careersync_user_cache');
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      return parsed?.token === token && parsed?.user?.role === 'admin';
    } catch {
      return false;
    }
  }, [user, authLoading]);

  const isAdminRoute =
    location.pathname === '/admin-login' ||
    (location.pathname.startsWith('/admin-dashboard') &&
      (user?.role === 'admin' || cachedAdminSession || (authLoading && Boolean(localStorage.getItem('token')) && !isSessionInactive())));

  const matchedPortalKey = resolvePortalKeyFromLocation(location);
  const isPortalBlocked = Boolean(matchedPortalKey && siteStatus.closedPortals?.[matchedPortalKey]);

  useEffect(() => {
    if (!siteStatus.isSiteClosed && !isPortalBlocked && !isAdminRoute) {
      lastAccessibleUrlRef.current = `${location.pathname}${location.search || ''}` || '/';
    }
  }, [siteStatus.isSiteClosed, isPortalBlocked, isAdminRoute, location.pathname, location.search]);

  useEffect(() => {
    if (!user?.role) return undefined;
    const role = String(user.role).toLowerCase();
    const preload = () => {
      if (role === 'admin') import('./pages/admin/AdminDashboard').catch(() => {});
      else if (role === 'tpo') import('./pages/InstitutionDashboard').catch(() => {});
      else if (role === 'recruiter' || role === 'industry') import('./pages/EmployerDashboard').catch(() => {});
      else if (role === 'faculty') import('./pages/FacultyDashboard').catch(() => {});
      else import('./pages/student/StudentDashboard').catch(() => {});
    };
    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      const id = window.requestIdleCallback(preload, { timeout: 1500 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = setTimeout(preload, 300);
    return () => clearTimeout(timer);
  }, [user?.role]);

  useEffect(() => {
    if (matchedPortalKey) {
      fetchSiteStatus();
    }
  }, [matchedPortalKey, fetchSiteStatus]);

  if ((siteStatus.isSiteClosed || isPortalBlocked) && !isAdminRoute) {
    const trimmedReason = String(siteStatus.closureReason || '').trim();
    const subtitleText = String(siteStatus.closureSubtitle || DEFAULT_CLOSURE_SUBTITLE).trim();
    const showPortalBackButton = !siteStatus.isSiteClosed && isPortalBlocked;
    return (
      <div className="min-h-[100dvh] w-full bg-slate-950 text-white flex items-center justify-center p-6 font-sans relative">
        {showPortalBackButton && (
          <button
            type="button"
            onClick={() => {
              resetUnavailableAdminForm();
              setShowAdminContactLogin(false);
              navigate(lastAccessibleUrlRef.current || '/', { replace: true });
            }}
            aria-label="Go back"
            title="Back"
            className="fixed top-5 left-5 sm:top-6 sm:left-6 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-xs sm:text-sm font-medium text-gray-200 hover:text-white cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
        )}
        <div className="max-w-lg w-full text-center space-y-4">
          <div className="flex justify-center">
            <AlertCircle className="w-11 h-11 text-red-400" strokeWidth={1.75} />
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-widest text-red-400">
              Service Unavailable
            </p>
            <h1 className="text-xl sm:text-2xl font-semibold text-white tracking-tight">
              The page you are trying to open is unavailable
            </h1>
            {subtitleText && (
              <p className="text-xs sm:text-sm text-gray-400 leading-relaxed whitespace-pre-line">
                {subtitleText}
              </p>
            )}
          </div>

          {trimmedReason && (
            <p className="text-xs sm:text-sm text-amber-300/90 leading-relaxed whitespace-pre-line">
              Reason: {trimmedReason}
            </p>
          )}

          <div className="pt-2 space-y-3">
            <button
              type="button"
              onClick={() => {
                resetUnavailableAdminForm();
                setShowAdminContactLogin((prev) => !prev);
              }}
              className="text-xs font-medium text-blue-400 hover:text-blue-300 underline-offset-4 hover:underline cursor-pointer transition-colors"
            >
              {showAdminContactLogin ? 'Hide Administrator Login' : 'Contact Administrator'}
            </button>

            {showAdminContactLogin && (
              <form
                onSubmit={adminOtpStep ? handleUnavailableAdminOtpVerify : handleUnavailableAdminLogin}
                className="text-left bg-black/50 border border-gray-800 rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-white">
                    <Lock className="w-3.5 h-3.5 text-red-400 shrink-0" />
                    <span>{adminOtpStep ? 'Enter your OTP' : 'Administrator Access'}</span>
                  </div>
                  {adminOtpStep && (
                    <button
                      type="button"
                      onClick={resetUnavailableAdminForm}
                      className="text-[11px] text-gray-400 hover:text-white cursor-pointer"
                    >
                      Back
                    </button>
                  )}
                </div>

                {adminLoginError && (
                  <div className="px-3 py-2 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-300 text-[11px] font-semibold flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>{adminLoginError}</span>
                  </div>
                )}

                {!adminOtpStep ? (
                  <div className="space-y-2.5 text-xs">
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-300 mb-1">Admin Email</label>
                      <input
                        type="email"
                        required
                        value={adminEmail}
                        onChange={(e) => {
                          setAdminLoginError('');
                          setAdminEmail(e.target.value);
                        }}
                        placeholder="Enter administrator email"
                        className="w-full px-3 py-2 rounded-xl bg-[#0a0f1d] border border-gray-700 text-white placeholder-gray-500 focus:outline-none focus:border-red-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-300 mb-1">Password</label>
                      <div className="relative">
                        <input
                          type={showAdminPw ? 'text' : 'password'}
                          required
                          value={adminPassword}
                          onChange={(e) => {
                            setAdminLoginError('');
                            setAdminPassword(e.target.value);
                          }}
                          placeholder="Enter password"
                          className="w-full pl-3 pr-9 py-2 rounded-xl bg-[#0a0f1d] border border-gray-700 text-white placeholder-gray-500 focus:outline-none focus:border-red-500"
                        />
                        <button
                          type="button"
                          onClick={() => setShowAdminPw((prev) => !prev)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white cursor-pointer"
                          aria-label="Toggle password visibility"
                        >
                          {showAdminPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 text-xs">
                    {otpNoticeVisible && (
                      <p className="text-[11px] text-emerald-300 font-medium text-center">
                        OTP sent to registered email id
                      </p>
                    )}
                    <div className="flex items-center justify-center gap-2.5 py-1" onPaste={handleOtpBoxPaste}>
                      {adminOtpArray.map((digit, idx) => (
                        <input
                          key={idx}
                          ref={(el) => { otpBoxRefs.current[idx] = el; }}
                          type="text"
                          inputMode="numeric"
                          maxLength={1}
                          autoFocus={idx === 0}
                          value={digit}
                          onChange={(e) => handleOtpBoxChange(idx, e.target.value)}
                          onKeyDown={(e) => handleOtpBoxKeyDown(idx, e)}
                          aria-label={`OTP digit ${idx + 1}`}
                          className="w-9 h-9 rounded-lg bg-[#0a0f1d] border border-gray-700 text-white text-center font-mono text-sm font-bold focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                        />
                      ))}
                    </div>
                  </div>
                )}

                <button
                  type={adminOtpStep && otpWrong ? 'button' : 'submit'}
                  disabled={adminLoggingIn}
                  onClick={adminOtpStep && otpWrong ? handleResendUnavailableOtp : undefined}
                  className="w-full py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  {adminLoggingIn
                    ? (adminOtpStep ? (otpWrong ? 'Sending OTP...' : 'Logging in...') : 'Verifying...')
                    : (adminOtpStep ? (otpWrong ? 'Resend OTP' : 'Login') : 'Verify')}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-gray-50 flex flex-col w-full max-w-[100vw] overflow-x-hidden md:overflow-x-clip">
      {showNav && <Navbar />}
      {showNav && <NotificationTicker />}
      <FlashOfferBanner />
      <main className="flex-grow flex flex-col">
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/careersync" element={<Home />} />
            <Route path="/home" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/github/callback" element={<GithubCallback />} />
            <Route path="/admin-login" element={<AdminLogin />} />
            <Route path="/admin-dashboard" element={<AdminDashboard />} />
            <Route path="/register" element={<Register />} />
            <Route path="/support" element={<Support defaultType="helpdesk" />} />
            <Route path="/contact" element={<Support defaultType="helpdesk" />} />
            <Route path="/partnerships" element={<Support defaultType="partnerships" />} />
            <Route path="/sales" element={<Support defaultType="sales" />} />
            <Route path="/faq" element={<Support defaultType="faq" />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/skill-gap" element={<SkillGap />} />
            <Route path="/jobs" element={<JobBoard />} />
            <Route path="/employer" element={<EmployerDashboard />} />
            <Route path="/recruiter-dashboard" element={<EmployerDashboard />} />
            <Route path="/faculty-dashboard" element={<FacultyDashboard />} />
            <Route path="/student-dashboard" element={<StudentDashboard />} />
            <Route path="/tpo-dashboard" element={<InstitutionDashboard />} />
            <Route path="/institution" element={<InstitutionDashboard />} />
          </Routes>
        </Suspense>
      </main>
      {showNav && <Footer />}
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppContent />
      </Router>
    </AuthProvider>
  );
}

export default App;

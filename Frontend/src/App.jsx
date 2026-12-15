/**
 * CareerSync Capstone Project
 * 
 * @module Frontend/App
 * @description Main application routing and context provider wrapper.
 */
import React, { useContext, useEffect, useRef, useState, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, useNavigationType, useNavigate } from 'react-router-dom';
import api from './services/api';
import { ShieldAlert, RefreshCw, Lock, Eye, EyeOff, AlertTriangle } from 'lucide-react';
import Navbar from './components/Navbar';
import NotificationTicker from './components/NotificationTicker';
import Home from './pages/Home';
import Login from './pages/Login';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';
import Register from './pages/Register';
import Support from './pages/Support';
import Profile from './pages/Profile';
import SkillGap from './pages/SkillGap';
import JobBoard from './pages/JobBoard';
import EmployerDashboard from './pages/EmployerDashboard';
import FacultyDashboard from './pages/FacultyDashboard';
import StudentDashboard from './pages/student/StudentDashboard';

import InstitutionDashboard from './pages/InstitutionDashboard';
import ForgotPassword from './pages/ForgotPassword';
import GithubCallback from './pages/GithubCallback';
import {
  AuthProvider,
  AuthContext,
  ACTIVE_PORTAL_STORAGE_KEY,
  isPortalDashboardPath,
} from './context/AuthContext';
import Footer from './components/Footer';
import FlashOfferBanner from './components/FlashOfferBanner';

const SITE_STATUS_CACHE_KEY = 'careersync_site_status_cache';

const readCachedSiteStatus = () => {
  try {
    const raw = localStorage.getItem(SITE_STATUS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.isSiteClosed === 'boolean') {
      return {
        isSiteClosed: parsed.isSiteClosed,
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
  const [siteStatus, setSiteStatus] = useState(() => readCachedSiteStatus() || { isSiteClosed: false, closureReason: '' });
  const [siteStatusReady, setSiteStatusReady] = useState(() => Boolean(readCachedSiteStatus()));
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
        if (res.data.user) {
          updateUser(res.data.user);
        }
        try {
          sessionStorage.setItem(ACTIVE_PORTAL_STORAGE_KEY, '1');
        } catch {}
        setAdminEmail('');
        setAdminPassword('');
        resetUnavailableAdminForm();
        setShowAdminContactLogin(false);
        navigate('/admin-dashboard');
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

  const fetchSiteStatus = useCallback(async () => {
    try {
      const res = await api.get('/admin/site-status');
      if (res.data?.success && res.data?.data) {
        const nextStatus = {
          isSiteClosed: Boolean(res.data.data.isSiteClosed),
          closureReason: res.data.data.closureReason || ''
        };
        setSiteStatus(nextStatus);
        writeCachedSiteStatus(nextStatus);
      }
    } catch {
      // Fail open if network check fails momentarily
    } finally {
      setSiteStatusReady(true);
    }
  }, []);

  useEffect(() => {
    fetchSiteStatus();
    const handleSiteUpdate = (e) => {
      if (e?.detail) {
        const nextStatus = {
          isSiteClosed: Boolean(e.detail.isSiteClosed),
          closureReason: e.detail.closureReason || ''
        };
        setSiteStatus(nextStatus);
        writeCachedSiteStatus(nextStatus);
        setSiteStatusReady(true);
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
    }, 5000);

    return () => {
      window.removeEventListener('careersync_site_status_updated', handleSiteUpdate);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', handleFocus);
      clearInterval(interval);
    };
  }, [fetchSiteStatus, location.pathname]);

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
    } else if (navigationType === 'POP' && hasSession) {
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

  const isAdminRoute =
    location.pathname === '/admin-login' ||
    (location.pathname.startsWith('/admin-dashboard') &&
      (user?.role === 'admin' || (authLoading && Boolean(localStorage.getItem('token')))));

  if (!siteStatusReady && !isAdminRoute) {
    return (
      <div className="min-h-[100dvh] w-full bg-slate-950 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  if (siteStatus.isSiteClosed && !isAdminRoute) {
    const trimmedReason = String(siteStatus.closureReason || '').trim();
    return (
      <div className="min-h-[100dvh] w-full bg-slate-950 text-white flex items-center justify-center p-6 font-sans relative overflow-hidden">
        <div className="fixed inset-0 pointer-events-none">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[28rem] h-[28rem] bg-red-600/10 rounded-full blur-[130px]" />
        </div>
        <div className="max-w-lg w-full bg-[#111827]/90 border border-red-500/30 rounded-3xl p-8 shadow-2xl relative z-10 text-center space-y-5 backdrop-blur-xl">
          <div className="w-16 h-16 rounded-2xl bg-red-500/15 border border-red-500/30 flex items-center justify-center mx-auto text-red-400">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest bg-red-500/15 text-red-300 border border-red-500/30 inline-block">
              Service Unavailable
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              The page you are trying to open is unavailable
            </h1>
            <p className="text-xs sm:text-sm text-gray-400">
              This website is currently closed by the administrator. Please try again later.
            </p>
          </div>

          {trimmedReason && (
            <div className="text-left bg-black/40 border border-gray-800 rounded-2xl p-4 space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400">Reason</div>
              <p className="text-xs sm:text-sm text-gray-200 leading-relaxed whitespace-pre-line">{trimmedReason}</p>
            </div>
          )}

          <button
            type="button"
            onClick={fetchSiteStatus}
            className="w-full py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Check Again</span>
          </button>

          <div className="pt-2 border-t border-gray-800/80 space-y-3">
            <button
              type="button"
              onClick={() => {
                resetUnavailableAdminForm();
                setShowAdminContactLogin((prev) => !prev);
              }}
              className="text-xs font-semibold text-blue-400 hover:text-blue-300 underline-offset-4 hover:underline cursor-pointer transition-colors"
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

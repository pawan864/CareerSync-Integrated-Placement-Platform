import React, { createContext, useState, useEffect, useRef, useCallback } from 'react';
import api from '../services/api';

export const AuthContext = createContext();

export const ACTIVE_PORTAL_STORAGE_KEY = 'careersync_active_portal';
export const TPO_ACTIVE_TAB_STORAGE_KEY = 'careersync_tpo_active_tab';
export const PORTAL_TAB_STORAGE_KEYS = {
    tpo: TPO_ACTIVE_TAB_STORAGE_KEY,
    student: 'careersync_student_active_tab',
    faculty: 'careersync_faculty_active_tab',
    recruiter: 'careersync_recruiter_active_tab',
    admin: 'careersync_admin_active_tab'
};
const USER_CACHE_STORAGE_KEY = 'careersync_user_cache';
export const LAST_ACTIVITY_STORAGE_KEY = 'careersync_last_activity';
export const INACTIVITY_TIMEOUT_MS = 10 * 60 * 1000; // 10 minutes

export const recordLastActivity = (timestamp = Date.now()) => {
    try {
        localStorage.setItem(LAST_ACTIVITY_STORAGE_KEY, String(timestamp));
    } catch {}
};

export const getLastActivity = () => {
    try {
        const raw = localStorage.getItem(LAST_ACTIVITY_STORAGE_KEY);
        if (!raw) return null;
        const parsed = Number(raw);
        return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
    } catch {
        return null;
    }
};

export const clearLastActivity = () => {
    try {
        localStorage.removeItem(LAST_ACTIVITY_STORAGE_KEY);
    } catch {}
};

export const isSessionInactive = (now = Date.now()) => {
    try {
        const token = localStorage.getItem('token');
        if (!token) return false;
        const lastActivity = getLastActivity();
        // Treat missing timestamp (e.g., stale pre-update token) as inactive/expired
        if (!lastActivity) return true;
        return (now - lastActivity) >= INACTIVITY_TIMEOUT_MS;
    } catch {
        return true;
    }
};

const clearStoredSession = () => {
    try {
        sessionStorage.removeItem(ACTIVE_PORTAL_STORAGE_KEY);
        Object.values(PORTAL_TAB_STORAGE_KEYS).forEach((key) => sessionStorage.removeItem(key));
    } catch {}
    clearUserCache();
    clearLastActivity();
    try {
        localStorage.removeItem('token');
    } catch {}
};

const readTokenMatchedCachedUser = () => {
    try {
        const token = localStorage.getItem('token');
        if (!token) return null;
        if (isSessionInactive()) {
            return null;
        }
        const raw = localStorage.getItem(USER_CACHE_STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed?.token === token && parsed?.user) {
            return parsed.user;
        }
    } catch {}
    return null;
};

const writeUserCache = (userData) => {
    try {
        const token = localStorage.getItem('token');
        if (token && userData) {
            localStorage.setItem(USER_CACHE_STORAGE_KEY, JSON.stringify({ token, user: userData }));
        }
    } catch {}
};

const clearUserCache = () => {
    try {
        localStorage.removeItem(USER_CACHE_STORAGE_KEY);
    } catch {}
};

const PORTAL_DASHBOARD_PREFIXES = [
    '/student-dashboard',
    '/admin-dashboard',
    '/faculty-dashboard',
    '/tpo-dashboard',
    '/institution',
    '/employer',
    '/recruiter-dashboard',
];

export const isPortalDashboardPath = (pathname = '') =>
    PORTAL_DASHBOARD_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

const getPortalNameFromPath = (pathname = '') => {
    if (pathname.startsWith('/admin-dashboard')) return 'Admin';
    if (pathname.startsWith('/tpo-dashboard') || pathname.startsWith('/institution')) return 'TPO';
    if (pathname.startsWith('/recruiter-dashboard') || pathname.startsWith('/employer')) return 'Recruiter';
    if (pathname.startsWith('/faculty-dashboard')) return 'Faculty';
    return 'Student';
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(() => readTokenMatchedCachedUser());
    const [loading, setLoading] = useState(true);
    const isLoggedOutRef = useRef(false);

    const logout = useCallback(async (explicitToken = null) => {
        const currentToken = explicitToken || localStorage.getItem('token');
        isLoggedOutRef.current = true;
        clearStoredSession();
        setUser(null);

        if (currentToken) {
            try {
                await api.get('/auth/logout', {
                    headers: { Authorization: `Bearer ${currentToken}` },
                });
            } catch (error) {
                console.error(error);
            }
        }
    }, []);

    useEffect(() => {
        const fetchUser = async () => {
            try {
                // If user returned from an active portal dashboard via browser Back/Forward, log out immediately
                const navEntries = typeof performance !== 'undefined' && performance.getEntriesByType
                    ? performance.getEntriesByType('navigation')
                    : [];
                const isBackForward = navEntries[0]?.type === 'back_forward';
                const currentPath = typeof window !== 'undefined' ? window.location.pathname : '';
                let hadActivePortal = false;
                try {
                    hadActivePortal = sessionStorage.getItem(ACTIVE_PORTAL_STORAGE_KEY) === '1';
                } catch {}

                if (isBackForward && !isPortalDashboardPath(currentPath) && hadActivePortal) {
                    await logout();
                    return;
                }

                const token = localStorage.getItem('token');
                if (token && isSessionInactive()) {
                    await logout(token);
                    return;
                }

                if (token && !isLoggedOutRef.current) {
                    const res = await api.get('/auth/me');
                    if (res.data.success && !isLoggedOutRef.current && localStorage.getItem('token')) {
                        if (isSessionInactive()) {
                            await logout(localStorage.getItem('token'));
                            return;
                        }
                        setUser(res.data.data);
                        writeUserCache(res.data.data);
                    }
                } else {
                    clearUserCache();
                    if (!token) clearLastActivity();
                }
            } catch (error) {
                console.error("Auth check failed:", error);
                clearStoredSession();
                setUser(null);
            } finally {
                setLoading(false);
            }
        };

        fetchUser();
    }, [logout]);

    // Handle browser Back/Forward cache (bfcache) restores cleanly
    useEffect(() => {
        const handlePageShow = (event) => {
            if (!event.persisted) return;
            const currentPath = window.location.pathname;
            const token = localStorage.getItem('token');
            let hadActivePortal = false;
            try {
                hadActivePortal = sessionStorage.getItem(ACTIVE_PORTAL_STORAGE_KEY) === '1';
            } catch {}

            if (isPortalDashboardPath(currentPath)) {
                if (!token) {
                    const targetPortal = getPortalNameFromPath(currentPath);
                    window.location.replace(`/login?portal=${targetPortal}`);
                }
            } else if (hadActivePortal && token) {
                logout();
            } else if (!token) {
                setUser(null);
            }
        };

        window.addEventListener('pageshow', handlePageShow);
        return () => window.removeEventListener('pageshow', handlePageShow);
    }, [logout]);

    const userRoleRef = useRef(user?.role);
    userRoleRef.current = user?.role;
    const isAuthenticated = Boolean(user);

    // Sync state immediately if API interceptor detects an expired 401 session
    useEffect(() => {
        const handleExpired = () => {
            isLoggedOutRef.current = true;
            clearLastActivity();
            setUser(null);
        };
        window.addEventListener('careersync_session_expired', handleExpired);
        return () => window.removeEventListener('careersync_session_expired', handleExpired);
    }, []);

    // Inactivity Timer (10 minutes) - persisted in localStorage so closing & reopening browser also enforces logout
    useEffect(() => {
        if (!isAuthenticated) return undefined;

        let timeoutId;
        let lastRecordedWrite = 0;
        let isHandlingTimeout = false;

        const handleTimeout = async () => {
            if (isHandlingTimeout) return;
            isHandlingTimeout = true;
            const userRole = userRoleRef.current;
            await logout();
            const portalMap = {
                admin: 'Admin',
                student: 'Student',
                tpo: 'TPO',
                recruiter: 'Recruiter',
                industry: 'Recruiter',
                faculty: 'Faculty'
            };
            const targetPortal = portalMap[userRole?.toLowerCase()] || 'Student';
            window.location.href = `/login?portal=${targetPortal}`;
        };

        const scheduleFromLastActivity = () => {
            clearTimeout(timeoutId);
            const lastActivity = getLastActivity();
            if (!lastActivity) {
                handleTimeout();
                return;
            }
            const remaining = INACTIVITY_TIMEOUT_MS - (Date.now() - lastActivity);
            if (remaining <= 0) {
                handleTimeout();
                return;
            }
            timeoutId = setTimeout(handleTimeout, remaining);
        };

        const handleActivity = () => {
            if (isHandlingTimeout) return;
            // If session already expired (e.g. tab slept or laptop woke up), do NOT refresh activity timestamp
            if (isSessionInactive()) {
                handleTimeout();
                return;
            }
            const now = Date.now();
            if (now - lastRecordedWrite >= 5000) {
                lastRecordedWrite = now;
                recordLastActivity(now);
                scheduleFromLastActivity();
            }
        };

        const handleVisibilityOrFocus = () => {
            if (document.visibilityState === 'hidden') return;
            if (isSessionInactive()) {
                handleTimeout();
            } else {
                scheduleFromLastActivity();
            }
        };

        const handleStorage = (e) => {
            if (e.key === 'token' && !e.newValue) {
                clearTimeout(timeoutId);
                isLoggedOutRef.current = true;
                clearStoredSession();
                setUser(null);
            } else if (e.key === LAST_ACTIVITY_STORAGE_KEY) {
                scheduleFromLastActivity();
            }
        };

        // Ensure activity timestamp exists at start of active authenticated session
        if (!getLastActivity()) {
            recordLastActivity();
        }
        scheduleFromLastActivity();

        const intervalId = setInterval(() => {
            if (isSessionInactive()) {
                handleTimeout();
            }
        }, 15000);

        const events = ['mousedown', 'mousemove', 'keydown', 'keypress', 'scroll', 'touchstart', 'click', 'pointerdown'];
        const listenerOpts = { passive: true };
        events.forEach((evt) => window.addEventListener(evt, handleActivity, listenerOpts));
        document.addEventListener('visibilitychange', handleVisibilityOrFocus);
        window.addEventListener('focus', handleVisibilityOrFocus);
        window.addEventListener('storage', handleStorage);

        return () => {
            clearTimeout(timeoutId);
            clearInterval(intervalId);
            events.forEach((evt) => window.removeEventListener(evt, handleActivity, listenerOpts));
            document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
            window.removeEventListener('focus', handleVisibilityOrFocus);
            window.removeEventListener('storage', handleStorage);
        };
    }, [isAuthenticated, logout]);


    const login = async (credentials) => {
        isLoggedOutRef.current = false;
        const res = await api.post('/auth/login', credentials);
        if (res.data.success) {
            if (res.data.userId) {
                // Return userId for OTP flow
                return { success: true, userId: res.data.userId, otp: res.data.otp };
            }
            // Fallback if no OTP required
            localStorage.setItem('token', res.data.token);
            recordLastActivity();
            setUser(res.data.user);
            writeUserCache(res.data.user);
            return { success: true };
        }
        return { success: false };
    };

        const googleAuth = async (credential, role, isRegister = false) => {
        try {
            isLoggedOutRef.current = false;
            const res = await api.post('/auth/google', { credential, role, isRegister });
            if (res.data.success) {
                localStorage.setItem('token', res.data.token);
                recordLastActivity();
                setUser(res.data.user);
                writeUserCache(res.data.user);
                return { success: true, user: res.data.user };
            }
            return { success: false, error: res.data.error };
        } catch (err) {
            return { success: false, error: err.response?.data?.error || err.message };
        }
    };

    const register = async (userData) => {
        isLoggedOutRef.current = false;
        const res = await api.post('/auth/register', userData);
        if (res.data.success) {
            localStorage.setItem('token', res.data.token);
            recordLastActivity();
            setUser(res.data.user);
            writeUserCache(res.data.user);
            return true;
        }
        return false;
    };

    
    const githubAuth = async (code, role, isRegister = false) => {
        try {
            isLoggedOutRef.current = false;
            const res = await api.post('/auth/github', { code, role, isRegister });
            if (res.data.success) {
                localStorage.setItem('token', res.data.token);
                recordLastActivity();
                setUser(res.data.user);
                writeUserCache(res.data.user);
                return { success: true, user: res.data.user };
            }
            return { success: false, error: res.data.error || 'GitHub auth failed' };
        } catch (err) {
            return { success: false, error: err.response?.data?.error || err.message || 'GitHub auth failed' };
        }
    };

    const updateUser = useCallback((updatedData) => {
        if (!updatedData) return;
        isLoggedOutRef.current = false;
        setUser((prev) => {
            const nextUser = prev ? { ...prev, ...updatedData } : updatedData;
            writeUserCache(nextUser);
            return nextUser;
        });
    }, []);

    const completeAuthSession = useCallback((token, userData = null) => {
        if (!token) return;
        isLoggedOutRef.current = false;
        try {
            localStorage.setItem('token', token);
        } catch {}
        recordLastActivity();
        if (userData) {
            setUser(userData);
            writeUserCache(userData);
        }
        // Silently fetch full user profile in the background after instant dashboard redirect
        api.get('/auth/me', {
            headers: { Authorization: `Bearer ${token}` }
        })
            .then((res) => {
                if (res.data?.success && !isLoggedOutRef.current && localStorage.getItem('token') === token) {
                    setUser(res.data.data);
                    writeUserCache(res.data.data);
                }
            })
            .catch(() => {});
    }, []);

    return (
        <AuthContext.Provider value={{ user, setUser, updateUser, completeAuthSession, loading, login, googleAuth, githubAuth, register, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

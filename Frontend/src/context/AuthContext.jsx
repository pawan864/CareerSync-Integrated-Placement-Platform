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

const readTokenMatchedCachedUser = () => {
    try {
        const token = localStorage.getItem('token');
        if (!token) return null;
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

    const logout = useCallback(async () => {
        const currentToken = localStorage.getItem('token');
        isLoggedOutRef.current = true;
        try {
            sessionStorage.removeItem(ACTIVE_PORTAL_STORAGE_KEY);
            Object.values(PORTAL_TAB_STORAGE_KEYS).forEach((key) => sessionStorage.removeItem(key));
        } catch {}
        clearUserCache();
        localStorage.removeItem('token');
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
                if (token && !isLoggedOutRef.current) {
                    const res = await api.get('/auth/me');
                    if (res.data.success && !isLoggedOutRef.current && localStorage.getItem('token')) {
                        setUser(res.data.data);
                        writeUserCache(res.data.data);
                    }
                } else {
                    clearUserCache();
                }
            } catch (error) {
                console.error("Auth check failed:", error);
                clearUserCache();
                localStorage.removeItem('token');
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
            setUser(null);
        };
        window.addEventListener('careersync_session_expired', handleExpired);
        return () => window.removeEventListener('careersync_session_expired', handleExpired);
    }, []);

    // Inactivity Timer (2 minutes)
    useEffect(() => {
        if (!isAuthenticated) return undefined;

        let timeoutId;
        let throttleTimeout;

        const handleTimeout = async () => {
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

        const resetTimer = () => {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(handleTimeout, 2 * 60 * 1000); // 2 minutes
        };

        const throttledResetTimer = () => {
            if (!throttleTimeout) {
                throttleTimeout = setTimeout(() => {
                    resetTimer();
                    throttleTimeout = null;
                }, 1000);
            }
        };

        resetTimer();
        const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'];
        const listenerOpts = { passive: true };
        events.forEach(e => window.addEventListener(e, throttledResetTimer, listenerOpts));

        return () => {
            clearTimeout(timeoutId);
            clearTimeout(throttleTimeout);
            events.forEach(e => window.removeEventListener(e, throttledResetTimer, listenerOpts));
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

    return (
        <AuthContext.Provider value={{ user, setUser, updateUser, loading, login, googleAuth, githubAuth, register, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

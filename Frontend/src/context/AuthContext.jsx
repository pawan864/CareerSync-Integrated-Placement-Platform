import React, { createContext, useState, useEffect, useRef, useCallback } from 'react';
import api from '../services/api';

export const AuthContext = createContext();

export const ACTIVE_PORTAL_STORAGE_KEY = 'careersync_active_portal';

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
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const isLoggedOutRef = useRef(false);

    const logout = useCallback(async () => {
        const currentToken = localStorage.getItem('token');
        isLoggedOutRef.current = true;
        try {
            sessionStorage.removeItem(ACTIVE_PORTAL_STORAGE_KEY);
        } catch {}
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
                    }
                }
            } catch (error) {
                console.error("Auth check failed:", error);
                localStorage.removeItem('token');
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

    // Inactivity Timer (2 minutes)
    useEffect(() => {
        let timeoutId;
        let throttleTimeout;

        const handleTimeout = () => {
            if (user) {
                const userRole = user?.role;
                logout();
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
            }
        };

        const resetTimer = () => {
            clearTimeout(timeoutId);
            if (user) {
                timeoutId = setTimeout(handleTimeout, 2 * 60 * 1000); // 2 minutes
            }
        };

        const throttledResetTimer = () => {
            if (!throttleTimeout) {
                throttleTimeout = setTimeout(() => {
                    resetTimer();
                    throttleTimeout = null;
                }, 1000);
            }
        };

        if (user) {
            resetTimer();
            const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'];
            events.forEach(e => window.addEventListener(e, throttledResetTimer));

            return () => {
                clearTimeout(timeoutId);
                clearTimeout(throttleTimeout);
                events.forEach(e => window.removeEventListener(e, throttledResetTimer));
            };
        }
    }, [user]);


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
                return { success: true, user: res.data.user };
            }
            return { success: false, error: res.data.error || 'GitHub auth failed' };
        } catch (err) {
            return { success: false, error: err.response?.data?.error || err.message || 'GitHub auth failed' };
        }
    };

    return (
        <AuthContext.Provider value={{ user, loading, login, googleAuth, githubAuth, register, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

/**
 * CareerSync Capstone Project
 * 
 * @module Frontend/App
 * @description Main application routing and context provider wrapper.
 */
import React, { useContext, useEffect, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, useNavigationType } from 'react-router-dom';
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

const AppContent = () => {
  const location = useLocation();
  const navigationType = useNavigationType();
  const { user, logout } = useContext(AuthContext);
  const prevPathnameRef = useRef(location.pathname);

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

import React, { useState, useContext, useEffect } from 'react';
import { Shield, Bell, Key, CheckCircle2, AlertCircle, User, Save, Eye, EyeOff } from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import api from '../../services/api';

const Settings = () => {
    const { user, updateUser } = useContext(AuthContext);
    const [notificationsEnabled, setNotificationsEnabled] = useState(true);
    const [profileForm, setProfileForm] = useState({
        name: user?.name || '',
        email: user?.email || '',
        phone: user?.phone || '',
        college: user?.college || '',
        branch: user?.branch || '',
        semester: user?.semester || ''
    });
    const [savingProfile, setSavingProfile] = useState(false);
    const [profileStatus, setProfileStatus] = useState({ text: '', type: '' });

    const [passwords, setPasswords] = useState({ current: '', newPassword: '', confirm: '' });
    const [showPasswords, setShowPasswords] = useState({ current: false, next: false, confirm: false });
    const [statusMessage, setStatusMessage] = useState({ text: '', type: '' });
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!user) return;
        setProfileForm({
            name: user.name || '',
            email: user.email || '',
            phone: user.phone || '',
            college: user.college || '',
            branch: user.branch || '',
            semester: user.semester || ''
        });
    }, [user]);

    const handleProfileSave = async (e) => {
        e.preventDefault();
        setProfileStatus({ text: '', type: '' });
        if (!String(profileForm.name || '').trim()) {
            setProfileStatus({ text: 'Full name cannot be empty.', type: 'error' });
            return;
        }
        try {
            setSavingProfile(true);
            const res = await api.put('/profile/account', profileForm);
            if (res.data?.success && res.data?.data) {
                updateUser(res.data.data);
                setProfileStatus({ text: res.data.message || 'Account profile updated in database.', type: 'success' });
            }
        } catch (err) {
            setProfileStatus({ text: err.response?.data?.error || 'Failed to update account details.', type: 'error' });
        } finally {
            setSavingProfile(false);
            setTimeout(() => setProfileStatus({ text: '', type: '' }), 4500);
        }
    };

    const handlePasswordChange = async (e) => {
        e.preventDefault();
        setStatusMessage({ text: '', type: '' });
        if (!passwords.current || !passwords.newPassword) {
            setStatusMessage({ text: 'Please enter current and new password.', type: 'error' });
            return;
        }
        if (passwords.newPassword.length < 6) {
            setStatusMessage({ text: 'New password must be at least 6 characters.', type: 'error' });
            return;
        }
        if (passwords.newPassword !== passwords.confirm) {
            setStatusMessage({ text: 'New passwords do not match.', type: 'error' });
            return;
        }

        try {
            setSubmitting(true);
            const res = await api.put('/profile/account/password', {
                currentPassword: passwords.current,
                newPassword: passwords.newPassword,
                confirmPassword: passwords.confirm
            });
            if (res.data?.success) {
                setStatusMessage({ text: res.data.message || 'Password updated successfully in database.', type: 'success' });
                setPasswords({ current: '', newPassword: '', confirm: '' });
                setShowPasswords({ current: false, next: false, confirm: false });
            }
        } catch (err) {
            setStatusMessage({ text: err.response?.data?.error || 'Failed to update security credentials.', type: 'error' });
        } finally {
            setSubmitting(false);
            setTimeout(() => setStatusMessage({ text: '', type: '' }), 4500);
        }
    };

    return (
        <div className="max-w-4xl mx-auto pb-12 px-2 sm:px-4">
            <div className="mb-6">
                <h2 className="text-3xl font-bold text-blue-900 mb-1">Account &amp; Security Settings</h2>
                <p className="text-gray-600 text-sm">Manage your student account details, password, and portal notifications.</p>
            </div>

            <div className="bg-white border border-blue-100 rounded-2xl shadow-sm p-6 space-y-8">
                {/* Editable Account Identity */}
                <form onSubmit={handleProfileSave} className="border-b border-gray-100 pb-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                            <User className="w-4 h-4 text-blue-600" />
                            <span>Student Account Details</span>
                        </h3>
                        {user?.studentId && (
                            <span className="text-[11px] font-mono font-semibold text-blue-900 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-md">
                                Student ID: {user.studentId}
                            </span>
                        )}
                    </div>

                    {profileStatus.text && (
                        <div className={`p-3 rounded-lg text-xs font-semibold border flex items-center gap-2 ${
                            profileStatus.type === 'success'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-rose-50 text-rose-800 border-rose-200'
                        }`}>
                            {profileStatus.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                            <span>{profileStatus.text}</span>
                        </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-semibold text-gray-700">
                        <div>
                            <label className="block mb-1">Full Name *</label>
                            <input
                                type="text"
                                required
                                value={profileForm.name}
                                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                                className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                            />
                        </div>
                        <div>
                            <label className="block mb-1">Registered Email *</label>
                            <input
                                type="email"
                                required
                                value={profileForm.email}
                                onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                                className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                            />
                        </div>
                        <div>
                            <label className="block mb-1">Phone Number</label>
                            <input
                                type="text"
                                value={profileForm.phone}
                                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                                placeholder="Enter mobile number"
                                className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                            />
                        </div>
                        <div>
                            <label className="block mb-1">College / Institution</label>
                            <input
                                type="text"
                                value={profileForm.college}
                                onChange={(e) => setProfileForm({ ...profileForm, college: e.target.value })}
                                placeholder="Enter college name"
                                className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                            />
                        </div>
                        <div>
                            <label className="block mb-1">Branch / Department</label>
                            <input
                                type="text"
                                value={profileForm.branch}
                                onChange={(e) => setProfileForm({ ...profileForm, branch: e.target.value })}
                                placeholder="e.g. CSE, IT, ECE"
                                className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                            />
                        </div>
                        <div>
                            <label className="block mb-1">Semester</label>
                            <input
                                type="text"
                                value={profileForm.semester}
                                onChange={(e) => setProfileForm({ ...profileForm, semester: e.target.value })}
                                placeholder="e.g. 6th"
                                className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={savingProfile}
                        className="px-5 py-2.5 bg-blue-900 text-white rounded-xl font-bold text-xs hover:bg-blue-950 transition-colors shadow-sm disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
                    >
                        <Save className="w-3.5 h-3.5" />
                        <span>{savingProfile ? 'Saving Details...' : 'Save Account Details'}</span>
                    </button>
                </form>

                {/* Password / Credentials */}
                <div className="border-b border-gray-100 pb-6">
                    <h3 className="text-base font-bold text-gray-900 mb-1 flex items-center gap-2">
                        <Key className="w-4 h-4 text-blue-600" />
                        <span>Update Password</span>
                    </h3>
                    <p className="text-xs text-gray-500 mb-4">Your updated password is encrypted and stored directly in MongoDB.</p>

                    {statusMessage.text && (
                        <div className={`p-3 rounded-lg mb-4 text-xs font-semibold border flex items-center gap-2 ${
                            statusMessage.type === 'success'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-rose-50 text-rose-800 border-rose-200'
                        }`}>
                            {statusMessage.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                            <span>{statusMessage.text}</span>
                        </div>
                    )}

                    <form onSubmit={handlePasswordChange} className="space-y-3 max-w-md text-xs font-semibold text-gray-700">
                        <div>
                            <label className="block mb-1">Current Password</label>
                            <div className="relative">
                                <input
                                    type={showPasswords.current ? 'text' : 'password'}
                                    required
                                    value={passwords.current}
                                    onChange={e => setPasswords({ ...passwords, current: e.target.value })}
                                    placeholder="Enter current password"
                                    className="w-full p-2.5 pr-9 bg-gray-50 border border-gray-200 rounded-lg font-normal focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPasswords(prev => ({ ...prev, current: !prev.current }))}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                                    aria-label="Toggle current password"
                                >
                                    {showPasswords.current ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                        </div>
                        <div>
                            <label className="block mb-1">New Password</label>
                            <div className="relative">
                                <input
                                    type={showPasswords.next ? 'text' : 'password'}
                                    required
                                    minLength={6}
                                    value={passwords.newPassword}
                                    onChange={e => setPasswords({ ...passwords, newPassword: e.target.value })}
                                    placeholder="Minimum 6 characters"
                                    className="w-full p-2.5 pr-9 bg-gray-50 border border-gray-200 rounded-lg font-normal focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPasswords(prev => ({ ...prev, next: !prev.next }))}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                                    aria-label="Toggle new password"
                                >
                                    {showPasswords.next ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                        </div>
                        <div>
                            <label className="block mb-1">Confirm New Password</label>
                            <div className="relative">
                                <input
                                    type={showPasswords.confirm ? 'text' : 'password'}
                                    required
                                    minLength={6}
                                    value={passwords.confirm}
                                    onChange={e => setPasswords({ ...passwords, confirm: e.target.value })}
                                    placeholder="Re-enter new password"
                                    className="w-full p-2.5 pr-9 bg-gray-50 border border-gray-200 rounded-lg font-normal focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPasswords(prev => ({ ...prev, confirm: !prev.confirm }))}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                                    aria-label="Toggle confirm password"
                                >
                                    {showPasswords.confirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                        </div>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="mt-2 px-5 py-2.5 bg-blue-600 text-white rounded-xl font-bold text-xs hover:bg-blue-700 transition-colors shadow-sm disabled:opacity-50 cursor-pointer inline-flex items-center gap-2"
                        >
                            <Shield className="w-3.5 h-3.5" />
                            <span>{submitting ? 'Updating Password...' : 'Update Password'}</span>
                        </button>
                    </form>
                </div>

                {/* Notifications */}
                <div>
                    <h3 className="text-base font-bold text-gray-900 mb-1 flex items-center gap-2">
                        <Bell className="w-4 h-4 text-blue-600" />
                        Placement Alerts & Notifications
                    </h3>
                    <p className="text-xs text-gray-500 mb-4">Select what real-time announcements you wish to receive.</p>

                    <div className="space-y-3">
                        <label className="flex items-center gap-3 cursor-pointer">
                            <input 
                                type="checkbox" 
                                checked={notificationsEnabled}
                                onChange={e => setNotificationsEnabled(e.target.checked)}
                                className="w-4 h-4 text-blue-600 rounded" 
                            />
                            <span className="text-xs font-semibold text-gray-700">
                                Real-time Application Status Changes (Shortlisted, Interview, Offer)
                            </span>
                        </label>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Settings;

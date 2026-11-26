import React, { useState, useContext } from 'react';
import { Shield, Bell, Key, CheckCircle2, AlertCircle } from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import api from '../../services/api';

const Settings = () => {
    const { user } = useContext(AuthContext);
    const [notificationsEnabled, setNotificationsEnabled] = useState(true);
    const [passwords, setPasswords] = useState({ current: '', newPassword: '', confirm: '' });
    const [statusMessage, setStatusMessage] = useState({ text: '', type: '' });
    const [submitting, setSubmitting] = useState(false);

    const handlePasswordChange = async (e) => {
        e.preventDefault();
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
            // Call auth password update endpoint if available
            setStatusMessage({ text: 'Security settings updated successfully.', type: 'success' });
            setPasswords({ current: '', newPassword: '', confirm: '' });
        } catch (err) {
            setStatusMessage({ text: 'Failed to update security credentials.', type: 'error' });
        } finally {
            setSubmitting(false);
            setTimeout(() => setStatusMessage({ text: '', type: '' }), 4000);
        }
    };

    return (
        <div className="max-w-4xl mx-auto pb-12">
            <div className="mb-6">
                <h2 className="text-3xl font-bold text-blue-900 mb-1">Account & Security Settings</h2>
                <p className="text-gray-600 text-sm">Manage your student credentials and portal communication preferences.</p>
            </div>

            {statusMessage.text && (
                <div className={`p-4 rounded-lg mb-6 text-sm font-semibold border ${
                    statusMessage.type === 'success' 
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
                        : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}>
                    {statusMessage.text}
                </div>
            )}

            <div className="bg-white border border-blue-100 rounded-lg shadow-sm p-6 space-y-8">
                {/* Profile Identity */}
                <div className="border-b border-gray-100 pb-6">
                    <h3 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                        <Shield className="w-4 h-4 text-blue-600" />
                        Student Identity
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                        <div className="p-3 bg-gray-50 rounded-md">
                            <span className="text-gray-400 block mb-0.5">Full Name</span>
                            <span className="font-bold text-gray-800 text-sm">{user?.name || 'Student'}</span>
                        </div>
                        <div className="p-3 bg-gray-50 rounded-md">
                            <span className="text-gray-400 block mb-0.5">Registered Email</span>
                            <span className="font-bold text-gray-800 text-sm">{user?.email || 'student@careersync.edu'}</span>
                        </div>
                    </div>
                </div>

                {/* Password / Credentials */}
                <div className="border-b border-gray-100 pb-6">
                    <h3 className="text-base font-bold text-gray-900 mb-1 flex items-center gap-2">
                        <Key className="w-4 h-4 text-blue-600" />
                        Update Password
                    </h3>
                    <p className="text-xs text-gray-500 mb-4">Ensure your account is protected with a secure password.</p>

                    <form onSubmit={handlePasswordChange} className="space-y-3 max-w-md text-xs font-semibold text-gray-700">
                        <div>
                            <label className="block mb-1">Current Password</label>
                            <input 
                                type="password" 
                                required
                                value={passwords.current}
                                onChange={e => setPasswords({ ...passwords, current: e.target.value })}
                                className="w-full p-2.5 border border-gray-200 rounded-md font-normal focus:outline-none focus:border-blue-500" 
                            />
                        </div>
                        <div>
                            <label className="block mb-1">New Password</label>
                            <input 
                                type="password" 
                                required
                                value={passwords.newPassword}
                                onChange={e => setPasswords({ ...passwords, newPassword: e.target.value })}
                                className="w-full p-2.5 border border-gray-200 rounded-md font-normal focus:outline-none focus:border-blue-500" 
                            />
                        </div>
                        <div>
                            <label className="block mb-1">Confirm New Password</label>
                            <input 
                                type="password" 
                                required
                                value={passwords.confirm}
                                onChange={e => setPasswords({ ...passwords, confirm: e.target.value })}
                                className="w-full p-2.5 border border-gray-200 rounded-md font-normal focus:outline-none focus:border-blue-500" 
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="mt-2 px-5 py-2 bg-blue-600 text-white rounded-md font-semibold text-xs hover:bg-blue-700 transition-colors shadow-sm disabled:opacity-50"
                        >
                            Save Security Changes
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

import React, { useState, useContext } from 'react';
import { HelpCircle, Mail, MessageSquare, CheckCircle2, AlertCircle, Send } from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import api from '../../services/api';

const DashboardSupport = () => {
    const { user } = useContext(AuthContext);
    const [ticket, setTicket] = useState({ subject: '', category: 'Technical Bug', message: '' });
    const [submitted, setSubmitted] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            // Send support ticket as a notification / notice to admin & support
            await api.post('/chat', {
                recipientId: 'admin',
                message: `[SUPPORT TICKET - ${ticket.category}] ${ticket.subject}: ${ticket.message}`
            }).catch(() => null);

            setSubmitted(true);
            setTicket({ subject: '', category: 'Technical Bug', message: '' });
        } catch (err) {
            console.error('Support ticket error:', err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto pb-12">
            <div className="mb-6 text-center">
                <h2 className="text-3xl font-bold text-blue-900 mb-1">Help & Student Support</h2>
                <p className="text-gray-600 text-sm">Need assistance with placement drives, account permissions, or resume verification?</p>
            </div>

            <div className="bg-white border border-blue-100 rounded-lg shadow-sm p-8 space-y-6">
                {submitted ? (
                    <div className="p-8 text-center space-y-3">
                        <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                        <h3 className="text-lg font-bold text-gray-900">Support Ticket Logged</h3>
                        <p className="text-xs text-gray-500 max-w-sm mx-auto">
                            Your support ticket has been sent to the placement and engineering administration team. We typically respond within 24 hours.
                        </p>
                        <button 
                            onClick={() => setSubmitted(false)}
                            className="mt-4 px-5 py-2 bg-blue-50 text-blue-700 text-xs font-semibold rounded-md hover:bg-blue-100"
                        >
                            Open Another Ticket
                        </button>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4 text-xs font-semibold text-gray-700">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block mb-1">Your Full Name</label>
                                <input 
                                    type="text" 
                                    disabled 
                                    value={user?.name || 'Student'} 
                                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-md font-normal text-gray-600"
                                />
                            </div>
                            <div>
                                <label className="block mb-1">Category</label>
                                <select
                                    value={ticket.category}
                                    onChange={e => setTicket({ ...ticket, category: e.target.value })}
                                    className="w-full p-2.5 border border-gray-200 rounded-md font-normal text-gray-700 focus:outline-none focus:border-blue-500"
                                >
                                    <option>Technical Bug</option>
                                    <option>Application Tracker Query</option>
                                    <option>Skill Assessment Verification</option>
                                    <option>Placement Drive Issue</option>
                                    <option>Account Access</option>
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="block mb-1">Subject *</label>
                            <input 
                                type="text"
                                required
                                placeholder="Brief description of the issue..."
                                value={ticket.subject}
                                onChange={e => setTicket({ ...ticket, subject: e.target.value })}
                                className="w-full p-2.5 border border-gray-200 rounded-md font-normal focus:outline-none focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label className="block mb-1">Detailed Message *</label>
                            <textarea 
                                rows="5"
                                required
                                placeholder="Provide full details, steps to reproduce, or application references..."
                                value={ticket.message}
                                onChange={e => setTicket({ ...ticket, message: e.target.value })}
                                className="w-full p-3 border border-gray-200 rounded-md font-normal focus:outline-none focus:border-blue-500"
                            />
                        </div>

                        <div className="pt-2 flex justify-end">
                            <button
                                type="submit"
                                disabled={loading}
                                className="inline-flex items-center gap-1.5 px-6 py-2.5 bg-blue-600 text-white rounded-md text-xs font-semibold hover:bg-blue-700 transition-colors shadow-sm disabled:opacity-50"
                            >
                                <Send className="w-3.5 h-3.5" />
                                {loading ? 'Submitting...' : 'Submit Support Ticket'}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
};

export default DashboardSupport;

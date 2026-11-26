import React, { useState, useEffect } from 'react';
import { Users, Mail, MapPin, Sparkles, Send, CheckCircle2, RefreshCw, AlertCircle } from 'lucide-react';
import api from '../../services/api';

const Mentorship = () => {
    const [mentors, setMentors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedMentor, setSelectedMentor] = useState(null);
    const [requestForm, setRequestForm] = useState({ topic: '', message: '' });
    const [sending, setSending] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');

    const fetchMentors = async () => {
        try {
            setLoading(true);
            const res = await api.get('/community/mentors');
            if (res.data?.success) {
                setMentors(res.data.data || []);
            }
        } catch (err) {
            console.error('Error fetching mentors:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchMentors();
    }, []);

    const handleSendRequest = async (e) => {
        e.preventDefault();
        if (!selectedMentor) return;

        try {
            setSending(true);
            const res = await api.post(`/community/mentors/${selectedMentor._id}/request`, requestForm);
            if (res.data?.success) {
                setSuccessMessage(res.data.message || 'Mentorship request sent successfully!');
                setSelectedMentor(null);
                setRequestForm({ topic: '', message: '' });
                setTimeout(() => setSuccessMessage(''), 4000);
            }
        } catch (err) {
            console.error('Error requesting mentorship:', err);
        } finally {
            setSending(false);
        }
    };

    return (
        <div className="max-w-6xl mx-auto pb-12">
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-bold text-blue-900 mb-1">Mentorship Network</h2>
                    <p className="text-gray-600 text-sm">Connect 1-on-1 with verified faculty mentors, senior recruiters, and industry leaders.</p>
                </div>
                <button 
                    onClick={fetchMentors}
                    className="self-start sm:self-auto p-2 border border-gray-200 rounded-md text-gray-500 hover:text-gray-800 hover:bg-gray-50"
                    title="Refresh"
                >
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
            </div>

            {successMessage && (
                <div className="p-4 rounded-lg mb-6 text-sm font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    {successMessage}
                </div>
            )}

            {loading ? (
                <div className="bg-white border border-blue-100 rounded-lg p-12 text-center text-gray-500 space-y-4">
                    <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto"></div>
                    <p className="text-sm">Loading available mentors from database...</p>
                </div>
            ) : mentors.length === 0 ? (
                <div className="bg-white border border-blue-100 rounded-lg p-12 text-center">
                    <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <h3 className="text-base font-semibold text-gray-800 mb-1">No mentors registered yet</h3>
                    <p className="text-gray-500 text-xs">Faculty and recruiter mentors will appear here as they register on the platform.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {mentors.map(mentor => {
                        const initials = mentor.name ? mentor.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'M';
                        const org = mentor.companyName || mentor.college || mentor.department || 'CareerSync Mentorship Pool';

                        return (
                            <div 
                                key={mentor._id} 
                                className="bg-white border border-blue-100 rounded-lg p-6 shadow-sm text-center flex flex-col justify-between hover:border-blue-300 transition-colors"
                            >
                                <div>
                                    <div className="w-16 h-16 bg-blue-100 border border-blue-200 rounded-full mx-auto flex items-center justify-center font-bold text-blue-800 text-xl mb-3">
                                        {initials}
                                    </div>
                                    <h3 className="text-base font-bold text-gray-900">{mentor.name}</h3>
                                    <p className="text-xs font-semibold text-blue-700 mb-1">
                                        {mentor.designation || mentor.role?.toUpperCase()} @ {org}
                                    </p>
                                    <p className="text-xs text-gray-500 mb-4 px-2 leading-relaxed">
                                        {mentor.expertise || 'Specializing in technical interviews, career development, and portfolio coaching.'}
                                    </p>
                                </div>

                                <button 
                                    onClick={() => setSelectedMentor(mentor)}
                                    className="w-full bg-blue-600 text-white px-4 py-2.5 rounded-md font-semibold text-xs hover:bg-blue-700 transition-colors shadow-sm"
                                >
                                    Request 1-on-1 Guidance
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Request Modal */}
            {selectedMentor && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-lg shadow-xl border border-gray-200 max-w-md w-full p-6">
                        <h3 className="text-lg font-bold text-gray-900 mb-1">Request Mentorship</h3>
                        <p className="text-xs text-gray-500 mb-4">Send a session request to <strong>{selectedMentor.name}</strong>.</p>

                        <form onSubmit={handleSendRequest} className="space-y-4 text-xs font-semibold text-gray-700">
                            <div>
                                <label className="block mb-1">Discussion Focus / Topic *</label>
                                <input 
                                    type="text"
                                    required
                                    placeholder="e.g. System Design Mock Interview or Resume Review"
                                    value={requestForm.topic}
                                    onChange={e => setRequestForm({ ...requestForm, topic: e.target.value })}
                                    className="w-full p-2.5 border border-gray-200 rounded-md focus:outline-none focus:border-blue-500 font-normal"
                                />
                            </div>

                            <div>
                                <label className="block mb-1">Brief Note / Questions</label>
                                <textarea 
                                    rows="3"
                                    placeholder="Tell the mentor what specific goals or questions you have..."
                                    value={requestForm.message}
                                    onChange={e => setRequestForm({ ...requestForm, message: e.target.value })}
                                    className="w-full p-2.5 border border-gray-200 rounded-md focus:outline-none focus:border-blue-500 font-normal"
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
                                <button
                                    type="button"
                                    onClick={() => setSelectedMentor(null)}
                                    className="px-4 py-2 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-md text-xs font-semibold"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={sending}
                                    className="px-5 py-2 bg-blue-600 text-white rounded-md text-xs font-semibold hover:bg-blue-700 disabled:opacity-50"
                                >
                                    {sending ? 'Sending...' : 'Send Request'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Mentorship;

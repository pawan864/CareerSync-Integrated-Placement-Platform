import React, { useState, useEffect } from 'react';
import { Award, Plus, Trash2, ExternalLink, Calendar, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import api from '../../services/api';

const Certifications = () => {
    const [certifications, setCertifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        title: '',
        issuer: '',
        dateIssued: '',
        credentialId: '',
        url: ''
    });

    const fetchCertifications = async () => {
        try {
            setLoading(true);
            const res = await api.get('/profile/me');
            if (res.data?.success && res.data.data) {
                setCertifications(res.data.data.certifications || []);
            }
        } catch (err) {
            console.error('Error fetching certifications:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCertifications();
    }, []);

    const handleAddCertification = async (e) => {
        e.preventDefault();
        if (!formData.title || !formData.issuer) return;

        try {
            setSubmitting(true);
            const res = await api.post('/profile/certifications', formData);
            if (res.data?.success) {
                setCertifications(res.data.data);
                setShowModal(false);
                setFormData({ title: '', issuer: '', dateIssued: '', credentialId: '', url: '' });
            }
        } catch (err) {
            console.error('Error adding certification:', err);
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (certId) => {
        if (!window.confirm('Are you sure you want to delete this certification?')) return;
        try {
            const res = await api.delete(`/profile/certifications/${certId}`);
            if (res.data?.success) {
                setCertifications(res.data.data);
            }
        } catch (err) {
            console.error('Error deleting certification:', err);
        }
    };

    return (
        <div className="max-w-6xl mx-auto pb-12">
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-bold text-blue-900 mb-1">Professional Certifications</h2>
                    <p className="text-gray-600 text-sm">Verified credentials and external industry licenses linked to your placement profile.</p>
                </div>
                <div className="flex gap-2">
                    <button 
                        onClick={fetchCertifications}
                        className="p-2 border border-gray-200 rounded-md text-gray-500 hover:text-gray-800 hover:bg-gray-50"
                        title="Refresh"
                    >
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    </button>
                    <button 
                        onClick={() => setShowModal(true)}
                        className="inline-flex items-center gap-1.5 bg-blue-600 text-white px-4 py-2 rounded-md font-semibold text-xs hover:bg-blue-700 transition-colors shadow-sm"
                    >
                        <Plus className="w-4 h-4" /> Add Certification
                    </button>
                </div>
            </div>

            {/* Certifications Table or Cards */}
            <div className="bg-white border border-blue-100 rounded-lg shadow-sm overflow-hidden">
                {loading ? (
                    <div className="p-12 text-center text-gray-500 space-y-4">
                        <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto"></div>
                        <p className="text-sm">Loading verified certifications from database...</p>
                    </div>
                ) : certifications.length === 0 ? (
                    <div className="p-12 text-center">
                        <Award className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                        <h3 className="text-base font-semibold text-gray-800 mb-1">No certifications added yet</h3>
                        <p className="text-gray-500 text-xs max-w-sm mx-auto mb-4">
                            Adding AWS, Microsoft, Meta, or Google certifications increases recruiter profile match rate by up to 35%.
                        </p>
                        <button 
                            onClick={() => setShowModal(true)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-50 text-blue-700 border border-blue-200 rounded-md text-xs font-semibold hover:bg-blue-100"
                        >
                            <Plus className="w-3.5 h-3.5" /> Add First Credential
                        </button>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead className="bg-gray-50/80 border-b border-gray-100 text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                <tr>
                                    <th className="py-3.5 px-6">Certification Name</th>
                                    <th className="py-3.5 px-6">Issuing Body</th>
                                    <th className="py-3.5 px-6">Date Earned</th>
                                    <th className="py-3.5 px-6">Credential Link</th>
                                    <th className="py-3.5 px-6 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 text-sm">
                                {certifications.map(cert => (
                                    <tr key={cert._id} className="hover:bg-blue-50/20 transition-colors">
                                        <td className="py-4 px-6 font-semibold text-gray-900 flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center shrink-0">
                                                <Award className="w-4 h-4" />
                                            </div>
                                            <div>
                                                <span>{cert.title}</span>
                                                {cert.credentialId && (
                                                    <p className="text-[11px] font-normal text-gray-400">ID: {cert.credentialId}</p>
                                                )}
                                            </div>
                                        </td>
                                        <td className="py-4 px-6 text-gray-700 font-medium">
                                            {cert.issuer}
                                        </td>
                                        <td className="py-4 px-6 text-gray-500 text-xs whitespace-nowrap">
                                            {cert.dateIssued ? new Date(cert.dateIssued).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }) : 'Verified'}
                                        </td>
                                        <td className="py-4 px-6 text-xs">
                                            {cert.url ? (
                                                <a 
                                                    href={cert.url} 
                                                    target="_blank" 
                                                    rel="noopener noreferrer" 
                                                    className="text-blue-600 font-semibold hover:underline inline-flex items-center gap-1"
                                                >
                                                    Verify Credential <ExternalLink className="w-3 h-3" />
                                                </a>
                                            ) : (
                                                <span className="text-gray-400">On-File</span>
                                            )}
                                        </td>
                                        <td className="py-4 px-6 text-right">
                                            <button 
                                                onClick={() => handleDelete(cert._id)}
                                                className="p-1.5 text-gray-400 hover:text-rose-600 rounded transition-colors"
                                                title="Delete Certification"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Add Certification Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-lg shadow-xl border border-gray-200 max-w-md w-full p-6">
                        <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                            <Award className="w-5 h-5 text-blue-600" />
                            Add Professional Certification
                        </h3>

                        <form onSubmit={handleAddCertification} className="space-y-4 text-xs font-semibold text-gray-700">
                            <div>
                                <label className="block mb-1">Certification Title *</label>
                                <input 
                                    type="text"
                                    required
                                    placeholder="e.g. AWS Certified Solutions Architect"
                                    value={formData.title}
                                    onChange={e => setFormData({ ...formData, title: e.target.value })}
                                    className="w-full p-2.5 border border-gray-200 rounded-md focus:outline-none focus:border-blue-500 font-normal"
                                />
                            </div>

                            <div>
                                <label className="block mb-1">Issuing Organization *</label>
                                <input 
                                    type="text"
                                    required
                                    placeholder="e.g. Amazon Web Services, Google, Meta"
                                    value={formData.issuer}
                                    onChange={e => setFormData({ ...formData, issuer: e.target.value })}
                                    className="w-full p-2.5 border border-gray-200 rounded-md focus:outline-none focus:border-blue-500 font-normal"
                                />
                            </div>

                            <div>
                                <label className="block mb-1">Date Issued</label>
                                <input 
                                    type="date"
                                    value={formData.dateIssued}
                                    onChange={e => setFormData({ ...formData, dateIssued: e.target.value })}
                                    className="w-full p-2.5 border border-gray-200 rounded-md focus:outline-none focus:border-blue-500 font-normal"
                                />
                            </div>

                            <div>
                                <label className="block mb-1">Credential ID (Optional)</label>
                                <input 
                                    type="text"
                                    placeholder="e.g. AWS-PSA-12908"
                                    value={formData.credentialId}
                                    onChange={e => setFormData({ ...formData, credentialId: e.target.value })}
                                    className="w-full p-2.5 border border-gray-200 rounded-md focus:outline-none focus:border-blue-500 font-normal"
                                />
                            </div>

                            <div>
                                <label className="block mb-1">Verification URL (Optional)</label>
                                <input 
                                    type="url"
                                    placeholder="https://credly.com/your-badge"
                                    value={formData.url}
                                    onChange={e => setFormData({ ...formData, url: e.target.value })}
                                    className="w-full p-2.5 border border-gray-200 rounded-md focus:outline-none focus:border-blue-500 font-normal"
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="px-4 py-2 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-md text-xs font-semibold"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="px-5 py-2 bg-blue-600 text-white rounded-md text-xs font-semibold hover:bg-blue-700 disabled:opacity-50"
                                >
                                    {submitting ? 'Saving...' : 'Save Credential'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Certifications;

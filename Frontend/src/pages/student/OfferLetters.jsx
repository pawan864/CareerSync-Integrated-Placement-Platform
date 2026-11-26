import React, { useState, useEffect } from 'react';
import { MailOpen, CheckCircle, FileText, Download, Calendar, Building2, RefreshCw, AlertCircle } from 'lucide-react';
import api from '../../services/api';

const OfferLetters = () => {
    const [offers, setOffers] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchOffers = async () => {
        try {
            setLoading(true);
            const res = await api.get('/opportunities/my-offers');
            if (res.data?.success) {
                setOffers(res.data.data || []);
            }
        } catch (err) {
            console.error('Error fetching offers:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOffers();
    }, []);

    const handleDownloadOffer = (offer) => {
        const company = offer.opportunity?.company?.companyName || 'Recruiting Partner';
        const role = offer.opportunity?.title || 'Engineer';
        const date = offer.updatedAt ? new Date(offer.updatedAt).toLocaleDateString() : new Date().toLocaleDateString();
        
        const content = `================================================
OFFICIAL PLACEMENT OFFER LETTER SUMMARY
CareerSync Campus Recruitment Portal
================================================

Student ID: ${offer.student}
Candidate Status: Selected & Offer Released
Company Name: ${company}
Position: ${role}
Location: ${offer.opportunity?.location || 'Remote'}
Package / Stipend: ${offer.opportunity?.stipendOrSalary || 'As Per Company Standards'}
Date of Release: ${date}

Verification Reference: CS-OFFER-${offer._id}
Generated dynamically by CareerSync Placement System.
================================================`;

        const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `Offer_Letter_${company.replace(/\s+/g, '_')}_${role.replace(/\s+/g, '_')}.txt`;
        link.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="max-w-6xl mx-auto pb-12">
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-bold text-blue-900 mb-1">Official Offer Letters</h2>
                    <p className="text-gray-600 text-sm">Review, verify, and export official placement and internship employment documents.</p>
                </div>
                <button 
                    onClick={fetchOffers}
                    className="self-start sm:self-auto p-2 border border-gray-200 rounded-md text-gray-500 hover:text-gray-800 hover:bg-gray-50"
                    title="Refresh"
                >
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
            </div>

            {loading ? (
                <div className="bg-white border border-blue-100 rounded-lg p-12 text-center text-gray-500 space-y-4">
                    <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto"></div>
                    <p className="text-sm">Fetching verified offer letters from database...</p>
                </div>
            ) : offers.length === 0 ? (
                <div className="bg-white border border-blue-100 rounded-lg p-12 text-center">
                    <MailOpen className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <h3 className="text-base font-semibold text-gray-800 mb-1">No offers released yet</h3>
                    <p className="text-gray-500 text-xs max-w-sm mx-auto">
                        When an employer shortlists and selects your application during on-campus recruitment, official offer letters will appear here.
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {offers.map(offer => {
                        const company = offer.opportunity?.company?.companyName || 'Recruiting Partner';
                        const role = offer.opportunity?.title || 'Open Position';
                        const salary = offer.opportunity?.stipendOrSalary || 'Competitive Package';
                        const date = offer.updatedAt ? new Date(offer.updatedAt).toLocaleDateString() : 'Active';

                        return (
                            <div 
                                key={offer._id} 
                                className="bg-white border border-emerald-200 rounded-lg p-6 shadow-sm relative overflow-hidden flex flex-col justify-between"
                            >
                                <div className="absolute top-0 left-0 w-1.5 h-full bg-emerald-500"></div>
                                
                                <div>
                                    <div className="flex justify-between items-start mb-4">
                                        <span className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold inline-flex items-center gap-1">
                                            <CheckCircle className="w-3.5 h-3.5" /> Selected
                                        </span>
                                        <span className="text-xs text-gray-400 font-medium">Released {date}</span>
                                    </div>

                                    <h3 className="text-xl font-bold text-gray-900 mb-0.5">{role}</h3>
                                    <p className="text-sm font-semibold text-blue-700 mb-4">{company}</p>

                                    <div className="space-y-1.5 text-xs text-gray-600 mb-6 bg-gray-50 p-3 rounded-md">
                                        <p><strong className="text-gray-800">Compensation:</strong> {salary}</p>
                                        <p><strong className="text-gray-800">Location:</strong> {offer.opportunity?.location || 'Remote'} ({offer.opportunity?.workMode || 'Hybrid'})</p>
                                        <p><strong className="text-gray-800">Document ID:</strong> CS-{offer._id.slice(-8).toUpperCase()}</p>
                                    </div>
                                </div>

                                <button 
                                    onClick={() => handleDownloadOffer(offer)}
                                    className="w-full inline-flex items-center justify-center gap-2 border border-gray-200 hover:border-blue-500 hover:text-blue-600 text-gray-700 px-4 py-2.5 rounded-md font-semibold text-xs transition-colors"
                                >
                                    <Download className="w-4 h-4" /> Download Official Summary
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default OfferLetters;

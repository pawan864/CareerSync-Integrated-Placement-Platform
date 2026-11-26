import React, { useState, useEffect } from 'react';
import { Building2, Search, MapPin, Globe, Briefcase, CheckCircle2, RefreshCw, AlertCircle } from 'lucide-react';
import api from '../../services/api';

const CompanyInsights = () => {
    const [companies, setCompanies] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);

    const fetchCompanies = async () => {
        try {
            setLoading(true);
            const res = await api.get('/companies');
            if (res.data?.success) {
                setCompanies(res.data.data || []);
            }
        } catch (err) {
            console.error('Error fetching companies:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCompanies();
    }, []);

    const filtered = companies.filter(c => {
        const name = (c.companyName || '').toLowerCase();
        const domain = (c.industryDomain || '').toLowerCase();
        const locations = (c.locations || []).join(' ').toLowerCase();
        return name.includes(searchQuery.toLowerCase()) || 
               domain.includes(searchQuery.toLowerCase()) || 
               locations.includes(searchQuery.toLowerCase());
    });

    return (
        <div className="max-w-6xl mx-auto pb-12">
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-bold text-blue-900 mb-1">Company Insights & Recruiter Directory</h2>
                    <p className="text-gray-600 text-sm">Research registered hiring partners, hiring domains, and active open roles.</p>
                </div>
                <button 
                    onClick={fetchCompanies}
                    className="self-start sm:self-auto p-2 border border-gray-200 rounded-md text-gray-500 hover:text-gray-800 hover:bg-gray-50"
                    title="Refresh"
                >
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
            </div>

            {/* Search */}
            <div className="bg-white border border-blue-100 rounded-lg p-4 mb-6 shadow-sm">
                <div className="relative">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input 
                        type="text"
                        placeholder="Search hiring companies by name, domain, or location..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-md text-sm focus:outline-none focus:border-blue-500"
                    />
                </div>
            </div>

            {loading ? (
                <div className="bg-white border border-blue-100 rounded-lg p-12 text-center text-gray-500 space-y-4">
                    <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto"></div>
                    <p className="text-sm">Fetching verified corporate partners from database...</p>
                </div>
            ) : filtered.length === 0 ? (
                <div className="bg-white border border-blue-100 rounded-lg p-12 text-center">
                    <Building2 className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <h3 className="text-base font-semibold text-gray-800 mb-1">No company profiles match</h3>
                    <p className="text-gray-500 text-xs">Try searching with different keywords or check back as more employers register.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {filtered.map(comp => (
                        <div 
                            key={comp._id} 
                            className="bg-white border border-blue-100 rounded-lg p-6 shadow-sm hover:border-blue-300 transition-colors flex flex-col justify-between"
                        >
                            <div>
                                <div className="flex items-center gap-4 mb-4">
                                    <div className="w-14 h-14 bg-blue-50 border border-blue-200 rounded-lg flex items-center justify-center font-bold text-2xl text-blue-700 shrink-0">
                                        {comp.companyName ? comp.companyName.charAt(0).toUpperCase() : 'C'}
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-1.5">
                                            <h3 className="text-lg font-bold text-gray-900">{comp.companyName}</h3>
                                            {comp.isVerified && (
                                                <CheckCircle2 className="w-4 h-4 text-blue-600" title="Verified Recruiter" />
                                            )}
                                        </div>
                                        <p className="text-xs text-gray-500">
                                            {comp.industryDomain || 'Information Technology'}
                                        </p>
                                    </div>
                                </div>

                                {comp.description && (
                                    <p className="text-xs text-gray-600 mb-4 leading-relaxed line-clamp-2">
                                        {comp.description}
                                    </p>
                                )}

                                <div className="space-y-1.5 text-xs text-gray-500 mb-4 border-t border-gray-100 pt-3">
                                    {comp.locations && comp.locations.length > 0 && (
                                        <div className="flex items-center gap-1.5">
                                            <MapPin className="w-3.5 h-3.5 text-gray-400" />
                                            <span>{comp.locations.join(', ')}</span>
                                        </div>
                                    )}
                                    {comp.website && (
                                        <div className="flex items-center gap-1.5">
                                            <Globe className="w-3.5 h-3.5 text-gray-400" />
                                            <a 
                                                href={comp.website.startsWith('http') ? comp.website : `https://${comp.website}`} 
                                                target="_blank" 
                                                rel="noreferrer" 
                                                className="text-blue-600 hover:underline"
                                            >
                                                {comp.website.replace(/^https?:\/\//, '')}
                                            </a>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
                                <span className="font-semibold text-gray-700 flex items-center gap-1.5">
                                    <Briefcase className="w-3.5 h-3.5 text-blue-600" />
                                    {comp.openRolesCount || 0} Open {comp.openRolesCount === 1 ? 'Role' : 'Roles'}
                                </span>
                                <span className={`px-2 py-0.5 rounded font-semibold ${
                                    (comp.openRolesCount || 0) > 0 
                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                                        : 'bg-gray-100 text-gray-500'
                                }`}>
                                    {(comp.openRolesCount || 0) > 0 ? 'Actively Hiring' : 'Registered Partner'}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default CompanyInsights;

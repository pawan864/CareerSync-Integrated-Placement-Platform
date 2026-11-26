import React, { useState, useEffect } from 'react';
import { Network, Search, Mail, ExternalLink, GraduationCap, Building2, RefreshCw, AlertCircle } from 'lucide-react';
import api from '../../services/api';

const AlumniNetwork = () => {
    const [alumni, setAlumni] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);

    const fetchAlumni = async () => {
        try {
            setLoading(true);
            const res = await api.get('/community/alumni');
            if (res.data?.success) {
                setAlumni(res.data.data || []);
            }
        } catch (err) {
            console.error('Error fetching alumni:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAlumni();
    }, []);

    const filtered = alumni.filter(a => {
        const name = (a.name || '').toLowerCase();
        const college = (a.college || '').toLowerCase();
        const dept = (a.department || '').toLowerCase();
        const comp = (a.currentCompany || '').toLowerCase();
        return name.includes(searchQuery.toLowerCase()) ||
               college.includes(searchQuery.toLowerCase()) ||
               dept.includes(searchQuery.toLowerCase()) ||
               comp.includes(searchQuery.toLowerCase());
    });

    return (
        <div className="max-w-6xl mx-auto pb-12">
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-bold text-blue-900 mb-1">Alumni Directory</h2>
                    <p className="text-gray-600 text-sm">Discover and connect with graduated students working across the global tech landscape.</p>
                </div>
                <button 
                    onClick={fetchAlumni}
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
                        placeholder="Search alumni by name, branch, college, or current company..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-md text-sm focus:outline-none focus:border-blue-500"
                    />
                </div>
            </div>

            {loading ? (
                <div className="bg-white border border-blue-100 rounded-lg p-12 text-center text-gray-500 space-y-4">
                    <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto"></div>
                    <p className="text-sm">Fetching alumni records from database...</p>
                </div>
            ) : filtered.length === 0 ? (
                <div className="bg-white border border-blue-100 rounded-lg p-12 text-center">
                    <Network className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <h3 className="text-base font-semibold text-gray-800 mb-1">No alumni records match</h3>
                    <p className="text-gray-500 text-xs">Alumni records are automatically compiled from graduated student cohorts in the database.</p>
                </div>
            ) : (
                <div className="bg-white border border-blue-100 rounded-lg shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead className="bg-gray-50/80 border-b border-gray-100 text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                <tr>
                                    <th className="py-3.5 px-6">Graduate Name</th>
                                    <th className="py-3.5 px-6">Graduation Year</th>
                                    <th className="py-3.5 px-6">Department / College</th>
                                    <th className="py-3.5 px-6">Focus / Industry Role</th>
                                    <th className="py-3.5 px-6 text-right">Connect</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 text-sm">
                                {filtered.map(a => (
                                    <tr key={a._id} className="hover:bg-blue-50/20 transition-colors">
                                        <td className="py-4 px-6 font-semibold text-gray-900">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-800 font-bold flex items-center justify-center text-xs">
                                                    {a.name ? a.name.charAt(0).toUpperCase() : 'A'}
                                                </div>
                                                <div>
                                                    <span>{a.name}</span>
                                                    {a.email && (
                                                        <p className="text-[11px] font-normal text-gray-400">{a.email}</p>
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="py-4 px-6 text-xs text-gray-600">
                                            Class of {a.graduationYear}
                                        </td>
                                        <td className="py-4 px-6 text-xs text-gray-600">
                                            <p className="font-medium text-gray-800">{a.department}</p>
                                            <p className="text-[11px] text-gray-400">{a.college}</p>
                                        </td>
                                        <td className="py-4 px-6 text-xs font-semibold text-blue-700">
                                            {a.currentCompany}
                                        </td>
                                        <td className="py-4 px-6 text-right">
                                            {a.email ? (
                                                <a 
                                                    href={`mailto:${a.email}?subject=CareerSync%20Alumni%20Connect`}
                                                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800"
                                                >
                                                    <Mail className="w-3.5 h-3.5" /> Message
                                                </a>
                                            ) : (
                                                <span className="text-xs text-gray-400">On Platform</span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AlumniNetwork;

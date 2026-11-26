import React, { useState, useEffect, useContext } from 'react';
import { LayoutTemplate, Download, Printer, User, BookOpen, Award, FolderGit2, RefreshCw, AlertCircle } from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import api from '../../services/api';

const ResumeBuilder = () => {
    const { user } = useContext(AuthContext);
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);

    const fetchProfile = async () => {
        try {
            setLoading(true);
            const res = await api.get('/profile/me');
            if (res.data?.success) {
                setProfile(res.data.data);
            }
        } catch (err) {
            console.error('Error fetching profile for resume:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProfile();
    }, []);

    const handlePrint = () => {
        window.print();
    };

    const studentName = profile?.user?.name || user?.name || 'Student Name';
    const studentEmail = profile?.user?.email || user?.email || 'student@careersync.edu';
    const personal = profile?.personalInfo || {};
    const academic = profile?.academicInfo || {};
    const skills = profile?.skills || [];
    const projects = profile?.projects || [];
    const certifications = profile?.certifications || [];

    return (
        <div className="max-w-4xl mx-auto pb-12">
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
                <div>
                    <h2 className="text-3xl font-bold text-blue-900 mb-1">ATS Dynamic Resume Preview</h2>
                    <p className="text-gray-600 text-sm">Real-time resume automatically populated from your database profile.</p>
                </div>
                <div className="flex gap-2">
                    <button 
                        onClick={fetchProfile}
                        className="p-2 border border-gray-200 rounded-md text-gray-500 hover:text-gray-800 hover:bg-gray-50"
                        title="Refresh"
                    >
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    </button>
                    <button 
                        onClick={handlePrint}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-md text-xs font-semibold hover:bg-blue-700 transition-colors shadow-sm"
                    >
                        <Printer className="w-4 h-4" /> Print / Export PDF
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="bg-white border border-blue-100 rounded-lg p-12 text-center text-gray-500 space-y-4">
                    <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto"></div>
                    <p className="text-sm">Compiling ATS resume from profile database...</p>
                </div>
            ) : (
                <div className="bg-white border border-gray-200 shadow-md rounded-lg p-8 sm:p-12 text-gray-800 font-sans print:shadow-none print:border-none print:p-0">
                    {/* Header */}
                    <div className="border-b-2 border-gray-900 pb-4 mb-6 text-center">
                        <h1 className="text-2xl font-bold uppercase tracking-wider text-gray-900">{studentName}</h1>
                        <p className="text-xs text-gray-600 mt-1 space-x-2">
                            <span>{studentEmail}</span>
                            {personal.phone && <span>• {personal.phone}</span>}
                            {personal.address && <span>• {personal.address}</span>}
                            {personal.linkedinUrl && <span>• {personal.linkedinUrl}</span>}
                            {personal.githubUrl && <span>• {personal.githubUrl}</span>}
                        </p>
                    </div>

                    {/* Education */}
                    <div className="mb-6">
                        <h2 className="text-sm font-bold uppercase tracking-wider text-blue-900 border-b border-gray-200 pb-1 mb-2">
                            Education
                        </h2>
                        <div className="flex justify-between items-start text-xs">
                            <div>
                                <h3 className="font-bold text-gray-900">{academic.college || 'CareerSync Engineering Institute'}</h3>
                                <p className="text-gray-600">{academic.department ? `${academic.department} Engineering` : 'Bachelor of Technology'}</p>
                            </div>
                            <div className="text-right">
                                <span className="font-semibold text-gray-700">Graduation: {academic.graduationYear || '2026'}</span>
                                {academic.cgpa && <p className="text-gray-600">CGPA: {academic.cgpa} / 10</p>}
                            </div>
                        </div>
                    </div>

                    {/* Skills */}
                    <div className="mb-6">
                        <h2 className="text-sm font-bold uppercase tracking-wider text-blue-900 border-b border-gray-200 pb-1 mb-2">
                            Technical Skills
                        </h2>
                        {skills.length > 0 ? (
                            <p className="text-xs text-gray-700 leading-relaxed">
                                {skills.map(s => `${s.name} (${s.level || 'Intermediate'})`).join(' • ')}
                            </p>
                        ) : (
                            <p className="text-xs text-gray-400 italic">No skills listed yet. Add skills in the Skill Center to feature them on your resume.</p>
                        )}
                    </div>

                    {/* Projects */}
                    <div className="mb-6">
                        <h2 className="text-sm font-bold uppercase tracking-wider text-blue-900 border-b border-gray-200 pb-1 mb-2">
                            Projects & Engineering Experience
                        </h2>
                        {projects.length > 0 ? (
                            <div className="space-y-3">
                                {projects.map((proj, idx) => (
                                    <div key={idx} className="text-xs">
                                        <div className="flex justify-between font-bold text-gray-900">
                                            <span>{proj.title}</span>
                                            {proj.liveUrl && <span className="font-normal text-blue-600">{proj.liveUrl}</span>}
                                        </div>
                                        <p className="text-gray-600 mt-0.5">{proj.description}</p>
                                        {proj.technologiesUsed && proj.technologiesUsed.length > 0 && (
                                            <p className="text-gray-500 mt-0.5"><strong>Technologies:</strong> {proj.technologiesUsed.join(', ')}</p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-xs text-gray-400 italic">No projects listed yet. Update your profile in Profile Builder to add projects.</p>
                        )}
                    </div>

                    {/* Certifications */}
                    <div>
                        <h2 className="text-sm font-bold uppercase tracking-wider text-blue-900 border-b border-gray-200 pb-1 mb-2">
                            Certifications & Licenses
                        </h2>
                        {certifications.length > 0 ? (
                            <ul className="list-disc list-inside text-xs text-gray-700 space-y-1">
                                {certifications.map((c, idx) => (
                                    <li key={idx}>
                                        <strong>{c.title}</strong> — {c.issuer} {c.dateIssued && `(${new Date(c.dateIssued).getFullYear()})`}
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-xs text-gray-400 italic">No certifications listed yet.</p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default ResumeBuilder;

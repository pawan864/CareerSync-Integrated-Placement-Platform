import React, { useState, useEffect } from 'react';
import { Calendar, MapPin, Users, Ticket, ExternalLink, RefreshCw, CheckCircle, Search, AlertCircle } from 'lucide-react';
import api from '../../services/api';

const EventsHub = () => {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [rsvpLoading, setRsvpLoading] = useState({});
    const [searchQuery, setSearchQuery] = useState('');
    const [filterType, setFilterType] = useState('All');

    const fetchEvents = async () => {
        try {
            setLoading(true);
            const res = await api.get('/events');
            if (res.data?.success) {
                setEvents(res.data.data || []);
            }
        } catch (err) {
            console.error('Error fetching events:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchEvents();
    }, []);

    const handleRsvp = async (eventId) => {
        setRsvpLoading(prev => ({ ...prev, [eventId]: true }));
        try {
            const res = await api.post(`/events/${eventId}/rsvp`);
            if (res.data?.success) {
                setEvents(prev => prev.map(ev => {
                    if (ev._id === eventId) {
                        return {
                            ...ev,
                            isRsvp: res.data.isRsvp,
                            attendeesCount: res.data.attendeesCount
                        };
                    }
                    return ev;
                }));
            }
        } catch (err) {
            console.error('Error toggling RSVP:', err);
        } finally {
            setRsvpLoading(prev => ({ ...prev, [eventId]: false }));
        }
    };

    const filtered = events.filter(ev => {
        const matchesType = filterType === 'All' || ev.type === filterType;
        const matchesSearch = (ev.title || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
                              (ev.organizer || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                              (ev.location || '').toLowerCase().includes(searchQuery.toLowerCase());
        return matchesType && matchesSearch;
    });

    return (
        <div className="max-w-6xl mx-auto pb-12">
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-bold text-blue-900 mb-1">Campus Events & Tech Hackathons</h2>
                    <p className="text-gray-600 text-sm">Discover and RSVP for upcoming coding competitions, campus placement drives, and expert workshops.</p>
                </div>
                <button 
                    onClick={fetchEvents}
                    className="self-start sm:self-auto p-2 border border-gray-200 rounded-md text-gray-500 hover:text-gray-800 hover:bg-gray-50"
                    title="Refresh"
                >
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
            </div>

            {/* Search & Filter */}
            <div className="bg-white border border-blue-100 rounded-lg p-4 mb-6 shadow-sm space-y-3">
                <div className="relative">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input 
                        type="text"
                        placeholder="Search events by title, organizer, or venue..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-md text-sm focus:outline-none focus:border-blue-500"
                    />
                </div>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-100">
                    {['All', 'Hackathon', 'Campus Drive', 'Workshop', 'Webinar'].map(type => (
                        <button
                            key={type}
                            onClick={() => setFilterType(type)}
                            className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${
                                filterType === type 
                                    ? 'bg-blue-600 text-white shadow-sm' 
                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}
                        >
                            {type}
                        </button>
                    ))}
                </div>
            </div>

            {loading ? (
                <div className="bg-white border border-blue-100 rounded-lg p-12 text-center text-gray-500 space-y-4">
                    <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto"></div>
                    <p className="text-sm">Fetching upcoming campus events from database...</p>
                </div>
            ) : filtered.length === 0 ? (
                <div className="bg-white border border-blue-100 rounded-lg p-12 text-center">
                    <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <h3 className="text-base font-semibold text-gray-800 mb-1">No events found</h3>
                    <p className="text-gray-500 text-xs">Try adjusting your filters or check back later for announcements.</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {filtered.map(event => {
                        const isRsvpd = Boolean(event.isRsvp);
                        const isUpdating = Boolean(rsvpLoading[event._id]);

                        return (
                            <div 
                                key={event._id} 
                                className="bg-white border border-blue-100 rounded-lg p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:shadow-md hover:border-blue-300 transition-all"
                            >
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-1.5">
                                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                                            {event.type}
                                        </span>
                                        <span className="text-xs text-gray-400 font-medium">{event.format}</span>
                                    </div>

                                    <h3 className="text-lg font-bold text-gray-900 mb-1">{event.title}</h3>
                                    <p className="text-xs font-semibold text-blue-700 mb-2">Organized by {event.organizer}</p>
                                    
                                    {event.description && (
                                        <p className="text-xs text-gray-600 mb-3 leading-relaxed max-w-2xl">
                                            {event.description}
                                        </p>
                                    )}

                                    <div className="flex flex-wrap gap-4 text-xs text-gray-500">
                                        <span className="flex items-center gap-1">
                                            <Calendar className="w-3.5 h-3.5 text-gray-400" />
                                            {event.eventDate}
                                        </span>
                                        <span className="flex items-center gap-1">
                                            <MapPin className="w-3.5 h-3.5 text-gray-400" />
                                            {event.location || 'Online'}
                                        </span>
                                        <span className="flex items-center gap-1 font-semibold text-gray-700">
                                            <Users className="w-3.5 h-3.5 text-blue-600" />
                                            {event.attendeesCount || 0} registered
                                        </span>
                                    </div>
                                </div>
                                
                                <div className="flex items-center gap-3 w-full md:w-auto justify-end border-t md:border-t-0 pt-3 md:pt-0">
                                    <button 
                                        onClick={() => handleRsvp(event._id)}
                                        disabled={isUpdating}
                                        className={`px-6 py-2.5 rounded-md text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                                            isRsvpd 
                                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-300 hover:bg-emerald-100' 
                                                : 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm'
                                        }`}
                                    >
                                        {isUpdating ? (
                                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                        ) : isRsvpd ? (
                                            <>
                                                <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                                                RSVP'd (Cancel)
                                            </>
                                        ) : (
                                            'RSVP Attend'
                                        )}
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default EventsHub;

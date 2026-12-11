/**
 * Default Seed Data for Navbar Items
 */
const defaultNavItems = [
        {
            name: 'Home',
            href: '/',
            columns: [
                {
                    sections: [
                        {
                            header: 'Platform Overview',
                            links: [
                                { title: 'Central Ecosystem Overview', link: '/' },
                                { title: 'Real-Time Placement Metrics', cardId: 'home-features' },
                                { title: 'University & College Portals', link: '/institution' },
                                { title: 'Corporate Recruiter Network', link: '/employer' }
                            ]
                        },
                        {
                            header: 'Platform Credentials',
                            links: [
                                { title: 'Institutional Accreditation', link: '/about' },
                                { title: 'Security & Turnstile Gateway', link: '/login' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Flagship Modules',
                            links: [
                                { title: 'AI Skill Gap & Readiness Matrix', link: '/skill-gap' },
                                { title: 'Automated Campus Hiring Drives', cardId: 'careers-drives' },
                                { title: 'Verified Candidate Portfolios', link: '/profile' },
                                { title: 'Interactive Assessment Sandbox', cardId: 'student-mock-interviews' },
                                { title: 'Offer Rollout & Tracking Desk', link: '/jobs' },
                                { title: 'Real-Time TPO Broadcast Engine', link: '/tpo-dashboard' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Placement Community & Impact',
                            links: [
                                { title: 'Alumni Success Dossiers', cardId: 'home-success' },
                                { title: 'Academic Dean & TPO Testimonials', cardId: 'home-testimonials' },
                                { title: 'Tier-1 Tech Partner Tie-Ups', link: '/employer' },
                                { title: 'Dream vs Super-Dream Offers', link: '/jobs' },
                                { title: 'Annual Placement Statistics', cardId: 'institution-reports' },
                                { title: 'Student Placement Code of Conduct', link: '/support?type=faq' }
                            ]
                        }
                    ]
                }
            ]
        },
        {
            name: 'About',
            href: '/',
            columns: [
                {
                    sections: [
                        {
                            header: 'About CareerSync',
                            links: [
                                { title: 'Mission, Vision & Roadmap', cardId: 'about-mission' },
                                { title: 'Executive Leadership & Advisory', cardId: 'about-team' },
                                { title: 'Higher Education Governance', link: '/institution' },
                                { title: 'Institutional Quality Cell (IQAC)', link: '/about' }
                            ]
                        },
                        {
                            header: 'Core Standards',
                            links: [
                                { title: 'NIRF & NAAC Placement Framework', cardId: 'institution-reports' },
                                { title: 'AICTE Approved Operations', link: '/about' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Academic Ecosystem',
                            links: [
                                { title: 'Central University Placement Grid', link: '/institution' },
                                { title: 'Autonomous College Affiliation', link: '/institution' },
                                { title: 'Department Conversion Analytics', cardId: 'institution-reports' },
                                { title: 'Verified Student Roster Protocol', cardId: 'institution-roster' },
                                { title: 'Industry-Academia Council', link: '/employer' },
                                { title: 'Enterprise Partnership Desk', link: '/support?type=partnerships' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Connect & Careers',
                            links: [
                                { title: 'Careers at CareerSync HQ', link: '/jobs' },
                                { title: 'Media & Press Releases', link: '/support?type=faq' },
                                { title: 'Research & Whitepapers', cardId: 'about-mission' },
                                { title: 'University Map & Campus Tours', link: '/about' },
                                { title: 'Support Desk & Headquarters', link: '/support?type=helpdesk' },
                                { title: 'IGRS Grievance Resolution Desk', link: '/support?type=igrs' }
                            ]
                        }
                    ]
                }
            ]
        },
        {
            name: 'Product',
            href: '/skill-gap',
            columns: [
                {
                    sections: [
                        {
                            header: 'Core Platform Suite',
                            links: [
                                { title: 'CareerSync Unified Suite', cardId: 'product-suite' },
                                { title: 'AI Skill Mapping & Gap Engine', cardId: 'product-skill-engine' },
                                { title: 'Verified Resume & Portfolio Builder', link: '/profile' },
                                { title: 'Live Mock Interview Sandbox', cardId: 'student-mock-interviews' }
                            ]
                        },
                        {
                            header: 'Security & Architecture',
                            links: [
                                { title: 'RBAC & Multi-Tenant Isolation', cardId: 'product-suite' },
                                { title: 'Turnstile & OTP Auth Gateway', link: '/login' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Campus & Placement Tools',
                            links: [
                                { title: 'TPO Automated Drive Manager', cardId: 'careers-drives' },
                                { title: 'Student Eligibility & Shortlisting', link: '/tpo-dashboard' },
                                { title: 'Drive Attendance & Round Tracker', link: '/tpo-dashboard' },
                                { title: 'Faculty Mentorship & Evaluation', link: '/faculty-dashboard' },
                                { title: 'IGRS Grievance Redressal Desk', link: '/support?type=igrs' },
                                { title: 'NAAC / NIRF Placement Analytics', cardId: 'institution-reports' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Recruiter & Enterprise Tools',
                            links: [
                                { title: 'Corporate Talent Acquisition Hub', cardId: 'employers-search' },
                                { title: 'Automated Candidate Filtering', link: '/recruiter-dashboard' },
                                { title: 'Interview Scheduling & Slots', link: '/employer' },
                                { title: 'Digital Offer Rollout Workflow', link: '/jobs' },
                                { title: 'Admin Visibility & CMS Console', link: '/admin-dashboard' },
                                { title: 'Real-Time Circulars & Flash Alerts', cardId: 'home-features' }
                            ]
                        }
                    ]
                }
            ]
        },
        {
            name: 'Students',
            href: '/register',
            columns: [
                {
                    sections: [
                        {
                            header: 'Profile & Readiness',
                            links: [
                                { title: 'AI Resume Builder & Verification', link: '/profile' },
                                { title: 'Skill Gap Benchmark Matrix', link: '/skill-gap' },
                                { title: 'Verified Portfolio & GitHub Sync', link: '/profile' },
                                { title: 'Academic Honors & Certifications', link: '/profile' }
                            ]
                        },
                        {
                            header: 'Security & Account',
                            links: [
                                { title: 'Change Student Portal Password', link: '/forgot-password' },
                                { title: 'Two-Factor & OTP Authentication', link: '/login' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Placement Drives & Jobs',
                            links: [
                                { title: 'Active Campus Recruitment Drives', link: '/jobs' },
                                { title: 'Apply for Full-Time Positions', link: '/jobs' },
                                { title: 'Industrial & Summer Internships', link: '/jobs?type=internship' },
                                { title: 'Application Status Tracker', link: '/jobs' },
                                { title: 'Shortlisted Candidates Notice Board', cardId: 'careers-drives' },
                                { title: 'Offer Letter Download & Acceptance', link: '/jobs' },
                                { title: 'Pre-Placement Talk (PPT) Schedule', cardId: 'events-fairs' },
                                { title: 'Dream Job Eligibility Status', link: '/skill-gap' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Preparation & Practice',
                            links: [
                                { title: 'AI Mock Interview Simulator', cardId: 'student-mock-interviews' },
                                { title: 'Live Code Sandbox & Compiler', cardId: 'student-mock-interviews' },
                                { title: 'Quantitative Aptitude Tests', link: '/skill-gap' },
                                { title: 'Technical MCQ Practice Hub', link: '/skill-gap' },
                                { title: 'HR & Behavioral Question Bank', cardId: 'student-mock-interviews' },
                                { title: 'GD & Soft Skills Video Modules', cardId: 'events-workshops' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Guidelines & Support',
                            links: [
                                { title: 'Placement Code of Conduct', link: '/support?type=faq' },
                                { title: 'Drive Attendance & Debarment Policy', link: '/support?type=faq' },
                                { title: 'Duplicate ID / Placement Card', link: '/support?type=helpdesk' },
                                { title: 'Academic Document Verification', link: '/profile' },
                                { title: 'Grievance Redressal (IGRS Cell)', link: '/support?type=igrs' },
                                { title: '24x7 Student Helpdesk Ticket', link: '/support?type=helpdesk' }
                            ]
                        }
                    ]
                }
            ]
        },
        {
            name: 'Institutions',
            href: '/institution',
            columns: [
                {
                    sections: [
                        {
                            header: 'TPO Administration',
                            links: [
                                { title: 'Central TPO Command Dashboard', link: '/tpo-dashboard' },
                                { title: 'Institutional Placement Policy', link: '/institution' },
                                { title: 'Batch & Branch Roster Control', cardId: 'institution-roster' },
                                { title: 'Student Eligibility Rules Engine', link: '/tpo-dashboard' }
                            ]
                        },
                        {
                            header: 'Credential Management',
                            links: [
                                { title: 'Change TPO Master Password', link: '/forgot-password' },
                                { title: 'Institution Code Configuration', link: '/login' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Recruitment Operations',
                            links: [
                                { title: 'Schedule On-Campus & Virtual Drives', link: '/tpo-dashboard' },
                                { title: 'Corporate JD Approvals & Publishing', link: '/tpo-dashboard' },
                                { title: 'Interview Slot & Lab Allocation', link: '/tpo-dashboard' },
                                { title: 'Instant Student Broadcast Alerts', link: '/tpo-dashboard' },
                                { title: 'Attendance & Shortlist Validation', link: '/tpo-dashboard' },
                                { title: 'Offer Letter Repository & Vetting', cardId: 'institution-reports' },
                                { title: 'Drive Rescheduling & Notices', link: '/tpo-dashboard' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Analytics & Accreditation',
                            links: [
                                { title: 'Real-Time Placement Conversion Rate', cardId: 'institution-reports' },
                                { title: 'NIRF / NAAC / NBA Data Export', cardId: 'institution-reports' },
                                { title: 'Branch-Wise Package Distribution', cardId: 'institution-reports' },
                                { title: 'Dream vs Non-Dream Offers Audit', link: '/tpo-dashboard' },
                                { title: 'Alumni Placement Engagement', cardId: 'institution-alumni' },
                                { title: 'Historical Trends (2018 - 2026)', cardId: 'institution-reports' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Governance & Helpdesk',
                            links: [
                                { title: 'Faculty Coordination & Approvals', link: '/faculty-dashboard' },
                                { title: 'Institutional Grievance (IGRS Desk)', link: '/tpo-dashboard' },
                                { title: 'Policy & Guidelines Formats', link: '/tpo-dashboard' },
                                { title: 'Emergency Higher Authority Contacts', link: '/support?type=helpdesk' },
                                { title: 'IT & Turnstile Turnaround Support', link: '/support?type=helpdesk' },
                                { title: 'Download Placement Formats & Circulars', link: '/tpo-dashboard' }
                            ]
                        }
                    ]
                }
            ]
        },
        {
            name: 'Employers',
            href: '/employer',
            columns: [
                {
                    sections: [
                        {
                            header: 'Recruiter Console',
                            links: [
                                { title: 'Industry Recruiter Dashboard', link: '/recruiter-dashboard' },
                                { title: 'Post Full-Time Roles & JDs', link: '/recruiter-dashboard' },
                                { title: 'Post Paid Internship Openings', link: '/recruiter-dashboard' },
                                { title: 'Company Profile & Culture Hub', link: '/employer' }
                            ]
                        },
                        {
                            header: 'Account Settings',
                            links: [
                                { title: 'Corporate Password Reset', link: '/forgot-password' },
                                { title: 'Work Email & Domain Vetting', link: '/login' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Talent Acquisition',
                            links: [
                                { title: 'AI-Filtered Verified Talent Search', cardId: 'employer-talent-search' },
                                { title: 'Batch & Branch Specific Filters', cardId: 'employer-talent-search' },
                                { title: 'Direct Student Profile Review', cardId: 'employer-talent-search' },
                                { title: 'Technical Assessment Scorecards', cardId: 'employer-analytics' },
                                { title: 'Candidate Project Portfolios', cardId: 'employer-talent-search' },
                                { title: 'Shortlisting & Stage Pipeline', link: '/recruiter-dashboard' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Campus Engagement',
                            links: [
                                { title: 'Slot & Venue Booking Requests', link: '/recruiter-dashboard' },
                                { title: 'Pre-Placement Talk (PPT) Booking', cardId: 'events-fairs' },
                                { title: 'Virtual Interview Room Setup', link: '/recruiter-dashboard' },
                                { title: 'Hackathon & Challenge Sponsorship', cardId: 'events-hackathons' },
                                { title: 'Direct TPO Coordination Channel', link: '/recruiter-dashboard' },
                                { title: 'Recruitment Policy & Ethics Code', link: '/support?type=faq' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Offers & Analytics',
                            links: [
                                { title: 'Instant Offer Letter Generation', link: '/recruiter-dashboard' },
                                { title: 'Acceptance & Joining Tracker', link: '/recruiter-dashboard' },
                                { title: 'Hiring Velocity & Conversion Metrics', cardId: 'employer-analytics' },
                                { title: 'Recruiter Support & Helpline', link: '/support?type=helpdesk' },
                                { title: 'Employer Partnership Inquiries', link: '/support?type=partnerships' },
                                { title: 'Download Candidate Dossiers', link: '/recruiter-dashboard' }
                            ]
                        }
                    ]
                }
            ]
        },
        {
            name: 'Jobs',
            href: '/jobs',
            columns: [
                {
                    sections: [
                        {
                            header: 'Engineering & Tech',
                            links: [
                                { title: 'Full-Stack Software Engineers', link: '/jobs' },
                                { title: 'Cloud, DevOps & Infrastructure', link: '/jobs' },
                                { title: 'Data Engineering & Analytics', link: '/jobs' },
                                { title: 'Machine Learning & AI Specialists', link: '/jobs' }
                            ]
                        },
                        {
                            header: 'Core Engineering',
                            links: [
                                { title: 'Electronics & Embedded Systems', link: '/jobs' },
                                { title: 'Mechanical, Robotics & Auto', link: '/jobs' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Internships & Programs',
                            links: [
                                { title: 'Summer Industrial Internships', link: '/jobs?type=internship' },
                                { title: '6-Month Final Semester Internships', link: '/jobs?type=internship' },
                                { title: 'Research & Lab Internships', link: '/jobs?type=internship' },
                                { title: 'Remote Technical Apprenticeships', link: '/jobs?type=internship' },
                                { title: 'Fast-Track PPO Opportunities', link: '/jobs?type=internship' },
                                { title: 'Diversity & Inclusion Programs', link: '/jobs' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Application Console',
                            links: [
                                { title: 'Saved Opportunities & Bookmarks', link: '/jobs' },
                                { title: 'Submitted Applications Status', link: '/jobs' },
                                { title: 'Screening & Online Test Invites', link: '/jobs' },
                                { title: 'Technical Interview Calls', link: '/jobs' },
                                { title: 'Offer Letters & CTC Breakdown', link: '/jobs' },
                                { title: 'Application History Archive', link: '/jobs' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Rules & Guidelines',
                            links: [
                                { title: 'One-Student One-Offer Policy', link: '/support?type=faq' },
                                { title: 'Dream Offer Threshold Guidelines', link: '/support?type=faq' },
                                { title: 'Debarment & Disciplinary Rules', link: '/support?type=faq' },
                                { title: 'Resume Formatting Standard', link: '/profile' },
                                { title: 'Compensation & Bond Policy', link: '/support?type=faq' },
                                { title: 'Student Placement Grievance Desk', link: '/support?type=igrs' }
                            ]
                        }
                    ]
                }
            ]
        },
        {
            name: 'Mentorship',
            href: '/register',
            columns: [
                {
                    sections: [
                        {
                            header: 'Find a Mentor',
                            links: [
                                { title: 'Tier-1 Tech Software Engineers', cardId: 'mentorship-find' },
                                { title: 'Product Management Coaches', cardId: 'mentorship-find' },
                                { title: 'Core Engineering Veterans', cardId: 'mentorship-find' },
                                { title: 'Global Tech Alumni Network', cardId: 'mentorship-find' }
                            ]
                        },
                        {
                            header: 'Alumni Connection',
                            links: [
                                { title: 'Connect with Alumni Mentors', cardId: 'institution-alumni' },
                                { title: 'Campus to Corporate Transition', cardId: 'mentorship-programs' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Structured Programs',
                            links: [
                                { title: '6-Week Placement Preparation', cardId: 'mentorship-programs' },
                                { title: '1-on-1 Mock Interview Series', cardId: 'student-mock-interviews' },
                                { title: 'Resume & Portfolio Review Pods', cardId: 'mentorship-programs' },
                                { title: 'System Design & Architecture', cardId: 'events-workshops' },
                                { title: 'Behavioral & Leadership Coaching', cardId: 'mentorship-programs' },
                                { title: 'International MS / Career Advice', cardId: 'mentorship-programs' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Mentor Engagement',
                            links: [
                                { title: 'Apply to Become a Mentor', cardId: 'mentorship-become' },
                                { title: 'Corporate Mentorship Partnering', link: '/support?type=partnerships' },
                                { title: 'Mentee Feedback & Ratings', cardId: 'mentorship-success' },
                                { title: 'Successful Mentorship Stories', cardId: 'mentorship-success' },
                                { title: 'Mentorship Guidelines & Ethics', link: '/support?type=faq' },
                                { title: 'Community Support Desk', link: '/support?type=helpdesk' }
                            ]
                        }
                    ]
                }
            ]
        },
        {
            name: 'Events',
            href: '/jobs',
            columns: [
                {
                    sections: [
                        {
                            header: 'Campus Drives & Fairs',
                            links: [
                                { title: 'Annual Mega Placement Fair 2026', cardId: 'events-fairs' },
                                { title: 'Pooled University Hiring Drives', cardId: 'careers-drives' },
                                { title: 'Startup Hiring Expo', cardId: 'events-fairs' },
                                { title: 'FinTech & Banking Conclave', cardId: 'events-fairs' }
                            ]
                        },
                        {
                            header: 'Pre-Placement Talks',
                            links: [
                                { title: 'Corporate Orientation Schedules', cardId: 'events-webinars' },
                                { title: 'Leadership Keynote Sessions', cardId: 'events-webinars' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Technical Workshops',
                            links: [
                                { title: 'Advanced DSA & Dynamic Programming', cardId: 'events-workshops' },
                                { title: 'Full-Stack Web Development Bootcamp', cardId: 'events-workshops' },
                                { title: 'Cloud Architecture & AWS / GCP', cardId: 'events-workshops' },
                                { title: 'AI, ML & Large Language Models', cardId: 'events-workshops' },
                                { title: 'DevOps, Docker & Kubernetes', cardId: 'events-workshops' },
                                { title: 'Quantitative Aptitude Marathon', cardId: 'events-workshops' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Hackathons & Contests',
                            links: [
                                { title: 'CareerSync 24H National Hackathon', cardId: 'events-hackathons' },
                                { title: 'Algorithmic Speed Coding Cup', cardId: 'events-hackathons' },
                                { title: 'Open Source Bounty Sprint', cardId: 'events-hackathons' },
                                { title: 'Live Leaderboard & Prize Distribution', cardId: 'events-hackathons' },
                                { title: 'Event Pass & Verification', cardId: 'events-fairs' },
                                { title: 'Code of Conduct for Participants', link: '/support?type=faq' }
                            ]
                        }
                    ]
                }
            ]
        },
        {
            name: 'Careers',
            href: '/jobs',
            columns: [
                {
                    sections: [
                        {
                            header: 'Placement Pathways',
                            links: [
                                { title: 'On-Campus Recruitment Drives', cardId: 'careers-drives' },
                                { title: 'Off-Campus Pool Opportunities', link: '/jobs' },
                                { title: 'Industrial Internship Openings', link: '/jobs?type=internship' },
                                { title: 'Research & Teaching Fellowships', link: '/jobs' }
                            ]
                        },
                        {
                            header: 'Technical Profiles',
                            links: [
                                { title: 'Software Development Engineer (SDE)', link: '/jobs' },
                                { title: 'Data Analyst & Business Insights', link: '/jobs' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Skill Benchmark Matrix',
                            links: [
                                { title: 'AI Skill Gap Assessment Engine', link: '/skill-gap' },
                                { title: 'Required Industry Tech Stack', link: '/skill-gap' },
                                { title: 'Salary & CTC Benchmark Index', link: '/jobs' },
                                { title: 'Tier-1 Placement Readiness Score', link: '/skill-gap' },
                                { title: 'Verified Credentials Showcase', link: '/profile' },
                                { title: 'Company-Specific Test Pattern', cardId: 'student-mock-interviews' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Careers at CareerSync HQ',
                            links: [
                                { title: 'Full-Stack React / Node Engineers', link: '/jobs' },
                                { title: 'Product Designers & UI/UX Leads', link: '/jobs' },
                                { title: 'Campus Relationship Managers', link: '/jobs' },
                                { title: 'Machine Learning Engineers', link: '/jobs' },
                                { title: 'Student Campus Ambassadors', link: '/support?type=partnerships' },
                                { title: 'Apply to Join CareerSync HQ', link: '/support?type=helpdesk' }
                            ]
                        }
                    ]
                }
            ]
        },
        {
            name: 'Contact',
            href: '/support',
            columns: [
                {
                    sections: [
                        {
                            header: 'Help & Support Desks',
                            links: [
                                { title: 'Student Support Helpdesk', link: '/support?type=helpdesk' },
                                { title: 'TPO & Institution Dedicated Desk', link: '/support?type=helpdesk' },
                                { title: 'Corporate Recruiter Assistance', link: '/support?type=helpdesk' },
                                { title: 'Technical & Turnstile Verification', link: '/support?type=helpdesk' }
                            ]
                        },
                        {
                            header: 'Urgent Assistance',
                            links: [
                                { title: 'Placement Emergency Helpline', link: '/support?type=helpdesk' },
                                { title: 'Head Office Working Hours', link: '/support?type=helpdesk' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Grievance Redressal (IGRS)',
                            links: [
                                { title: 'Submit IGRS Placement Grievance', link: '/support?type=igrs' },
                                { title: 'Track Grievance Resolution Status', link: '/support?type=igrs' },
                                { title: 'Anti-Ragging & Anti-Harassment Cell', link: '/support?type=igrs' },
                                { title: 'Disciplinary Appeals Committee', link: '/support?type=igrs' },
                                { title: 'Institutional Compliance Office', link: '/support?type=igrs' },
                                { title: 'Escalation to Higher Authorities', link: '/support?type=igrs' }
                            ]
                        }
                    ]
                },
                {
                    sections: [
                        {
                            header: 'Enterprise & Policies',
                            links: [
                                { title: 'Corporate Enterprise Sales', link: '/support?type=partnerships' },
                                { title: 'University MoUs & Partnerships', link: '/support?type=partnerships' },
                                { title: 'Institutional Privacy & Data Security', link: '/support?type=faq' },
                                { title: 'Terms of Placement Service', link: '/support?type=faq' },
                                { title: 'Knowledgebase & FAQs', link: '/support?type=faq' },
                                { title: 'Post Feedback or Feature Request', link: '/support?type=helpdesk' }
                            ]
                        }
                    ]
                }
            ]
        }
    ];

module.exports = defaultNavItems;

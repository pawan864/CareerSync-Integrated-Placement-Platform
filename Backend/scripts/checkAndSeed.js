const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

const User = require('../models/User');
const CompanyProfile = require('../models/CompanyProfile');
const Opportunity = require('../models/Opportunity');
const IndustryRole = require('../models/IndustryRole');
const Event = require('../models/Event');
const StudentProfile = require('../models/StudentProfile');

async function seedData() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to DB');

        const oppCount = await Opportunity.countDocuments();
        const compCount = await CompanyProfile.countDocuments();
        const roleCount = await IndustryRole.countDocuments();
        const eventCount = await Event.countDocuments();
        console.log({ oppCount, compCount, roleCount, eventCount });

        // If no events, seed initial campus events
        if (eventCount === 0) {
            console.log('Seeding events...');
            await Event.create([
                {
                    title: 'Global Tech Hackathon 2026',
                    organizer: 'Major League Hacking',
                    type: 'Hackathon',
                    format: 'Online',
                    eventDate: 'Nov 15-17, 2026',
                    location: 'Virtual / Discord',
                    description: 'A 48-hour global sprint building AI-powered web and mobile applications.'
                },
                {
                    title: 'Microsoft Campus Placement Drive',
                    organizer: 'Microsoft University Recruitment',
                    type: 'Campus Drive',
                    format: 'Hybrid',
                    eventDate: 'Dec 02, 2026',
                    location: 'Campus Auditorium & Teams',
                    description: 'On-campus technical screening and interview rounds for SDE and Cloud engineering roles.'
                },
                {
                    title: 'Open Source Contribution Workshop',
                    organizer: 'GitHub Campus Experts',
                    type: 'Workshop',
                    format: 'Online',
                    eventDate: 'Dec 10, 2026',
                    location: 'Google Meet',
                    description: 'Hands-on guide to submitting your first PR to major open-source web frameworks.'
                }
            ]);
            console.log('Events seeded.');
        }

        // If no industry roles, seed initial industry roles
        if (roleCount === 0) {
            console.log('Seeding industry roles...');
            await IndustryRole.create([
                {
                    title: 'Full Stack Developer',
                    description: 'Designs and builds end-to-end scalable web applications using modern MERN or Next.js architectures.',
                    industry: 'IT & Software',
                    requiredSkills: [
                        { name: 'React', level: 'Advanced' },
                        { name: 'Node.js', level: 'Intermediate' },
                        { name: 'MongoDB', level: 'Intermediate' },
                        { name: 'JavaScript', level: 'Advanced' },
                        { name: 'REST APIs', level: 'Advanced' }
                    ]
                },
                {
                    title: 'Frontend Developer',
                    description: 'Crafts responsive, high-performance, and accessible web user interfaces.',
                    industry: 'IT & Software',
                    requiredSkills: [
                        { name: 'React', level: 'Advanced' },
                        { name: 'JavaScript', level: 'Advanced' },
                        { name: 'HTML5/CSS3', level: 'Advanced' },
                        { name: 'Tailwind CSS', level: 'Intermediate' }
                    ]
                },
                {
                    title: 'Data Scientist',
                    description: 'Extracts actionable insights and develops machine learning models for predictive intelligence.',
                    industry: 'Data & Analytics',
                    requiredSkills: [
                        { name: 'Python', level: 'Advanced' },
                        { name: 'SQL', level: 'Intermediate' },
                        { name: 'Machine Learning', level: 'Intermediate' },
                        { name: 'Data Visualization', level: 'Intermediate' }
                    ]
                }
            ]);
            console.log('Industry roles seeded.');
        }

        // Check if any company exists
        let company = await CompanyProfile.findOne();
        if (!company) {
            // Find or create recruiter user
            let recruiterUser = await User.findOne({ role: 'recruiter' });
            if (!recruiterUser) {
                recruiterUser = await User.findOne();
            }
            if (recruiterUser) {
                company = await CompanyProfile.create({
                    user: recruiterUser._id,
                    companyName: 'Google Cloud Platform',
                    industryDomain: 'Cloud & AI Computing',
                    website: 'https://cloud.google.com',
                    description: 'Global cloud solutions and infrastructure powering enterprise scale applications.',
                    locations: ['Mountain View, CA', 'Bengaluru, India', 'Remote'],
                    isVerified: true
                });
                console.log('Company seeded:', company.companyName);
            }
        }

        // If no opportunities exist, seed some real opportunities
        if (oppCount === 0 && company) {
            console.log('Seeding opportunities...');
            await Opportunity.create([
                {
                    company: company._id,
                    title: 'Software Engineering Intern',
                    type: 'Internship',
                    description: 'Work alongside core engineering teams building scalable cloud microservices.',
                    location: 'Remote',
                    workMode: 'Remote',
                    stipendOrSalary: '$5,000 / month',
                    duration: '6 Months',
                    requiredSkills: [
                        { name: 'React', level: 'Intermediate' },
                        { name: 'Node.js', level: 'Intermediate' },
                        { name: 'JavaScript', level: 'Advanced' }
                    ],
                    status: 'Open'
                },
                {
                    company: company._id,
                    title: 'Full Stack Associate Engineer',
                    type: 'Placement',
                    description: 'Join as a full-time associate developer architecting modern MERN web portals.',
                    location: 'Bengaluru, India',
                    workMode: 'Hybrid',
                    stipendOrSalary: '14 LPA',
                    duration: 'Full-time',
                    requiredSkills: [
                        { name: 'React', level: 'Advanced' },
                        { name: 'Node.js', level: 'Intermediate' },
                        { name: 'MongoDB', level: 'Intermediate' },
                        { name: 'REST APIs', level: 'Advanced' }
                    ],
                    status: 'Open'
                },
                {
                    company: company._id,
                    title: 'Open Source Community Component Library',
                    type: 'Project',
                    description: 'Contribute to open source accessible design system components.',
                    location: 'Remote',
                    workMode: 'Remote',
                    stipendOrSalary: '₹25,000 Stipend',
                    duration: '3 Months',
                    requiredSkills: [
                        { name: 'React', level: 'Beginner' },
                        { name: 'JavaScript', level: 'Intermediate' },
                        { name: 'HTML5/CSS3', level: 'Advanced' }
                    ],
                    status: 'Open'
                }
            ]);
            console.log('Opportunities seeded.');
        }

        console.log('Database check & seed complete.');
        process.exit(0);
    } catch (e) {
        console.error('Error during seed:', e);
        process.exit(1);
    }
}

seedData();

const mongoose = require('mongoose');

const LinkItemSchema = new mongoose.Schema({
    id: { type: String },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    link: { type: String, default: '#' },
    cardId: { type: String, default: '' },
    requiresAuth: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true }
}, { _id: false });

const SectionSchema = new mongoose.Schema({
    header: { type: String, default: '' },
    links: [LinkItemSchema]
}, { _id: false });

const ColumnSchema = new mongoose.Schema({
    sections: [SectionSchema]
}, { _id: false });

const NavItemSchema = new mongoose.Schema({
    name: { type: String, required: true },
    href: { type: String, default: '/' },
    columns: [ColumnSchema]
}, { _id: false });

const NavbarConfigSchema = new mongoose.Schema({
    configKey: { type: String, default: 'main_navbar', unique: true },
    schemaVersion: { type: Number, default: 1 },
    items: [NavItemSchema],
    lastUpdatedBy: { type: String, default: 'Admin' },
    updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('NavbarConfig', NavbarConfigSchema);

const mongoose = require('mongoose');

const accountSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, unique: true, trim: true },
  email: { type: String, required: true, unique: true, trim: true, lowercase: true },
  shopName: { type: String, default: '', trim: true },
  language: { type: String, enum: ['en', 'bn', 'hi'], default: 'en' },
  passwordHash: { type: String, required: true, select: false },
  ownsLegacyData: { type: Boolean, default: false },
  legacyDataMigrated: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

accountSchema.index(
  { ownsLegacyData: 1 },
  { unique: true, partialFilterExpression: { ownsLegacyData: true } }
);

module.exports = mongoose.model('Account', accountSchema);

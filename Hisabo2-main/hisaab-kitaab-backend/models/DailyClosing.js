const mongoose = require('mongoose');

const dailyClosingSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', index: true },
    date: { type: Date, default: Date.now },
    recordedCash: { type: Number, required: true },
    actualCash: { type: Number, required: true },
    difference: { type: Number, required: true },
    status: { type: String, enum: ['BALANCED', 'SHORTAGE', 'SURPLUS'], required: true },
    breakdown: { type: Map, of: Number }
  },
  { timestamps: true }
);

module.exports = mongoose.model('DailyClosing', dailyClosingSchema);
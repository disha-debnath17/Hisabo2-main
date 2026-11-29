const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', index: true },
  name: { type: String, required: true, trim: true },
  phone: { type: String, trim: true, default: '' },
  goodsDescription: { type: String, trim: true, maxlength: 500, default: '' },
  balance: { type: Number, default: 0 }, 
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Customer', customerSchema);
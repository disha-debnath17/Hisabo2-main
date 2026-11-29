const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', index: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
  saleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Sale' },
  type: { type: String, enum: ['GIVE', 'RECEIVE'], required: true },
  amount: { type: Number, required: true },
  paymentMode: { type: String, enum: ['CASH', 'UPI', 'NONE'], default: 'CASH' },
  items: [{ type: String }],
  itemDetails: [{
    name: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 0 },
    unit: { type: String, enum: ['g', 'kg', 'ml', 'L', 'pcs'], required: true },
    price: { type: Number, required: true, min: 0 }
  }],
  note: { type: String, default: '' },
  clientTxId: { type: String, unique: true, sparse: true },
  date: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Transaction', transactionSchema);
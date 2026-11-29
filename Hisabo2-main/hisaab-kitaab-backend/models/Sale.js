const mongoose = require('mongoose');

const saleSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', required: true, index: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', default: null },
  customerName: { type: String, trim: true, default: '' },
  paymentMode: { type: String, enum: ['CASH', 'UPI', 'CREDIT'], required: true },
  items: [{
    inventoryItemId: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem', required: true },
    name: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 0 },
    unit: { type: String, enum: ['g', 'kg', 'ml', 'L', 'pcs'], required: true },
    unitPrice: { type: Number, required: true, min: 0 },
    amount: { type: Number, required: true, min: 0 }
  }],
  totalAmount: { type: Number, required: true, min: 0 },
  date: { type: Date, required: true, default: Date.now }
}, { timestamps: true });

saleSchema.index({ ownerId: 1, date: -1 });

module.exports = mongoose.model('Sale', saleSchema);

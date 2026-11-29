const mongoose = require('mongoose');

const inventoryItemSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  unit: { type: String, enum: ['g', 'kg', 'ml', 'L', 'pcs'], required: true },
  stockQuantity: { type: Number, required: true, min: 0 },
  lowStockThreshold: { type: Number, required: true, min: 0, default: 0 },
  unitPrice: { type: Number, required: true, min: 0.01 }
}, { timestamps: true });

inventoryItemSchema.index({ ownerId: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('InventoryItem', inventoryItemSchema);

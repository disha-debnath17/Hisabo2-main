const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', index: true },
  title: { type: String, required: true },
  category: { type: String, enum: ['STOCK', 'SUPPLIER', 'DELIVERY', 'OTHER'], default: 'OTHER' },
  dueDate: { type: Date },
  isCompleted: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Task', taskSchema);
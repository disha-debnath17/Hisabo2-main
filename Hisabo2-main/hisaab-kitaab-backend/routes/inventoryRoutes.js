const express = require('express');
const mongoose = require('mongoose');
const InventoryItem = require('../models/InventoryItem');

const router = express.Router();
const validUnits = new Set(['g', 'kg', 'ml', 'L', 'pcs']);

const parseNonNegativeNumber = (value) => {
  if (typeof value !== 'number' && !(typeof value === 'string' && value.trim())) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
};

const hasAtMostThreeDecimals = (value) => Math.abs(value * 1000 - Math.round(value * 1000)) < 1e-6;
const hasAtMostTwoDecimals = (value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6;

router.get('/', async (req, res) => {
  try {
    const items = await InventoryItem.find({ ownerId: req.accountId })
      .sort({ name: 1 })
      .lean();
    return res.json(items);
  } catch (error) {
    console.error('Failed to fetch inventory:', error);
    return res.status(500).json({ error: 'Failed to fetch inventory.' });
  }
});

router.post('/', async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const unit = String(req.body?.unit || '');
  const stockQuantity = parseNonNegativeNumber(req.body?.stockQuantity);
  const lowStockThreshold = parseNonNegativeNumber(req.body?.lowStockThreshold);
  const unitPrice = parseNonNegativeNumber(req.body?.unitPrice);

  if (!name || name.length > 100 || !validUnits.has(unit) ||
    stockQuantity === null || lowStockThreshold === null || unitPrice === null ||
    !hasAtMostThreeDecimals(stockQuantity) ||
    !hasAtMostThreeDecimals(lowStockThreshold) ||
    unitPrice <= 0 ||
    !hasAtMostTwoDecimals(unitPrice)) {
    return res.status(400).json({ error: 'Enter a product name, valid unit, non-negative stock and threshold, and valid unit price.' });
  }

  try {
    const item = await InventoryItem.create({
      ownerId: req.accountId,
      name,
      unit,
      stockQuantity,
      lowStockThreshold,
      unitPrice
    });
    return res.status(201).json(item);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ error: 'An inventory item with this name already exists.' });
    }
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ error: error.message });
    }
    console.error('Failed to create inventory item:', error);
    return res.status(500).json({ error: 'Failed to create inventory item.' });
  }
});

router.patch('/:id', async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ error: 'Inventory item ID must be valid.' });
  }

  const updates = {};
  if (Object.prototype.hasOwnProperty.call(req.body || {}, 'lowStockThreshold')) {
    updates.lowStockThreshold = parseNonNegativeNumber(req.body.lowStockThreshold);
    if (updates.lowStockThreshold === null || !hasAtMostThreeDecimals(updates.lowStockThreshold)) {
      return res.status(400).json({ error: 'Low-stock threshold must be a non-negative number.' });
    }
  }
  if (Object.prototype.hasOwnProperty.call(req.body || {}, 'unitPrice')) {
    updates.unitPrice = parseNonNegativeNumber(req.body.unitPrice);
    if (updates.unitPrice === null || updates.unitPrice <= 0 || !hasAtMostTwoDecimals(updates.unitPrice)) {
      return res.status(400).json({ error: 'Unit price must be a positive amount with no more than two decimal places.' });
    }
  }
  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ error: 'Provide a low-stock threshold or unit price to update.' });
  }

  try {
    const item = await InventoryItem.findOneAndUpdate(
      { _id: req.params.id, ownerId: req.accountId },
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!item) return res.status(404).json({ error: 'Inventory item not found.' });
    return res.json(item);
  } catch (error) {
    console.error('Failed to update inventory item:', error);
    return res.status(500).json({ error: 'Failed to update inventory item.' });
  }
});

router.post('/:id/restock', async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ error: 'Inventory item ID must be valid.' });
  }
  const quantity = parseNonNegativeNumber(req.body?.quantity);
  if (quantity === null || quantity <= 0 || !hasAtMostThreeDecimals(quantity)) {
    return res.status(400).json({ error: 'Restock quantity must be greater than zero.' });
  }

  try {
    const item = await InventoryItem.findOneAndUpdate(
      { _id: req.params.id, ownerId: req.accountId },
      { $inc: { stockQuantity: quantity } },
      { new: true, runValidators: true }
    );
    if (!item) return res.status(404).json({ error: 'Inventory item not found.' });
    return res.json(item);
  } catch (error) {
    console.error('Failed to restock inventory item:', error);
    return res.status(500).json({ error: 'Failed to restock inventory item.' });
  }
});

module.exports = router;

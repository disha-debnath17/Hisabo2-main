const express = require('express');
const mongoose = require('mongoose');
const Customer = require('../models/Customer');
const InventoryItem = require('../models/InventoryItem');
const PromiseModel = require('../models/Promise');
const Sale = require('../models/Sale');
const Transaction = require('../models/Transaction');
const {
  calculateSaleItems,
  getKolkataBusinessDayRange,
  transactionToSale
} = require('../services/dailySales');

const router = express.Router();
const isUnsupportedTransactionError = (error) =>
  error.code === 20 ||
  error.codeName === 'IllegalOperation' ||
  /Transaction numbers are only allowed on a replica set member or mongos|does not support transactions/i.test(error.message || '');

router.get('/today', async (req, res) => {
  try {
    const { start, end } = getKolkataBusinessDayRange();
    const [savedSales, khataTransactions] = await Promise.all([
      Sale.find({
        ownerId: req.accountId,
        date: { $gte: start, $lt: end }
      }).sort({ date: -1, _id: -1 }).lean(),
      Transaction.find({
        ownerId: req.accountId,
        type: 'GIVE',
        saleId: { $exists: false },
        note: { $ne: 'Daily sale' },
        date: { $gte: start, $lt: end },
        'itemDetails.0': { $exists: true }
      }).populate('customerId', 'name').sort({ date: -1, _id: -1 }).lean()
    ]);
    const sales = [
      ...savedSales,
      ...khataTransactions.map(transactionToSale).filter(Boolean)
    ].sort((first, second) => new Date(second.date) - new Date(first.date));
    const totalAmount = sales.reduce((total, sale) => total + (Number(sale.totalAmount) || 0), 0);
    return res.json({ date: start.toISOString(), totalAmount, sales });
  } catch (error) {
    console.error('Failed to fetch daily sales:', error);
    return res.status(500).json({ error: 'Failed to fetch daily sales.' });
  }
});

router.post('/', async (req, res) => {
  const { items, paymentMode = 'CASH', customerId } = req.body || {};
  const mode = String(paymentMode).toUpperCase();
  if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
    return res.status(400).json({ error: 'Add between 1 and 50 sale items.' });
  }
  if (!['CASH', 'UPI', 'CREDIT'].includes(mode)) {
    return res.status(400).json({ error: 'Payment mode must be CASH, UPI, or CREDIT.' });
  }
  if (mode === 'CREDIT' && (!customerId || !mongoose.Types.ObjectId.isValid(customerId))) {
    return res.status(400).json({ error: 'Select a valid customer for a credit sale.' });
  }

  const parsedItems = items.map((item) => ({
    inventoryItemId: String(item?.inventoryItemId || ''),
    quantity: Number(item?.quantity),
    unitPrice: Number(item?.unitPrice)
  }));
  if (parsedItems.some((item) => !mongoose.Types.ObjectId.isValid(item.inventoryItemId))) {
    return res.status(400).json({ error: 'Each sale row must select a valid inventory item.' });
  }

  const requestedMilliunitsByItem = new Map();
  for (const item of parsedItems) {
    const quantityMilliunits = Math.round(item.quantity * 1000);
    requestedMilliunitsByItem.set(
      item.inventoryItemId,
      (requestedMilliunitsByItem.get(item.inventoryItemId) || 0) + quantityMilliunits
    );
  }
  if ([...requestedMilliunitsByItem.values()].some((quantity) =>
    !Number.isSafeInteger(quantity) || quantity <= 0
  ) || parsedItems.some((item) =>
    !Number.isFinite(item.quantity) ||
    Math.abs(item.quantity * 1000 - Math.round(item.quantity * 1000)) > 1e-6
  )) {
    return res.status(400).json({ error: 'Sale quantities must be positive and use no more than three decimal places.' });
  }
  const requestedByItem = new Map(
    [...requestedMilliunitsByItem].map(([itemId, milliunits]) => [itemId, milliunits / 1000])
  );

  let session;
  try {
    session = await mongoose.startSession();
    let createdSale;
    await session.withTransaction(async () => {
      const inventoryQuery = InventoryItem.find({
        _id: { $in: [...requestedByItem.keys()] },
        ownerId: req.accountId
      });
      inventoryQuery.session(session);
      const inventoryItems = await inventoryQuery;
      const inventoryById = new Map(inventoryItems.map((item) => [String(item._id), item]));
      if (inventoryById.size !== requestedByItem.size) {
        const error = new Error('One or more inventory items could not be found.');
        error.status = 404;
        throw error;
      }

      const calculated = calculateSaleItems(parsedItems, inventoryById);
      let customer = null;
      if (mode === 'CREDIT') {
        const customerQuery = Customer.findOne({ _id: customerId, ownerId: req.accountId });
        customerQuery.session(session);
        customer = await customerQuery;
        if (!customer) {
          const error = new Error('Customer not found.');
          error.status = 404;
          throw error;
        }
      }

      for (const [itemId, quantity] of requestedByItem) {
        const updatedItem = await InventoryItem.findOneAndUpdate(
          { _id: itemId, ownerId: req.accountId, stockQuantity: { $gte: quantity } },
          { $inc: { stockQuantity: -quantity } },
          { new: true, runValidators: true, session }
        );
        if (!updatedItem) {
          const error = new Error(`Not enough stock for ${inventoryById.get(itemId).name}.`);
          error.status = 409;
          throw error;
        }
      }

      const customerName = customer?.name || '';
      const sale = new Sale({
        ownerId: req.accountId,
        customerId: customer?._id || null,
        customerName,
        paymentMode: mode,
        items: calculated.items,
        totalAmount: calculated.totalAmount,
        date: new Date()
      });
      await sale.save({ session });

      if (customer) {
        customer.balance = (Number(customer.balance) || 0) + calculated.totalAmount;
        await customer.save({ session });

        const transaction = new Transaction({
          ownerId: req.accountId,
          customerId: customer._id,
          saleId: sale._id,
          type: 'GIVE',
          amount: calculated.totalAmount,
          paymentMode: 'NONE',
          items: calculated.items.map((item) => `${item.name} ${item.quantity} ${item.unit}`),
          itemDetails: calculated.items.map((item) => ({
            name: item.name,
            quantity: item.quantity,
            unit: item.unit,
            price: item.amount
          })),
          note: 'Daily sale',
          date: sale.date
        });
        await transaction.save({ session });

        const { end: nextDay } = getKolkataBusinessDayRange();
        await new PromiseModel({
          ownerId: req.accountId,
          customerId: customer._id,
          amount: calculated.totalAmount,
          dueDate: nextDay,
          status: 'PENDING',
          note: 'Created from daily sale'
        }).save({ session });
      }

      createdSale = sale;
    });

    return res.status(201).json({ success: true, sale: createdSale });
  } catch (error) {
    if (isUnsupportedTransactionError(error)) {
      return res.status(503).json({
        error: 'Atomic stock and sales updates require MongoDB transactions. Configure a replica set or mongos.'
      });
    }
    if (error.status) return res.status(error.status).json({ error: error.message });
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ error: error.message });
    }
    console.error('Failed to record sale:', error);
    return res.status(500).json({ error: 'Failed to record sale.' });
  } finally {
    if (session) await session.endSession();
  }
});

module.exports = router;

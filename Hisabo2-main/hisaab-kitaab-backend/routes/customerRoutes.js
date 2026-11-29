const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Customer = require('../models/Customer');
const InventoryItem = require('../models/InventoryItem');
const Transaction = require('../models/Transaction');
const PromiseModel = require('../models/Promise');
const { findCustomerMatches } = require('../services/customerMatching');

const isUnsupportedTransactionError = (error) =>
  error.code === 20 ||
  error.codeName === 'IllegalOperation' ||
  /Transaction numbers are only allowed on a replica set member or mongos|does not support transactions/i.test(error.message || '');

router.get('/', async (req, res) => {
  try {
    const customers = await Customer.find({ ownerId: req.accountId }).sort({ balance: -1 });
    // Clamp any existing negative balances to 0 so they never display as negative
    const clampedCustomers = customers.map((c) => ({
      ...c.toObject ? c.toObject() : c,
      balance: Math.max(0, Number(c.balance) || 0)
    }));
    res.json(clampedCustomers);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/matches', async (req, res) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone : '';
    if (!name.trim() && !phone.trim()) {
      return res.status(400).json({ error: 'name or phone is required.' });
    }
    const customers = await Customer.find({ ownerId: req.accountId }).select('_id name phone');
    return res.json({ candidates: findCustomerMatches(customers, name, phone) });
  } catch (error) {
    console.error('Failed to find customer matches:', error);
    return res.status(500).json({ error: 'Failed to find possible customer matches.' });
  }
});


router.post('/', async (req, res) => {
  const {
    name,
    phone = '',
    balance,
    items = [],
    itemDetails = [],
    description = '',
    resolvedCustomerId,
    createSeparate = false
  } = req.body || {};
  const initialBalance = typeof balance === 'number' ||
    (typeof balance === 'string' && balance.trim() !== '')
    ? Number(balance)
    : Number.NaN;
  const openingItems = Array.isArray(items)
    ? items.map((item) => typeof item === 'string' ? item.trim() : '')
    : null;
  const validUnits = new Set(['g', 'kg', 'ml', 'l', 'pcs']);
  const normalizedItemDetails = Array.isArray(itemDetails)
    ? itemDetails.map((item) => ({
      name: typeof item?.name === 'string' ? item.name.trim() : '',
      quantity: Number(item?.quantity),
      unit: String(item?.unit || '').trim().toLowerCase(),
      price: Number(item?.price)
    }))
    : null;

  if (typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: 'name is required.' });
  }

  if (typeof phone !== 'string') {
    return res.status(400).json({ error: 'phone must be a string.' });
  }

  if (typeof description !== 'string' || description.trim().length > 500) {
    return res.status(400).json({ error: 'description must be a string up to 500 characters.' });
  }

  if (!openingItems || openingItems.length > 20 || openingItems.some((item) => !item || item.length > 500)) {
    return res.status(400).json({ error: 'items must be an array of up to 20 non-empty descriptions (500 characters maximum each).' });
  }

  if (!normalizedItemDetails || normalizedItemDetails.length < 1 || normalizedItemDetails.length > 20 || normalizedItemDetails.some((item) =>
    !item.name ||
    item.name.length > 100 ||
    !Number.isFinite(item.quantity) ||
    item.quantity <= 0 ||
    !validUnits.has(item.unit) ||
    !Number.isFinite(item.price) ||
    item.price <= 0 ||
    Math.round(item.price * 100) <= 0
  )) {
    return res.status(400).json({ error: 'itemDetails must contain 1 to 20 items with a name, positive quantity, valid unit, and positive price.' });
  }

  if (!Number.isFinite(initialBalance) || initialBalance < 0) {
    return res.status(400).json({ error: 'balance must be a finite number greater than or equal to zero.' });
  }

  const openingBalanceCents = Math.round(initialBalance * 100);
  const goodsTotalCents = normalizedItemDetails.reduce(
    (total, item) => total + Math.round(item.price * 100),
    0
  );
  if (!Number.isSafeInteger(openingBalanceCents) || !Number.isSafeInteger(goodsTotalCents)) {
    return res.status(400).json({ error: 'balance and item prices must fit within the supported currency range.' });
  }
  const totalBalanceCents = openingBalanceCents + goodsTotalCents;
  if (!Number.isSafeInteger(totalBalanceCents)) {
    return res.status(400).json({ error: 'total outstanding must fit within the supported currency range.' });
  }
  const openingBalance = openingBalanceCents / 100;
  const totalBalance = totalBalanceCents / 100;
  const savedItemDetails = normalizedItemDetails.map((item) => ({
    ...item,
    price: Math.round(item.price * 100) / 100,
    unit: item.unit === 'l' ? 'L' : item.unit
  }));
  const totalItems = normalizedItemDetails.length > 0
    ? normalizedItemDetails.map((item) => `${item.name} ${item.quantity} ${item.unit}`)
    : openingItems;

  let session;
  try {
    let resolvedCustomer = null;
    if (resolvedCustomerId) {
      if (!mongoose.Types.ObjectId.isValid(resolvedCustomerId)) {
        return res.status(400).json({ error: 'resolvedCustomerId must be a valid customer ID.' });
      }
      resolvedCustomer = await Customer.findOne({ _id: resolvedCustomerId, ownerId: req.accountId });
      if (!resolvedCustomer) {
        return res.status(404).json({ error: 'Resolved customer not found.' });
      }
    }

    if (createSeparate === true) resolvedCustomer = null;

    if (resolvedCustomer) {
      session = await mongoose.startSession();
      await session.withTransaction(async () => {
        const goodsValue = goodsTotalCents / 100;
        resolvedCustomer.balance = Math.round(((Number(resolvedCustomer.balance) || 0) + totalBalance) * 100) / 100;
        await resolvedCustomer.save({ session });

        if (goodsTotalCents > 0) {
          const inventoryItems = await InventoryItem.find({ ownerId: req.accountId }).session(session);
          const inventoryByNameAndUnit = new Map(
            inventoryItems.map((item) => [`${item.name.trim().toLowerCase()}|${item.unit}`, item])
          );
          for (const item of savedItemDetails) {
            const inventoryItem = inventoryByNameAndUnit.get(`${item.name.trim().toLowerCase()}|${item.unit}`);
            if (!inventoryItem) continue;
            const updatedItem = await InventoryItem.findOneAndUpdate(
              { _id: inventoryItem._id, ownerId: req.accountId, stockQuantity: { $gte: item.quantity } },
              { $inc: { stockQuantity: -item.quantity } },
              { new: true, runValidators: true, session }
            );
            if (!updatedItem) throw Object.assign(new Error(`Not enough stock for ${inventoryItem.name}.`), { status: 409 });
          }
        }

        if (openingBalance > 0) {
          await new Transaction({
            ownerId: req.accountId,
            customerId: resolvedCustomer._id,
            type: 'GIVE',
            amount: openingBalance,
            paymentMode: 'NONE',
            items: [],
            note: 'Opening balance from notebook'
          }).save({ session });
        }
        if (goodsValue > 0) {
          await new Transaction({
            ownerId: req.accountId,
            customerId: resolvedCustomer._id,
            type: 'GIVE',
            amount: goodsValue,
            paymentMode: 'NONE',
            items: totalItems,
            itemDetails: savedItemDetails,
            note: 'Goods taken'
          }).save({ session });
        }
      });
      return res.status(200).json(resolvedCustomer);
    }

    const customerData = {
      ownerId: req.accountId,
      name: name.trim(),
      phone: phone.trim(),
      goodsDescription: openingBalance === 0 && goodsTotalCents === 0 ? description.trim() : '',
      balance: totalBalance
    };

    if (totalBalance === 0) {
      const customer = await Customer.create(customerData);
      return res.status(201).json(customer);
    }

    session = await mongoose.startSession();
    let createdCustomer;
    await session.withTransaction(async () => {
      const customer = new Customer(customerData);
      await customer.save({ session });

      if (goodsTotalCents > 0) {
        const inventoryItems = await InventoryItem.find({ ownerId: req.accountId }).session(session);
        const inventoryByNameAndUnit = new Map(
          inventoryItems.map((item) => [`${item.name.trim().toLowerCase()}|${item.unit}`, item])
        );

        for (const item of savedItemDetails) {
          const inventoryItem = inventoryByNameAndUnit.get(`${item.name.trim().toLowerCase()}|${item.unit}`);
          if (!inventoryItem) continue;

          const updatedItem = await InventoryItem.findOneAndUpdate(
            {
              _id: inventoryItem._id,
              ownerId: req.accountId,
              stockQuantity: { $gte: item.quantity }
            },
            { $inc: { stockQuantity: -item.quantity } },
            { new: true, runValidators: true, session }
          );
          if (!updatedItem) {
            const error = new Error(`Not enough stock for ${inventoryItem.name}.`);
            error.status = 409;
            throw error;
          }
        }
      }

      if (openingBalance > 0) {
        const openingBalanceTransaction = new Transaction({
          ownerId: req.accountId,
          customerId: customer._id,
          type: 'GIVE',
          amount: openingBalance,
          paymentMode: 'NONE',
          items: normalizedItemDetails.length === 0 ? openingItems : [],
          note: 'Opening balance from notebook'
        });
        await openingBalanceTransaction.save({ session });
      }

      if (goodsTotalCents > 0) {
        const goodsTransaction = new Transaction({
          ownerId: req.accountId,
          customerId: customer._id,
          type: 'GIVE',
          amount: goodsTotalCents / 100,
          paymentMode: 'NONE',
          items: totalItems,
          itemDetails: savedItemDetails,
          note: 'Goods taken'
        });
        await goodsTransaction.save({ session });
      }

      const dueDate = new Date();
      dueDate.setHours(0, 0, 0, 0);
      dueDate.setDate(dueDate.getDate() + 1);
      const promise = new PromiseModel({
        ownerId: req.accountId,
        customerId: customer._id,
        amount: totalBalance,
        dueDate,
        status: 'PENDING',
        note: 'Created from customer khata'
      });
      await promise.save({ session });

      createdCustomer = customer;
    });

    return res.status(201).json(createdCustomer);
  } catch (error) {
    if (isUnsupportedTransactionError(error)) {
      return res.status(503).json({
        error: 'MongoDB multi-document transactions are required to save outstanding balances, goods, and promises. Configure a replica set or mongos.'
      });
    }
    if (error.status) {
      return res.status(error.status).json({ error: error.message });
    }

    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ error: error.message });
    }

    console.error('Failed to create customer:', error);
    return res.status(500).json({ error: 'Failed to create customer.' });
  } finally {
    if (session) await session.endSession();
  }
});


router.get('/:id', async (req, res) => {
  try {
    const customer = await Customer.findOne({ _id: req.params.id, ownerId: req.accountId });
    if (!customer) return res.status(404).json({ error: 'Customer not found' });
    res.json(customer);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


router.delete('/:id', async (req, res) => {
  try {
    const customer = await Customer.findOneAndDelete({ _id: req.params.id, ownerId: req.accountId });
    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    
    await Promise.all([
      Transaction.deleteMany({ customerId: req.params.id, ownerId: req.accountId }),
      PromiseModel.deleteMany({ customerId: req.params.id, ownerId: req.accountId })
    ]);

    res.json({ success: true, message: 'Customer and all associated transactions deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
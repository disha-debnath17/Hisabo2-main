const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const PromiseModel = require('../models/Promise');
const Customer = require('../models/Customer');
const { findCustomerMatches } = require('../services/customerMatching');

const parseDueDate = (value) => {
  const normalized = String(value || '').trim();
  if (!normalized) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (normalized.toLowerCase() === 'today') return today;
  if (normalized.toLowerCase() === 'tomorrow') {
    today.setDate(today.getDate() + 1);
    return today;
  }

  const isoMatch = normalized.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const dayFirstMatch = normalized.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (isoMatch || dayFirstMatch) {
    const [year, month, day] = isoMatch
      ? isoMatch.slice(1).map(Number)
      : [Number(dayFirstMatch[3]), Number(dayFirstMatch[2]), Number(dayFirstMatch[1])];
    const parsed = new Date(year, month - 1, day);
    if (parsed.getFullYear() === year && parsed.getMonth() === month - 1 && parsed.getDate() === day) {
      return parsed;
    }
    return null;
  }

  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

router.post('/', async (req, res) => {
  const providedId = String(req.body?._id || req.body?.clientPromiseId || '');
  const clientPromiseId = providedId.startsWith('local_') ? providedId : undefined;

  try {
    const { customerId, customerName, phone = '', amount, dueDate, note = '', createSeparate = false } = req.body || {};
    if (clientPromiseId) {
      const existingPromise = await PromiseModel.findOne({ clientPromiseId, ownerId: req.accountId });
      if (existingPromise) {
        const existingCustomer = await Customer.findOne({
          _id: existingPromise.customerId,
          ownerId: req.accountId
        });
        return res.json({
          success: true,
          promise: {
            ...existingPromise.toObject(),
            customerName: existingCustomer?.name || 'Customer',
            phone: existingCustomer?.phone || ''
          }
        });
      }
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ success: false, error: 'amount must be greater than zero.' });
    }

    let customer;
    if (createSeparate !== true && customerId) {
      if (!mongoose.Types.ObjectId.isValid(customerId)) {
        return res.status(400).json({ success: false, error: 'customerId must be valid.' });
      }
      customer = await Customer.findOne({ _id: customerId, ownerId: req.accountId });
    } else if (createSeparate === true) {
      if (!String(customerName || '').trim()) {
        return res.status(400).json({ success: false, error: 'customerName is required.' });
      }
      customer = await Customer.create({
        ownerId: req.accountId,
        name: String(customerName).trim(),
        phone: String(phone || '').trim(),
        balance: 0
      });
    } else if (String(customerName || '').trim()) {
      const customers = await Customer.find({ ownerId: req.accountId }).select('_id name phone');
      return res.status(409).json({
        success: false,
        code: 'CUSTOMER_RESOLUTION_REQUIRED',
        error: 'Customer identity must be explicitly resolved.',
        candidates: findCustomerMatches(customers, customerName, phone)
      });
    }

    if (!customer) {
      return res.status(404).json({ success: false, error: 'Customer not found.' });
    }

    const parsedDueDate = parseDueDate(dueDate);
    if (!parsedDueDate) {
      return res.status(400).json({ success: false, error: 'dueDate must be a valid date.' });
    }

    const promise = await PromiseModel.create({
      ownerId: req.accountId,
      customerId: customer._id,
      clientPromiseId,
      amount: numericAmount,
      dueDate: parsedDueDate,
      note: String(note || ''),
      status: 'PENDING'
    });

    return res.status(201).json({
      success: true,
      promise: {
        ...promise.toObject(),
        customerName: customer.name,
        phone: customer.phone || ''
      }
    });
  } catch (err) {
    if (err.code === 11000 && clientPromiseId) {
      const existingPromise = await PromiseModel.findOne({ clientPromiseId, ownerId: req.accountId });
      if (existingPromise) {
        const existingCustomer = await Customer.findOne({
          _id: existingPromise.customerId,
          ownerId: req.accountId
        });
        return res.json({
          success: true,
          promise: {
            ...existingPromise.toObject(),
            customerName: existingCustomer?.name || 'Customer',
            phone: existingCustomer?.phone || ''
          }
        });
      }
    }
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const promises = await PromiseModel.find({ ownerId: req.accountId })
      .populate('customerId', 'name phone')
      .sort({ dueDate: 1 });
    const promisesWithCustomer = promises.map(promise => {
      const promiseData = promise.toObject();
      return {
        ...promiseData,
        customerName: promiseData.customerId?.name || 'Customer',
        phone: promiseData.customerId?.phone || ''
      };
    });
    res.json({ success: true, promises: promisesWithCustomer });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.patch('/:id/payment', async (req, res) => {
  try {
    const amount = Number(req.body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ success: false, message: 'Payment amount must be greater than zero.' });
    }

    const promise = await PromiseModel.findOne({ _id: req.params.id, ownerId: req.accountId });
    if (!promise) return res.status(404).json({ success: false, message: 'Promise not found' });

    promise.amount = Math.max(0, Number(promise.amount) - amount);
    if (promise.amount === 0) {
      promise.status = 'PAID';
    }

    await promise.save();
    res.json({ success: true, promise });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.patch('/:id/reschedule', async (req, res) => {
  try {
    const { daysToAdd = 1 } = req.body;
    const promise = await PromiseModel.findOne({ _id: req.params.id, ownerId: req.accountId });
    if (!promise) return res.status(404).json({ success: false, message: 'Promise not found' });

    const currentDue = new Date(promise.dueDate);
    currentDue.setDate(currentDue.getDate() + daysToAdd);
    promise.dueDate = currentDue;

    await promise.save();
    res.json({ success: true, promise });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
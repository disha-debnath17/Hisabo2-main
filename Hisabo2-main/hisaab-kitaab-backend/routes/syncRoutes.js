const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { parseShopVoiceTranscript } = require('../services/aiService');
const Customer = require('../models/Customer');
const Transaction = require('../models/Transaction');
const PromiseModel = require('../models/Promise');
const Task = require('../models/Task');
const { findCustomerMatches } = require('../services/customerMatching');

// Parse speech text to actionable items
router.post('/parse-speech', async (req, res) => {
  try {
    const { transcript } = req.body;
    if (!transcript) return res.status(400).json({ error: 'Transcript is required' });

    const parsed = await parseShopVoiceTranscript(transcript);
    res.json({ success: true, parsed });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Commit review items at once
router.post('/commit-memory', async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const { transactions = [], promises = [], tasks = [] } = req.body;

    const resolvedCustomers = new Map();
    const resolveCustomer = async (action) => {
      const name = String(action.customerName || action.name || '').trim();
      const resolutionKey = String(action.resolutionKey || name).trim();
      if (resolvedCustomers.has(resolutionKey)) return resolvedCustomers.get(resolutionKey);

      if (action.customerId) {
        if (!mongoose.Types.ObjectId.isValid(action.customerId)) {
          const error = new Error('customerId must be valid.');
          error.status = 400;
          throw error;
        }
        const customer = await Customer.findOne({ _id: action.customerId, ownerId: req.accountId }).session(session);
        if (!customer) {
          const error = new Error('Resolved customer not found.');
          error.status = 404;
          throw error;
        }
        resolvedCustomers.set(resolutionKey, customer);
        return customer;
      }

      if (action.createSeparate) {
        if (!name) {
          const error = new Error('Customer name is required to create a separate customer.');
          error.status = 400;
          throw error;
        }
        const created = await Customer.create([{ ownerId: req.accountId, name, phone: action.phone || '' }], { session });
        resolvedCustomers.set(resolutionKey, created[0]);
        return created[0];
      }

      const customers = await Customer.find({ ownerId: req.accountId }).select('_id name phone').session(session);
      const error = new Error('Customer identity must be explicitly resolved.');
      error.status = 409;
      error.candidates = findCustomerMatches(customers, name, action.phone || '');
      throw error;
    };

    for (const tx of transactions) {
      const customer = await resolveCustomer(tx);
      if (tx.clientTxId) {
        const existing = await Transaction.findOne({ ownerId: req.accountId, clientTxId: tx.clientTxId }).session(session);
        if (existing) continue;
      }
      customer.balance = Math.max(0, (Number(customer.balance) || 0) + (tx.type === 'GIVE' ? tx.amount : -tx.amount));
      await customer.save({ session });

      await Transaction.create([{
        ownerId: req.accountId,
        customerId: customer._id,
        type: tx.type,
        amount: tx.amount,
        items: tx.items || [],
        note: tx.note || 'Created via Shop Memory',
        clientTxId: tx.clientTxId || undefined
      }], { session });
    }

    for (const p of promises) {
      const customer = await resolveCustomer(p);
      if (p.clientPromiseId) {
        const existing = await PromiseModel.findOne({ ownerId: req.accountId, clientPromiseId: p.clientPromiseId }).session(session);
        if (existing) continue;
      }
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + (p.dueInDays || 1));
      await PromiseModel.create([{
        ownerId: req.accountId,
        customerId: customer._id,
        amount: p.amount,
        dueDate,
        note: p.note || '',
        clientPromiseId: p.clientPromiseId || undefined
      }], { session });
    }

    for (const t of tasks) {
      await Task.create([{
        ownerId: req.accountId,
        title: t.title,
        category: t.category || 'OTHER'
      }], { session });
    }

    await session.commitTransaction();
    session.endSession();
    res.json({ success: true, message: 'Shop memory committed successfully' });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    if (error.status) {
      return res.status(error.status).json({
        success: false,
        code: error.status === 409 ? 'CUSTOMER_RESOLUTION_REQUIRED' : undefined,
        error: error.message,
        candidates: error.candidates || []
      });
    }
    return res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
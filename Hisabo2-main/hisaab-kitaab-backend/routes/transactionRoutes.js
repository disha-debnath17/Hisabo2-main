const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Transaction = require('../models/Transaction');
const Customer = require('../models/Customer');
const PromiseModel = require('../models/Promise');
const { allocatePaymentToPromises } = require('../services/promisePayments');

const createHttpError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const isUnsupportedTransactionError = (error) =>
  error.code === 20 ||
  error.codeName === 'IllegalOperation' ||
  /Transaction numbers are only allowed on a replica set member or mongos|does not support transactions/i.test(error.message || '');

const getKolkataBusinessDayRange = (currentTime = new Date()) => {
  const dateParts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(currentTime);

  const year = dateParts.find((part) => part.type === 'year').value;
  const month = dateParts.find((part) => part.type === 'month').value;
  const day = dateParts.find((part) => part.type === 'day').value;
  const start = new Date(`${year}-${month}-${day}T00:00:00+05:30`);

  return {
    start,
    end: new Date(start.getTime() + 24 * 60 * 60 * 1000)
  };
};

router.get('/', async (req, res) => {
  const { customerId } = req.query;
  if (!customerId || !mongoose.Types.ObjectId.isValid(customerId)) {
    return res.status(400).json({ error: 'customerId must be a valid customer ID.' });
  }

  try {
    const customer = await Customer.exists({ _id: customerId, ownerId: req.accountId });
    if (!customer) return res.status(404).json({ error: 'Customer not found.' });

    const transactions = await Transaction.find({ customerId })
      .where({ ownerId: req.accountId })
      .select('_id customerId type amount paymentMode items itemDetails note date clientTxId')
      .sort({ date: -1, _id: -1 })
      .lean();
    return res.json(transactions);
  } catch (error) {
    console.error('Failed to fetch customer transactions:', error);
    return res.status(500).json({ error: 'Failed to fetch customer transactions.' });
  }
});

router.get('/stats', async (req, res) => {
  try {
    const { start, end } = getKolkataBusinessDayRange();

    const [customerStats, transactionStats] = await Promise.all([
      Customer.aggregate([
        { $match: { ownerId: req.accountId } },
        {
          $group: {
            _id: null,
            customerCount: { $sum: 1 },
            totalToCollect: {
              $sum: {
                $cond: [
                  { $gt: [{ $ifNull: ['$balance', 0] }, 0] },
                  '$balance',
                  0
                ]
              }
            }
          }
        }
      ]),
      Transaction.aggregate([
        {
          $match: {
            ownerId: req.accountId,
            date: { $gte: start, $lt: end },
            type: { $in: ['GIVE', 'RECEIVE'] }
          }
        },
        {
          $group: {
            _id: '$type',
            total: { $sum: '$amount' }
          }
        }
      ])
    ]);

    const totalsByType = transactionStats.reduce((totals, transaction) => {
      totals[transaction._id] = transaction.total;
      return totals;
    }, { GIVE: 0, RECEIVE: 0 });

    return res.json({
      totalToCollect: customerStats.length ? customerStats[0].totalToCollect : 0,
      customerCount: customerStats.length ? customerStats[0].customerCount : 0,
      receivedToday: totalsByType.RECEIVE,
      udhaarToday: totalsByType.GIVE
    });
  } catch (error) {
    console.error('Failed to fetch transaction stats:', error);
    return res.status(500).json({ error: 'Failed to fetch transaction stats.' });
  }
});

router.post('/', async (req, res) => {
  const {
    customerId,
    type,
    txType,
    action,
    amount,
    paymentMode,
    paymentMethod,
    items,
    note,
    clientTxId,
    date
  } = req.body || {};

  if (!customerId || !mongoose.Types.ObjectId.isValid(customerId)) {
    return res.status(400).json({ error: 'customerId must be a valid customer ID.' });
  }

  const incomingType = String(type || txType || action || '').toUpperCase().trim();
  let normalizedType = '';

  if (['GIVE', 'UDHAAR'].includes(incomingType)) {
    normalizedType = 'GIVE';
  } else if (['RECEIVE', 'GOT', 'PAYMENT'].includes(incomingType)) {
    normalizedType = 'RECEIVE';
  } else {
    return res.status(400).json({ error: 'type must be GIVE or RECEIVE.' });
  }

  const numericAmount = typeof amount === 'number'
    ? amount
    : typeof amount === 'string' && amount.trim() !== ''
      ? Number(amount)
      : Number.NaN;

  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    return res.status(400).json({ error: 'amount must be a finite number greater than zero.' });
  }

  const sanitizedNote = typeof note === 'string' && note.trim().length > 0
    ? note.trim().slice(0, 500)
    : (normalizedType === 'GIVE' ? 'Udhaar given' : 'Payment received');

  const incomingMode = String(paymentMode || paymentMethod || 'CASH').toUpperCase().trim();
  const validModes = ['CASH', 'UPI', 'ONLINE', 'NONE'];
  const finalPaymentMode = validModes.includes(incomingMode) ? incomingMode : 'CASH';

  let transactionDate = new Date();
  if (date !== undefined) {
    const parsed = new Date(date);
    if (!Number.isNaN(parsed.getTime())) {
      transactionDate = parsed;
    }
  }

  
  if (clientTxId && typeof clientTxId === 'string' && clientTxId.trim()) {
    const existingTransaction = await Transaction.findOne({
      clientTxId: clientTxId.trim(),
      ownerId: req.accountId
    });
    if (existingTransaction) {
      return res.status(200).json({
        success: true,
        idempotent: true,
        message: 'Transaction already recorded (idempotent sync).',
        transaction: existingTransaction
      });
    }
  }

  const executeTransactionSave = async (session = null) => {
    const query = Customer.findOne({ _id: customerId, ownerId: req.accountId });
    if (session) query.session(session);
    const customer = await query;

    if (!customer) {
      throw createHttpError(404, 'Customer not found.');
    }

    const transactionData = {
      ownerId: req.accountId,
      customerId,
      type: normalizedType,
      amount: numericAmount,
      paymentMode: finalPaymentMode,
      items: Array.isArray(items) ? items : undefined,
      note: sanitizedNote,
      date: transactionDate,
      clientTxId: clientTxId && typeof clientTxId === 'string' ? clientTxId.trim() : undefined
    };

    const transaction = new Transaction(transactionData);
    if (session) {
      await transaction.save({ session });
    } else {
      await transaction.save();
    }

    if (normalizedType === 'GIVE') {
      customer.balance = (Number(customer.balance) || 0) + numericAmount;
    } else {
      // Prevent balance from going negative — a customer cannot pay more than they owe
      customer.balance = Math.max(0, (Number(customer.balance) || 0) - numericAmount);
    }

    if (Array.isArray(customer.transactions)) {
      customer.transactions.push({
        amount: numericAmount,
        type: normalizedType === 'GIVE' ? 'give' : 'got',
        note: sanitizedNote,
        paymentMethod: finalPaymentMode,
        date: transactionDate
      });
    }

    if (session) {
      await customer.save({ session });
    } else {
      await customer.save();
    }

    if (normalizedType === 'RECEIVE') {
      const promiseQuery = PromiseModel.find({
        customerId,
        ownerId: req.accountId,
        status: { $nin: ['PAID', 'CANCELLED'] },
        amount: { $gt: 0 }
      }).sort({ dueDate: 1, createdAt: 1, _id: 1 });
      if (session) promiseQuery.session(session);

      const customerPromises = await promiseQuery;
      const { updates } = allocatePaymentToPromises(customerPromises, numericAmount);
      for (const update of updates) {
        update.promise.amount = update.amount;
        update.promise.status = update.status;
        if (session) {
          await update.promise.save({ session });
        } else {
          await update.promise.save();
        }
      }
    }

    return { transaction, updatedBalance: customer.balance };
  };

  let session = null;
  try {
    session = await mongoose.startSession();
    let result;

    try {
      await session.withTransaction(async () => {
        result = await executeTransactionSave(session);
      });
    } catch (txError) {
      if (isUnsupportedTransactionError(txError)) {
        result = await executeTransactionSave(null);
      } else {
        throw txError;
      }
    }

    return res.status(201).json({
      success: true,
      transaction: result.transaction,
      updatedBalance: result.updatedBalance
    });
  } catch (err) {
    console.error('Failed to create transaction:', err);
    if (err.status) {
      return res.status(err.status).json({ error: err.message });
    }
    return res.status(500).json({ error: err.message || 'Failed to create transaction.' });
  } finally {
    if (session) {
      try {
        await session.endSession();
      } catch (e) {}
    }
  }
});

module.exports = router;
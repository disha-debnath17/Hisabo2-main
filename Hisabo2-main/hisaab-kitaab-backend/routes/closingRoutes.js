const express = require('express');
const router = express.Router();
const DailyClosing = require('../models/DailyClosing');
const Transaction = require('../models/Transaction');

router.get('/today-cash', async (req, res) => {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const cashReceived = await Transaction.aggregate([
      {
        $match: {
          ownerId: req.accountId,
          date: { $gte: startOfDay, $lte: endOfDay },
          type: 'RECEIVE',
          paymentMode: 'CASH'
        }
      },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    res.json({ success: true, recordedCash: cashReceived[0]?.total || 0 });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/save', async (req, res) => {
  try {
    const { recordedCash, actualCash, breakdown } = req.body;
    const difference = actualCash - recordedCash;
    let status = difference === 0 ? 'BALANCED' : difference < 0 ? 'SHORTAGE' : 'SURPLUS';

    const closing = new DailyClosing({
      ownerId: req.accountId,
      recordedCash,
      actualCash,
      difference,
      status,
      breakdown
    });
    await closing.save();
    res.status(201).json({ success: true, closing });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
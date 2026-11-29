const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');


router.get('/monthly', async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    
    let Transaction;
    try {
      Transaction = mongoose.model('Transaction');
    } catch {
      Transaction = require('../models/Transaction');
    }

    
    let PromiseModel;
    try {
      PromiseModel = mongoose.model('Promise');
    } catch {
      try {
        PromiseModel = require('../models/Promise');
      } catch (e) {
        PromiseModel = null;
      }
    }

    
    const txStats = await Transaction.aggregate([
      {
        $match: {
          $or: [
            { createdAt: { $gte: startOfMonth, $lte: endOfMonth } },
            { date: { $gte: startOfMonth, $lte: endOfMonth } }
          ]
        }
      },
      {
        $group: {
          _id: null,
          totalSales: {
            $sum: {
              $cond: [
                { $in: [{ $toUpper: '$type' }, ['GIVE', 'GAVE', 'UDHAAR', 'CREDIT']] },
                '$amount',
                0
              ]
            }
          },
          totalReceived: {
            $sum: {
              $cond: [
                { $in: [{ $toUpper: '$type' }, ['GOT', 'RECEIVE', 'PAYMENT', 'CASH', 'UPI']] },
                '$amount',
                0
              ]
            }
          },
          count: { $sum: 1 }
        }
      }
    ]);

    let totalSales = txStats[0]?.totalSales || 0;
    let totalReceived = txStats[0]?.totalReceived || 0;
    let totalTransactions = txStats[0]?.count || 0;

  
    if (PromiseModel) {
      const promiseStats = await PromiseModel.aggregate([
        {
          $match: {
            status: { $ne: 'paid' },
            createdAt: { $gte: startOfMonth, $lte: endOfMonth }
          }
        },
        {
          $group: {
            _id: null,
            totalPromiseAmount: { $sum: '$amount' },
            count: { $sum: 1 }
          }
        }
      ]);

      const promiseAmount = promiseStats[0]?.totalPromiseAmount || 0;
      
      if (totalSales === 0 && promiseAmount > 0) {
        totalSales = promiseAmount;
      }
      totalTransactions += (promiseStats[0]?.count || 0);
    }

    res.json({
      success: true,
      data: {
        totalSales,
        totalReceived,
        totalTransactions
      }
    });
  } catch (error) {
    console.error('Monthly stats error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
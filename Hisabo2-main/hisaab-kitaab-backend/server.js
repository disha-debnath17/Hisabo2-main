const express = require('express');
const cors = require('cors');
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');

// রাউট ইমপোর্ট
const authRoutes = require('./routes/authRoutes');
const { requireAuth } = require('./middleware/requireAuth');
const aiRoutes = require('./routes/aiRoutes');
const customerRoutes = require('./routes/customerRoutes');
const transactionRoutes = require('./routes/transactionRoutes');
const promiseRoutes = require('./routes/promiseRoutes');
const taskRoutes = require('./routes/taskRoutes');
const syncRoutes = require('./routes/syncRoutes');
const closingRoutes = require('./routes/closingRoutes');
const inventoryRoutes = require('./routes/inventoryRoutes');
const salesRoutes = require('./routes/salesRoutes');
const statsRoutes = require('./routes/statsRoutes');

const app = express();

// ১. CORS কনফিগারেশন (পিসি ও মোবাইল লোকাল আইপি ফুল অ্যাক্সেস)
app.use(cors({
  origin: (origin, callback) => {
    // মোবাইল ব্রাউজার, লোকালহোস্ট ও নেটওয়ার্কের যেকোনো ডিভাইস এলাও
    callback(null, origin || true);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'Origin', 'X-Requested-With']
}));

// মোবাইলের প্রি-ফ্লাইট OPTIONS রিকোয়েস্ট হ্যান্ডলার
app.options('*', cors());

// ২. বডি পার্সার (ভয়েস অডিও ডেটার জন্য ৫০MB লিমিট)
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// ৩. ডেটাবেজ কানেকশন স্টেট গার্ড (সার্ভারলেস কোল্ড-স্টার্টে রিকানেক্ট চেষ্টা করে)
app.use('/api', async (req, res, next) => {
  // readyState 1 মানে MongoDB সফলভাবে কানেক্টেড
  if (mongoose.connection.readyState !== 1) {
    try {
      await connectDB.ensureConnection();
    } catch (error) {
      console.error(`[DB Alert] Reconnect failed for ${req.originalUrl}: ${error.message}`);
      return res.status(503).json({
        error: 'The database is temporarily unavailable. Check MONGO_URI / MongoDB connection.'
      });
    }
  }
  return next();
});

// ৪. পাবলিক রাউটস
app.use('/api/auth', authRoutes);

// ৫. প্রোটেক্টেড রাউটস (লগইন টোকেন ভেরিফিকেশন সহ)
app.use('/api', requireAuth);
app.use('/api/ai', aiRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/promises', promiseRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/sync', syncRoutes);
app.use('/api/closing', closingRoutes);

// হেলথ চেক রাউট
app.get('/', (req, res) => {
  res.send('Hisabo API is running...');
});

// ৬. সেন্ট্রাল এরর হ্যান্ডলার
app.use((err, req, res, next) => {
  console.error('[Server Error Detail]:', err);
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Payload too large. Audio size is too big.' });
  }
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
});

const PORT = process.env.PORT || 5000;

// ৭. MongoDB ইভেন্ট লিসেনার
mongoose.connection.on('disconnected', () => {
  console.error('⚠️ MongoDB disconnected! API requests will return 503 until reconnected.');
});

mongoose.connection.on('connected', () => {
  console.log('✅ MongoDB successfully connected & ready.');
});

// ৮. ক্র্যাশ প্রিভেনশন গার্ড (সার্ভার হুট করে বন্ধ হওয়া আটকাবে)
process.on('unhandledRejection', (reason, promise) => {
  console.error('⚠️ Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('💥 Uncaught Exception:', err);
});

// ৯. সার্ভার স্টার্ট
const startServer = async () => {
  try {
    await connectDB();
  } catch (err) {
    console.error('❌ MongoDB initial connection failed:', err.message);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Hisabo server listening on port ${PORT} (0.0.0.0)`);
  });
};

startServer().catch((error) => {
  console.error('❌ Backend startup failed:', error);
  process.exitCode = 1;
});
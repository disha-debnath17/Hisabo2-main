const mongoose = require('mongoose');
const fs = require('node:fs');
const path = require('node:path');

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

let mongoMemoryServer = null;
let activeUri = null;
const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

const connectDB = async () => {
  const customUri = process.env.MONGO_URI;
  const mongoUri = customUri || 'mongodb://127.0.0.1:27017/hisaab-kitaab';

  // Atlas-এর জন্য সেফ টাইমআউট অপশন (১০ সেকেন্ড)
  const mongooseOptions = {
    serverSelectionTimeoutMS: 10000, // ১০ সেকেন্ড সময় পাবে ক্লাউডে কানেক্ট হতে
    socketTimeoutMS: 45000,
    autoIndex: true
  };

  try {
    const conn = await mongoose.connect(mongoUri, mongooseOptions);
    activeUri = mongoUri;
    console.log(`✅ MongoDB connected successfully: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`❌ MongoDB initial connection failed: ${error.message}`);

    // যদি .env ফাইলে ক্লাউড MONGO_URI দেওয়া থাকে
    if (customUri) {
      if (isServerless) {
        // সার্ভারলেসে অসীম রিট্রাই ফাংশনকে ঝুলিয়ে দেয় — স্পষ্ট এরর দিয়ে থামো
        throw new Error(`MONGO_URI connection failed on serverless: ${error.message}. Check Atlas IP whitelist (0.0.0.0/0) and credentials.`);
      }
      console.warn('⚠️ Retrying MongoDB connection in 5 seconds... Check MongoDB Atlas IP whitelist (0.0.0.0/0).');
      await wait(5000);
      return connectDB();
    }

    if (isServerless) {
      throw new Error('MONGO_URI is required on serverless deployments (Vercel/Lambda). In-memory MongoDB cannot run there. Set MONGO_URI to your Atlas connection string.');
    }

    // লোকাল MongoDB না থাকলে প্রজেক্ট ফোল্ডারে স্থায়ী ডাটাবেজ চালু হবে
    // (টেম্প ফোল্ডার ব্যবহার করলে রিস্টার্টে সব অ্যাকাউন্ট ও সেশন মুছে যেত)
    const dbPath = process.env.MONGO_FALLBACK_DB_PATH || path.join(__dirname, '..', '.mongo-data');
    console.log(`Local MongoDB not detected. Starting persistent local MongoDB at: ${dbPath}`);
    try {
      fs.mkdirSync(dbPath, { recursive: true });
      const { MongoMemoryServer } = require('mongodb-memory-server');
      mongoMemoryServer = await MongoMemoryServer.create({
        instance: { dbPath, storageEngine: 'wiredTiger' }
      });
      const persistentUri = mongoMemoryServer.getUri();
      const conn = await mongoose.connect(persistentUri, mongooseOptions);
      activeUri = persistentUri;
      console.log(`✅ Persistent local MongoDB connected (accounts & sessions survive restarts): ${conn.connection.host}`);
      console.warn('⚠️ Set MONGO_URI in .env to use a real MongoDB/Atlas server for production.');
      return conn;
    } catch (memError) {
      console.warn('In-memory MongoDB unavailable. Retrying connection to:', mongoUri);
      let attempt = 0;
      while (mongoose.connection.readyState !== 1) {
        try {
          const conn = await mongoose.connect(mongoUri, mongooseOptions);
          activeUri = mongoUri;
          console.log(`✅ MongoDB connected: ${conn.connection.host}`);
          return conn;
        } catch (retryError) {
          const retryDelay = Math.min(30000, 1000 * (2 ** Math.min(attempt, 5)));
          console.error(`MongoDB retry failed: ${retryError.message}. Retrying in ${Math.ceil(retryDelay / 1000)}s...`);
          attempt += 1;
          await wait(retryDelay);
        }
      }
      return mongoose.connection;
    }
  }
};

// কোল্ড-স্টার্ট / ডিসকানেক্টের পরে অন-ডিমান্ড রিকানেক্ট (সার্ভারলেস গার্ডের জন্য)
const ensureConnection = async () => {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (mongoose.connection.readyState === 2) {
    await Promise.race([
      new Promise((resolve) => mongoose.connection.once('connected', resolve)),
      wait(8000)
    ]);
    if (mongoose.connection.readyState === 1) return mongoose.connection;
  }
  const uri = activeUri || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/hisaab-kitaab';
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000, socketTimeoutMS: 45000, autoIndex: true });
  activeUri = uri;
  return mongoose.connection;
};

module.exports = connectDB;
module.exports.ensureConnection = ensureConnection;
const express = require('express');
const Account = require('../models/Account');
const AuthSession = require('../models/AuthSession');
const PasswordResetToken = require('../models/PasswordResetToken');
const { requireAuth, getSessionToken, SESSION_COOKIE } = require('../middleware/requireAuth');
const { hashPassword, verifyPassword, createSessionToken, hashSessionToken } = require('../services/authCrypto');
const { migrateLegacyData } = require('../services/legacyDataMigration');
const { sendPasswordResetEmail } = require('../services/emailService');

const router = express.Router();
const SESSION_MAX_AGE = 365 * 24 * 60 * 60 * 1000;
const allowedLanguages = new Set(['en', 'bn', 'hi']);

// প্রোডাকশনে ফ্রন্টএন্ড ও API আলাদা সাইট হলে (যেমন দুটি vercel.app সাবডোমেইন)
// SameSite=None + Secure দরকার, নইলে কুকি পাঠানো হয় না। ডেভে lax থাকে।
const cookieSameSite = (process.env.SESSION_COOKIE_SAMESITE || '').trim()
  || (process.env.NODE_ENV === 'production' ? 'none' : 'lax');

const sessionCookieOptions = () => ({
  httpOnly: true,
  secure: cookieSameSite === 'none' ? true : process.env.NODE_ENV === 'production',
  sameSite: cookieSameSite,
  path: '/api',
  maxAge: SESSION_MAX_AGE
});

const serializeAccount = (account) => ({
  id: String(account._id),
  name: account.name,
  phone: account.phone,
  email: account.email,
  shopName: account.shopName || '',
  language: account.language,
  ownsLegacyData: Boolean(account.ownsLegacyData)
});

const normalizePhone = (value) => {
  const input = String(value || '').trim();
  const digits = input.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return '';
  return digits;
};

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

async function createSession(account, res) {
  await migrateLegacyData(account);
  const token = createSessionToken();
  await AuthSession.create({
    accountId: account._id,
    tokenHash: hashSessionToken(token),
    expiresAt: new Date(Date.now() + SESSION_MAX_AGE)
  });
  res.cookie(SESSION_COOKIE, token, sessionCookieOptions());
}

router.post('/register', async (req, res) => {
  const {
    name,
    phone,
    email,
    password,
    shopName = '',
    language = 'en'
  } = req.body || {};
  const normalizedName = String(name || '').trim();
  const normalizedPhone = normalizePhone(phone);
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const normalizedShopName = String(shopName || '').trim();

  if (!normalizedName) return res.status(400).json({ error: 'Name is required.' });
  if (!normalizedPhone) return res.status(400).json({ error: 'Enter a valid phone number.' });
  if (!isValidEmail(normalizedEmail)) return res.status(400).json({ error: 'Enter a valid email address.' });
  if (!normalizedShopName) return res.status(400).json({ error: 'Enter your shop name.' });
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    return res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
  }
  if (!allowedLanguages.has(language)) return res.status(400).json({ error: 'Choose a supported language.' });

  try {
    const ownsLegacyData = !(await Account.exists({ ownsLegacyData: true }));
    const accountData = {
      name: normalizedName,
      phone: normalizedPhone,
      email: normalizedEmail,
      shopName: normalizedShopName,
      language,
      passwordHash: await hashPassword(password),
      ownsLegacyData
    };

    let account;
    try {
      account = await Account.create(accountData);
    } catch (error) {
      if (error.code === 11000 && error.keyPattern?.ownsLegacyData && ownsLegacyData) {
        account = await Account.create({ ...accountData, ownsLegacyData: false });
      } else {
        throw error;
      }
    }

    await createSession(account, res);
    return res.status(201).json({ success: true, user: serializeAccount(account) });
  } catch (error) {
    if (error.code === 11000) {
      if (error.keyPattern?.phone) {
        return res.status(409).json({ error: 'That phone number is already registered.' });
      }
      if (error.keyPattern?.email) {
        return res.status(409).json({ error: 'That email is already registered.' });
      }
      return res.status(409).json({ error: 'That phone number or email is already registered.' });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: error.message });
    }
    console.error('Account registration failed:', error);
    return res.status(500).json({ error: error.message || 'Unable to create the account. Please try again.' });
  }
});

router.post('/login', async (req, res) => {
  const phone = normalizePhone(req.body?.phone);
  const password = req.body?.password;
  if (!phone || typeof password !== 'string' || !password) {
    return res.status(400).json({ error: 'Phone number and password are required.' });
  }

  try {
    const account = await Account.findOne({ phone }).select('+passwordHash');
    if (!account || !(await verifyPassword(password, account.passwordHash))) {
      return res.status(401).json({ error: 'Phone number or password is incorrect.' });
    }

    await createSession(account, res);
    return res.json({ success: true, user: serializeAccount(account) });
  } catch (error) {
    console.error('Account login failed:', error);
    return res.status(500).json({ error: 'Unable to sign in. Please try again.' });
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ success: true, user: serializeAccount(req.account) });
});

router.patch('/profile', requireAuth, async (req, res) => {
  const updates = {};
  if (typeof req.body?.name === 'string' && req.body.name.trim()) {
    updates.name = req.body.name.trim();
  }
  if (typeof req.body?.shopName === 'string') {
    updates.shopName = req.body.shopName.trim();
  }
  if (req.body?.language !== undefined) {
    if (!allowedLanguages.has(req.body.language)) {
      return res.status(400).json({ error: 'Choose a supported language.' });
    }
    updates.language = req.body.language;
  }

  try {
    const account = await Account.findByIdAndUpdate(
      req.accountId,
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!account) return res.status(404).json({ error: 'Account not found.' });
    return res.json({ success: true, user: serializeAccount(account) });
  } catch (error) {
    console.error('Account profile update failed:', error);
    return res.status(500).json({ error: 'Unable to update account details.' });
  }
});

router.post('/logout', async (req, res) => {
  const token = getSessionToken(req);
  try {
    if (token) await AuthSession.deleteOne({ tokenHash: hashSessionToken(token) });
    res.clearCookie(SESSION_COOKIE, { ...sessionCookieOptions(), maxAge: undefined });
    return res.json({ success: true });
  } catch (error) {
    console.error('Account logout failed:', error);
    return res.status(500).json({ error: 'Unable to sign out.' });
  }
});

// ─── Forgot Password: request a reset link ───────────────────────────────────
router.post('/forgot-password', async (req, res) => {
  const rawEmail = String(req.body?.email || '').trim().toLowerCase();
  if (!isValidEmail(rawEmail)) {
    return res.status(400).json({ error: 'Enter a valid email address.' });
  }

  try {
    const account = await Account.findOne({ email: rawEmail });

    // Always respond 200 to avoid leaking whether the email exists
    if (!account) {
      return res.json({ success: true });
    }

    const rawToken = await PasswordResetToken.createToken(account._id);

    // Build the reset URL. CLIENT_ORIGIN can be set for production; fall back to localhost.
    const clientOrigin = (process.env.CLIENT_ORIGIN || 'http://localhost:3000').split(',')[0].trim();
    const resetUrl = `${clientOrigin}?resetToken=${rawToken}`;

    await sendPasswordResetEmail(account.email, account.name, resetUrl);

    return res.json({ success: true });
  } catch (error) {
    console.error('Forgot-password failed:', error);
    return res.status(500).json({ error: 'Unable to send reset email. Please try again.' });
  }
});

// ─── Reset Password: exchange token for a new password ───────────────────────
router.post('/reset-password', async (req, res) => {
  const rawToken = String(req.body?.token || '').trim();
  const { password } = req.body || {};

  if (!rawToken) {
    return res.status(400).json({ error: 'Reset token is required.' });
  }
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    return res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
  }

  try {
    const accountId = await PasswordResetToken.verifyAndConsume(rawToken);
    if (!accountId) {
      return res.status(400).json({ error: 'This reset link has expired or already been used. Please request a new one.' });
    }

    const passwordHash = await hashPassword(password);
    await Account.findByIdAndUpdate(accountId, { $set: { passwordHash } });

    // Invalidate all existing sessions for security
    await AuthSession.deleteMany({ accountId });

    return res.json({ success: true, message: 'Password updated. Please sign in with your new password.' });
  } catch (error) {
    console.error('Reset-password failed:', error);
    return res.status(500).json({ error: 'Unable to reset password. Please try again.' });
  }
});

module.exports = router;

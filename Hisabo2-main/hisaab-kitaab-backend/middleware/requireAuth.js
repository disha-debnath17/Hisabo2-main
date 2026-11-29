const AuthSession = require('../models/AuthSession');
const { hashSessionToken } = require('../services/authCrypto');

const SESSION_COOKIE = 'hk_session';

function getSessionToken(req) {
  const cookies = String(req.headers.cookie || '').split(';');
  const sessionCookie = cookies.find((cookie) => cookie.trim().startsWith(`${SESSION_COOKIE}=`));
  return sessionCookie ? sessionCookie.trim().slice(SESSION_COOKIE.length + 1) : '';
}

async function requireAuth(req, res, next) {
  const token = getSessionToken(req);
  if (!token) return res.status(401).json({ error: 'Authentication required.' });

  try {
    const session = await AuthSession.findOne({
      tokenHash: hashSessionToken(token),
      expiresAt: { $gt: new Date() }
    }).populate('accountId');

    if (!session || !session.accountId) {
      return res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
    }

    req.account = session.accountId;
    req.accountId = session.accountId._id;
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = { requireAuth, getSessionToken, SESSION_COOKIE };

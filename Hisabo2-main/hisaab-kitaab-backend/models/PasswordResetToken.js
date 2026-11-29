const mongoose = require('mongoose');
const { createHash, randomBytes } = require('node:crypto');

const passwordResetTokenSchema = new mongoose.Schema({
  accountId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', required: true, index: true },
  tokenHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
  createdAt: { type: Date, default: Date.now }
});

passwordResetTokenSchema.statics.createToken = async function (accountId) {
  const raw = randomBytes(32).toString('hex');
  const tokenHash = createHash('sha256').update(raw).digest('hex');
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
  await this.deleteMany({ accountId }); // one active token per account
  await this.create({ accountId, tokenHash, expiresAt });
  return raw;
};

passwordResetTokenSchema.statics.verifyAndConsume = async function (rawToken) {
  const tokenHash = createHash('sha256').update(rawToken).digest('hex');
  const record = await this.findOne({ tokenHash, expiresAt: { $gt: new Date() } });
  if (!record) return null;
  await this.deleteOne({ _id: record._id });
  return record.accountId;
};

module.exports = mongoose.model('PasswordResetToken', passwordResetTokenSchema);

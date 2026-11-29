const Account = require('../models/Account');
const Customer = require('../models/Customer');
const Transaction = require('../models/Transaction');
const PromiseModel = require('../models/Promise');
const Task = require('../models/Task');
const DailyClosing = require('../models/DailyClosing');

async function migrateLegacyData(account) {
  if (!account.ownsLegacyData || account.legacyDataMigrated) return;

  const legacyRecordFilter = { ownerId: null };
  const ownership = { $set: { ownerId: account._id } };

  await Promise.all([
    Customer.updateMany(legacyRecordFilter, ownership),
    Transaction.updateMany(legacyRecordFilter, ownership),
    PromiseModel.updateMany(legacyRecordFilter, ownership),
    Task.updateMany(legacyRecordFilter, ownership),
    DailyClosing.updateMany(legacyRecordFilter, ownership)
  ]);

  await Account.updateOne(
    { _id: account._id, ownsLegacyData: true, legacyDataMigrated: false },
    { $set: { legacyDataMigrated: true } }
  );
  account.legacyDataMigrated = true;
}

module.exports = { migrateLegacyData };

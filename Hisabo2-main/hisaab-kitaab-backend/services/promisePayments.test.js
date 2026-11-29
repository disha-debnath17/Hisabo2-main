const assert = require('node:assert/strict');
const test = require('node:test');
const { allocatePaymentToPromises } = require('./promisePayments');

test('applies received money to oldest unpaid promises and completes covered ones', () => {
  const promises = [
    { amount: 100, status: 'OVERDUE' },
    { amount: 80, status: 'PENDING' },
    { amount: 40, status: 'PAID' }
  ];

  const result = allocatePaymentToPromises(promises, 130);

  assert.deepEqual(result.updates.map(({ amount, status }) => ({ amount, status })), [
    { amount: 0, status: 'PAID' },
    { amount: 50, status: 'PENDING' }
  ]);
  assert.equal(result.remainingAmount, 0);
  assert.equal(promises[0].amount, 100);
});

test('leaves promises unchanged when the payment is invalid', () => {
  const promise = { amount: 100, status: 'PENDING' };

  assert.deepEqual(allocatePaymentToPromises([promise], 0), {
    updates: [],
    remainingAmount: 0
  });
  assert.equal(promise.amount, 100);
});

test('uses paise precision when settling decimal amounts', () => {
  const result = allocatePaymentToPromises(
    [{ amount: 0.1 + 0.2, status: 'PENDING' }],
    0.3
  );

  assert.equal(result.updates[0].amount, 0);
  assert.equal(result.updates[0].status, 'PAID');
});

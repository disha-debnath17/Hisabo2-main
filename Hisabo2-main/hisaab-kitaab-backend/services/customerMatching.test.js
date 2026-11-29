const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeName, findCustomerMatches } = require('./customerMatching');

test('normalizes whitespace, punctuation and case', () => {
  assert.equal(normalizeName('  Ramesh,  Sharma  '), 'ramesh sharma');
});

test('finds exact name and mobile matches', () => {
  const customers = [
    { _id: '1', name: 'Ramesh Sharma', phone: '9876543210' },
    { _id: '2', name: 'Suresh Sharma', phone: '9999999999' }
  ];
  const matches = findCustomerMatches(customers, 'ramesh  sharma', '9876543210');
  assert.equal(matches.length, 1);
  assert.equal(matches[0].matchType, 'EXACT');
  assert.equal(matches[0].maskedPhone, '******3210');
});

test('finds conservative spelling variations only', () => {
  const customers = [{ _id: '1', name: 'Ramesh Sharma', phone: '' }];
  assert.equal(findCustomerMatches(customers, 'Ramesh Sharm', '').length, 1);
  assert.equal(findCustomerMatches(customers, 'Suresh Sharma', '').length, 0);
});

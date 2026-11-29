import test from 'node:test';
import assert from 'node:assert/strict';
import { resolvePromiseCustomerId } from './promiseCustomer.js';

const customerId = '507f1f77bcf86cd799439011';

test('resolves a promise linked by string or populated customer id', () => {
  assert.equal(resolvePromiseCustomerId({ customerId }, []), customerId);
  assert.equal(resolvePromiseCustomerId({ customerId: { _id: customerId } }, []), customerId);
});

test('resolves a legacy promise by customer name or phone', () => {
  const customers = [
    { _id: customerId, name: 'Roma Das', phone: '9876543210' }
  ];

  assert.equal(resolvePromiseCustomerId({ customerName: 'roma das' }, customers), customerId);
  assert.equal(resolvePromiseCustomerId({ phone: '+91 98765 43210' }, customers), customerId);
});

test('returns no ID when the promise has no matching customer', () => {
  assert.equal(resolvePromiseCustomerId({ customerName: 'Unknown' }, []), '');
});

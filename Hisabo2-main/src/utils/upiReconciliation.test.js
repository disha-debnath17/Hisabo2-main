import test from 'node:test';
import assert from 'node:assert/strict';
import { parseUpiNotification, matchPayment, buildUpiIntent, customerRef } from './upiReconciliation.js';

test('parses a typical bank UPI credit SMS', () => {
  const parsed = parseUpiNotification('Rs.500.00 received from ramesh@ybl via UPI. Ref: 123456789012');
  assert.equal(parsed.amount, 500);
  assert.equal(parsed.vpa, 'ramesh@ybl');
  assert.equal(parsed.ref, '123456789012');
  assert.equal(parsed.payerName, 'ramesh');
});

test('parses credited format with thousands separator and named payer', () => {
  const parsed = parseUpiNotification('INR 1,250.50 credited to your account by RAMESH KUMAR on 29-11-2026. UPI Ref no 987654321098');
  assert.equal(parsed.amount, 1250.5);
  assert.equal(parsed.payerName, 'RAMESH KUMAR');
  assert.equal(parsed.ref, '987654321098');
});

test('normalises Bengali digits and reads the HISABO customer reference', () => {
  const parsed = parseUpiNotification('₹২০০ received from 9876543210@ybl. Note: HISABO-abc123 Ref 123456789012');
  assert.equal(parsed.amount, 200);
  assert.equal(parsed.hisaboRef, 'abc123');
});

test('returns null when no amount is present', () => {
  assert.equal(parseUpiNotification('UPI mandate registered successfully'), null);
  assert.equal(parseUpiNotification(''), null);
});

test('matching prefers the embedded customer reference', () => {
  const customers = [{ _id: '674f00abc123', name: 'Ramesh', phone: '9876543210' }];
  const parsed = parseUpiNotification('Rs 300 received from someone@ybl HISABO-abc123 Ref 123456789012');
  const match = matchPayment(parsed, customers);
  assert.equal(match.confidence, 'exact');
  assert.equal(match.customer.name, 'Ramesh');
});

test('matching falls back to phone-in-VPA then name similarity', () => {
  const customers = [{ _id: 'x1', name: 'Sita Devi', phone: '9876543210' }];
  const byPhone = matchPayment(parseUpiNotification('Rs 300 received from 9876543210@ybl Ref 123456789012'), customers);
  assert.equal(byPhone.confidence, 'high');

  const byName = matchPayment(parseUpiNotification('Rs 300 received from Sita Devi via UPI Ref 123456789012'), customers);
  assert.equal(byName.confidence, 'medium');
  assert.equal(byName.customer.name, 'Sita Devi');

  assert.equal(matchPayment(parseUpiNotification('Rs 300 received from unknown@ybl Ref 123456789012'), customers), null);
});

test('collect intent carries VPA, exact amount and customer reference', () => {
  const intent = buildUpiIntent({ vpa: 'shop@ybl', payeeName: 'Test Store', amount: 4860, customerId: '674f00abc123' });
  assert.equal(intent.ref, customerRef('674f00abc123'));
  assert.ok(intent.uri.startsWith('upi://pay?'));
  assert.ok(intent.uri.includes('pa=shop%40ybl'));
  assert.ok(intent.uri.includes('am=4860'));
  assert.ok(intent.uri.includes('tn=HISABO-abc123'));
  assert.ok(intent.qrUrl.includes('api.qrserver.com'));
});
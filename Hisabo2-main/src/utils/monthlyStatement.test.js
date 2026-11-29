import test from 'node:test';
import assert from 'node:assert/strict';
import { monthKey, monthLabel, buildPayLink, buildStatement } from './monthlyStatement.js';

const NOW = new Date('2026-11-29T12:00:00Z');

test('month key and label are calendar-correct', () => {
  assert.equal(monthKey(NOW), '2026-11');
  assert.equal(monthLabel('2026-11', 'en'), 'November 2026');
});

test('pay link carries customer id and amount', () => {
  const link = buildPayLink('abc123', 4860, 'http://localhost:3000');
  assert.equal(link, 'http://localhost:3000/?demoPay=true&customerId=abc123&amount=4860');
});

test('statement itemises the month with a running balance and carries opening', () => {
  const transactions = [
    { type: 'GIVE', amount: 500, date: '2026-10-20T10:00:00Z', note: 'Old udhaar' },
    { type: 'GIVE', amount: 350, date: '2026-11-03T10:00:00Z', items: ['Rice 2 kg'] },
    { type: 'RECEIVE', amount: 200, date: '2026-11-10T10:00:00Z', note: 'Part payment' },
    { type: 'GIVE', amount: 100, date: '2026-12-01T10:00:00Z', note: 'Next month' }
  ];
  const statement = buildStatement({
    customer: { _id: 'c1', name: 'Ramesh', balance: 750 },
    transactions,
    month: '2026-11',
    lang: 'en',
    shopName: 'Test Store',
    origin: 'http://localhost:3000'
  });

  assert.equal(statement.opening, 500);
  assert.equal(statement.rows.length, 2);
  assert.equal(statement.rows[0].running, 850);
  assert.equal(statement.rows[1].running, 650);
  assert.equal(statement.received, 200);
  assert.equal(statement.given, 350);
  assert.equal(statement.closing, 750);
  assert.ok(statement.text.includes('Rice 2 kg'));
  assert.ok(statement.text.includes('Opening balance: ₹500'));
  assert.ok(statement.text.includes('demoPay=true&customerId=c1&amount=750'));
  assert.ok(!statement.text.includes('Next month'));
});

test('empty month still reports opening and closing with a pay link', () => {
  const statement = buildStatement({
    customer: { _id: 'c2', name: 'Sita', balance: 300 },
    transactions: [{ type: 'GIVE', amount: 300, date: '2026-09-05T10:00:00Z' }],
    month: '2026-11',
    lang: 'en',
    origin: 'http://localhost:3000'
  });
  assert.equal(statement.rows.length, 0);
  assert.equal(statement.opening, 300);
  assert.ok(statement.text.includes('No entries this month.'));
  assert.ok(statement.text.includes('Current balance: ₹300'));
});
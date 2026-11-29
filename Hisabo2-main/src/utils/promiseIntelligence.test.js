import test from 'node:test';
import assert from 'node:assert/strict';
import {
  dayKey, classifyPromise, brokenStreak, computeReliability,
  instalmentPlan, buildFollowUpMessage
} from './promiseIntelligence.js';

const NOW = new Date('2026-11-29T12:00:00Z').getTime();
const DAY = 86400000;
const at = (days) => new Date(NOW + days * DAY).toISOString();

test('classification: paid kept, past pending broken, today dueToday, future open', () => {
  assert.equal(classifyPromise({ status: 'PAID', dueDate: at(-5) }, NOW), 'kept');
  assert.equal(classifyPromise({ status: 'PENDING', dueDate: at(-1) }, NOW), 'broken');
  assert.equal(classifyPromise({ status: 'OVERDUE', dueDate: at(-10) }, NOW), 'broken');
  assert.equal(classifyPromise({ status: 'PENDING', dueDate: at(0) }, NOW), 'dueToday');
  assert.equal(classifyPromise({ status: 'PENDING', dueDate: at(3) }, NOW), 'open');
  assert.equal(classifyPromise({ status: 'CANCELLED', dueDate: at(-3) }, NOW), 'cancelled');
});

test('streak counts consecutive broken promises backwards and stops at a kept one', () => {
  const promises = [
    { status: 'PENDING', dueDate: at(-20) },
    { status: 'PAID', dueDate: at(-10) },
    { status: 'PENDING', dueDate: at(-6) },
    { status: 'PENDING', dueDate: at(-2) }
  ];
  assert.equal(brokenStreak(promises, NOW), 2);
});

test('reliability badges: green clean, amber one broken, red streak of two', () => {
  const clean = computeReliability([{ customerId: 'a', customerName: 'A', status: 'PAID', dueDate: at(-4), amount: 100 }], NOW);
  assert.equal(clean[0].badge, 'green');
  assert.equal(clean[0].keptRate, 100);

  const one = computeReliability([{ customerId: 'b', customerName: 'B', status: 'PENDING', dueDate: at(-4), amount: 100 }], NOW);
  assert.equal(one[0].badge, 'amber');

  const two = computeReliability([
    { customerId: 'c', customerName: 'C', status: 'PENDING', dueDate: at(-8), amount: 100 },
    { customerId: 'c', customerName: 'C', status: 'PENDING', dueDate: at(-2), amount: 200 }
  ], NOW);
  assert.equal(two[0].badge, 'red');
  assert.equal(two[0].streak, 2);
  assert.equal(two[0].overdueAmount, 300);
});

test('instalment plan splits large amounts and keeps small ones whole', () => {
  const plan = instalmentPlan(9000, NOW);
  assert.equal(plan.now, 4500);
  assert.equal(plan.rest, 4500);
  assert.equal(dayKey(plan.restDate), dayKey(NOW + 7 * DAY));

  const odd = instalmentPlan(2350, NOW);
  assert.equal(odd.now + odd.rest, 2350);
  assert.equal(odd.now % 100, 0);

  const small = instalmentPlan(150, NOW);
  assert.equal(small.now, 150);
  assert.equal(small.rest, 0);
});

test('follow-up message carries exact amount, due date, instalment offer and pay link', () => {
  const message = buildFollowUpMessage({
    customerName: 'Ramesh',
    amount: 9000,
    dueDate: at(-3),
    shopName: 'Test Store',
    lang: 'en',
    customerId: 'c9',
    origin: 'http://localhost:3000',
    now: NOW
  });
  assert.ok(message.includes('Namaste Ramesh ji'));
  assert.ok(message.includes('₹9000'));
  assert.ok(message.includes('₹4500 now and ₹4500 by'));
  assert.ok(message.includes('demoPay=true&customerId=c9&amount=9000'));
});
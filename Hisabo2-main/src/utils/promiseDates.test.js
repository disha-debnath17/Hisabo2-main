import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyPromiseDueDate, findPendingPromiseDueToday, parsePromiseDueDate } from './promiseDates.js';

const referenceDate = new Date(2026, 10, 24, 12);

test('classifies ISO and day-first dates by local calendar day', () => {
  assert.equal(classifyPromiseDueDate('2026-11-23', referenceDate), 'overdue');
  assert.equal(classifyPromiseDueDate('24/11/2026', referenceDate), 'today');
  assert.equal(classifyPromiseDueDate('25-11-2026', referenceDate), 'upcoming');
});

test('supports Today and Tomorrow labels and rejects invalid dates', () => {
  assert.equal(classifyPromiseDueDate('Today', referenceDate), 'today');
  assert.equal(classifyPromiseDueDate('Tomorrow', referenceDate), 'upcoming');
  assert.equal(parsePromiseDueDate('31/02/2026', referenceDate), null);
});

test('finds only a positive unsettled promise due today', () => {
  const dueToday = {
    customerName: 'Ramesh',
    amount: 350,
    dueDate: '2026-11-24',
    status: 'PENDING'
  };
  assert.equal(findPendingPromiseDueToday([
    { ...dueToday, dueDate: '2026-11-25' },
    { ...dueToday, status: 'PAID' },
    { ...dueToday, status: 'CANCELLED' },
    { ...dueToday, amount: 0 },
    dueToday
  ], referenceDate), dueToday);
});

test('returns null when no promise is due today', () => {
  assert.equal(findPendingPromiseDueToday([], referenceDate), null);
  assert.equal(findPendingPromiseDueToday([
    { customerName: 'Ramesh', amount: 350, dueDate: '2026-11-25', status: 'PENDING' }
  ], referenceDate), null);
});

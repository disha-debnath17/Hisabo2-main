import test from 'node:test';
import assert from 'node:assert/strict';
import { extractDueDate } from './voiceDueDate.js';

const NOW = new Date('2026-11-29T12:00:00Z'); // Sunday

test('weekday promise: Shukravar tak -> next Friday', () => {
  const due = extractDueDate('Shukravar tak udaan degi', NOW);
  assert.equal(due.getDay(), 5);
  assert.equal(due.getDate(), 4);
});

test('tomorrow / kal resolves to the next day', () => {
  assert.equal(extractDueDate('kal de dunga', NOW).getDate(), 30);
  assert.equal(extractDueDate('will pay tomorrow', NOW).getDate(), 30);
});

test('relative days: in 3 days / 3 din baad', () => {
  assert.equal(extractDueDate('in 3 days', NOW).getDate(), 2);
  assert.equal(extractDueDate('3 din baad', NOW).getDate(), 2);
});

test('day-of-month rolls to next month when already past', () => {
  assert.equal(extractDueDate('10 tarikh tak', NOW).getDate(), 10);
  assert.equal(extractDueDate('10 tarikh tak', NOW).getMonth(), 11);
  assert.equal(extractDueDate('১০ তারিখ', NOW).getDate(), 10);
});

test('future day-of-month stays in the current month', () => {
  const early = new Date('2026-11-05T12:00:00Z');
  const due = extractDueDate('10 tarikh', early);
  assert.equal(due.getMonth(), 10);
  assert.equal(due.getDate(), 10);
});

test('next month with and without a day', () => {
  const withDay = extractDueDate('next month 5 tarikh', NOW);
  assert.equal(withDay.getMonth(), 11);
  assert.equal(withDay.getDate(), 5);
  const bare = extractDueDate('next month', NOW);
  assert.equal(bare.getMonth(), 11);
  assert.equal(bare.getDate(), 1);
});

test('no due date spoken returns null', () => {
  assert.equal(extractDueDate('Ramesh 200 taka dilo', NOW), null);
  assert.equal(extractDueDate('', NOW), null);
});
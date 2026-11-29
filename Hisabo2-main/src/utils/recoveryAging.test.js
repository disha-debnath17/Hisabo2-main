import test from 'node:test';
import assert from 'node:assert/strict';
import { computeAging, computeTrend, bucketOf, DAY } from './recoveryAging.js';

const NOW = new Date('2026-11-29T12:00:00Z').getTime();
const ago = (days) => new Date(NOW - days * DAY).toISOString();

test('bucket boundaries: 30 fresh, 31 watch, 60 watch, 61 old', () => {
  assert.equal(bucketOf(0), 'fresh');
  assert.equal(bucketOf(30), 'fresh');
  assert.equal(bucketOf(31), 'watch');
  assert.equal(bucketOf(60), 'watch');
  assert.equal(bucketOf(61), 'old');
});

test('payments settle the oldest udhaar first (FIFO)', () => {
  const txs = [
    { type: 'GIVE', amount: 500, date: ago(70) },
    { type: 'GIVE', amount: 300, date: ago(10) },
    { type: 'RECEIVE', amount: 500, date: ago(5) }
  ];
  const aging = computeAging(txs, { balance: 300 }, NOW);
  assert.equal(aging.oldestDays, 10);
  assert.equal(aging.bucket, 'fresh');
  assert.equal(aging.buckets.fresh, 300);
  assert.equal(aging.buckets.old, 0);
});

test('partial payment leaves the old entry partially unpaid in the old bucket', () => {
  const txs = [
    { type: 'GIVE', amount: 1000, date: ago(90) },
    { type: 'RECEIVE', amount: 400, date: ago(2) }
  ];
  const aging = computeAging(txs, { balance: 600 }, NOW);
  assert.equal(aging.bucket, 'old');
  assert.equal(aging.buckets.old, 600);
  assert.equal(aging.oldestDays, 90);
});

test('unpaid entries split across buckets by their own age', () => {
  const txs = [
    { type: 'GIVE', amount: 200, date: ago(80) },
    { type: 'GIVE', amount: 300, date: ago(45) },
    { type: 'GIVE', amount: 100, date: ago(3) }
  ];
  const aging = computeAging(txs, { balance: 600 }, NOW);
  assert.equal(aging.buckets.old, 200);
  assert.equal(aging.buckets.watch, 300);
  assert.equal(aging.buckets.fresh, 100);
  assert.equal(aging.oldestDays, 80);
});

test('fully settled ledger reports no unpaid buckets', () => {
  const txs = [
    { type: 'GIVE', amount: 500, date: ago(40) },
    { type: 'RECEIVE', amount: 500, date: ago(1) }
  ];
  const aging = computeAging(txs, { balance: 0 }, NOW);
  assert.deepEqual(aging.buckets, { fresh: 0, watch: 0, old: 0 });
});

test('balance without ledger entries falls back to account age', () => {
  const aging = computeAging([], { balance: 700, createdAt: ago(75) }, NOW);
  assert.equal(aging.bucket, 'old');
  assert.equal(aging.buckets.old, 700);
  assert.equal(aging.oldestDays, 75);
});

test('recovery trend rates received against given per week', () => {
  const txs = [
    { type: 'GIVE', amount: 1000, date: ago(3) },
    { type: 'RECEIVE', amount: 500, date: ago(2) },
    { type: 'GIVE', amount: 400, date: ago(10) },
    { type: 'RECEIVE', amount: 400, date: ago(9) }
  ];
  const trend = computeTrend(txs, NOW);
  assert.equal(trend.weeks.length, 4);
  assert.equal(trend.weeks[3].rate, 50);
  assert.equal(trend.weeks[2].rate, 100);
  assert.equal(Math.round(trend.rate30), 64);
  assert.equal(trend.received30, 900);
  assert.equal(trend.given30, 1400);
});
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseQuantityItem, parsePromiseWeekday, matchInventoryItem,
  priceQuantity, buildQuantityReview
} from './voiceQuantity.js';

const NOW = new Date('2026-11-29T12:00:00Z'); // Sunday

test('parses the exact failing utterance: paanch kil pyaaj', () => {
  const parsed = parseQuantityItem('Seema ne paanch kil. Pyaaj liye. Shukravar. Tak udaan degi.');
  assert.deepEqual(parsed, { quantity: 5, unit: 'kg', item: 'pyaaj' });
});

test('parses digits and Bengali quantity speech', () => {
  assert.deepEqual(parseQuantityItem('Ramesh 5 kg onion for 200'), { quantity: 5, unit: 'kg', item: 'onion' });
  assert.deepEqual(parseQuantityItem('৫ কেজি পেঁয়াজ নিল'), { quantity: 5, unit: 'kg', item: 'পেঁয়াজ' });
  assert.deepEqual(parseQuantityItem('do litre tel liya'), { quantity: 2, unit: 'L', item: 'tel' });
});

test('parses English word numerals: the reported "one kilo onion" case', () => {
  assert.deepEqual(parseQuantityItem('Ram bought one kilo onion.'), { quantity: 1, unit: 'kg', item: 'onion' });
  assert.deepEqual(parseQuantityItem('Ram bought a kilo onion'), { quantity: 1, unit: 'kg', item: 'onion' });
  assert.deepEqual(parseQuantityItem('two litre milk liya'), { quantity: 2, unit: 'L', item: 'milk' });
});

test('parses Hindi purchase verb kharida without swallowing it into the item', () => {
  assert.deepEqual(parseQuantityItem('Singh ne Ek kilo pyaaj kharida naam.'), { quantity: 1, unit: 'kg', item: 'pyaaj' });
});

test('piyaz spelling aliases match onion stock and produce a sale link', () => {
  const entry = buildQuantityReview({
    text: 'Singh ne ek kilo piyaz kharida',
    inventory: [{ _id: 'i9', name: 'Onion', unit: 'kg', unitPrice: 40 }],
    now: NOW
  });
  assert.equal(entry.transactions[0].amount, '40');
  assert.equal(entry.saleItems.length, 1);
  assert.equal(entry.saleItems[0].inventoryItemId, 'i9');
});

test('digit+unit speech prices from stock instead of treating the digit as rupees', () => {
  const entry = buildQuantityReview({
    text: '2 litre doodh liya',
    backendName: 'doodh',
    inventory: [{ _id: 'm1', name: 'Milk', unit: 'L', unitPrice: 60 }],
    now: NOW
  });
  assert.equal(entry.transactions[0].amount, '120');
  assert.equal(entry.saleItems.length, 1);
  assert.equal(entry.customerName, 'Customer');
});

test('a real spoken customer name is kept for quantity speech', () => {
  const entry = buildQuantityReview({
    text: 'Seema ne 2 litre doodh liya',
    backendName: 'Seema',
    inventory: [{ _id: 'm1', name: 'Milk', unit: 'L', unitPrice: 60 }],
    now: NOW
  });
  assert.equal(entry.customerName, 'Seema');
  assert.equal(entry.transactions[0].amount, '120');
});

test('Hindi danda-terminated quantity speech parses', () => {
  assert.deepEqual(parseQuantityItem('कृष्ण ने एक किलो प्याज खरीदा।'), { quantity: 1, unit: 'kg', item: 'प्याज' });
});

test('returns null when no quantity is spoken', () => {
  assert.equal(parseQuantityItem('Ramesh 200 taka dilo'), null);
  assert.equal(parseQuantityItem(''), null);
});

test('weekday promise resolves to the upcoming Friday', () => {
  const due = parsePromiseWeekday('Shukravar tak udaan degi', NOW);
  assert.equal(due.getDay(), 5);
  assert.equal(due.getDate(), 4); // Dec 4 2026 is the next Friday
  assert.equal(parsePromiseWeekday('no weekday here', NOW), null);
});

test('stock matching uses aliases and prices the quantity', () => {
  const inventory = [{ _id: 'i1', name: 'Onion (Pyaaj)', unit: 'kg', unitPrice: 40 }];
  const matched = matchInventoryItem('pyaaj', inventory);
  assert.equal(matched._id, 'i1');
  const priced = priceQuantity({ quantity: 5, unit: 'kg', item: 'pyaaj' }, inventory);
  assert.equal(priced.amount, 200);
});

test('quantity review carries priced amount, note and Friday promise', () => {
  const inventory = [{ _id: 'i1', name: 'Pyaaj', unit: 'kg', unitPrice: 40 }];
  const entry = buildQuantityReview({
    text: 'Seema ne paanch kil. Pyaaj liye. Shukravar. Tak udaan degi.',
    customers: [{ _id: 'c1', name: 'Seema', balance: 100 }],
    backendName: 'Seema',
    backendBalance: 100,
    inventory,
    now: NOW
  });
  assert.equal(entry.customerName, 'Seema');
  assert.equal(entry.openingBalance, 100);
  assert.equal(entry.transactions[0].amount, '200');
  assert.equal(entry.transactions[0].type, 'GIVE');
  assert.ok(entry.transactions[0].note.includes('5 kg pyaaj'));
  assert.equal(entry.promises.length, 1);
  assert.equal(entry.promises[0].amount, 200);
  assert.equal(entry.promises[0].dueInDays, 5);
  assert.equal(new Date(entry.promises[0].dueDate).getDay(), 5);
  assert.equal(entry.saleItems.length, 1);
  assert.equal(entry.saleItems[0].inventoryItemId, 'i1');
  assert.equal(entry.saleItems[0].quantity, 5);
  assert.equal(entry.saleItems[0].unitPrice, 40);
});

test('units outside the Sale enum do not produce saleItems', () => {
  const entry = buildQuantityReview({
    text: 'two packet chips liye',
    inventory: [{ _id: 'i2', name: 'Chips', unit: 'packet', unitPrice: 10 }],
    now: NOW
  });
  assert.equal(entry.transactions[0].amount, '20');
  assert.equal(entry.saleItems.length, 0);
});

test('unpriced quantity still opens an editable review instead of a dead end', () => {
  const entry = buildQuantityReview({
    text: 'Seema ne paanch kil pyaaj liye',
    backendName: 'Seema',
    inventory: [],
    now: NOW
  });
  assert.equal(entry.transactions[0].amount, '');
  assert.equal(entry.promises.length, 0);
  assert.ok(entry.transactions[0].note.includes('pyaaj'));
});
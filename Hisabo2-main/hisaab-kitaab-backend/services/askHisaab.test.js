const test = require('node:test');
const assert = require('node:assert/strict');
const {
  classifyIntent,
  kolkataStartOfDay,
  addDays
} = require('./askHisaab');

test('classifies each business question independently', () => {
  assert.equal(classifyIntent('How much total sales did I make today?'), 'sales_today');
  assert.equal(classifyIntent('What were my total sales yesterday?'), 'sales_yesterday');
  assert.equal(classifyIntent('How much have I earned in sales this month?'), 'sales_month');
  assert.equal(classifyIntent('Which day had the highest sales this month?'), 'highest_sales_day');
  assert.equal(classifyIntent('Compare my sales today with yesterday'), 'sales_comparison');
  assert.equal(classifyIntent('Who owes me the most money?'), 'top_customers');
  assert.equal(classifyIntent('What is my total pending udhaar?'), 'outstanding');
  assert.equal(classifyIntent('How much money did I receive from customers today?'), 'payments_today');
  assert.equal(classifyIntent('Which payment promises are overdue?'), 'promises');
  assert.equal(classifyIntent('What tasks do I have pending?'), 'tasks');
  assert.equal(classifyIntent('What did I record in my latest daily closing?'), 'closing');
  assert.equal(classifyIntent('Summarise my shop today'), 'summary');
});

test('keeps unrelated and write requests out of database answers', () => {
  assert.equal(classifyIntent('What is the weather today?'), 'out_of_scope');
  assert.equal(classifyIntent('Write a Python program'), 'out_of_scope');
  assert.equal(classifyIntent('Add a payment of 500 rupees'), 'write_request');
  assert.equal(classifyIntent('Delete this customer balance'), 'write_request');
});

test('supports Bengali, Hindi and Hinglish intent words', () => {
  assert.equal(classifyIntent('আজ আমার মোট কত টাকার বিক্রি হয়েছে?'), 'sales_today');
  assert.equal(classifyIntent('आज मेरी कुल बिक्री कितनी हुई?'), 'sales_today');
  assert.equal(classifyIntent('किन ग्राहकों से मुझे पैसे लेने हैं?'), 'outstanding');
  assert.equal(classifyIntent('Kal kitna udhaar diya tha?'), 'outstanding');
});

test('uses Kolkata calendar boundaries and adds calendar days', () => {
  const today = kolkataStartOfDay(new Date('2026-11-25T20:00:00.000Z'));
  assert.equal(today.toISOString(), '2026-11-25T18:30:00.000Z');
  assert.equal(addDays(today, -1).toISOString(), '2026-11-24T18:30:00.000Z');
  assert.equal(addDays(today, 1).toISOString(), '2026-11-26T18:30:00.000Z');
});

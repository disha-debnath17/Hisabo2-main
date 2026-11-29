const test = require('node:test');
const assert = require('node:assert/strict');
const { containsExactName, findMentionedCustomerName, extractSpokenCustomerName } = require('./voiceCustomerNames');

test('does not match a shorter spoken name inside a different customer name', () => {
  const customers = [{ name: 'Ramesh' }];

  assert.equal(containsExactName('Ram paid 200 taka', 'Ramesh'), false);
  assert.equal(findMentionedCustomerName('Ram paid 200 taka', customers), '');
});

test('matches full names and exact first-name tokens without case sensitivity', () => {
  const customers = [
    { name: 'Ramesh Das' },
    { name: 'Ram Kumar' }
  ];

  assert.equal(findMentionedCustomerName('ram paid 200 taka', customers), 'Ram Kumar');
  assert.equal(findMentionedCustomerName('RAMESH DAS paid 200 taka', customers), 'Ramesh Das');
});

test('recognizes Bengali names using exact token boundaries', () => {
  assert.equal(containsExactName('রাম ২০০ টাকা দিল', 'রাম'), true);
  assert.equal(containsExactName('রামেশ ২০০ টাকা দিল', 'রাম'), false);
});

test('extracts a new customer name from an English transcript', () => {
  assert.equal(extractSpokenCustomerName('Ramesh to rupees 350 on Udhar'), 'Ramesh');
  assert.equal(extractSpokenCustomerName('Ramesh Das took 350 rupees on udhar'), 'Ramesh Das');
  assert.equal(extractSpokenCustomerName('paid Ramesh 200'), 'Ramesh');
  assert.equal(extractSpokenCustomerName('ramesh 200 taka dilo'), 'Ramesh');
});

test('extracts a new customer name from Bengali and Hindi transcripts', () => {
  assert.equal(extractSpokenCustomerName('রমেশ ২০০ টাকা দিল'), 'রমেশ');
  assert.equal(extractSpokenCustomerName('রমেশ দুশো টাকা দিল'), 'রমেশ');
  assert.equal(extractSpokenCustomerName('सुरेश ने ५०० रुपये दिए'), 'सुरेश');
});

test('returns empty when no name was spoken', () => {
  assert.equal(extractSpokenCustomerName('350 rupees udhar'), '');
  assert.equal(extractSpokenCustomerName('২০০ টাকা বাকি'), '');
  assert.equal(extractSpokenCustomerName(''), '');
});

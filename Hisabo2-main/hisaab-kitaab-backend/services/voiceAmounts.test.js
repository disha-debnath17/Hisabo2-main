const test = require('node:test');
const assert = require('node:assert/strict');
const { convertIndicNumerals, parseWordAmounts, extractAnyNumber } = require('./voiceAmounts');

test('converts Bengali and Devanagari numerals to ASCII digits', () => {
  assert.equal(convertIndicNumerals('২০০'), '200');
  assert.equal(convertIndicNumerals('१५०'), '150');
  assert.equal(convertIndicNumerals('রমেশ ২০০ টাকা'), 'রমেশ 200 টাকা');
});

test('extracts spoken amounts from digit transcripts', () => {
  assert.equal(extractAnyNumber('Ramesh 200 taka dilo'), 200);
  assert.equal(extractAnyNumber('রমেশ ২০০ টাকা দিল'), 200);
  assert.equal(extractAnyNumber('रमेश २०० रुपये दिए'), 200);
  assert.equal(extractAnyNumber('₹150 payment received'), 150);
});

test('extracts decimal amounts with dot or comma', () => {
  assert.equal(extractAnyNumber('50.5 taka'), 50.5);
  assert.equal(extractAnyNumber('50,5 taka'), 50.5);
});

test('falls back to word amounts when no digits are spoken', () => {
  assert.equal(extractAnyNumber('রমেশ দুশো টাকা দিল'), 200);
  assert.equal(extractAnyNumber('Ramesh five hundred taka'), 500);
  assert.equal(parseWordAmounts('পাঁচশো টাকা'), 500);
  assert.equal(parseWordAmounts('दो सौ रुपये'), 200);
});

test('returns null when no amount was spoken', () => {
  assert.equal(extractAnyNumber('hello there'), null);
  assert.equal(extractAnyNumber(''), null);
  assert.equal(parseWordAmounts('কিছু টাকা'), null);
});
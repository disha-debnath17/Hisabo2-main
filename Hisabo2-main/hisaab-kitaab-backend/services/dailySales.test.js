const test = require('node:test');
const assert = require('node:assert/strict');
const {
  calculateSaleItems,
  getKolkataBusinessDayRange,
  transactionToSale
} = require('./dailySales');

test('uses the Kolkata calendar day for the daily sales window', () => {
  const { start, end } = getKolkataBusinessDayRange(new Date('2026-11-25T02:00:00.000Z'));

  assert.equal(start.toISOString(), '2026-11-24T18:30:00.000Z');
  assert.equal(end.toISOString(), '2026-11-25T18:30:00.000Z');
});

test('calculates sale totals from quantity and unit price in paise', () => {
  const id = 'inventory-1';
  const result = calculateSaleItems(
    [{ inventoryItemId: id, quantity: 1.5, unitPrice: 40 }],
    new Map([[id, { _id: id, name: 'Rice', unit: 'kg' }]])
  );

  assert.equal(result.totalAmount, 60);
  assert.deepEqual(result.items[0], {
    inventoryItemId: id,
    name: 'Rice',
    quantity: 1.5,
    unit: 'kg',
    unitPrice: 40,
    amount: 60
  });
});

test('rejects invalid quantities and unit prices', () => {
  const id = 'inventory-1';
  const inventory = new Map([[id, { _id: id, name: 'Rice', unit: 'kg' }]]);

  assert.throws(
    () => calculateSaleItems([{ inventoryItemId: id, quantity: 0, unitPrice: 40 }], inventory),
    { status: 400 }
  );
  assert.throws(
    () => calculateSaleItems([{ inventoryItemId: id, quantity: 1, unitPrice: 40.001 }], inventory),
    { status: 400 }
  );
});

test('includes itemized khata credit entries in the daily sales report', () => {
  const sale = transactionToSale({
    _id: 'transaction-1',
    customerId: { _id: 'customer-1', name: 'Tiya' },
    amount: 77.98,
    date: '2026-11-25T05:00:00.000Z',
    itemDetails: [{ name: 'rice', quantity: 21, unit: 'kg', price: 77.98 }]
  });

  assert.equal(sale.customerName, 'Tiya');
  assert.equal(sale.paymentMode, 'CREDIT');
  assert.equal(sale.totalAmount, 77.98);
  assert.deepEqual(sale.items[0], {
    inventoryItemId: null,
    name: 'rice',
    quantity: 21,
    unit: 'kg',
    unitPrice: null,
    amount: 77.98
  });
  assert.equal(transactionToSale({ itemDetails: [] }), null);
});

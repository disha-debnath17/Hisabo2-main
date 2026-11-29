function getKolkataBusinessDayRange(currentTime = new Date()) {
  const dateParts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(currentTime);

  const year = dateParts.find((part) => part.type === 'year').value;
  const month = dateParts.find((part) => part.type === 'month').value;
  const day = dateParts.find((part) => part.type === 'day').value;
  const start = new Date(`${year}-${month}-${day}T00:00:00+05:30`);

  return {
    start,
    end: new Date(start.getTime() + 24 * 60 * 60 * 1000)
  };
}

function calculateSaleItems(items, inventoryById) {
  const normalizedItems = [];
  let totalCents = 0;

  for (const item of items) {
    const inventory = inventoryById.get(String(item.inventoryItemId));
    const quantity = Number(item.quantity);
    const unitPrice = Number(item.unitPrice);
    const quantityMilliunits = Math.round(quantity * 1000);
    const unitPriceCents = Math.round(unitPrice * 100);

    if (
      !inventory ||
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
      Math.abs(quantity * 1000 - quantityMilliunits) > 1e-6 ||
      !Number.isFinite(unitPrice) ||
      unitPrice <= 0 ||
      Math.abs(unitPrice * 100 - unitPriceCents) > 1e-6
    ) {
      const error = new Error('Each sale item needs a valid inventory item, quantity, and unit price.');
      error.status = 400;
      throw error;
    }

    const amountCents = Math.round(quantityMilliunits * unitPriceCents / 1000);
    if (!Number.isSafeInteger(amountCents) || amountCents <= 0) {
      const error = new Error('Sale item amount is outside the supported range.');
      error.status = 400;
      throw error;
    }

    totalCents += amountCents;
    normalizedItems.push({
      inventoryItemId: inventory._id,
      name: inventory.name,
      quantity: quantityMilliunits / 1000,
      unit: inventory.unit,
      unitPrice: unitPriceCents / 100,
      amount: amountCents / 100
    });
  }

  if (!Number.isSafeInteger(totalCents) || totalCents <= 0) {
    const error = new Error('Sale total is outside the supported range.');
    error.status = 400;
    throw error;
  }

  return { items: normalizedItems, totalAmount: totalCents / 100, totalCents };
}

function transactionToSale(transaction) {
  const details = Array.isArray(transaction.itemDetails) ? transaction.itemDetails : [];
  if (!details.length) return null;

  const items = details.map((item) => {
    const quantity = Number(item.quantity) || 0;
    const amount = Number(item.price) || 0;
    return {
      inventoryItemId: null,
      name: item.name,
      quantity,
      unit: item.unit,
      unitPrice: null,
      amount
    };
  });

  return {
    _id: `ledger_${transaction._id}`,
    customerId: transaction.customerId?._id || transaction.customerId || null,
    customerName: transaction.customerId?.name || '',
    paymentMode: 'CREDIT',
    items,
    totalAmount: Number(transaction.amount) || items.reduce((total, item) => total + item.amount, 0),
    date: transaction.date
  };
}

module.exports = { calculateSaleItems, getKolkataBusinessDayRange, transactionToSale };

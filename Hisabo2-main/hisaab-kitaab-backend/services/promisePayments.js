function allocatePaymentToPromises(promises, paymentAmount) {
  let remainingPaise = Math.round(Number(paymentAmount) * 100);
  const updates = [];

  if (!Number.isFinite(remainingPaise) || remainingPaise <= 0) {
    return { updates, remainingAmount: 0 };
  }

  for (const promise of promises) {
    if (remainingPaise <= 0) break;
    const status = String(promise.status || '').toUpperCase();
    if (['PAID', 'CANCELLED'].includes(status)) continue;

    const outstandingPaise = Math.round(Number(promise.amount) * 100);
    if (!Number.isFinite(outstandingPaise) || outstandingPaise <= 0) continue;

    const appliedPaise = Math.min(outstandingPaise, remainingPaise);
    const nextPaise = outstandingPaise - appliedPaise;
    updates.push({
      promise,
      amount: nextPaise / 100,
      status: nextPaise === 0 ? 'PAID' : status
    });
    remainingPaise -= appliedPaise;
  }

  return { updates, remainingAmount: remainingPaise / 100 };
}

module.exports = { allocatePaymentToPromises };

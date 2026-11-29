const DAY = 86400000;

const isGive = (type) => ['GIVE', 'GAVE', 'UDHAAR', 'CREDIT'].includes(String(type || '').toUpperCase());
const isReceive = (type) => ['RECEIVE', 'GOT', 'PAYMENT'].includes(String(type || '').toUpperCase());
const daysSince = (date, now = Date.now()) => Math.max(0, Math.floor((now - new Date(date).getTime()) / DAY));
const bucketOf = (days) => (days <= 30 ? 'fresh' : days <= 60 ? 'watch' : 'old');

// Payments settle the oldest unpaid udhaar first; what remains is the true aging.
function computeAging(transactions, customer, now = Date.now()) {
  const sorted = [...transactions]
    .filter((tx) => tx && (isGive(tx.type) || isReceive(tx.type)))
    .sort((a, b) => new Date(a.date || a.createdAt || 0) - new Date(b.date || b.createdAt || 0));

  const queue = [];
  for (const tx of sorted) {
    const amount = Number(tx.amount) || 0;
    if (amount <= 0) continue;
    if (isGive(tx.type)) {
      queue.push({ date: tx.date || tx.createdAt, remaining: amount });
    } else {
      let pay = amount;
      while (pay > 0.005 && queue.length) {
        const head = queue[0];
        const applied = Math.min(head.remaining, pay);
        head.remaining -= applied;
        pay -= applied;
        if (head.remaining <= 0.005) queue.shift();
      }
    }
  }

  const unpaid = queue.filter((entry) => entry.remaining > 0.005);
  const buckets = { fresh: 0, watch: 0, old: 0 };
  let oldestDate = null;
  let oldestDays = 0;

  if (unpaid.length) {
    for (const entry of unpaid) {
      const days = daysSince(entry.date, now);
      buckets[bucketOf(days)] += entry.remaining;
      if (!oldestDate || days > oldestDays) {
        oldestDate = entry.date;
        oldestDays = days;
      }
    }
  } else if (Number(customer.balance) > 0) {
    // No ledger entries to age (e.g. opening balance only): fall back to account age.
    const anchor = customer.createdAt || customer.updatedAt;
    if (anchor) {
      oldestDays = daysSince(anchor, now);
      oldestDate = anchor;
      buckets[bucketOf(oldestDays)] += Number(customer.balance) || 0;
    }
  }

  return { buckets, oldestDate, oldestDays, bucket: bucketOf(oldestDays) };
}

function computeTrend(allTransactions, now = Date.now()) {
  const weeks = [];
  for (let i = 3; i >= 0; i -= 1) {
    const end = now - i * 7 * DAY;
    const start = end - 7 * DAY;
    let received = 0;
    let given = 0;
    for (const tx of allTransactions) {
      const time = new Date(tx.date || tx.createdAt || 0).getTime();
      if (time < start || time >= end) continue;
      const amount = Number(tx.amount) || 0;
      if (isReceive(tx.type)) received += amount;
      else if (isGive(tx.type)) given += amount;
    }
    weeks.push({ received, given, rate: given > 0 ? (received / given) * 100 : (received > 0 ? 100 : 0) });
  }

  const monthStart = now - 30 * DAY;
  let received30 = 0;
  let given30 = 0;
  for (const tx of allTransactions) {
    const time = new Date(tx.date || tx.createdAt || 0).getTime();
    if (time < monthStart) continue;
    const amount = Number(tx.amount) || 0;
    if (isReceive(tx.type)) received30 += amount;
    else if (isGive(tx.type)) given30 += amount;
  }

  return {
    weeks,
    received30,
    given30,
    rate30: given30 > 0 ? (received30 / given30) * 100 : (received30 > 0 ? 100 : 0)
  };
}

export { DAY, isGive, isReceive, daysSince, bucketOf, computeAging, computeTrend };
import { buildPayLink } from './monthlyStatement.js';
import { formatReminderAmount } from './whatsappReminder.js';

const DAY = 86400000;
const FOLLOW_LOG_STORAGE = 'hisaab_promise_follow_log';
const READY_STORAGE = 'hisaab_promise_follow_ready';

export const dayKey = (date = new Date()) => {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const statusOf = (promise) => String(promise?.status || 'PENDING').toUpperCase();

export function classifyPromise(promise, now = Date.now()) {
  const status = statusOf(promise);
  if (status === 'PAID') return 'kept';
  if (status === 'CANCELLED') return 'cancelled';
  const due = new Date(promise?.dueDate || 0).getTime();
  if (!Number.isFinite(due)) return 'open';
  const today = dayKey(now);
  const dueDay = dayKey(due);
  if (dueDay < today) return 'broken';
  if (dueDay === today) return 'dueToday';
  return 'open';
}

export const customerKeyOf = (promise) =>
  String(promise?.customerId?._id || promise?.customerId || promise?.customerName || 'unknown');

export const customerNameOf = (promise) =>
  promise?.customerName || promise?.customerId?.name || 'Customer';

// Consecutive broken promises, counted backwards from the most recent decision.
export function brokenStreak(customerPromises, now = Date.now()) {
  const decided = customerPromises
    .map((promise) => ({ promise, kind: classifyPromise(promise, now) }))
    .filter(({ kind }) => kind === 'kept' || kind === 'broken')
    .sort((a, b) => new Date(a.promise.dueDate || 0) - new Date(b.promise.dueDate || 0));
  let streak = 0;
  for (let i = decided.length - 1; i >= 0; i -= 1) {
    if (decided[i].kind !== 'broken') break;
    streak += 1;
  }
  return streak;
}

export function computeReliability(promises = [], now = Date.now()) {
  const byCustomer = new Map();
  for (const promise of promises) {
    const kind = classifyPromise(promise, now);
    if (kind === 'cancelled') continue;
    const key = customerKeyOf(promise);
    const entry = byCustomer.get(key) || {
      key,
      name: customerNameOf(promise),
      customerId: promise?.customerId?._id || promise?.customerId || '',
      kept: 0, broken: 0, open: 0, dueToday: 0,
      overdueAmount: 0, nextDue: null, promises: []
    };
    entry.promises.push(promise);
    if (kind === 'kept') entry.kept += 1;
    if (kind === 'broken') {
      entry.broken += 1;
      entry.overdueAmount += Number(promise.amount) || 0;
    }
    if (kind === 'open') entry.open += 1;
    if (kind === 'dueToday') entry.dueToday += 1;
    if (kind === 'open' || kind === 'dueToday' || kind === 'broken') {
      const due = new Date(promise.dueDate || 0).getTime();
      if (Number.isFinite(due) && (!entry.nextDue || due < entry.nextDue)) entry.nextDue = due;
    }
    byCustomer.set(key, entry);
  }

  const rows = [...byCustomer.values()].map((entry) => {
    const streak = brokenStreak(entry.promises, now);
    const badge = streak >= 2 || entry.broken >= 3 ? 'red' : entry.broken >= 1 ? 'amber' : 'green';
    const decided = entry.kept + entry.broken;
    return { ...entry, streak, badge, keptRate: decided ? Math.round((entry.kept / decided) * 100) : null };
  });

  rows.sort((a, b) => (b.overdueAmount - a.overdueAmount) || (b.broken - a.broken));
  return rows;
}

// "₹X now, rest by <date>" — half rounded to ₹100, remainder a week later.
export function instalmentPlan(amount, now = Date.now()) {
  const total = Math.max(0, Number(amount) || 0);
  if (total <= 200) {
    return { now: total, rest: 0, restDate: null };
  }
  const half = Math.round(total / 2 / 100) * 100;
  const nowPart = Math.min(Math.max(half, 100), total - 100);
  return { now: nowPart, rest: total - nowPart, restDate: new Date(now + 7 * DAY) };
}

const COPY = {
  en: {
    greeting: (name) => `Namaste ${name} ji,`,
    line: (shop, amount, date) => `this is ${shop}. Your promise of ₹${amount} was due on ${date}.`,
    ask: 'If this month is tight, no problem — we can split it:',
    plan: (now, rest, date) => `₹${now} now and ₹${rest} by ${date}.`,
    single: (amount) => `Please clear ₹${amount} at your convenience this week.`,
    pay: 'Pay securely',
    thanks: (shop) => `Thank you, ${shop}`
  },
  bn: {
    greeting: (name) => `নমস্কার ${name} ji,`,
    line: (shop, amount, date) => `এটি ${shop}। আপনার ₹${amount} টাকা পরিশোধের প্রতিশ্রুতির তারিখ ছিল ${date}।`,
    ask: 'এ মাসে চাপ থাকলে সমস্যা নেই — আমরা ভাগ করে নিতে পারি:',
    plan: (now, rest, date) => `এখন ₹${now}, বাকি ₹${rest} ${date}-এর মধ্যে।`,
    single: (amount) => `অনুগ্রহ করে এই সপ্তাহে সুবিধামতো ₹${amount} পরিশোধ করুন।`,
    pay: 'নিরাপদে পরিশোধ করুন',
    thanks: (shop) => `ধন্যবাদ, ${shop}`
  },
  hi: {
    greeting: (name) => `नमस्ते ${name} ji,`,
    line: (shop, amount, date) => `यह ${shop} है। आपकी ₹${amount} भुगतान प्रतिज्ञा की तारीख ${date} थी।`,
    ask: 'इस माह तंगी हो तो कोई बात नहीं — हम किस्तों में कर सकते हैं:',
    plan: (now, rest, date) => `अभी ₹${now}, बाकी ₹${rest} ${date} तक।`,
    single: (amount) => `कृपया इस सप्ताह सुविधानुसार ₹${amount} चुकता करें।`,
    pay: 'सुरक्षित भुगतान करें',
    thanks: (shop) => `धन्यवाद, ${shop}`
  }
};

export function buildFollowUpMessage({
  customerName = 'Customer',
  amount = 0,
  dueDate,
  shopName = 'Hisaab Kitaab Store',
  lang = 'en',
  customerId = '',
  origin,
  now = Date.now()
}) {
  const t = COPY[lang] || COPY.en;
  const locale = lang === 'bn' ? 'bn-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
  const fmt = (value) => formatReminderAmount(value);
  const dueLabel = dueDate
    ? new Date(dueDate).toLocaleDateString(locale, { day: 'numeric', month: 'short' })
    : '—';
  const plan = instalmentPlan(amount, now);
  const lines = [
    t.greeting(customerName),
    t.line(shopName, fmt(amount), dueLabel)
  ];
  if (plan.rest > 0) {
    const restLabel = plan.restDate.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
    lines.push(t.ask, t.plan(fmt(plan.now), fmt(plan.rest), restLabel));
  } else {
    lines.push(t.single(fmt(amount)));
  }
  lines.push('', `${t.pay}: ${buildPayLink(customerId, amount, origin)}`, t.thanks(shopName));
  return lines.join('\n');
}

export const getFollowLog = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(FOLLOW_LOG_STORAGE) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const appendFollowLog = (entries) => {
  const log = [...getFollowLog(), ...entries].slice(-200);
  localStorage.setItem(FOLLOW_LOG_STORAGE, JSON.stringify(log));
  return log;
};

// Broken promises that have not been followed up today.
export function pendingFollowUps(promises = [], now = Date.now()) {
  const today = dayKey(now);
  const done = new Set(
    getFollowLog().filter((entry) => entry.day === today).map((entry) => entry.promiseId)
  );
  return promises.filter((promise) =>
    classifyPromise(promise, now) === 'broken' && !done.has(String(promise._id || promise.id))
  );
}

export const markFollowReady = (ids, now = Date.now()) => {
  localStorage.setItem(READY_STORAGE, JSON.stringify({ day: dayKey(now), ids }));
};

export const getFollowReady = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(READY_STORAGE) || 'null');
    return parsed && parsed.day === dayKey() ? parsed : null;
  } catch {
    return null;
  }
};
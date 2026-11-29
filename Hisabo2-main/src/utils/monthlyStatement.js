import { formatReminderAmount } from './whatsappReminder.js';

const MONTH_KEY_STORAGE = 'hisaab_stmt_last_month';
const AUTO_STORAGE = 'hisaab_stmt_auto';
const LOG_STORAGE = 'hisaab_stmt_log';

export const monthKey = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

export const monthLabel = (key, lang = 'en') => {
  const [year, month] = String(key).split('-').map(Number);
  const locale = lang === 'bn' ? 'bn-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
  return new Date(year, month - 1, 1).toLocaleDateString(locale, { month: 'long', year: 'numeric' });
};

export const isAutoEnabled = () => localStorage.getItem(AUTO_STORAGE) === '1';
export const setAutoEnabled = (on) => localStorage.setItem(AUTO_STORAGE, on ? '1' : '0');
export const getLastSentMonth = () => localStorage.getItem(MONTH_KEY_STORAGE) || '';
export const markMonthSent = (key) => localStorage.setItem(MONTH_KEY_STORAGE, key);

export const getStatementLog = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(LOG_STORAGE) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const appendStatementLog = (entries) => {
  const log = [...getStatementLog(), ...entries].slice(-200);
  localStorage.setItem(LOG_STORAGE, JSON.stringify(log));
  return log;
};

export const buildPayLink = (customerId, amount, origin = window.location.origin) =>
  `${origin}/?demoPay=true&customerId=${customerId}&amount=${formatReminderAmount(amount)}`;

const isGive = (type) => ['GIVE', 'GAVE', 'UDHAAR', 'CREDIT'].includes(String(type || '').toUpperCase());

const COPY = {
  en: {
    title: 'Monthly statement',
    customer: 'Customer',
    opening: 'Opening balance',
    received: 'Received this month',
    given: 'Udhaar this month',
    closing: 'Current balance',
    pay: 'Pay securely',
    thanks: 'Thank you',
    udhaar: 'Udhaar',
    payment: 'Payment',
    noEntries: 'No entries this month.'
  },
  bn: {
    title: 'মাসিক হিসাব',
    customer: 'গ্রাহক',
    opening: 'শুরুর বাকি',
    received: 'এ মাসে জমা',
    given: 'এ মাসে উধার',
    closing: 'বর্তমান বাকি',
    pay: 'নিরাপদে পরিশোধ করুন',
    thanks: 'ধন্যবাদ',
    udhaar: 'উধার',
    payment: 'জমা',
    noEntries: 'এ মাসে কোনো লেনদেন নেই।'
  },
  hi: {
    title: 'मासिक विवरण',
    customer: 'ग्राहक',
    opening: 'शुरुआती बकाया',
    received: 'इस माह जमा',
    given: 'इस माह उधार',
    closing: 'वर्तमान बकाया',
    pay: 'सुरक्षित भुगतान करें',
    thanks: 'धन्यवाद',
    udhaar: 'उधार',
    payment: 'जमा',
    noEntries: 'इस माह कोई entry नहीं।'
  }
};

// Itemised month statement with a running balance, built only from real ledger entries.
export function buildStatement({ customer, transactions = [], month = monthKey(), lang = 'en', shopName = 'Hisaab Kitaab Store', origin }) {
  const t = COPY[lang] || COPY.en;
  const locale = lang === 'bn' ? 'bn-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
  const [year, monthIndex] = String(month).split('-').map(Number);
  const start = new Date(year, monthIndex - 1, 1).getTime();
  const end = new Date(year, monthIndex, 1).getTime();

  const sorted = [...transactions]
    .filter((tx) => tx && Number(tx.amount) > 0)
    .sort((a, b) => new Date(a.date || a.createdAt || 0) - new Date(b.date || b.createdAt || 0));

  let running = 0;
  let opening = 0;
  const rows = [];
  let received = 0;
  let given = 0;

  for (const tx of sorted) {
    const time = new Date(tx.date || tx.createdAt || 0).getTime();
    const amount = Number(tx.amount) || 0;
    const give = isGive(tx.type);
    if (time < start) {
      running += give ? amount : -amount;
      opening = running;
      continue;
    }
    if (time >= end) continue;
    running += give ? amount : -amount;
    if (give) given += amount;
    else received += amount;
    const label = Array.isArray(tx.items) && tx.items.length
      ? tx.items.join(', ')
      : (tx.note || (give ? t.udhaar : t.payment));
    rows.push({
      date: new Date(time).toLocaleDateString(locale, { day: '2-digit', month: 'short' }),
      label,
      give,
      amount,
      running
    });
  }

  const closing = Number(customer?.balance) || 0;
  const payLink = buildPayLink(customer?._id || customer?.id, closing, origin);
  const fmt = (value) => `₹${formatReminderAmount(value)}`;

  const lines = [
    `${t.title} — ${monthLabel(month, lang)}`,
    shopName,
    `${t.customer}: ${customer?.name || 'Customer'}`,
    '',
    `${t.opening}: ${fmt(opening)}`
  ];
  if (rows.length) {
    for (const row of rows) {
      lines.push(`${row.date} · ${row.label} · ${row.give ? t.udhaar : t.payment} ${fmt(row.amount)} · bal ${fmt(row.running)}`);
    }
  } else {
    lines.push(t.noEntries);
  }
  lines.push(
    '',
    `${t.received}: ${fmt(received)}`,
    `${t.given}: ${fmt(given)}`,
    `${t.closing}: ${fmt(closing)}`,
    '',
    `${t.pay}: ${payLink}`,
    `${t.thanks}, ${shopName}`
  );

  return { text: lines.join('\n'), rows, opening, received, given, closing, payLink, month, labels: t };
}

// One-click unattended send through the EXISTING server reminder pipeline
// (Twilio when configured, console mode otherwise). No backend changes.
export async function runAutoStatements({ customers = [], apiFetch, apiBase, shopName }) {
  const targets = customers.filter((c) => Number(c.balance) > 0);
  const results = [];
  for (const customer of targets) {
    const entry = {
      month: monthKey(),
      customerId: customer._id || customer.id,
      name: customer.name,
      channel: 'server',
      at: new Date().toISOString(),
      ok: false
    };
    try {
      const res = await apiFetch(`${apiBase}/ai/send-silent-reminder`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: entry.customerId,
          phone: customer.phone || '',
          name: customer.name,
          amount: Number(customer.balance) || 0,
          shopName
        })
      });
      const data = await res.json().catch(() => ({}));
      entry.ok = res.ok && data.success !== false;
      entry.mode = data.mode || '';
    } catch (error) {
      entry.error = error.message;
    }
    results.push(entry);
  }
  return results;
}
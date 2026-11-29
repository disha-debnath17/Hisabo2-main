import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  RefreshCw, FileText, Send, ChevronLeft, ChevronRight, CheckCircle,
  MessageCircle, Printer, AlertCircle, Clock
} from 'lucide-react';
import { api, apiFetch, API_BASE } from '../services/api';
import { openWhatsAppDirect } from '../utils/whatsappReminder';
import {
  monthKey, monthLabel, buildStatement, runAutoStatements,
  isAutoEnabled, setAutoEnabled, getLastSentMonth, markMonthSent,
  getStatementLog, appendStatementLog
} from '../utils/monthlyStatement';

const COPY = {
  en: {
    title: 'Monthly statements',
    subtitle: 'Itemised khata statements with a payment link, sent on the 1st.',
    due: 'Due this month',
    sent: 'Sent',
    notSent: 'Not sent',
    autoLabel: 'Auto-send on first open of the month',
    autoHint: 'Uses the existing server WhatsApp pipeline (Twilio when configured).',
    sendAll: 'Send all (auto)',
    sending: (done, total) => `Sending… ${done}/${total}`,
    queueStart: 'Send itemised on WhatsApp',
    queueTitle: 'WhatsApp queue',
    queueOpen: 'Open WhatsApp',
    queueNext: 'Mark sent & next',
    queueSkip: 'Skip',
    queueDone: 'Queue complete.',
    table: 'Customers with a balance',
    customer: 'Customer',
    entries: 'Entries',
    balance: 'Balance',
    status: 'Status',
    actions: 'Actions',
    preview: 'Statement',
    pdf: 'PDF',
    whatsapp: 'WhatsApp',
    empty: 'No customers with a balance right now.',
    loading: (done, total) => `Reading ledgers… ${done}/${total}`,
    howTitle: 'How this works',
    howBody: 'On the 1st (or your first open of a new month) statements are prepared for every customer with a balance. "Send all (auto)" pushes the balance + payment link through the existing server pipeline. The WhatsApp queue sends the full itemised statement — you tap Send once per customer inside WhatsApp. PDF opens a print-ready statement.',
    logTitle: 'Recent sends',
    logEmpty: 'Nothing sent yet this session.',
    serverNote: 'Server pipeline ran in console mode (Twilio not configured) — messages were logged, not delivered.'
  },
  bn: {
    title: 'মাসিক হিসাব পাঠানো',
    subtitle: 'প্রতি মাসের ১ তারিখে পেমেন্ট লিংক সহ খাতার হিসাব।',
    due: 'এ মাসে পাঠানো বাকি',
    sent: 'পাঠানো হয়েছে',
    notSent: 'পাঠানো হয়নি',
    autoLabel: 'মাসের প্রথম খোলায় স্বয়ংক্রিয় পাঠানো',
    autoHint: 'বিদ্যমান সার্ভার WhatsApp পাইপলাইন ব্যবহার করে (Twilio থাকলে)।',
    sendAll: 'সবাইকে পাঠান (অটো)',
    sending: (done, total) => `পাঠানো হচ্ছে… ${done}/${total}`,
    queueStart: 'WhatsApp-এ বিস্তারিত হিসাব পাঠান',
    queueTitle: 'WhatsApp সারি',
    queueOpen: 'WhatsApp খুলুন',
    queueNext: 'পাঠানো চিহ্নিত করে পরবর্তী',
    queueSkip: 'বাদ দিন',
    queueDone: 'সারি শেষ।',
    table: 'বাকিদার গ্রাহক',
    customer: 'গ্রাহক',
    entries: 'লেনদেন',
    balance: 'বাকি',
    status: 'অবস্থা',
    actions: 'কাজ',
    preview: 'হিসাব',
    pdf: 'PDF',
    whatsapp: 'WhatsApp',
    empty: 'এখন কোনো বাকিদার গ্রাহক নেই।',
    loading: (done, total) => `খাতা পড়া হচ্ছে… ${done}/${total}`,
    howTitle: 'কীভাবে কাজ করে',
    howBody: 'মাসের ১ তারিখে (বা নতুন মাসে প্রথম খোলায়) প্রত্যেক বাকিদার গ্রাহকের হিসাব তৈরি হয়। "সবাইকে পাঠান (অটো)" বিদ্যমান সার্ভার পাইপলাইনে বাকি ও পেমেন্ট লিংক পাঠায়। WhatsApp সারিতে পুরো বিস্তারিত হিসাব যায় — প্রতি গ্রাহকে WhatsApp-এ একবার Send চাপুন। PDF প্রিন্ট-যোগ্য হিসাব খোলে।',
    logTitle: 'সাম্প্রতিক পাঠানো',
    logEmpty: 'এখনো কিছু পাঠানো হয়নি।',
    serverNote: 'Twilio কনফিগার নেই — সার্ভার কনসোল মোডে চালু ছিল, বার্তা ডেলিভার হয়নি।'
  },
  hi: {
    title: 'मासिक विवरण भेजें',
    subtitle: 'हर माह की 1 तारीख को भुगतान लिंक सहित खाता विवरण।',
    due: 'इस माह भेजना बाकी',
    sent: 'भेजा गया',
    notSent: 'नहीं भेजा',
    autoLabel: 'माह के पहले खुलने पर स्वतः भेजें',
    autoHint: 'मौजूदा सर्वर WhatsApp पाइपलाइन उपयोग करता है (Twilio हो तो)।',
    sendAll: 'सबको भेजें (ऑटो)',
    sending: (done, total) => `भेजा जा रहा… ${done}/${total}`,
    queueStart: 'WhatsApp पर विस्तृत विवरण भेजें',
    queueTitle: 'WhatsApp कतार',
    queueOpen: 'WhatsApp खोलें',
    queueNext: 'भेजा चिह्नित करें, अगला',
    queueSkip: 'छोड़ें',
    queueDone: 'कतार पूर्ण।',
    table: 'बकाया ग्राहक',
    customer: 'ग्राहक',
    entries: 'entries',
    balance: 'बकाया',
    status: 'स्थिति',
    actions: 'कार्रवाई',
    preview: 'विवरण',
    pdf: 'PDF',
    whatsapp: 'WhatsApp',
    empty: 'अभी कोई बकाया ग्राहक नहीं।',
    loading: (done, total) => `खाते पढ़े जा रहे… ${done}/${total}`,
    howTitle: 'यह कैसे काम करता है',
    howBody: '1 तारीख को (या नए माह में पहले खुलने पर) हर बकाया ग्राहक का विवरण तैयार होता है। "सबको भेजें (ऑटो)" मौजूदा सर्वर पाइपलाइन से बकाया + भुगतान लिंक भेजता है। WhatsApp कतार पूरा विस्तृत विवरण भेजती है — हर ग्राहक पर WhatsApp में एक बार Send दबाएं। PDF प्रिंट-योग्य विवरण खोलता है।',
    logTitle: 'हाल की भेजी गई',
    logEmpty: 'अभी कुछ नहीं भेजा।',
    serverNote: 'Twilio कॉन्फ़िगर नहीं — सर्वर console मोड में चला, संदेश डिलीवर नहीं हुए।'
  }
};

function openStatementPdf(statement, customer, shopName) {
  const win = window.open('', '_blank', 'noopener,noreferrer,width=800,height=900');
  if (!win) return;
  const rows = statement.rows.map((row) => `
    <tr>
      <td>${row.date}</td>
      <td>${row.label}</td>
      <td>${row.give ? statement.labels.udhaar : statement.labels.payment}</td>
      <td style="text-align:right">₹${row.amount}</td>
      <td style="text-align:right">₹${row.running}</td>
    </tr>`).join('');
  const qr = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(statement.payLink)}`;
  win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${customer.name} — ${statement.month}</title>
    <style>
      body{font-family:Segoe UI,Arial,sans-serif;color:#1f2733;margin:32px;font-size:13px}
      h1{font-size:18px;margin:0 0 4px} .sub{color:#5b6572;margin:0 0 20px}
      table{width:100%;border-collapse:collapse;margin:12px 0}
      th,td{border:1px solid #e4e7eb;padding:6px 8px;text-align:left}
      th{background:#f8f9fb;font-size:12px}
      .totals{display:flex;gap:24px;margin:12px 0}
      .pay{margin-top:16px;padding:12px;border:1px solid #cfe3da;background:#eaf3ef;border-radius:8px}
      .pay img{display:block;margin-top:8px}
      a{color:#14614a;word-break:break-all}
    </style></head><body>
    <h1>${statement.labels.title} — ${monthLabel(statement.month)}</h1>
    <p class="sub">${shopName} · ${statement.labels.customer}: <strong>${customer.name}</strong></p>
    <p>${statement.labels.opening}: <strong>₹${statement.opening}</strong></p>
    <table><thead><tr><th>Date</th><th>Detail</th><th>Type</th><th style="text-align:right">Amount</th><th style="text-align:right">Balance</th></tr></thead>
    <tbody>${rows || '<tr><td colspan="5">' + statement.labels.noEntries + '</td></tr>'}</tbody></table>
    <div class="totals">
      <span>${statement.labels.received}: <strong>₹${statement.received}</strong></span>
      <span>${statement.labels.given}: <strong>₹${statement.given}</strong></span>
      <span>${statement.labels.closing}: <strong>₹${statement.closing}</strong></span>
    </div>
    <div class="pay">${statement.labels.pay}:<br><a href="${statement.payLink}">${statement.payLink}</a>
      <img src="${qr}" alt="UPI QR" onerror="this.style.display='none'"></div>
    <p>${statement.labels.thanks}, ${shopName}</p>
    </body></html>`);
  win.document.close();
  setTimeout(() => { win.focus(); win.print(); }, 600);
}

export default function StatementsScreen({ customers = [], lang = 'en', shopName = 'Hisaab Kitaab Store' }) {
  const t = COPY[lang] || COPY.en;
  const [month, setMonth] = useState(monthKey());
  const [ledgers, setLedgers] = useState(null);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [auto, setAuto] = useState(isAutoEnabled());
  const [sending, setSending] = useState(null);
  const [queueIndex, setQueueIndex] = useState(-1);
  const [previewId, setPreviewId] = useState('');
  const [log, setLog] = useState(getStatementLog());
  const [serverConsole, setServerConsole] = useState(false);
  const requestRef = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++requestRef.current;
    setLedgers(null);
    const list = Array.isArray(customers) ? customers : [];
    setProgress({ done: 0, total: list.length });
    if (!list.length) { setLedgers([]); return; }
    const results = new Array(list.length);
    let done = 0;
    let cursor = 0;
    const worker = async () => {
      while (cursor < list.length) {
        const index = cursor++;
        try {
          const txs = await api.getCustomerTransactions(list[index]._id || list[index].id);
          results[index] = Array.isArray(txs) ? txs : [];
        } catch {
          results[index] = [];
        }
        done += 1;
        if (requestId === requestRef.current) setProgress({ done, total: list.length });
      }
    };
    await Promise.all(Array.from({ length: Math.min(6, list.length) }, worker));
    if (requestId === requestRef.current) setLedgers(results);
  }, [customers]);

  useEffect(() => {
    load();
    return () => { requestRef.current += 1; };
  }, [load]);

  const debtors = useMemo(() => customers
    .map((customer, index) => ({ customer, transactions: (ledgers || [])[index] || [] }))
    .filter(({ customer }) => Number(customer.balance) > 0), [customers, ledgers]);

  const statements = useMemo(() => {
    const map = new Map();
    for (const { customer, transactions } of debtors) {
      map.set(customer._id || customer.id, buildStatement({ customer, transactions, month, lang, shopName }));
    }
    return map;
  }, [debtors, month, lang, shopName]);

  const sentIds = useMemo(() => new Set(
    log.filter((entry) => entry.month === month && entry.ok).map((entry) => entry.customerId)
  ), [log, month]);

  const shiftMonth = (delta) => {
    const [year, monthIndex] = month.split('-').map(Number);
    setMonth(monthKey(new Date(year, monthIndex - 1 + delta, 1)));
  };

  const sendAllAuto = async () => {
    if (sending) return;
    setSending({ done: 0, total: debtors.length });
    setServerConsole(false);
    const results = await runAutoStatements({
      customers: debtors.map((d) => d.customer),
      apiFetch,
      apiBase: API_BASE,
      shopName
    });
    setSending({ done: results.length, total: results.length });
    if (results.some((r) => r.mode === 'console')) setServerConsole(true);
    setLog(appendStatementLog(results));
    if (month === monthKey()) markMonthSent(month);
    setTimeout(() => setSending(null), 1200);
  };

  const queueCustomer = queueIndex >= 0 ? debtors[queueIndex] : null;
  const queueStatement = queueCustomer ? statements.get(queueCustomer.customer._id || queueCustomer.customer.id) : null;

  const queueMark = (ok) => {
    if (!queueCustomer) return;
    setLog(appendStatementLog([{
      month,
      customerId: queueCustomer.customer._id || queueCustomer.customer.id,
      name: queueCustomer.customer.name,
      channel: 'whatsapp',
      at: new Date().toISOString(),
      ok
    }]));
    if (month === monthKey() && ok) markMonthSent(month);
    setQueueIndex((index) => (index + 1 < debtors.length ? index + 1 : -1));
  };

  const isCurrentMonth = month === monthKey();
  const monthSent = getLastSentMonth() === month;

  return (
    <div className="screen-content home-screen">
      <div className="page-header">
        <div>
          <h1 className="header-title">{t.title}</h1>
          <p className="screen-subtitle">{t.subtitle}</p>
        </div>
        <div className="page-header-actions">
          <div className="segmented">
            <button type="button" onClick={() => shiftMonth(-1)} aria-label="Previous month"><ChevronLeft size={15} /></button>
            <button type="button" className="active" style={{ minWidth: 130 }}>{monthLabel(month, lang)}</button>
            <button type="button" onClick={() => shiftMonth(1)} aria-label="Next month"><ChevronRight size={15} /></button>
          </div>
          <button type="button" className="icon-btn" onClick={load} aria-label={t.loading(0, 0)} title={t.loading(0, 0)}>
            <RefreshCw size={15} />
          </button>
        </div>
      </div>

      <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <label className="flex items-center gap-2" style={{ fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={auto}
            onChange={(event) => { setAuto(event.target.checked); setAutoEnabled(event.target.checked); }}
            style={{ width: 16, height: 16, accentColor: 'var(--accent)' }}
          />
          {t.autoLabel}
        </label>
        <div className="flex items-center gap-2">
          {isCurrentMonth && (
            <span className={`badge ${monthSent || sentIds.size ? 'green' : 'amber'}`}>
              {monthSent || sentIds.size ? t.sent : t.due}
            </span>
          )}
          <button type="button" className="btn-secondary" disabled={!ledgers || !debtors.length || !!sending} onClick={() => setQueueIndex(0)}>
            <MessageCircle size={15} /> {t.queueStart}
          </button>
          <button type="button" className="btn-primary" disabled={!ledgers || !debtors.length || !!sending} onClick={sendAllAuto}>
            <Send size={15} /> {sending ? t.sending(sending.done, sending.total) : t.sendAll}
          </button>
        </div>
      </div>

      {serverConsole && <div className="notice warning"><AlertCircle size={15} /> {t.serverNote}</div>}

      {!ledgers ? (
        <div role="status" className="card" style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13 }}>
          {t.loading(progress.done, progress.total)}
        </div>
      ) : (
        <div className="home-grid">
          <div className="card home-main-card">
            <div className="card-header">
              <span className="card-title">{t.table}</span>
              <span className="badge">{debtors.length}</span>
            </div>
            {debtors.length === 0 ? (
              <div className="card-body" style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{t.empty}</div>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>{t.customer}</th>
                      <th className="num">{t.entries}</th>
                      <th className="num">{t.balance}</th>
                      <th>{t.status}</th>
                      <th>{t.actions}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {debtors.map(({ customer }) => {
                      const id = customer._id || customer.id;
                      const statement = statements.get(id);
                      return (
                        <React.Fragment key={id}>
                          <tr>
                            <td style={{ fontWeight: 600 }}>{customer.name}</td>
                            <td className="num">{statement?.rows.length || 0}</td>
                            <td className="num amount-neg">₹{Number(customer.balance).toLocaleString('en-IN')}</td>
                            <td>
                              <span className={`badge ${sentIds.has(id) ? 'green' : 'amber'}`}>
                                {sentIds.has(id) ? t.sent : t.notSent}
                              </span>
                            </td>
                            <td>
                              <div className="flex gap-1">
                                <button type="button" className="icon-btn" title={t.preview} aria-label={t.preview} onClick={() => setPreviewId(previewId === id ? '' : id)}>
                                  <FileText size={14} />
                                </button>
                                <button type="button" className="icon-btn" title={t.whatsapp} aria-label={t.whatsapp} onClick={() => openWhatsAppDirect(customer.phone, statement.text)}>
                                  <MessageCircle size={14} />
                                </button>
                                <button type="button" className="icon-btn" title={t.pdf} aria-label={t.pdf} onClick={() => openStatementPdf(statement, customer, shopName)}>
                                  <Printer size={14} />
                                </button>
                              </div>
                            </td>
                          </tr>
                          {previewId === id && (
                            <tr>
                              <td colSpan={5} style={{ background: 'var(--surface-subtle)' }}>
                                <pre className="statement-preview">{statement.text}</pre>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="home-side">
            {queueCustomer ? (
              <div className="card">
                <div className="card-title" style={{ marginBottom: 8 }}>
                  {t.queueTitle} · {queueIndex + 1}/{debtors.length}
                </div>
                <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>{queueCustomer.customer.name}</div>
                <pre className="statement-preview" style={{ maxHeight: 180, overflowY: 'auto' }}>{queueStatement?.text}</pre>
                <div className="flex gap-2" style={{ marginTop: 10, flexWrap: 'wrap' }}>
                  <button type="button" className="btn-primary" onClick={() => openWhatsAppDirect(queueCustomer.customer.phone, queueStatement.text)}>
                    <MessageCircle size={14} /> {t.queueOpen}
                  </button>
                  <button type="button" className="btn-secondary" onClick={() => queueMark(true)}>
                    <CheckCircle size={14} /> {t.queueNext}
                  </button>
                  <button type="button" className="btn-ghost" onClick={() => queueMark(false)}>{t.queueSkip}</button>
                </div>
              </div>
            ) : (
              <div className="card">
                <div className="flex items-center gap-2" style={{ marginBottom: 8 }}>
                  <span className="icon-chip green"><Clock size={16} /></span>
                  <span className="card-title">{t.howTitle}</span>
                </div>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{t.howBody}</p>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>{t.autoHint}</p>
              </div>
            )}

            <div className="card home-promises-card">
              <div className="card-header">
                <span className="card-title">{t.logTitle}</span>
              </div>
              <div className="card-body list-body">
                {log.length === 0 ? (
                  <p style={{ fontSize: 13, color: 'var(--text-secondary)', padding: '8px 0' }}>{t.logEmpty}</p>
                ) : (
                  [...log].reverse().slice(0, 12).map((entry, index) => (
                    <div key={`${entry.at}-${index}`} className="list-row">
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{entry.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {entry.month} · {entry.channel === 'whatsapp' ? 'WhatsApp' : 'Server'}
                        </div>
                      </div>
                      <span className={`badge ${entry.ok ? 'green' : 'red'}`}>{entry.ok ? '✓' : '✕'}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
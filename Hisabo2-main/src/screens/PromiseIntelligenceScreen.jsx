import React, { useMemo, useState } from 'react';
import { CheckCircle, Clock, AlertCircle, MessageCircle, FileText, ShieldCheck } from 'lucide-react';
import { openWhatsAppDirect } from '../utils/whatsappReminder.js';
import {
  computeReliability, classifyPromise, pendingFollowUps, buildFollowUpMessage,
  appendFollowLog, getFollowLog, dayKey
} from '../utils/promiseIntelligence.js';

const COPY = {
  en: {
    title: 'Promise IQ',
    subtitle: 'Who keeps their word, who needs a polite nudge today.',
    keptRate: 'Promise kept rate',
    keptRateHint: 'Paid on or before the due date',
    broken: 'Broken promises',
    brokenHint: 'Still unpaid past the due date',
    atRisk: 'Customers at risk',
    atRiskHint: 'Amber or red reliability',
    dueToday: 'Due today',
    dueTodayHint: 'Promises landing today',
    table: 'Customer reliability',
    customer: 'Customer',
    reliability: 'Reliability',
    streak: 'Broken streak',
    overdue: 'Overdue',
    nextDue: 'Next due',
    actions: 'Actions',
    followUp: 'Follow up',
    preview: 'Message',
    empty: 'No promises recorded yet.',
    queueTitle: "Today's follow-ups",
    queueHint: 'Broken promises are prepared automatically each day. Open WhatsApp, tap Send once, then mark it done.',
    queueStart: 'Start follow-up queue',
    queueOpen: 'Open WhatsApp',
    queueNext: 'Mark sent & next',
    queueSkip: 'Skip',
    queueEmpty: 'No follow-ups pending today. Every broken promise has been nudged.',
    logTitle: 'Recent follow-ups',
    logEmpty: 'No follow-ups sent yet.',
    green: 'Reliable',
    amber: 'Watch',
    red: 'At risk',
    none: '—'
  },
  bn: {
    title: 'প্রতিশ্রুতি IQ',
    subtitle: 'কে কথা রাখে, আজ কাকে নম্র তাগাদা দরকার।',
    keptRate: 'প্রতিশ্রুতি রক্ষার হার',
    keptRateHint: 'নির্ধারিত তারিখে বা আগে পরিশোধ',
    broken: 'ভাঙা প্রতিশ্রুতি',
    brokenHint: 'তারিখ পেরিয়েও বাকি',
    atRisk: 'ঝুঁকিতে গ্রাহক',
    atRiskHint: 'হলুদ বা লাল নির্ভরযোগ্যতা',
    dueToday: 'আজ তারিখ',
    dueTodayHint: 'আজ যে প্রতিশ্রুতির তারিখ',
    table: 'গ্রাহক নির্ভরযোগ্যতা',
    customer: 'গ্রাহক',
    reliability: 'নির্ভরযোগ্যতা',
    streak: 'ধারাবাহিক ভাঙা',
    overdue: 'বকেয়া',
    nextDue: 'পরের তারিখ',
    actions: 'কাজ',
    followUp: 'তাগাদা',
    preview: 'বার্তা',
    empty: 'এখনো কোনো প্রতিশ্রুতি নেই।',
    queueTitle: 'আজকের তাগাদা',
    queueHint: 'ভাঙা প্রতিশ্রুতি প্রতিদিন স্বয়ংক্রিয়ভাবে তৈরি হয়। WhatsApp খুলে একবার Send চাপুন, তারপর চিহ্নিত করুন।',
    queueStart: 'তাগাদার সারি শুরু',
    queueOpen: 'WhatsApp খুলুন',
    queueNext: 'পাঠানো চিহ্নিত করে পরবর্তী',
    queueSkip: 'বাদ দিন',
    queueEmpty: 'আজ কোনো তাগাদা বাকি নেই।',
    logTitle: 'সাম্প্রতিক তাগাদা',
    logEmpty: 'এখনো তাগাদা পাঠানো হয়নি।',
    green: 'নির্ভরযোগ্য',
    amber: 'নজরে',
    red: 'ঝুঁকিতে',
    none: '—'
  },
  hi: {
    title: 'प्रतिज्ञा IQ',
    subtitle: 'कौन बात रखता है, आज किसे विनम्र याद दिलानी है।',
    keptRate: 'प्रतिज्ञा निभाने की दर',
    keptRateHint: 'तारीख पर या पहले भुगतान',
    broken: 'टूटी प्रतिज्ञाएं',
    brokenHint: 'तारीख बीतने के बाद भी बकाया',
    atRisk: 'जोखिम में ग्राहक',
    atRiskHint: 'पीली या लाल विश्वसनीयता',
    dueToday: 'आज देय',
    dueTodayHint: 'आज जिन प्रतिज्ञाओं की तारीख',
    table: 'ग्राहक विश्वसनीयता',
    customer: 'ग्राहक',
    reliability: 'विश्वसनीयता',
    streak: 'लगातार टूटी',
    overdue: 'बकाया',
    nextDue: 'अगली तारीख',
    actions: 'कार्रवाई',
    followUp: 'याद दिलाएं',
    preview: 'संदेश',
    empty: 'अभी कोई प्रतिज्ञा दर्ज नहीं।',
    queueTitle: 'आज की याद-दहानी',
    queueHint: 'टूटी प्रतिज्ञाएं हर दिन स्वतः तैयार होती हैं। WhatsApp खोलें, एक बार Send दबाएं, फिर चिह्नित करें।',
    queueStart: 'कतार शुरू करें',
    queueOpen: 'WhatsApp खोलें',
    queueNext: 'भेजा चिह्नित करें, अगला',
    queueSkip: 'छोड़ें',
    queueEmpty: 'आज कोई याद-दहानी बाकी नहीं।',
    logTitle: 'हाल की याद-दहानी',
    logEmpty: 'अभी कोई याद-दहानी नहीं भेजी।',
    green: 'भरोसेमंद',
    amber: 'नज़र में',
    red: 'जोखिम में',
    none: '—'
  }
};

export default function PromiseIntelligenceScreen({ promises = [], customers = [], lang = 'en', shopName = 'Hisaab Kitaab Store' }) {
  const t = COPY[lang] || COPY.en;
  const locale = lang === 'bn' ? 'bn-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
  const [queueIndex, setQueueIndex] = useState(-1);
  const [previewKey, setPreviewKey] = useState('');
  const [log, setLog] = useState(getFollowLog());

  const rows = useMemo(() => computeReliability(promises), [promises]);
  const queue = useMemo(() => pendingFollowUps(promises), [promises, log]);

  const totals = useMemo(() => {
    let kept = 0;
    let broken = 0;
    let dueToday = 0;
    for (const promise of promises) {
      const kind = classifyPromise(promise);
      if (kind === 'kept') kept += 1;
      if (kind === 'broken') broken += 1;
      if (kind === 'dueToday') dueToday += 1;
    }
    const decided = kept + broken;
    return {
      keptRate: decided ? Math.round((kept / decided) * 100) : null,
      broken,
      dueToday,
      atRisk: rows.filter((row) => row.badge !== 'green').length
    };
  }, [promises, rows]);

  const phoneOf = (row) => {
    const customer = customers.find((c) => String(c._id || c.id) === String(row.customerId));
    return customer?.phone || customer?.mobile || '';
  };

  const oldestBroken = (row) => row.promises
    .filter((promise) => classifyPromise(promise) === 'broken')
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))[0];

  const messageFor = (promise, row) => buildFollowUpMessage({
    customerName: row?.name || promise.customerName,
    amount: Number(promise.amount) || 0,
    dueDate: promise.dueDate,
    shopName,
    lang,
    customerId: String(promise.customerId?._id || promise.customerId || row?.customerId || '')
  });

  const sendFollowUp = (promise, row) => {
    openWhatsAppDirect(phoneOf(row), messageFor(promise, row));
  };

  const queuePromise = queueIndex >= 0 ? queue[queueIndex] : null;
  const queueRow = queuePromise ? rows.find((row) => row.key === String(queuePromise.customerId?._id || queuePromise.customerId || queuePromise.customerName)) : null;

  const queueMark = (ok) => {
    if (!queuePromise) return;
    setLog(appendFollowLog([{
      promiseId: String(queuePromise._id || queuePromise.id),
      day: dayKey(),
      name: queueRow?.name || queuePromise.customerName,
      channel: 'whatsapp',
      at: new Date().toISOString(),
      ok
    }]));
    setQueueIndex((index) => (index + 1 < queue.length ? index + 1 : -1));
  };

  const fmtDate = (time) => time
    ? new Date(time).toLocaleDateString(locale, { day: 'numeric', month: 'short' })
    : t.none;
  const badgeLabel = { green: t.green, amber: t.amber, red: t.red };

  return (
    <div className="screen-content home-screen">
      <div className="page-header">
        <div>
          <h1 className="header-title">{t.title}</h1>
          <p className="screen-subtitle">{t.subtitle}</p>
        </div>
        <div className="page-header-actions">
          <button type="button" className="btn-primary" disabled={!queue.length} onClick={() => setQueueIndex(0)}>
            <MessageCircle size={15} /> {t.queueStart} {queue.length ? `(${queue.length})` : ''}
          </button>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card featured">
          <div className="stat-top">
            <span className="stat-label">{t.keptRate}</span>
            <span className="icon-chip green"><ShieldCheck size={16} /></span>
          </div>
          <div className="stat-value">{totals.keptRate === null ? t.none : `${totals.keptRate}%`}</div>
          <div className="stat-hint">{t.keptRateHint}</div>
        </div>
        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">{t.broken}</span>
            <span className="icon-chip red"><AlertCircle size={16} /></span>
          </div>
          <div className="stat-value negative">{totals.broken}</div>
          <div className="stat-hint">{t.brokenHint}</div>
        </div>
        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">{t.atRisk}</span>
            <span className="icon-chip amber"><Clock size={16} /></span>
          </div>
          <div className="stat-value">{totals.atRisk}</div>
          <div className="stat-hint">{t.atRiskHint}</div>
        </div>
        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">{t.dueToday}</span>
            <span className="icon-chip info"><CheckCircle size={16} /></span>
          </div>
          <div className="stat-value">{totals.dueToday}</div>
          <div className="stat-hint">{t.dueTodayHint}</div>
        </div>
      </div>

      <div className="home-grid">
        <div className="card home-main-card">
          <div className="card-header">
            <span className="card-title">{t.table}</span>
            <span className="badge">{rows.length}</span>
          </div>
          {rows.length === 0 ? (
            <div className="card-body" style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{t.empty}</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t.customer}</th>
                    <th>{t.reliability}</th>
                    <th className="num">{t.streak}</th>
                    <th className="num">{t.overdue}</th>
                    <th>{t.nextDue}</th>
                    <th>{t.actions}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const brokenPromise = oldestBroken(row);
                    return (
                      <React.Fragment key={row.key}>
                        <tr>
                          <td style={{ fontWeight: 600 }}>{row.name}</td>
                          <td><span className={`badge ${row.badge}`}>{badgeLabel[row.badge]}</span></td>
                          <td className="num">{row.streak}</td>
                          <td className="num amount-neg">₹{row.overdueAmount.toLocaleString('en-IN')}</td>
                          <td className="muted" style={{ whiteSpace: 'nowrap' }}>{fmtDate(row.nextDue)}</td>
                          <td>
                            <div className="flex gap-1">
                              <button
                                type="button"
                                className="icon-btn"
                                title={t.preview}
                                aria-label={t.preview}
                                disabled={!brokenPromise}
                                onClick={() => setPreviewKey(previewKey === row.key ? '' : row.key)}
                              >
                                <FileText size={14} />
                              </button>
                              <button
                                type="button"
                                className="icon-btn"
                                title={t.followUp}
                                aria-label={t.followUp}
                                disabled={!brokenPromise}
                                onClick={() => sendFollowUp(brokenPromise, row)}
                              >
                                <MessageCircle size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                        {previewKey === row.key && brokenPromise && (
                          <tr>
                            <td colSpan={6} style={{ background: 'var(--surface-subtle)' }}>
                              <pre className="statement-preview">{messageFor(brokenPromise, row)}</pre>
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
          {queuePromise ? (
            <div className="card">
              <div className="card-title" style={{ marginBottom: 8 }}>
                {t.queueTitle} · {queueIndex + 1}/{queue.length}
              </div>
              <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>{queueRow?.name || queuePromise.customerName}</div>
              <pre className="statement-preview" style={{ maxHeight: 180, overflowY: 'auto' }}>
                {messageFor(queuePromise, queueRow)}
              </pre>
              <div className="flex gap-2" style={{ marginTop: 10, flexWrap: 'wrap' }}>
                <button type="button" className="btn-primary" onClick={() => sendFollowUp(queuePromise, queueRow)}>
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
                <span className="icon-chip amber"><Clock size={16} /></span>
                <span className="card-title">{t.queueTitle}</span>
              </div>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                {queue.length ? t.queueHint : t.queueEmpty}
              </p>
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
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{entry.day}</div>
                    </div>
                    <span className={`badge ${entry.ok ? 'green' : 'red'}`}>{entry.ok ? '✓' : '✕'}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
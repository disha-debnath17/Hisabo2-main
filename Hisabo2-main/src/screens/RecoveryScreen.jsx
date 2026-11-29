import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw, TrendingUp, AlertCircle, CheckCircle, Clock } from 'lucide-react';
import { api } from '../services/api';
import { computeAging, computeTrend } from '../utils/recoveryAging';

const COPY = {
  en: {
    title: 'Recovery',
    subtitle: 'Aging of unpaid udhaar and how fast money comes back.',
    totalAtRisk: 'Total at-risk',
    acrossCustomers: (n) => `Across ${n} customers with balance`,
    bucketFresh: '0–30 days',
    bucketWatch: '31–60 days',
    bucketOld: '60+ days',
    bucketFreshHint: 'Normal credit window',
    bucketWatchHint: 'Send a polite reminder',
    bucketOldHint: 'Call and agree a plan',
    agingTable: 'Aging by customer',
    customer: 'Customer',
    oldestUnpaid: 'Oldest unpaid',
    days: 'Days',
    bucket: 'Bucket',
    balance: 'Balance',
    noOutstanding: 'No outstanding balances. Everything is settled.',
    loading: (done, total) => `Reading ledgers… ${done}/${total}`,
    loadError: 'Could not read customer ledgers.',
    retry: 'Try again',
    trendTitle: 'Recovery rate',
    trendHint: 'Received ÷ udhaar given, last 4 weeks',
    last30: 'Last 30 days',
    received: 'Received',
    given: 'Udhaar given',
    howTitle: 'How buckets are computed',
    howBody: 'Payments are applied to the oldest unpaid udhaar first (FIFO). Each customer sits in the bucket of their oldest unpaid entry, so a long-overdue balance is never hidden by recent activity.',
    settled: 'Settled',
    daysLabel: (n) => `${n}d`
  },
  bn: {
    title: 'আদায়',
    subtitle: 'বকেয়া উধারের বয়স এবং টাকা ফেরত আসার গতি।',
    totalAtRisk: 'মোট ঝুঁকিতে',
    acrossCustomers: (n) => `${n} জন বাকিদার গ্রাহক`,
    bucketFresh: '০–৩০ দিন',
    bucketWatch: '৩১–৬০ দিন',
    bucketOld: '৬০+ দিন',
    bucketFreshHint: 'স্বাভাবিক বাকির সময়',
    bucketWatchHint: 'নম্র তাগাদা পাঠান',
    bucketOldHint: 'ফোন করে পরিকল্পনা করুন',
    agingTable: 'গ্রাহক অনুযায়ী বয়স',
    customer: 'গ্রাহক',
    oldestUnpaid: 'পুরোনো বকেয়া',
    days: 'দিন',
    bucket: 'স্তর',
    balance: 'বাকি',
    noOutstanding: 'কোনো বকেয়া নেই। সব হিসাব পরিষ্কার।',
    loading: (done, total) => `খাতা পড়া হচ্ছে… ${done}/${total}`,
    loadError: 'গ্রাহকের খাতা পড়া যায়নি।',
    retry: 'আবার চেষ্টা করুন',
    trendTitle: 'আদায়ের হার',
    trendHint: 'গত ৪ সপ্তাহে জমা ÷ উধার',
    last30: 'গত ৩০ দিন',
    received: 'জমা',
    given: 'উধার দেওয়া',
    howTitle: 'স্তর কীভাবে হিসাব হয়',
    howBody: 'জমা টাকা সবসময় পুরোনো বকেয়ায় আগে বসে (FIFO)। গ্রাহকের স্তর নির্ধারিত হয় তাঁর পুরোনো বকেয়ার বয়স দিয়ে, নতুন লেনদেন দিয়ে নয়।',
    settled: 'পরিষ্কার',
    daysLabel: (n) => `${n} দিন`
  },
  hi: {
    title: 'वसूली',
    subtitle: 'बकाया उधार की उम्र और पैसा वापस आने की रफ़्तार।',
    totalAtRisk: 'कुल जोखिम में',
    acrossCustomers: (n) => `${n} बकाया ग्राहक`,
    bucketFresh: '0–30 दिन',
    bucketWatch: '31–60 दिन',
    bucketOld: '60+ दिन',
    bucketFreshHint: 'सामान्य उधार अवधि',
    bucketWatchHint: 'विनम्र reminder भेजें',
    bucketOldHint: 'कॉल कर योजना बनाएं',
    agingTable: 'ग्राहकवार उम्र',
    customer: 'ग्राहक',
    oldestUnpaid: 'सबसे पुराना बकाया',
    days: 'दिन',
    bucket: 'स्तर',
    balance: 'बकाया',
    noOutstanding: 'कोई बकाया नहीं। सब हिसाब चुकता।',
    loading: (done, total) => `खाते पढ़े जा रहे… ${done}/${total}`,
    loadError: 'ग्राहक खाते नहीं पढ़े जा सके।',
    retry: 'फिर कोशिश करें',
    trendTitle: 'वसूली दर',
    trendHint: 'पिछले 4 सप्ताह: जमा ÷ उधार',
    last30: 'पिछले 30 दिन',
    received: 'जमा',
    given: 'उधार दिया',
    howTitle: 'स्तर कैसे बनते हैं',
    howBody: 'जमा राशि सबसे पुराने बकाया पर पहले लगती है (FIFO)। ग्राहक का स्तर उसके सबसे पुराने बकाया की उम्र से तय होता है, नई entries से नहीं।',
    settled: 'चुकता',
    daysLabel: (n) => `${n} दिन`
  }
};

const initialsOf = (name) =>
  String(name || '?').split(/\s+/).filter(Boolean).map((p) => p.charAt(0)).slice(0, 2).join('').toUpperCase();

function Sparkline({ weeks }) {
  const max = Math.max(100, ...weeks.map((w) => w.rate));
  const points = weeks.map((week, index) => {
    const x = 8 + index * ((120 - 16) / (weeks.length - 1));
    const y = 34 - (week.rate / max) * 28;
    return { x, y, rate: week.rate };
  });
  const path = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <svg viewBox="0 0 120 40" style={{ width: '100%', height: 56, display: 'block' }} role="img" aria-label="Recovery rate, last 4 weeks">
      <line x1="8" y1="34" x2="112" y2="34" stroke="var(--border)" strokeWidth="1" />
      <polyline points={path} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, index) => (
        <circle key={index} cx={p.x} cy={p.y} r="2.6" fill="var(--accent)">
          <title>{`Week ${index + 1}: ${Math.round(p.rate)}%`}</title>
        </circle>
      ))}
    </svg>
  );
}

export default function RecoveryScreen({ customers = [], lang = 'en', onRefresh }) {
  const t = COPY[lang] || COPY.en;
  const locale = lang === 'bn' ? 'bn-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
  const [ledgers, setLedgers] = useState(null);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [error, setError] = useState('');
  const requestRef = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++requestRef.current;
    setError('');
    setLedgers(null);
    const list = Array.isArray(customers) ? customers : [];
    setProgress({ done: 0, total: list.length });
    if (!list.length) {
      setLedgers([]);
      return;
    }

    const results = new Array(list.length);
    let done = 0;
    let cursor = 0;
    const worker = async () => {
      while (cursor < list.length) {
        const index = cursor++;
        const customer = list[index];
        try {
          const txs = await api.getCustomerTransactions(customer._id || customer.id);
          results[index] = Array.isArray(txs) ? txs : [];
        } catch {
          results[index] = [];
        }
        done += 1;
        if (requestId === requestRef.current) setProgress({ done, total: list.length });
      }
    };
    await Promise.all(Array.from({ length: Math.min(6, list.length) }, worker));
    if (requestId !== requestRef.current) return;
    setLedgers(results);
  }, [customers]);

  useEffect(() => {
    load();
    return () => { requestRef.current += 1; };
  }, [load]);

  const rows = useMemo(() => {
    if (!ledgers) return [];
    return customers
      .map((customer, index) => {
        const balance = Number(customer.balance) || 0;
        if (balance <= 0) return null;
        const aging = computeAging(ledgers[index] || [], customer);
        return { customer, balance, ...aging };
      })
      .filter(Boolean)
      .sort((a, b) => b.oldestDays - a.oldestDays);
  }, [ledgers, customers]);

  const totals = useMemo(() => {
    const sums = { fresh: 0, watch: 0, old: 0 };
    let atRisk = 0;
    for (const row of rows) {
      atRisk += row.balance;
      sums.fresh += row.buckets.fresh;
      sums.watch += row.buckets.watch;
      sums.old += row.buckets.old;
    }
    return { sums, atRisk };
  }, [rows]);

  const trend = useMemo(() => computeTrend((ledgers || []).flat()), [ledgers]);

  const fmt = (value) => `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
  const fmtDate = (date) => date
    ? new Date(date).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' })
    : '—';

  const bucketBadge = { fresh: 'green', watch: 'amber', old: 'red' };
  const bucketLabel = { fresh: t.bucketFresh, watch: t.bucketWatch, old: t.bucketOld };

  return (
    <div className="screen-content home-screen">
      <div className="page-header">
        <div>
          <h1 className="header-title">{t.title}</h1>
          <p className="screen-subtitle">{t.subtitle}</p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="icon-btn"
            aria-label={t.retry}
            title={t.retry}
            onClick={() => { if (onRefresh) onRefresh(); load(); }}
          >
            <RefreshCw size={15} />
          </button>
        </div>
      </div>

      {!ledgers ? (
        <div role="status" className="card" style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13 }}>
          {error || t.loading(progress.done, progress.total)}
        </div>
      ) : error ? (
        <div role="alert" className="notice error">
          <AlertCircle size={16} />
          <span style={{ flex: 1 }}>{error}</span>
          <button type="button" className="btn-secondary" onClick={load}>{t.retry}</button>
        </div>
      ) : (
        <>
          <div className="stat-grid">
            <div className="stat-card featured">
              <div className="stat-top">
                <span className="stat-label">{t.totalAtRisk}</span>
                <span className="icon-chip red"><AlertCircle size={16} /></span>
              </div>
              <div className="stat-value negative">{fmt(totals.atRisk)}</div>
              <div className="stat-hint">{t.acrossCustomers(rows.length)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-top">
                <span className="stat-label">{t.bucketFresh}</span>
                <span className="icon-chip green"><CheckCircle size={16} /></span>
              </div>
              <div className="stat-value">{fmt(totals.sums.fresh)}</div>
              <div className="stat-hint">{t.bucketFreshHint}</div>
            </div>
            <div className="stat-card">
              <div className="stat-top">
                <span className="stat-label">{t.bucketWatch}</span>
                <span className="icon-chip amber"><Clock size={16} /></span>
              </div>
              <div className="stat-value">{fmt(totals.sums.watch)}</div>
              <div className="stat-hint">{t.bucketWatchHint}</div>
            </div>
            <div className="stat-card">
              <div className="stat-top">
                <span className="stat-label">{t.bucketOld}</span>
                <span className="icon-chip red"><AlertCircle size={16} /></span>
              </div>
              <div className="stat-value negative">{fmt(totals.sums.old)}</div>
              <div className="stat-hint">{t.bucketOldHint}</div>
            </div>
          </div>

          <div className="home-grid">
            <div className="card home-main-card">
              <div className="card-header">
                <span className="card-title">{t.agingTable}</span>
                <span className="badge">{rows.length}</span>
              </div>
              {rows.length === 0 ? (
                <div className="card-body" style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                  {t.noOutstanding}
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>{t.customer}</th>
                        <th>{t.oldestUnpaid}</th>
                        <th className="num">{t.days}</th>
                        <th>{t.bucket}</th>
                        <th className="num">{t.balance}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map(({ customer, balance, oldestDate, oldestDays, bucket }) => (
                        <tr key={customer._id || customer.id}>
                          <td>
                            <div className="flex items-center gap-2">
                              <span className="avatar">{initialsOf(customer.name)}</span>
                              <span style={{ fontWeight: 600 }}>{customer.name}</span>
                            </div>
                          </td>
                          <td className="muted" style={{ whiteSpace: 'nowrap' }}>{fmtDate(oldestDate)}</td>
                          <td className="num" style={{ fontVariantNumeric: 'tabular-nums' }}>{oldestDays}</td>
                          <td><span className={`badge ${bucketBadge[bucket]}`}>{bucketLabel[bucket]}</span></td>
                          <td className="num amount-neg">{fmt(balance)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="home-side">
              <div className="card">
                <div className="flex items-center gap-2" style={{ marginBottom: 10 }}>
                  <span className="icon-chip green"><TrendingUp size={16} /></span>
                  <span className="card-title">{t.trendTitle}</span>
                </div>
                <div className="stat-value" style={{ fontSize: 22 }}>{Math.round(trend.rate30)}%</div>
                <div className="stat-hint" style={{ marginBottom: 8 }}>{t.trendHint}</div>
                <Sparkline weeks={trend.weeks} />
                <div className="flex justify-between" style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 8 }}>
                  <span>{t.last30}: {t.received} <strong style={{ color: 'var(--accent)' }}>{fmt(trend.received30)}</strong></span>
                  <span>{t.given} <strong>{fmt(trend.given30)}</strong></span>
                </div>
              </div>

              <div className="card home-promises-card">
                <div className="card-header">
                  <span className="card-title">{t.howTitle}</span>
                </div>
                <div className="card-body" style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  {t.howBody}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
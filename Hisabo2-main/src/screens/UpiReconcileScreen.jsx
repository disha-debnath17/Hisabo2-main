import React, { useMemo, useState } from 'react';
import { QrCode, ScanLine, CheckCircle, AlertCircle, IndianRupee, Copy } from 'lucide-react';
import { api } from '../services/api';
import {
  getShopVpa, setShopVpa, buildUpiIntent, parseUpiNotification, matchPayment,
  getReconLog, appendReconLog
} from '../utils/upiReconciliation.js';

const COPY = {
  en: {
    title: 'UPI Sync',
    subtitle: 'Collect with reference-tagged UPI links; reconcile bank credits in one tap.',
    vpaLabel: 'Shop UPI ID',
    vpaPlaceholder: 'e.g. yourshop@ybl',
    save: 'Save',
    vpaMissing: 'Set your shop UPI ID to generate collect links.',
    collectTable: 'Collect from customers',
    customer: 'Customer',
    balance: 'Balance',
    collect: 'Collect',
    intentHint: 'Scan with any UPI app. The note carries the customer reference for auto-matching.',
    copyLink: 'Copy link',
    inbox: 'Reconciliation inbox',
    inboxHint: 'Paste the bank / UPI credit SMS or notification. Amount, payer and reference are read automatically.',
    inboxPlaceholder: 'e.g. Rs.500.00 received from ramesh@ybl via UPI. Ref: 123456789012',
    parse: 'Read payment',
    parsedAmount: 'Amount',
    parsedPayer: 'Payer',
    parsedRef: 'UPI reference',
    matchLabel: 'Matched customer',
    noMatch: 'No automatic match — choose the customer manually.',
    choose: 'Choose customer',
    post: 'Post payment',
    posting: 'Posting…',
    posted: 'Payment posted to the khata.',
    postError: 'Could not post the payment.',
    logTitle: 'Reconciled payments',
    logEmpty: 'Nothing reconciled yet.',
    confidence: { exact: 'Exact ref', high: 'Phone match', medium: 'Name match', low: 'Weak name' },
    empty: 'No customers with a balance right now.'
  },
  bn: {
    title: 'UPI সিঙ্ক',
    subtitle: 'রেফারেন্স-যুক্ত UPI লিংকে টাকা নিন; ব্যাংক ক্রেডিট এক ট্যাপে মেলান।',
    vpaLabel: 'দোকানের UPI আইডি',
    vpaPlaceholder: 'যেমন: yourshop@ybl',
    save: 'সেভ',
    vpaMissing: 'কালেক্ট লিংক বানাতে দোকানের UPI আইডি দিন।',
    collectTable: 'গ্রাহকের থেকে নিন',
    customer: 'গ্রাহক',
    balance: 'বাকি',
    collect: 'কালেক্ট',
    intentHint: 'যেকোনো UPI অ্যাপে স্ক্যান করুন। নোটে গ্রাহকের রেফারেন্স থাকে, যা অটো-ম্যাচে কাজে লাগে।',
    copyLink: 'লিংক কপি',
    inbox: 'মেলানোর ইনবক্স',
    inboxHint: 'ব্যাংক / UPI ক্রেডিট SMS বা নোটিফিকেশন পেস্ট করুন। টাকা, প্রেরক ও রেফারেন্স স্বয়ংক্রিয়ভাবে পড়া হবে।',
    inboxPlaceholder: 'যেমন: Rs.500.00 received from ramesh@ybl via UPI. Ref: 123456789012',
    parse: 'পেমেন্ট পড়ুন',
    parsedAmount: 'টাকা',
    parsedPayer: 'প্রেরক',
    parsedRef: 'UPI রেফারেন্স',
    matchLabel: 'মিলে যাওয়া গ্রাহক',
    noMatch: 'অটো মিল নেই — গ্রাহক নিজে বাছুন।',
    choose: 'গ্রাহক বাছুন',
    post: 'পেমেন্ট বসান',
    posting: 'বসানো হচ্ছে…',
    posted: 'পেমেন্ট খাতায় বসেছে।',
    postError: 'পেমেন্ট বসানো যায়নি।',
    logTitle: 'মেলানো পেমেন্ট',
    logEmpty: 'এখনো কিছু মেলানো হয়নি।',
    confidence: { exact: 'সঠিক রেফ', high: 'ফোন মিল', medium: 'নাম মিল', low: 'দুর্বল নাম' },
    empty: 'এখন কোনো বাকিদার গ্রাহক নেই।'
  },
  hi: {
    title: 'UPI सिंक',
    subtitle: 'रेफ़रेंस-युक्त UPI लिंक से वसूली; बैंक क्रेडिट एक टैप में मिलाएं।',
    vpaLabel: 'दुकान UPI आईडी',
    vpaPlaceholder: 'जैसे: yourshop@ybl',
    save: 'सेव',
    vpaMissing: 'कलेक्ट लिंक बनाने के लिए दुकान UPI आईडी दर्ज करें।',
    collectTable: 'ग्राहकों से वसूली',
    customer: 'ग्राहक',
    balance: 'बकाया',
    collect: 'कलेक्ट',
    intentHint: 'किसी भी UPI ऐप से स्कैन करें। नोट में ग्राहक रेफ़रेंस होता है जो ऑटो-मैच में काम आता है।',
    copyLink: 'लिंक कॉपी',
    inbox: 'मिलान इनबॉक्स',
    inboxHint: 'बैंक / UPI क्रेडिट SMS या नोटिफिकेशन पेस्ट करें। राशि, भुगतानकर्ता और रेफ़रेंस स्वतः पढ़े जाएंगे।',
    inboxPlaceholder: 'जैसे: Rs.500.00 received from ramesh@ybl via UPI. Ref: 123456789012',
    parse: 'पेमেন্ট पढ़ें',
    parsedAmount: 'राशि',
    parsedPayer: 'भुगतानकर्ता',
    parsedRef: 'UPI रेफ़रेंस',
    matchLabel: 'मिला ग्राहक',
    noMatch: 'ऑटो मिलान नहीं — ग्राहक स्वयं चुनें।',
    choose: 'ग्राहक चुनें',
    post: 'पेमেন্ট दर्ज करें',
    posting: 'दर्ज हो रहा…',
    posted: 'पेमেন্ট खाते में दर्ज हुआ।',
    postError: 'पेमेंट दर्ज नहीं हो सका।',
    logTitle: 'मिलाए गए पेमेंट',
    logEmpty: 'अभी कुछ नहीं मिलाया।',
    confidence: { exact: 'सटीक रेफ़', high: 'फ़ोन मिलान', medium: 'नाम मिलान', low: 'कमज़ोर नाम' },
    empty: 'अभी कोई बकाया ग्राहक नहीं।'
  }
};

export default function UpiReconcileScreen({ customers = [], lang = 'en', shopName = 'Hisaab Kitaab Store', onRefresh }) {
  const t = COPY[lang] || COPY.en;
  const [vpa, setVpa] = useState(getShopVpa());
  const [vpaDraft, setVpaDraft] = useState(getShopVpa());
  const [expandedId, setExpandedId] = useState('');
  const [inbox, setInbox] = useState('');
  const [parsed, setParsed] = useState(null);
  const [selectedId, setSelectedId] = useState('');
  const [posting, setPosting] = useState(false);
  const [notice, setNotice] = useState(null);
  const [log, setLog] = useState(getReconLog());

  const debtors = useMemo(() => customers.filter((c) => Number(c.balance) > 0), [customers]);
  const match = useMemo(() => (parsed ? matchPayment(parsed, customers) : null), [parsed, customers]);

  const handleParse = () => {
    const result = parseUpiNotification(inbox);
    setParsed(result);
    setNotice(result ? null : { kind: 'error', text: t.postError });
    const auto = result ? matchPayment(result, customers) : null;
    setSelectedId(auto ? String(auto.customer._id || auto.customer.id) : '');
  };

  const handlePost = async () => {
    if (!parsed || !selectedId || posting) return;
    setPosting(true);
    setNotice(null);
    try {
      const result = await api.addTransaction({
        customerId: selectedId,
        amount: parsed.amount,
        type: 'RECEIVE',
        paymentMode: 'UPI',
        note: `UPI ${parsed.ref || ''} ${parsed.payerName || parsed.vpa || ''}`.trim(),
        date: new Date().toISOString(),
        clientTxId: `upi-${parsed.ref || Date.now()}-${Math.random().toString(36).slice(2)}`
      });
      const customer = customers.find((c) => String(c._id || c.id) === selectedId);
      setLog(appendReconLog([{
        at: new Date().toISOString(),
        name: customer?.name || 'Customer',
        amount: parsed.amount,
        ref: parsed.ref,
        confidence: match?.confidence || 'manual',
        ok: result?.success !== false,
        offline: Boolean(result?.offline || result?.offlineFallback)
      }]));
      setNotice({ kind: 'success', text: t.posted });
      setParsed(null);
      setInbox('');
      setSelectedId('');
      if (onRefresh) onRefresh();
    } catch (error) {
      setNotice({ kind: 'error', text: error.message || t.postError });
    } finally {
      setPosting(false);
    }
  };

  const intentFor = (customer) => buildUpiIntent({
    vpa,
    payeeName: shopName,
    amount: Number(customer.balance) || 0,
    customerId: customer._id || customer.id
  });

  return (
    <div className="screen-content home-screen">
      <div className="page-header">
        <div>
          <h1 className="header-title">{t.title}</h1>
          <p className="screen-subtitle">{t.subtitle}</p>
        </div>
      </div>

      <div className="card" style={{ display: 'flex', alignItems: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
        <div className="field" style={{ flex: 1, minWidth: 220 }}>
          <label className="field-label">{t.vpaLabel}</label>
          <input className="input" value={vpaDraft} placeholder={t.vpaPlaceholder} onChange={(e) => setVpaDraft(e.target.value)} />
        </div>
        <button type="button" className="btn-secondary" onClick={() => { setShopVpa(vpaDraft); setVpa(vpaDraft.trim()); }}>
          <CheckCircle size={15} /> {t.save}
        </button>
        {!vpa && <span className="badge amber"><AlertCircle size={12} /> {t.vpaMissing}</span>}
      </div>

      {notice && <div className={`notice ${notice.kind}`}>{notice.text}</div>}

      <div className="home-grid">
        <div className="card home-main-card">
          <div className="card-header">
            <span className="card-title">{t.collectTable}</span>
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
                    <th className="num">{t.balance}</th>
                    <th>{t.collect}</th>
                  </tr>
                </thead>
                <tbody>
                  {debtors.map((customer) => {
                    const id = String(customer._id || customer.id);
                    const intent = intentFor(customer);
                    return (
                      <React.Fragment key={id}>
                        <tr>
                          <td style={{ fontWeight: 600 }}>{customer.name}</td>
                          <td className="num amount-neg">₹{Number(customer.balance).toLocaleString('en-IN')}</td>
                          <td>
                            <button type="button" className="btn-secondary" style={{ padding: '5px 12px', fontSize: 12 }} disabled={!vpa} onClick={() => setExpandedId(expandedId === id ? '' : id)}>
                              <QrCode size={13} /> {t.collect}
                            </button>
                          </td>
                        </tr>
                        {expandedId === id && vpa && (
                          <tr>
                            <td colSpan={3} style={{ background: 'var(--surface-subtle)' }}>
                              <div className="flex items-center gap-3" style={{ flexWrap: 'wrap' }}>
                                <img src={intent.qrUrl} alt="UPI QR" width={132} height={132} style={{ borderRadius: 8, border: '1px solid var(--border)', background: '#fff' }} />
                                <div style={{ minWidth: 200, flex: 1 }}>
                                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6 }}>{t.intentHint}</div>
                                  <code style={{ fontSize: 11, wordBreak: 'break-all', color: 'var(--text)' }}>{intent.uri}</code>
                                  <div className="flex gap-2" style={{ marginTop: 8 }}>
                                    <button type="button" className="btn-secondary" style={{ padding: '5px 12px', fontSize: 12 }} onClick={() => navigator.clipboard?.writeText(intent.uri)}>
                                      <Copy size={13} /> {t.copyLink}
                                    </button>
                                    <a className="btn-primary" style={{ padding: '5px 12px', fontSize: 12, textDecoration: 'none' }} href={intent.uri}>
                                      <IndianRupee size={13} /> {t.collect}
                                    </a>
                                  </div>
                                </div>
                              </div>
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
          <div className="card">
            <div className="flex items-center gap-2" style={{ marginBottom: 8 }}>
              <span className="icon-chip info"><ScanLine size={16} /></span>
              <span className="card-title">{t.inbox}</span>
            </div>
            <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 8 }}>{t.inboxHint}</p>
            <textarea
              className="textarea"
              rows={3}
              placeholder={t.inboxPlaceholder}
              value={inbox}
              onChange={(e) => setInbox(e.target.value)}
            />
            <button type="button" className="btn-secondary" style={{ marginTop: 8, width: '100%' }} onClick={handleParse} disabled={!inbox.trim()}>
              <ScanLine size={14} /> {t.parse}
            </button>

            {parsed && (
              <div style={{ marginTop: 12, borderTop: '1px solid var(--border)', paddingTop: 10 }}>
                <div className="flex justify-between" style={{ fontSize: 13, marginBottom: 4 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>{t.parsedAmount}</span>
                  <strong>₹{parsed.amount.toLocaleString('en-IN')}</strong>
                </div>
                <div className="flex justify-between" style={{ fontSize: 13, marginBottom: 4 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>{t.parsedPayer}</span>
                  <strong style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{parsed.payerName || parsed.vpa || '—'}</strong>
                </div>
                <div className="flex justify-between" style={{ fontSize: 13, marginBottom: 8 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>{t.parsedRef}</span>
                  <strong>{parsed.ref || '—'}</strong>
                </div>

                <label className="field-label" style={{ display: 'block', marginBottom: 4 }}>{t.matchLabel}</label>
                {match && (
                  <span className={`badge ${match.confidence === 'low' ? 'amber' : 'green'}`} style={{ marginBottom: 6 }}>
                    {t.confidence[match.confidence]} · {match.reason}
                  </span>
                )}
                {!match && <p style={{ fontSize: 12, color: 'var(--warning)', marginBottom: 6 }}>{t.noMatch}</p>}
                <select className="select" value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
                  <option value="">{t.choose}</option>
                  {customers.map((customer) => (
                    <option key={String(customer._id || customer.id)} value={String(customer._id || customer.id)}>
                      {customer.name} · ₹{Number(customer.balance || 0).toLocaleString('en-IN')}
                    </option>
                  ))}
                </select>
                <button type="button" className="btn-primary" style={{ marginTop: 8, width: '100%' }} disabled={!selectedId || posting} onClick={handlePost}>
                  <CheckCircle size={14} /> {posting ? t.posting : t.post}
                </button>
              </div>
            )}
          </div>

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
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>₹{Number(entry.amount).toLocaleString('en-IN')} · {entry.ref || '—'}</div>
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
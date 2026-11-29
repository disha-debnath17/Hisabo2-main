import React from 'react';
import { ArrowLeft, Check, ArrowRight } from 'lucide-react';

export default function PaymentReceiptScreen({
  receiptData,
  customer,
  shop,
  lang = 'en',
  onBack,
  onShareReceipt,
  onReviewPromise
}) {
  const text = {
    en: {
      title: 'Payment saved',
      received: (amount) => `₹${amount} received`,
      updated: 'Your khata has been updated.',
      badge: 'PAYMENT RECEIVED',
      method: 'Payment method',
      cash: 'Cash',
      upi: 'UPI',
      online: 'Online',
      recorded: 'Recorded on',
      previous: 'Previous balance',
      remaining: 'Still to collect',
      receipt: 'Receipt',
      promiseQuestion: "Was this today's promise?",
      promiseText: (name, amount) => `${name} promised ₹${amount} by today. Mark it kept only after confirming.`,
      reviewPromise: 'Review promise',
      share: 'Share receipt',
      back: (name) => `Back to ${name}'s khata`
    },
    bn: {
      title: 'পেমেন্ট সেভ হয়েছে',
      received: (amount) => `₹${amount} জমা হয়েছে`,
      updated: 'আপনার খাতা আপডেট হয়েছে।',
      badge: 'পেমেন্ট পাওয়া গেছে',
      method: 'পেমেন্টের মাধ্যম',
      cash: 'নগদ',
      upi: 'UPI',
      online: 'অনলাইন',
      recorded: 'রেকর্ডের সময়',
      previous: 'আগের বাকি',
      remaining: 'এখনও পাওনা',
      receipt: 'রসিদ',
      promiseQuestion: 'এটি কি আজকের প্রতিশ্রুতি ছিল?',
      promiseText: (name, amount) => `${name} আজকের মধ্যে ₹${amount} দেওয়ার কথা বলেছিলেন। নিশ্চিত হওয়ার পরেই সম্পন্ন হিসেবে চিহ্নিত করুন।`,
      reviewPromise: 'প্রতিশ্রুতি দেখুন',
      share: 'রসিদ শেয়ার করুন',
      back: (name) => `${name}-এর খাতায় ফিরুন`
    },
    hi: {
      title: 'भुगतान सेव हो गया',
      received: (amount) => `₹${amount} मिले`,
      updated: 'आपकी खाता-बही अपडेट हो गई है।',
      badge: 'भुगतान मिला',
      method: 'भुगतान का तरीका',
      cash: 'नकद',
      upi: 'UPI',
      online: 'ऑनलाइन',
      recorded: 'दर्ज किया गया',
      previous: 'पहले का बकाया',
      remaining: 'अभी लेना बाकी',
      receipt: 'रसीद',
      promiseQuestion: 'क्या यह आज का वादा था?',
      promiseText: (name, amount) => `${name} ने आज तक ₹${amount} देने का वादा किया था। पुष्टि के बाद ही इसे पूरा मानें।`,
      reviewPromise: 'वादा देखें',
      share: 'रसीद साझा करें',
      back: (name) => `${name} की खाता-बही पर जाएं`
    }
  }[lang] || {
    title: 'Payment saved',
    received: (amount) => `₹${amount} received`,
    updated: 'Your khata has been updated.',
    badge: 'PAYMENT RECEIVED',
    method: 'Payment method',
    cash: 'Cash',
    upi: 'UPI',
    online: 'Online',
    recorded: 'Recorded on',
    previous: 'Previous balance',
    remaining: 'Still to collect',
    receipt: 'Receipt',
    promiseQuestion: "Was this today's promise?",
    promiseText: (name, amount) => `${name} promised ₹${amount} by today. Mark it kept only after confirming.`,
    reviewPromise: 'Review promise',
    share: 'Share receipt',
    back: (name) => `Back to ${name}'s khata`
  };
  const locale = lang === 'bn' ? 'bn-BD' : lang === 'hi' ? 'hi-IN' : 'en-IN';
  const formatAmount = (value) => Number(value || 0).toLocaleString(locale);
  // ডায়নামিক ডেটা লোড: প্রপস বা লোকাল স্টোরেজ থেকে
  const dynamicShopName = shop?.shopName || localStorage.getItem('shop_name') || 'Store';
  const customerName = customer?.name || receiptData?.customerName || 'Customer';
  const customerFirstName = customerName.split(' ')[0];

  const amount = receiptData?.amount ?? 0;
  const method = receiptData?.method || 'Cash';
  const methodKey = String(method).toUpperCase();
  const methodLabel = methodKey === 'CASH'
    ? text.cash
    : methodKey === 'UPI'
      ? text.upi
      : methodKey === 'ONLINE'
        ? text.online
        : method;
  const dateTime = receiptData?.dateTime || new Date().toLocaleString(locale, {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
  const prevBalance = receiptData?.prevBalance ?? 0;
  const stillToCollect = receiptData?.balanceAfter ?? Math.max(0, prevBalance - amount);
  const receiptNo = receiptData?.receiptNo || `HK-${Date.now().toString().slice(-6)}`;

  return (
    <div className="screen-content" style={{ justifyContent: 'space-between' }}>
      <div>
        <div className="header-bar">
          <button className="icon-btn" onClick={onBack} type="button">
            <ArrowLeft size={22} />
          </button>
          <span className="header-title">{text.title}</span>
        </div>

        {/* Top Checkmark Circle */}
        <div style={{ textAlign: 'center', margin: '14px 0 20px 0' }}>
          <div style={{
            width: '48px',
            height: '48px',
            borderRadius: 'var(--radius-full)',
            backgroundColor: '#edf5f0',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--color-brand)',
            marginBottom: '10px'
          }}>
            <Check size={26} strokeWidth={2.8} />
          </div>

          <h2 style={{ fontSize: '26px', fontWeight: 800, color: 'var(--color-ink)', marginBottom: '4px' }}>
            {text.received(formatAmount(amount))}
          </h2>
          <p style={{ fontSize: '13px', color: 'var(--color-ink-muted)' }}>
            {text.updated}
          </p>
        </div>

        {/* Clean White Receipt Card */}
        <div className="card" style={{ padding: '18px 20px', marginBottom: '16px' }}>
          <div style={{ marginBottom: '10px' }}>
            <span className="pill-badge green" style={{ fontSize: '10px' }}>
              {text.badge}
            </span>
          </div>

          <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--color-ink)', marginBottom: '2px' }}>
            {customerName}
          </div>
          <div style={{ fontSize: '26px', fontWeight: 800, color: 'var(--color-brand)', marginBottom: '16px' }}>
            ₹{formatAmount(amount)}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--color-ink-muted)' }}>{text.method}</span>
              <span style={{ fontWeight: 600, color: 'var(--color-ink)' }}>{methodLabel}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--color-ink-muted)' }}>{text.recorded}</span>
              <span style={{ fontWeight: 600, color: 'var(--color-ink)' }}>{dateTime}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--color-ink-muted)' }}>{text.previous}</span>
              <span style={{ fontWeight: 600, color: 'var(--color-ink)' }}>₹{formatAmount(prevBalance)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--color-ink-muted)' }}>{text.remaining}</span>
              <span style={{ fontWeight: 700, color: '#bd3939' }}>₹{formatAmount(stillToCollect)}</span>
            </div>
          </div>

          <div style={{
            marginTop: '16px',
            paddingTop: '12px',
            borderTop: '1px dashed var(--color-border)',
            fontSize: '11px',
            color: 'var(--color-ink-muted)',
            textAlign: 'center'
          }}>
            {text.receipt} {receiptNo} • {dynamicShopName}
          </div>
        </div>

        {/* Promise cross-check alert banner */}
        <div
          onClick={onReviewPromise}
          style={{
            backgroundColor: 'var(--color-amber-soft)',
            border: '1px solid var(--color-amber-border)',
            borderRadius: 'var(--radius-lg)',
            padding: '14px 16px',
            cursor: 'pointer'
          }}
        >
          <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-amber-text)', marginBottom: '2px' }}>
            {text.promiseQuestion}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--color-ink-muted)', lineHeight: 1.4, marginBottom: '6px' }}>
            {text.promiseText(customerFirstName, formatAmount(amount))}
          </div>
          <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-amber-text)', display: 'flex', alignItems: 'center', gap: '4px' }}>
            {text.reviewPromise} <ArrowRight size={13} />
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '16px' }}>
        <button className="btn-primary" onClick={onShareReceipt} type="button">
          {text.share}
        </button>
        <button className="btn-secondary" onClick={onBack} type="button">
          {text.back(customerFirstName)}
        </button>
      </div>
    </div>
  );
}
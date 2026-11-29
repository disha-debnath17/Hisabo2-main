import React, { useEffect, useState } from 'react';
import { ArrowLeft, Phone } from 'lucide-react';
import { API_BASE, apiFetch } from '../services/api';

export default function MorePromisesScreen({
  onBack,
  onSelectCustomer,
  storageKey = 'hisaab_promises_cache'
}) {
  const [filter, setFilter] = useState('all'); // 'all', 'payments', 'pickups'
  const [reminderLang, setReminderLang] = useState(() => {
    const savedLang = localStorage.getItem('app_lang');
    return ['en', 'bn', 'hi'].includes(savedLang) ? savedLang : 'en';
  });
  const [paymentAmounts, setPaymentAmounts] = useState({});
  const [promises, setPromises] = useState(() => {
    try {
      const cached = localStorage.getItem(storageKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (error) {
      console.error('Failed to read cached promises:', error);
    }
    return [];
  });

  useEffect(() => {
    try {
      const cached = JSON.parse(localStorage.getItem(storageKey) || '[]');
      setPromises(Array.isArray(cached) ? cached : []);
    } catch (error) {
      console.error('Failed to read cached promises:', error);
      setPromises([]);
    }
  }, [storageKey]);

  useEffect(() => {
    if (promises.length > 0) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(promises));
      } catch (error) {
        console.error('Failed to save cached promises:', error);
      }
    }
  }, [promises, storageKey]);

  useEffect(() => {
    apiFetch(`${API_BASE}/promises`)
      .then((response) => {
        if (!response.ok) throw new Error('Failed to fetch promises');
        return response.json();
      })
      .then((data) => {
        const list = data?.promises || data || [];
        if (!Array.isArray(list)) throw new Error('Invalid promise response');
        if (list.length > 0) {
          setPromises(list);
          try {
            localStorage.setItem(storageKey, JSON.stringify(list));
          } catch (error) {
            console.error('Failed to save cached promises:', error);
          }
        }
      })
      .catch((error) => console.error('Using cached promises:', error));
  }, [storageKey]);

  const parseDueDate = (value) => {
    if (!value) return null;
    const text = String(value).trim().toLowerCase();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (text === 'today') return today;
    if (text === 'tomorrow') {
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      return tomorrow;
    }
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  };
  const isToday = (value) => {
    const date = parseDueDate(value);
    return Boolean(date && date.toDateString() === new Date().toDateString());
  };
  const isTomorrow = (value) => {
    const date = parseDueDate(value);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return Boolean(date && date.toDateString() === tomorrow.toDateString());
  };
  const getPromiseName = (promise) =>
    promise.customerName || promise.name || promise.customerId?.name || 'Customer';
  const getPromisePhone = (promise) => promise.phone || promise.customerId?.phone || '';
  const formatAmount = (amount) => (Number(amount) || 0).toLocaleString('en-IN');
  const pendingPromises = promises.filter((promise) =>
    String(promise.status || '').toLowerCase() !== 'paid' && Number(promise.amount) !== 0
  );
  const todayPromises = pendingPromises.filter((promise) => isToday(promise.dueDate));
  const tomorrowPromises = pendingPromises.filter((promise) => isTomorrow(promise.dueDate));
  const nextUpcomingPromise = tomorrowPromises[0] || pendingPromises.find((promise) => {
    const date = parseDueDate(promise.dueDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date && date > today;
  });
  const totalTodaySum = todayPromises.reduce((sum, promise) => sum + (Number(promise.amount) || 0), 0);
  const reminderMessages = {
    en: {
      reminder: (name, amount) => `Reminder: ${name} is scheduled to return ₹${amount} today.`,
      total: (count, total) => `Total ${count} customers have payments due today (Total: ₹${total}).`,
      tomorrow: (name, amount) => `No payments due today. Upcoming tomorrow: ${name} (₹${amount})`,
      upcoming: (name, amount) => `No payments due today. Upcoming: ${name} (₹${amount})`,
      settled: 'All settled! No pending reminders.',
      noToday: 'No payments due today.'
    },
    bn: {
      reminder: (name, amount) => `মনে করিয়ে দেওয়া হচ্ছে: ${name} আজ ₹${amount} ফেরত দেওয়ার কথা দিয়েছেন।`,
      total: (count, total) => `আজ মোট ${count} জন কাস্টমারের থেকে ₹${total} পাওয়ার কথা।`,
      tomorrow: (name, amount) => `আজ কোনো বাকি আদায় নেই। কালকের তারিখ রয়েছে: ${name} (₹${amount})`,
      upcoming: (name, amount) => `আজ কোনো বাকি আদায় নেই। পরবর্তী বাকি: ${name} (₹${amount})`,
      settled: 'সব মিটে গেছে! কোনো বাকি মনে করিয়ে দেওয়ার নেই।',
      noToday: 'আজ কোনো পেমেন্ট বাকি নেই।'
    },
    hi: {
      reminder: (name, amount) => `याद दिलाना: ${name} ने आज ₹${amount} वापस करने का वादा किया है।`,
      total: (count, total) => `आज कुल ${count} ग्राहकों से ₹${total} मिलने हैं।`,
      tomorrow: (name, amount) => `आज कोई पेमेंट ड्यू नहीं है। कल की तारीख है: ${name} (₹${amount})`,
      upcoming: (name, amount) => `आज कोई पेमेंट ड्यू नहीं है। अगली तारीख: ${name} (₹${amount})`,
      settled: 'सब भुगतान हो गया! कोई रिमाइंडर बाकी नहीं है।',
      noToday: 'आज कोई पेमेंट ड्यू नहीं है।'
    }
  };

  const handlePayment = async (promise) => {
    const paymentAmount = Number(paymentAmounts[promise._id || getPromiseName(promise)]);
    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) return;

    const remainingAmount = Math.max(0, Number(promise.amount) - paymentAmount);
    const status = remainingAmount === 0 ? 'paid' : String(promise.status || 'pending').toLowerCase();
    const updatedPromises = promises.map((item) =>
      item === promise || (item._id && item._id === promise._id)
        ? { ...item, amount: remainingAmount, status }
        : item
    );
    setPromises(updatedPromises);
    setPaymentAmounts((current) => {
      const next = { ...current };
      delete next[promise._id || getPromiseName(promise)];
      return next;
    });

    if (promise._id && !promise._id.startsWith('local_')) {
      try {
        let response = await apiFetch(`${API_BASE}/promises/${promise._id}/pay`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ remainingAmount, status })
        });
        if (response.status === 404) {
          response = await apiFetch(`${API_BASE}/promises/${promise._id}/payment`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ amount: paymentAmount })
          });
        }
        if (!response.ok) throw new Error('Failed to record promise payment');
      } catch (error) {
        console.error('Payment sync error:', error);
      }
    }
  };

  return (
    <div className="screen-content" style={{ justifyContent: 'space-between' }}>
      <div>
        <div className="header-bar">
          <button className="icon-btn" onClick={onBack}>
            <ArrowLeft size={22} />
          </button>
          <span className="header-title">More promises</span>
        </div>

        <h1 className="screen-title" style={{ fontSize: '24px', marginBottom: '4px' }}>
          No loose ends.
        </h1>
        <p className="screen-subtitle" style={{ marginBottom: '14px' }}>
          Overdue payments and upcoming shop pickups.
        </p>

        {/* Filter Pills */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
          {['all', 'payments', 'pickups'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              style={{
                border: 'none',
                borderRadius: 'var(--radius-full)',
                padding: '6px 14px',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                backgroundColor: filter === f ? '#d8e6dc' : '#ede8de',
                color: filter === f ? 'var(--color-brand)' : 'var(--color-ink-muted)',
                textTransform: 'capitalize'
              }}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="card" style={{ padding: '14px 16px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '4px', marginBottom: '8px' }}>
            {[{ key: 'en', label: 'EN' }, { key: 'bn', label: 'BN' }, { key: 'hi', label: 'HI' }].map(({ key, label }) => (
              <button
                key={key}
                type="button"
                onClick={() => setReminderLang(key)}
                style={{
                  border: 'none',
                  borderRadius: 'var(--radius-full)',
                  padding: '4px 8px',
                  fontSize: '10px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  backgroundColor: reminderLang === key ? '#d8e6dc' : '#ede8de',
                  color: reminderLang === key ? 'var(--color-brand)' : 'var(--color-ink-muted)'
                }}
              >
                {label}
              </button>
            ))}
          </div>
          {todayPromises.length > 0 ? (
            <>
              {todayPromises.map((promise, index) => (
                <div
                  key={promise._id || `${getPromiseName(promise)}-${index}`}
                  style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-ink)', marginBottom: '4px' }}
                >
                  {reminderMessages[reminderLang].reminder(getPromiseName(promise), formatAmount(promise.amount))}
                </div>
              ))}
              <div style={{ fontSize: '12px', color: 'var(--color-ink-muted)', marginBottom: '8px' }}>
                {reminderMessages[reminderLang].total(todayPromises.length, formatAmount(totalTodaySum))}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {todayPromises.map((promise, index) => {
                  const key = promise._id || getPromiseName(promise);
                  const phone = getPromisePhone(promise);
                  return (
                    <div
                      key={promise._id || `${getPromiseName(promise)}-actions-${index}`}
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600, color: 'var(--color-ink)' }}>
                        {getPromiseName(promise)}
                        {phone && (
                          <a
                            href={`tel:${phone}`}
                            aria-label={`Call ${getPromiseName(promise)}`}
                            style={{ display: 'flex', alignItems: 'center', gap: '3px', color: 'var(--color-brand)', textDecoration: 'none' }}
                          >
                            <Phone size={13} />
                            Call
                          </a>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <input
                          type="number"
                          min="0"
                          value={paymentAmounts[key] || ''}
                          onChange={(event) => setPaymentAmounts((current) => ({ ...current, [key]: event.target.value }))}
                          placeholder="Pay amount"
                          aria-label={`Payment amount for ${getPromiseName(promise)}`}
                          style={{ width: '86px', padding: '5px 7px', border: '1px solid #ede8de', borderRadius: 'var(--radius-full)', fontSize: '11px' }}
                        />
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => handlePayment(promise)}
                          style={{ minHeight: '30px', padding: '4px 10px', fontSize: '11px' }}
                        >
                          Pay
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : nextUpcomingPromise ? (
            <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-ink)' }}>
              {tomorrowPromises.length > 0
                ? reminderMessages[reminderLang].tomorrow(getPromiseName(nextUpcomingPromise), formatAmount(nextUpcomingPromise.amount))
                : reminderMessages[reminderLang].upcoming(getPromiseName(nextUpcomingPromise), formatAmount(nextUpcomingPromise.amount))}
            </div>
          ) : (
            <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-ink)' }}>
              {pendingPromises.length === 0 ? reminderMessages[reminderLang].settled : reminderMessages[reminderLang].noToday}
            </div>
          )}
        </div>

        {/* Section 1: OVERDUE • 2 */}
        {filter !== 'pickups' && (
          <div style={{ marginBottom: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-red-text)', letterSpacing: '0.04em' }}>
                OVERDUE • 2
              </span>
              <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-ink-muted)' }}>
                Follow up kindly
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div className="card" style={{ padding: '12px 16px', marginBottom: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-ink)' }}>
                    Dev Kumar
                  </span>
                  <span style={{ fontSize: '16px', fontWeight: 800, color: '#bd3939' }}>
                    ₹400
                  </span>
                </div>
                <span className="pill-badge red" style={{ fontSize: '10px' }}>
                  Was due 16 Nov • payment
                </span>
              </div>

              <div className="card" style={{ padding: '12px 16px', marginBottom: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-ink)' }}>
                    Farida Khan
                  </span>
                  <span style={{ fontSize: '16px', fontWeight: 800, color: '#bd3939' }}>
                    ₹650
                  </span>
                </div>
                <span className="pill-badge red" style={{ fontSize: '10px' }}>
                  Was due 15 Nov • payment
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Section 2: TOMORROW • 18 NOV */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-ink-muted)', letterSpacing: '0.04em' }}>
              TOMORROW • 18 NOV
            </span>
            <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-ink-muted)' }}>
              2 of 4 upcoming
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {filter !== 'payments' && (
              <div className="card" style={{ padding: '12px 16px', marginBottom: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-ink)' }}>
                    Iqbal Ansari
                  </span>
                  <span className="pill-badge green" style={{ fontSize: '10px' }}>
                    Pickup
                  </span>
                </div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-ink)', marginBottom: '2px' }}>
                  Collect 2 bags of rice
                </div>
                <div style={{ fontSize: '11px', color: 'var(--color-ink-muted)' }}>
                  18 Nov • 10:00 AM • goods reserved
                </div>
              </div>
            )}

            {filter !== 'pickups' && (
              <div className="card" style={{ padding: '12px 16px', marginBottom: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-ink)' }}>
                    Sunita Shah
                  </span>
                  <span style={{ fontSize: '16px', fontWeight: 800, color: 'var(--color-ink)' }}>
                    ₹500
                  </span>
                </div>
                <div style={{ fontSize: '11px', color: 'var(--color-ink-muted)' }}>
                  18 Nov • 6:00 PM • payment promise
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div style={{ marginTop: '20px' }}>
        <button className="btn-secondary" onClick={onBack}>
          Back to today's promises
        </button>
      </div>
    </div>
  );
}

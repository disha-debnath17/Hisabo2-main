import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, MessageCircle, MessageSquare, Phone } from 'lucide-react';
import { translations } from '../data/translations';
import { API_BASE, api, apiFetch } from '../services/api';
import { classifyPromiseDueDate, parsePromiseDueDate, startOfLocalDay } from '../utils/promiseDates';
import { 
  triggerDirectMessage, 
  formatReminderAmount 
} from '../utils/whatsappReminder';

export default function PromiseTrackerScreen({
  lang = 'en',
  promisesToday = [],
  storageKey = 'hisaab_promises_cache',
  shopName = '',
  shopUpiId = '',
  onBack,
  onSelectPromise,
  onViewMorePromises,
  onNavigateReminder
}) {
  const t = translations[lang] || translations.en;
  const [tab, setTab] = useState('today'); 
  const [reminderLang, setReminderLang] = useState(lang);
  const [paymentAmounts, setPaymentAmounts] = useState({});
  const [paymentSubmittingId, setPaymentSubmittingId] = useState('');
  const [paymentError, setPaymentError] = useState('');
  const [openReminderFor, setOpenReminderFor] = useState('');
  const [headerReminderOpen, setHeaderReminderOpen] = useState(false);
  const paymentMutationVersionRef = useRef(0);

  useEffect(() => {
    setReminderLang(lang);
  }, [lang]);

  useEffect(() => {
    if (Array.isArray(promisesToday) && promisesToday.length > 0) {
      setPromises(promisesToday);
    }
  }, [promisesToday]);

  const [promises, setPromises] = useState(() => {
    try {
      const cached = localStorage.getItem(storageKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error('Failed to read cache:', e);
    }
    return Array.isArray(promisesToday) && promisesToday.length > 0 ? promisesToday : [];
  });

  useEffect(() => {
    if (promises.length > 0) {
      localStorage.setItem(storageKey, JSON.stringify(promises));
    }
  }, [promises, storageKey]);

  useEffect(() => {
    let cancelled = false;
    const mutationVersionAtStart = paymentMutationVersionRef.current;
    const synchronizePromises = async () => {
      let cachedPromises;
      try {
        cachedPromises = JSON.parse(localStorage.getItem(storageKey) || 'null');
      } catch (error) {
        console.error('Failed to parse cached promises:', error);
      }
      const localPromises = Array.isArray(cachedPromises)
        ? cachedPromises
        : Array.isArray(promisesToday) ? promisesToday : [];
      let reconciledPromises = localPromises;

      for (const promise of localPromises.filter((item) => String(item._id || '').startsWith('local_'))) {
        try {
          const response = await api.createPromise(promise);
          if (response?.promise) {
            reconciledPromises = reconciledPromises.map((item) =>
              item._id === promise._id ? response.promise : item
            );
          }
        } catch (error) {
          console.error('Failed to sync local promise:', error);
        }
      }

      try {
        const serverPromises = await api.getPromises();
        if (serverPromises.length > 0) {
          const pendingLocalPromises = reconciledPromises.filter((item) =>
            String(item._id || '').startsWith('local_') &&
            !serverPromises.some((serverPromise) => serverPromise.clientPromiseId === item._id)
          );
          reconciledPromises = [...serverPromises, ...pendingLocalPromises];
        }
      } catch (error) {
        console.error('Failed to fetch promises; keeping local cache:', error);
      }

      if (!cancelled && paymentMutationVersionRef.current === mutationVersionAtStart) {
        setPromises(reconciledPromises);
        if (reconciledPromises.length > 0) {
          localStorage.setItem(storageKey, JSON.stringify(reconciledPromises));
        }
      }
    };

    synchronizePromises();
    return () => {
      cancelled = true;
    };
  }, [promisesToday, storageKey]);

  const todayStart = startOfLocalDay(new Date());
  const tomorrowStart = new Date(todayStart);
  tomorrowStart.setDate(tomorrowStart.getDate() + 1);
  const parseDueDate = (value) => parsePromiseDueDate(value, todayStart);
  const getDueCategory = (value) => classifyPromiseDueDate(value, todayStart);
  const isToday = (value) => getDueCategory(value) === 'today';
  const isTomorrow = (value) => parseDueDate(value)?.getTime() === tomorrowStart.getTime();

  const categorizedPromises = promises.reduce(
    (categories, promise) => {
      const status = String(promise.status || '').toLowerCase();
      if (status === 'cancelled') return categories;
      if (status === 'paid' || Number(promise.amount) === 0) {
        categories.paid.push(promise);
        return categories;
      }

      categories.all.push(promise);
      const dueCategory = getDueCategory(promise.dueDate);
      if (dueCategory === 'today') {
        categories.today.push(promise);
      } else if (dueCategory === 'overdue') {
        categories.overdue.push(promise);
      } else {
        categories.upcoming.push(promise);
      }
      return categories;
    },
    { today: [], overdue: [], upcoming: [], paid: [], all: [] }
  );

  const todayPromises = categorizedPromises.today;
  const totalTodaySum = todayPromises.reduce((sum, promise) => sum + (Number(promise.amount) || 0), 0);
  const currentPromises = categorizedPromises[tab] || [];
  const headerReminderPromises = currentPromises.filter((promise) =>
    !['paid', 'cancelled'].includes(String(promise.status || '').toLowerCase()) &&
    Number(promise.amount) > 0
  );

  const getPromiseName = (promise) =>
    promise.customerName || promise.name || promise.customerId?.name || 'Customer';
    
  const formatAmount = (amount) => {
    return formatReminderAmount ? formatReminderAmount(amount) : (Number(amount) || 0).toLocaleString('en-IN');
  };

  const getPromisePhone = (promise) => promise.phone || promise.customerId?.phone || '';

  // সেন্ট্রাল রিমাইন্ডার ট্রিগার (WhatsApp, Call, SMS)
  const handleReminderAction = async (promise, channel = 'whatsapp') => {
    const phone = getPromisePhone(promise);
    const promiseName = getPromiseName(promise);
    const storeTitle = shopName || 'Hisaab Kitaab Store';

    try {
      await triggerDirectMessage({
        customer: { name: promiseName, phone },
        amount: promise.amount,
        dueDate: promise.dueDate,
        shopName: storeTitle,
        channel,
        lang: reminderLang
      });

      if (channel === 'whatsapp' && onNavigateReminder) {
        onNavigateReminder(promise);
      }
    } catch (e) {
      console.error('Failed to trigger reminder action:', e);
    }
  };

  const handleReschedule = async (promise) => {
    const currentParsed = parseDueDate(promise.dueDate) || new Date();
    currentParsed.setDate(currentParsed.getDate() + 1);

    const updatedList = promises.map((item) =>
      (item._id && item._id === promise._id) || item === promise
        ? { ...item, dueDate: currentParsed.toISOString() }
        : item
    );

    setPromises(updatedList);
    localStorage.setItem(storageKey, JSON.stringify(updatedList));

    if (promise._id && !promise._id.startsWith('local_')) {
      try {
        const response = await apiFetch(`${API_BASE}/promises/${promise._id}/reschedule`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ daysToAdd: 1 })
        });
        if (!response.ok) throw new Error('Failed to reschedule');
      } catch (error) {
        console.error('Reschedule sync error:', error);
      }
    }
  };

  const handlePayment = async (promise) => {
    const paymentKey = promise._id || getPromiseName(promise);
    const paymentAmount = Number(paymentAmounts[paymentKey]);
    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
      setPaymentError(t.invalidPaymentAmount);
      return;
    }
    if (paymentSubmittingId) return;

    setPaymentError('');
    setPaymentSubmittingId(paymentKey);
    paymentMutationVersionRef.current += 1;
    try {
      let updatedPromise;
      if (promise._id && !promise._id.startsWith('local_')) {
        const response = await apiFetch(`${API_BASE}/promises/${promise._id}/payment`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount: paymentAmount })
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok || data.success === false || !data.promise) {
          throw new Error(data.message || data.error || t.promisePaymentFailed);
        }
        updatedPromise = {
          ...promise,
          ...data.promise,
          customerName: promise.customerName || data.promise.customerName,
          phone: promise.phone || data.promise.phone
        };
      } else {
        const remainingAmount = Math.max(0, Number(promise.amount) - paymentAmount);
        updatedPromise = {
          ...promise,
          amount: remainingAmount,
          status: remainingAmount === 0 ? 'PAID' : promise.status || 'PENDING'
        };
      }

      const updatedList = promises.map((item) =>
        (item._id && item._id === promise._id) || item === promise
          ? updatedPromise
          : item
      );
      setPromises(updatedList);
      localStorage.setItem(storageKey, JSON.stringify(updatedList));
      setPaymentAmounts((current) => {
        const next = { ...current };
        delete next[paymentKey];
        return next;
      });
    } catch (error) {
      console.error('Payment update failed:', error);
      setPaymentError(t.promisePaymentFailed);
    } finally {
      paymentMutationVersionRef.current += 1;
      setPaymentSubmittingId('');
    }
  };

  return (
    <div
      className="screen-content"
      style={{
        flex: 1,
        width: '100%',
        minHeight: 0,
        overflowY: 'auto',
        paddingBottom: '88px',
        boxSizing: 'border-box'
      }}
    >
      <div className="header-bar" style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
        <button
          onClick={onBack}
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}
          type="button"
          aria-label="Back to home"
        >
          <ArrowLeft size={22} color="var(--color-ink, #1a1f1d)" />
        </button>
        <span className="header-title">{t.promiseTitle}</span>
      </div>

      <h1 className="screen-title" style={{ fontSize: '24px', marginBottom: '4px' }}>
        {t.promiseTagline}
      </h1>
      <p className="screen-subtitle" style={{ marginBottom: '14px' }}>
        {t.promiseSubtitle}
      </p>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: '6px', marginBottom: '16px', overflowX: 'auto', flexShrink: 0 }}>
        <button
          onClick={() => setTab('today')}
          style={{
            border: 'none',
            borderRadius: 'var(--radius-full)',
            padding: '6px 14px',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
            backgroundColor: tab === 'today' ? '#d8e6dc' : '#ede8de',
            color: tab === 'today' ? 'var(--color-brand)' : 'var(--color-ink-muted)'
          }}
        >
          {t.today} • {categorizedPromises.today.length}
        </button>
        <button
          onClick={() => setTab('overdue')}
          style={{
            border: 'none',
            borderRadius: 'var(--radius-full)',
            padding: '6px 14px',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
            backgroundColor: tab === 'overdue' ? 'var(--color-red-soft)' : '#ede8de',
            color: tab === 'overdue' ? 'var(--color-red-text)' : 'var(--color-ink-muted)'
          }}
        >
          {t.overdue} • {categorizedPromises.overdue.length}
        </button>
        <button
          onClick={() => setTab('paid')}
          style={{
            border: 'none',
            borderRadius: 'var(--radius-full)',
            padding: '6px 14px',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
            backgroundColor: tab === 'paid' ? '#d8e6dc' : '#ede8de',
            color: tab === 'paid' ? 'var(--color-brand)' : 'var(--color-ink-muted)'
          }}
        >
          {t.paid} • {categorizedPromises.paid.length}
        </button>
        <button
          onClick={() => setTab('all')}
          style={{
            border: 'none',
            borderRadius: 'var(--radius-full)',
            padding: '6px 14px',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
            backgroundColor: tab === 'all' ? '#d8e6dc' : '#ede8de',
            color: tab === 'all' ? 'var(--color-brand)' : 'var(--color-ink-muted)'
          }}
        >
          {t.all} • {categorizedPromises.all.length}
        </button>
      </div>

      {/* Hero Green Promised Today Card */}
      <div className="card hero-green" style={{ marginBottom: '16px' }}>
        <div className="card-title">{t.promisedToday}</div>
        <div className="big-number">₹{formatAmount(totalTodaySum)}</div>
        <div style={{ fontSize: '12px', color: 'rgba(255, 255, 255, 0.85)' }}>
          {t.promisesNotIncome(todayPromises.length)}
        </div>
      </div>

      {/* Section Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
        <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-ink-muted)', letterSpacing: '0.04em' }}>
          {tab === 'today'
            ? t.sectionToday(new Date().toLocaleDateString(lang === 'bn' ? 'bn-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN', { weekday: 'short', day: 'numeric', month: 'short' }))
            : tab === 'overdue' ? t.sectionOverdue : tab === 'paid' ? t.sectionPaid : t.sectionAll}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            className="btn-link"
            onClick={onViewMorePromises}
            style={{ fontSize: '11px', fontWeight: 700 }}
          >
            {t.seeAllMore}
          </button>
          <button
            type="button"
            aria-expanded={headerReminderOpen}
            onClick={() => setHeaderReminderOpen((open) => !open)}
            style={{
              minHeight: '30px',
              padding: '5px 10px',
              border: 'none',
              borderRadius: 'var(--radius-full)',
              backgroundColor: 'var(--color-brand)',
              color: '#ffffff',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            {t.reminderButton}
          </button>
        </div>
      </div>

      {/* Header Expandable Bulk Reminder Card */}
      {headerReminderOpen && (
        <div className="card" style={{ padding: '10px 12px', marginBottom: '10px' }}>
          {headerReminderPromises.length === 0 ? (
            <div style={{ fontSize: '12px', color: 'var(--color-ink-muted)' }}>
              {t.noPendingReminders}
            </div>
          ) : headerReminderPromises.map((promise, index) => {
            const promiseName = getPromiseName(promise);
            const phone = getPromisePhone(promise);

            return (
              <div
                key={promise._id || `${promiseName}-header-reminder-${index}`}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 0',
                  borderBottom: index < headerReminderPromises.length - 1 ? '1px solid var(--color-border-subtle)' : 'none'
                }}
              >
                <span style={{ flex: '1 1 100%', fontSize: '12px', fontWeight: 700, color: 'var(--color-ink)' }}>
                  {promiseName} · ₹{formatAmount(promise.amount)}
                </span>
                <button
                  type="button"
                  onClick={() => handleReminderAction(promise, 'whatsapp')}
                  style={{ ...reminderActionStyle, backgroundColor: '#f0fdf4', borderColor: '#86efac', color: '#15803d' }}
                >
                  <MessageCircle size={14} /> {t.reminderViaWhatsApp}
                </button>
                {phone ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleReminderAction(promise, 'call')}
                      style={reminderActionStyle}
                    >
                      <Phone size={14} /> {t.reminderViaCall}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReminderAction(promise, 'sms')}
                      style={reminderActionStyle}
                    >
                      <MessageSquare size={14} /> {t.reminderViaSMS}
                    </button>
                  </>
                ) : (
                  <span style={{ fontSize: '11px', color: 'var(--color-red-text)' }}>
                    {t.reminderPhoneRequired}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Promise Items List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px' }}>
        {paymentError && (
          <p role="alert" style={{ margin: 0, color: 'var(--color-red-text)', fontSize: '12px' }}>
            {paymentError}
          </p>
        )}
        {currentPromises.length === 0 ? (
          <div className="card" style={{ padding: '11px 14px', borderRadius: '14px' }}>
            <div style={{ fontSize: '12px', color: 'var(--color-ink-muted)' }}>
              {tab === 'today'
                ? t.noPromisesToday
                : tab === 'overdue'
                  ? t.noOverduePromises
                  : tab === 'paid'
                    ? t.noPaidPromises
                    : t.noPromisesYet}
            </div>
          </div>
        ) : currentPromises.map((promise, index) => {
          const promiseName = getPromiseName(promise);
          const paymentKey = promise._id || promiseName;
          const phone = getPromisePhone(promise);
          const reminderKey = String(promise._id || `${promiseName}-${promise.dueDate}`);
          const dueDate = parseDueDate(promise.dueDate);
          const dateLabel = !dueDate
            ? ''
            : dueDate.toLocaleDateString(lang === 'bn' ? 'bn-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short' });
          const dueCategory = getDueCategory(promise.dueDate);
          const isPaid = String(promise.status || '').toLowerCase() === 'paid' || Number(promise.amount) === 0;
          const cardStyle = tab === 'overdue'
            ? { padding: '16px', backgroundColor: 'var(--color-red-soft)', borderColor: 'var(--color-red-border)' }
            : tab === 'paid'
              ? { padding: '16px' }
              : { padding: '14px 16px', marginBottom: 0, cursor: 'pointer' };

          return (
            <div
              key={promise._id || `${promiseName}-${index}`}
              className="card"
              style={cardStyle}
              onClick={() => onSelectPromise && onSelectPromise(promise)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '4px' }}>
                <div>
                  {(tab === 'overdue' || (tab === 'all' && !isPaid && dueCategory === 'overdue')) && (
                    <span className="pill-badge red" style={{ display: 'inline-block', marginBottom: '4px' }}>
                      {t.overdueDate(dateLabel)}
                    </span>
                  )}
                  {(tab === 'all' && isPaid) && (
                    <span className="pill-badge green" style={{ display: 'inline-block', marginBottom: '4px' }}>
                      {t.paid} • {dateLabel}
                    </span>
                  )}
                  {((tab === 'all' && !isPaid && dueCategory === 'today')) && (
                    <span className="pill-badge green" style={{ display: 'inline-block', marginBottom: '4px' }}>
                      {t.today} • {dateLabel}
                    </span>
                  )}
                  {tab === 'all' && !isPaid && dueCategory === 'upcoming' && (
                    <span className="pill-badge amber" style={{ display: 'inline-block', marginBottom: '4px' }}>
                      {dateLabel}
                    </span>
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-ink)' }}>
                      {promiseName}
                    </div>
                    {phone && (
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          handleReminderAction(promise, 'call');
                        }}
                        aria-label={t.callCustomer(promiseName)}
                        style={{ display: 'flex', alignItems: 'center', gap: '3px', fontSize: '12px', color: 'var(--color-brand)', fontWeight: 700, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                      >
                        <Phone size={13} />
                        {t.call}
                      </button>
                    )}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--color-ink-muted)', marginTop: '2px' }}>
                    {promise.note || t.paymentPromise}
                  </div>
                  {tab === 'overdue' && (
                    <div onClick={(event) => event.stopPropagation()}>
                      <button
                        type="button"
                        aria-expanded={openReminderFor === reminderKey}
                        onClick={() => setOpenReminderFor((current) => current === reminderKey ? '' : reminderKey)}
                        className="btn-secondary"
                        style={{ minHeight: '40px', fontSize: '13px', marginTop: '8px' }}
                      >
                        {t.gentleReminder}
                      </button>
                      {openReminderFor === reminderKey && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '7px' }}>
                          <button
                            type="button"
                            onClick={() => handleReminderAction(promise, 'whatsapp')}
                            aria-label={`${t.reminderViaWhatsApp} — ${promiseName}`}
                            style={{ ...reminderActionStyle, backgroundColor: '#f0fdf4', borderColor: '#86efac', color: '#15803d' }}
                          >
                            <MessageCircle size={14} /> {t.reminderViaWhatsApp}
                          </button>
                          {phone ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleReminderAction(promise, 'call')}
                                aria-label={`${t.reminderViaCall} — ${promiseName}`}
                                style={reminderActionStyle}
                              >
                                <Phone size={14} /> {t.reminderViaCall}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleReminderAction(promise, 'sms')}
                                aria-label={`${t.reminderViaSMS} — ${promiseName}`}
                                style={reminderActionStyle}
                              >
                                <MessageSquare size={14} /> {t.reminderViaSMS}
                              </button>
                            </>
                          ) : (
                            <span style={{ fontSize: '11px', color: 'var(--color-red-text)', alignSelf: 'center' }}>
                              {t.reminderPhoneRequired}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <div style={{ fontSize: '16px', fontWeight: 800, color: tab === 'overdue' ? 'var(--color-red-text)' : 'var(--color-ink)' }}>
                  ₹{formatAmount(promise.amount)}
                </div>
              </div>
              {tab !== 'paid' && !isPaid && (
                <div
                  style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px', marginTop: '10px' }}
                  onClick={(event) => event.stopPropagation()}
                >
                  <input
                    type="number"
                    min="0"
                    value={paymentAmounts[paymentKey] || ''}
                    onChange={(event) => {
                      setPaymentError('');
                      setPaymentAmounts((current) => ({
                        ...current,
                        [paymentKey]: event.target.value
                      }));
                    }}
                    placeholder={t.paymentAmount}
                    aria-label={`${t.paymentAmount} — ${promiseName}`}
                    style={{ minWidth: 0, width: '110px', padding: '6px 8px', border: '1px solid #ede8de', borderRadius: 'var(--radius-full)', fontSize: '12px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handlePayment(promise)}
                    disabled={Boolean(paymentSubmittingId)}
                    style={{
                      minHeight: '32px',
                      padding: '4px 10px',
                      fontSize: '11px',
                      fontWeight: 700,
                      color: '#ffffff',
                      backgroundColor: 'var(--color-brand)',
                      border: 'none',
                      borderRadius: 'var(--radius-full)',
                      cursor: paymentSubmittingId ? 'wait' : 'pointer',
                      opacity: paymentSubmittingId ? 0.7 : 1,
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {t.pay}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReschedule(promise)}
                    style={{
                      padding: '6px 9px',
                      fontSize: '11px',
                      fontWeight: 700,
                      color: 'var(--color-ink)',
                      backgroundColor: 'var(--color-amber-soft)',
                      border: 'none',
                      borderRadius: 'var(--radius-full)',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {t.rescheduleOneDay}
                  </button>
                </div>
              )}
              {tab === 'today' && (
                <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', marginTop: '6px' }}>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      if (onSelectPromise) onSelectPromise(promise);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '3px',
                      padding: 0,
                      border: 'none',
                      background: 'transparent',
                      color: 'var(--color-brand)',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    {t.view} <ArrowRight size={13} />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const reminderActionStyle = {
  minHeight: '32px',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '4px',
  padding: '5px 9px',
  border: '1px solid var(--color-border)',
  borderRadius: 'var(--radius-full)',
  backgroundColor: '#ffffff',
  color: 'var(--color-brand)',
  fontSize: '11px',
  fontWeight: 700,
  textDecoration: 'none',
  whiteSpace: 'nowrap',
  cursor: 'pointer'
};
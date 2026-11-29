import React, { useState, useEffect } from 'react';
import {
  Mic, Edit3, ArrowRight, ArrowUpRight, ArrowDownLeft, Clock,
  Wallet, TrendingUp, UserPlus, BookOpen
} from 'lucide-react';
import { findPendingPromiseDueToday } from '../utils/promiseDates';
import { API_BASE } from '../services/api';

const getLocalDateString = (d = new Date()) => {
  const dateObj = new Date(d);
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const initialsOf = (name) =>
  String(name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase();

export default function HomeScreen({
  data = {},
  lang = 'en',
  translations = {},
  onNavigate,
  onRecordVoice,
  onManualEntry,
  onOpenSettings,
  onLogout,
  onRefreshData
}) {
  const { shop = {}, stats = {}, customers = [], promises = [] } = data;
  const t = translations?.[lang] || translations?.en || {};
  const locale = lang === 'bn' ? 'bn-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';

  const [ownerName, setOwnerName] = useState(() => localStorage.getItem('shop_owner_name') || '');
  const [shopName, setShopName] = useState(() => localStorage.getItem('shop_name') || '');
  const [monthlyStats, setMonthlyStats] = useState(null);

  useEffect(() => {
    if (typeof onRefreshData === 'function') {
      onRefreshData();
    }

    const fetchMonthlyData = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_BASE}/stats/monthly`, {
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {})
          }
        });
        const json = await res.json();
        if (json && json.success) {
          setMonthlyStats(json.data);
        }
      } catch (err) {
        console.error('Monthly stats fetch error:', err);
      }
    };

    fetchMonthlyData();
  }, []);

  useEffect(() => {
    const savedOwner = localStorage.getItem('shop_owner_name');
    const savedShop = localStorage.getItem('shop_name');
    if (savedOwner) setOwnerName(savedOwner);
    if (savedShop) setShopName(savedShop);
  }, [shop]);

  const customerList = Array.isArray(customers) ? customers : [];
  const customerCount = customerList.length;
  const todayStr = getLocalDateString(new Date());

  let totalToCollect = 0;
  let receivedToday = 0;
  let udhaarToday = 0;

  if (customerCount > 0) {
    totalToCollect = customerList.reduce(
      (sum, c) => sum + (Number(c.balance) > 0 ? Number(c.balance) : 0),
      0
    );

    let txReceived = 0;
    let txUdhaar = 0;
    let hasTxData = false;

    customerList.forEach((c) => {
      if (Array.isArray(c.transactions)) {
        c.transactions.forEach((tr) => {
          const trDateStr = tr.date ? getLocalDateString(tr.date) : todayStr;
          if (trDateStr === todayStr) {
            hasTxData = true;
            const tp = String(tr.type || '').toUpperCase();
            if (['RECEIVE', 'GOT', 'PAYMENT'].includes(tp)) {
              txReceived += Number(tr.amount || 0);
            } else if (['GIVE', 'UDHAAR'].includes(tp)) {
              txUdhaar += Number(tr.amount || 0);
            }
          }
        });
      }
    });

    const statReceived = Number(stats?.receivedToday) || 0;
    const statUdhaar = Number(stats?.udhaarToday) || 0;

    receivedToday = hasTxData ? Math.max(txReceived, statReceived) : statReceived;
    const grossUdhaarToday = hasTxData ? Math.max(txUdhaar, statUdhaar) : statUdhaar;
    udhaarToday = Math.max(0, grossUdhaarToday - receivedToday);
  }

  const todayPromise = findPendingPromiseDueToday(promises);
  const pendingPromises = (Array.isArray(promises) ? promises : [])
    .filter((p) => String(p.status || 'pending').toLowerCase() !== 'paid')
    .sort((a, b) => new Date(a.dueDate || 0) - new Date(b.dueDate || 0));

  const debtors = customerList.filter((c) => Number(c.balance) > 0);
  const topDebtors = debtors.slice(0, 6);

  const monthSales = Number(monthlyStats?.totalSales || 0);
  const monthReceived = Number(monthlyStats?.totalReceived || 0);
  const monthMax = Math.max(monthSales, monthReceived, 1);

  const fmt = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;
  const todayLabel = new Date().toLocaleDateString(locale, {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });

  const formatDue = (dueDate) => {
    if (!dueDate) return '';
    const parsed = new Date(dueDate);
    if (Number.isNaN(parsed.getTime())) return String(dueDate);
    if (getLocalDateString(parsed) === todayStr) return t.today || 'Today';
    return parsed.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
  };

  const go = (screen) => onNavigate && onNavigate(screen);

  return (
    <div className="screen-content home-screen">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="header-title">
            {t.greeting ? t.greeting(ownerName || 'Friend') : `Namaste, ${ownerName || 'Friend'}.`}
          </h1>
          <p className="screen-subtitle">{shopName || 'My Kirana Store'} · {todayLabel}</p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              if (typeof onManualEntry === 'function') onManualEntry();
              else go('customer_khata');
            }}
          >
            <Edit3 size={15} />
            <span>{t.manualEntry || 'Manual entry'}</span>
          </button>
          <button type="button" className="btn-secondary" onClick={() => go('add_customer')}>
            <UserPlus size={15} />
            <span>{t.addCustomer || 'Add customer'}</span>
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              if (typeof onRecordVoice === 'function') onRecordVoice();
              else go('shop_memory');
            }}
          >
            <Mic size={15} />
            <span>{t.recordShopMemory || 'Record a shop memory'}</span>
          </button>
        </div>
      </div>

      {/* Stat row */}
      <div className="stat-grid">
        <div
          className="stat-card featured selectable-card"
          role="button"
          tabIndex={0}
          onClick={() => go('customer_khata')}
          onKeyDown={(e) => { if (e.key === 'Enter') go('customer_khata'); }}
        >
          <div className="stat-top">
            <span className="stat-label">{t.customersOwe || 'Customers owe you'}</span>
            <span className="icon-chip green"><Wallet size={16} /></span>
          </div>
          <div className="stat-value negative">{fmt(totalToCollect)}</div>
          <div className="stat-hint flex items-center justify-between">
            <span>{t.acrossCustomers ? t.acrossCustomers(customerCount) : `Across ${customerCount} customers`}</span>
            <span className="btn-link" style={{ fontSize: 12 }}>{t.viewKhata || 'View khata'} →</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">{t.receivedToday || 'Received today'}</span>
            <span className="icon-chip green"><ArrowDownLeft size={16} /></span>
          </div>
          <div className="stat-value positive">{fmt(receivedToday)}</div>
          <div className="stat-hint">{t.paymentsReceived || 'Payments collected'}</div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">{t.udhaarToday || 'Udhaar today'}</span>
            <span className="icon-chip red"><ArrowUpRight size={16} /></span>
          </div>
          <div className="stat-value">{fmt(udhaarToday)}</div>
          <div className="stat-hint">{t.creditGivenToday || 'Credit given today'}</div>
        </div>

        <div
          className="stat-card selectable-card"
          role="button"
          tabIndex={0}
          onClick={() => go('promise_tracker')}
          onKeyDown={(e) => { if (e.key === 'Enter') go('promise_tracker'); }}
        >
          <div className="stat-top">
            <span className="stat-label">{t.promisesToday || 'Promises due today'}</span>
            <span className="icon-chip amber"><Clock size={16} /></span>
          </div>
          <div className="stat-value">{todayPromise ? fmt(todayPromise.amount) : fmt(0)}</div>
          <div className="stat-hint">
            {todayPromise ? todayPromise.customerName : (t.noPromisesToday || 'No promises due today.')}
          </div>
        </div>
      </div>

      {/* Main grid */}
      <div className="home-grid">
        {/* Outstanding by customer */}
        <div className="card home-main-card">
          <div className="card-header">
            <span className="card-title">{t.outstandingByCustomer || 'Outstanding by customer'}</span>
            <span className="badge red">{debtors.length} {t.withBalance || 'with balance'}</span>
          </div>

          {topDebtors.length === 0 ? (
            <div className="card-body" style={{ textAlign: 'center', padding: '36px 24px' }}>
              <span className="icon-chip green" style={{ width: 44, height: 44, margin: '0 auto 10px' }}>
                <BookOpen size={20} />
              </span>
              <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>
                {t.noOutstanding || 'No outstanding balances. All settled.'}
              </div>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 14 }}>
                {t.addCustomersHint || 'Add customers as they visit, and their udhaar will appear here.'}
              </p>
              <button type="button" className="btn-secondary" onClick={() => go('add_customer')}>
                <UserPlus size={15} /> {t.addCustomer || 'Add customer'}
              </button>
            </div>
          ) : (
            <>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>{t.customerName || 'Customer'}</th>
                      <th style={{ width: '26%' }}>{t.shareOfTotal || 'Share of total'}</th>
                      <th className="num">{t.balance || 'Balance'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topDebtors.map((customer) => {
                      const share = totalToCollect > 0 ? Math.round((Number(customer.balance) / totalToCollect) * 100) : 0;
                      return (
                        <tr
                          key={customer.id || customer._id}
                          className="row-link"
                          onClick={() => go('customer_khata')}
                        >
                          <td>
                            <div className="flex items-center gap-2">
                              <span className="avatar">{initialsOf(customer.name)}</span>
                              <div>
                                <div style={{ fontWeight: 600 }}>{customer.name}</div>
                                {customer.phone && (
                                  <div className="muted" style={{ fontSize: 12 }}>{customer.phone}</div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td>
                            <div className="flex items-center gap-2">
                              <div className="meter" style={{ flex: 1 }}>
                                <div className="meter-fill red" style={{ width: `${share}%` }} />
                              </div>
                              <span className="muted" style={{ fontSize: 12, width: 34, textAlign: 'right' }}>{share}%</span>
                            </div>
                          </td>
                          <td className="num amount-neg">{fmt(customer.balance)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="card-footer">
                <button type="button" className="btn-link" onClick={() => go('customer_khata')}>
                  {t.viewAllCustomers || 'View all customers'} <ArrowRight size={13} style={{ verticalAlign: '-2px' }} />
                </button>
              </div>
            </>
          )}
        </div>

        {/* Side column */}
        <div className="home-side">
          {/* This month */}
          <div className="card">
            <div className="flex items-center gap-2" style={{ marginBottom: 14 }}>
              <span className="icon-chip info"><TrendingUp size={16} /></span>
              <span className="card-title">{t.thisMonth || 'This month'}</span>
            </div>

            <div className="space-y-2">
              <div>
                <div className="flex items-center justify-between" style={{ fontSize: 13, marginBottom: 5 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>{t.thisMonthSales || 'Udhaar given'}</span>
                  <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(monthSales)}</strong>
                </div>
                <div className="meter"><div className="meter-fill red" style={{ width: `${(monthSales / monthMax) * 100}%` }} /></div>
              </div>
              <div>
                <div className="flex items-center justify-between" style={{ fontSize: 13, marginBottom: 5 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>{t.totalRecovered || 'Recovered'}</span>
                  <strong style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--accent)' }}>{fmt(monthReceived)}</strong>
                </div>
                <div className="meter"><div className="meter-fill" style={{ width: `${(monthReceived / monthMax) * 100}%` }} /></div>
              </div>
            </div>

            <div style={{ marginTop: 12, fontSize: 12, color: 'var(--text-muted)' }}>
              {Number(monthlyStats?.totalTransactions || 0)} {t.transactions || 'transactions'} · {t.seeDailyOverview || 'See your daily overview'}
            </div>
          </div>

          {/* Promises */}
          <div className="card home-promises-card">
            <div className="card-header">
              <span className="card-title">{t.pendingPromises || 'Pending promises'}</span>
              <span className="badge amber">{pendingPromises.length}</span>
            </div>
            <div className="card-body" style={{ paddingTop: 6, paddingBottom: 6 }}>
              {pendingPromises.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', padding: '8px 0' }}>
                  {t.noPromisesToday || 'No promises due today.'}
                </p>
              ) : (
                pendingPromises.slice(0, 4).map((p) => (
                  <div key={p._id || `${p.customerName}-${p.amount}`} className="list-row">
                    <div className="flex items-center gap-2" style={{ minWidth: 0 }}>
                      <span className="avatar" style={{ background: 'var(--warning-soft)', color: 'var(--warning)' }}>
                        {initialsOf(p.customerName)}
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {p.customerName}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{formatDue(p.dueDate)}</div>
                      </div>
                    </div>
                    <span className="amount-neg" style={{ fontSize: 13 }}>{fmt(p.amount)}</span>
                  </div>
                ))
              )}
            </div>
            <div className="card-footer">
              <button type="button" className="btn-link" onClick={() => go('promise_tracker')}>
                {t.viewAllPromises || 'View all promises'} <ArrowRight size={13} style={{ verticalAlign: '-2px' }} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
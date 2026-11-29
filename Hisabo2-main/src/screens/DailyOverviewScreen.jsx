import React from 'react';
import { ArrowLeft } from 'lucide-react';

export default function DailyOverviewScreen({ stats = {}, onBack }) {
 
  const receivedToday = stats.receivedToday ?? 3200;
  const udhaarToday = stats.udhaarToday ?? 2150;
  const totalToCollect = stats.totalToCollect ?? 18450;
  const openingBalance = totalToCollect + receivedToday - udhaarToday;

  
  const todayDateStr = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  
  const chartDays = [
    { day: 'Wed', cash: 40, udhaar: 25 },
    { day: 'Thu', cash: 50, udhaar: 35 },
    { day: 'Fri', cash: 35, udhaar: 20 },
    { day: 'Sat', cash: 65, udhaar: 40 },
    { day: 'Sun', cash: 45, udhaar: 30 },
    { day: 'Mon', cash: 55, udhaar: 35 },
    { day: 'Today', cash: 85, udhaar: 50, current: true },
  ];

  return (
    <div className="screen-content" style={{ justifyContent: 'space-between' }}>
      <div>
        <div className="header-bar">
          <button className="icon-btn" onClick={onBack}>
            <ArrowLeft size={22} />
          </button>
          <span className="header-title">Daily overview</span>
        </div>

        <h1 className="screen-title" style={{ fontSize: '24px', marginBottom: '2px' }}>
          A clear picture of today.
        </h1>
        <div style={{ fontSize: '13px', color: 'var(--color-ink-muted)', marginBottom: '16px' }}>
          {todayDateStr}
        </div>

        {/* Hero Received Card */}
        <div className="card hero-green" style={{ marginBottom: '14px' }}>
          <div className="card-title">Payments received</div>
          <div className="big-number">₹{receivedToday.toLocaleString('en-IN')}</div>
          <div style={{ fontSize: '12px', color: 'rgba(255, 255, 255, 0.85)' }}>
            Recorded payments • cash + digital
          </div>
        </div>

        {/* Breakdown Card */}
        <div className="card" style={{ padding: '16px', marginBottom: '14px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--color-ink-muted)' }}>Opening amount to collect</span>
              <span style={{ fontWeight: 600, color: 'var(--color-ink)' }}>₹{openingBalance.toLocaleString('en-IN')}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--color-ink-muted)' }}>Udhaar added today</span>
              <span style={{ fontWeight: 700, color: '#bd3939' }}>+ ₹{udhaarToday.toLocaleString('en-IN')}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--color-ink-muted)' }}>Payments received</span>
              <span style={{ fontWeight: 700, color: 'var(--color-brand)' }}>- ₹{receivedToday.toLocaleString('en-IN')}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '6px', borderTop: '1px solid var(--color-border)' }}>
              <span style={{ fontWeight: 700, color: 'var(--color-ink)' }}>Amount still to collect</span>
              <span style={{ fontWeight: 800, color: 'var(--color-brand)' }}>₹{totalToCollect.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        {/* 7 Days Cash vs Udhaar Chart */}
        <div className="card" style={{ padding: '16px', marginBottom: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-ink-muted)' }}>
              Last 7 days trend
            </span>
            <div style={{ display: 'flex', gap: '8px', fontSize: '11px', fontWeight: 600 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--color-brand)' }}>
                <span style={{ width: '8px', height: '8px', backgroundColor: 'var(--color-brand)', borderRadius: '2px' }}></span>
                Cash
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#bd3939' }}>
                <span style={{ width: '8px', height: '8px', backgroundColor: '#bd3939', borderRadius: '2px' }}></span>
                Udhaar
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', height: '100px', padding: '0 4px 10px 4px' }}>
            {chartDays.map((d, i) => (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '3px', height: '80px' }}>
                  {/* Cash Bar */}
                  <div style={{
                    width: '8px',
                    height: `${d.cash}px`,
                    backgroundColor: d.current ? 'var(--color-brand)' : '#a3c9be',
                    borderRadius: '2px 2px 0 0'
                  }} />
                  {/* Udhaar Bar */}
                  <div style={{
                    width: '8px',
                    height: `${d.udhaar}px`,
                    backgroundColor: d.current ? '#bd3939' : '#e8b8b8',
                    borderRadius: '2px 2px 0 0'
                  }} />
                </div>
                <span style={{ fontSize: '10px', color: 'var(--color-ink-muted)', fontWeight: d.current ? 700 : 500 }}>
                  {d.day}
                </span>
              </div>
            ))}
          </div>

          <div style={{ textAlign: 'right', fontSize: '13px', fontWeight: 800, color: 'var(--color-brand)' }}>
            Today: ₹{receivedToday.toLocaleString('en-IN')}
          </div>
        </div>

        {/* Quick Stats Grid */}
        <div style={{
          backgroundColor: 'var(--color-amber-soft)',
          borderRadius: 'var(--radius-lg)',
          padding: '12px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
          fontSize: '12px',
          marginBottom: '14px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--color-amber-text)', fontWeight: 600 }}>Payment promises due</span>
            <span style={{ fontWeight: 800, color: 'var(--color-ink)' }}>Active follow-ups</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--color-amber-text)', fontWeight: 600 }}>Total customers in khata</span>
            <span style={{ fontWeight: 800, color: 'var(--color-ink)' }}>{stats.customerCount ?? 0}</span>
          </div>
        </div>

        <p style={{ fontSize: '11px', color: 'var(--color-ink-muted)', lineHeight: 1.45, padding: '0 4px' }}>
          Based on recorded khata entries, not total shop sales or profit. Promises aren't counted as income.
        </p>
      </div>

      <div style={{ marginTop: '16px' }}>
        <button className="btn-secondary" onClick={onBack}>
          Back to home
        </button>
      </div>
    </div>
  );
}
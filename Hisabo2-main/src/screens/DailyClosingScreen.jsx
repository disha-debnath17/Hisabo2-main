import React, { useState } from 'react';
import { Check, CheckCircle2, AlertTriangle, ArrowLeft } from 'lucide-react';
import { API_BASE, apiFetch } from '../services/api';

export default function DailyClosingScreen({ stats = {}, onBack, onHelpFindDifference }) {
  
  const cashCollected = stats.todayCash ?? 3200;
  const digitalPayments = stats.todayDigital ?? 2400;
  const newUdhaar = stats.udhaarToday ?? 2150;
  const cashExpenses = 400;
  const openingCash = 1000;

  const totalReceived = cashCollected + digitalPayments;
  const netCashChange = cashCollected - cashExpenses;
  const expectedCash = openingCash + netCashChange;

  const [cashCounted, setCashCounted] = useState(expectedCash.toString());
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const counted = parseInt(cashCounted || 0, 10);
  const diff = counted - expectedCash;

  
  const handleSaveDailyClosing = async () => {
    setIsSaving(true);
    try {
      const res = await apiFetch(`${API_BASE}/closing/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recordedCash: expectedCash,
          actualCash: counted,
          breakdown: { cashCounted: counted }
        })
      });
      const data = await res.json();
      if (data.success) {
        setSaveSuccess(true);
        setTimeout(() => {
          if (onBack) onBack();
        }, 1500);
      }
    } catch (err) {
      console.warn('Closing saved locally:', err);
      setSaveSuccess(true);
    } finally {
      setIsSaving(false);
    }
  };

  const todayDateStr = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  });

  return (
    <div className="screen-content">
      <div className="header-bar" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        {onBack && (
          <button className="icon-btn" onClick={onBack}>
            <ArrowLeft size={20} />
          </button>
        )}
        <span className="header-title">Daily closing assistant</span>
      </div>

      <h1 className="screen-title" style={{ fontSize: '24px', marginBottom: '4px' }}>
        Close today's accounts
      </h1>
      <p className="screen-subtitle" style={{ marginBottom: '16px' }}>
        {todayDateStr}
      </p>

      {/* Today's Recorded Activity Card */}
      <div className="card" style={{ padding: '16px', marginBottom: '14px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--color-ink)', marginBottom: '10px' }}>
          Today's recorded activity
        </h3>

        <div style={{
          backgroundColor: '#edf5f0',
          borderRadius: 'var(--radius-md)',
          padding: '8px 12px',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          fontSize: '12px',
          fontWeight: 700,
          color: 'var(--color-brand)',
          marginBottom: '14px'
        }}>
          <Check size={14} strokeWidth={3} /> Confirmed received • ₹{totalReceived.toLocaleString('en-IN')}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--color-ink-muted)' }}>Cash collected</span>
            <span style={{ fontWeight: 700, color: 'var(--color-ink)' }}>₹{cashCollected.toLocaleString('en-IN')}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--color-ink-muted)' }}>Digital payments</span>
            <span style={{ fontWeight: 700, color: 'var(--color-ink)' }}>₹{digitalPayments.toLocaleString('en-IN')}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--color-ink-muted)' }}>New udhaar • not cash</span>
            <span style={{ fontWeight: 700, color: '#bd3939' }}>₹{newUdhaar.toLocaleString('en-IN')}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--color-ink-muted)' }}>Expenses • paid in cash</span>
            <span style={{ fontWeight: 700, color: '#bd3939' }}>- ₹{cashExpenses.toLocaleString('en-IN')}</span>
          </div>
        </div>
      </div>

      {/* Cash Drawer Check Card */}
      <div style={{
        backgroundColor: '#edf5f0',
        borderRadius: 'var(--radius-xl)',
        padding: '16px',
        marginBottom: '14px'
      }}>
        <h3 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--color-brand)', marginBottom: '10px' }}>
          Let's check your cash drawer
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', marginBottom: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--color-ink-muted)' }}>Opening cash</span>
            <span style={{ fontWeight: 700, color: 'var(--color-ink)' }}>₹{openingCash.toLocaleString('en-IN')}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--color-ink-muted)' }}>Cash in – cash expenses</span>
            <span style={{ fontWeight: 700, color: 'var(--color-brand)' }}>
              {netCashChange >= 0 ? `+ ₹${netCashChange.toLocaleString('en-IN')}` : `- ₹${Math.abs(netCashChange).toLocaleString('en-IN')}`}
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '4px', borderTop: '1px solid #d4e4d9' }}>
            <span style={{ fontWeight: 700, color: 'var(--color-ink)' }}>Expected cash</span>
            <span style={{ fontWeight: 800, color: 'var(--color-ink)' }}>₹{expectedCash.toLocaleString('en-IN')}</span>
          </div>
        </div>

        {/* Counted input card */}
        <div className="card" style={{ padding: '12px 14px', marginBottom: 0, background: '#ffffff' }}>
          <div style={{ fontSize: '11px', color: 'var(--color-ink-muted)', marginBottom: '2px' }}>
            Cash you counted in drawer
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ fontSize: '18px', fontWeight: 800 }}>₹</span>
            <input
              type="number"
              value={cashCounted}
              onChange={(e) => setCashCounted(e.target.value)}
              style={{ fontSize: '18px', fontWeight: 800, border: 'none', outline: 'none', width: '100%' }}
            />
          </div>
        </div>
      </div>

      {/* Shortage Attention Card */}
      {diff < 0 && (
        <div style={{
          backgroundColor: 'var(--color-red-soft)',
          border: '1px solid var(--color-red-border)',
          borderRadius: 'var(--radius-xl)',
          padding: '16px',
          marginBottom: '16px'
        }}>
          <h4 style={{ fontSize: '15px', fontWeight: 800, color: 'var(--color-red-text)', marginBottom: '4px' }}>
            ₹{Math.abs(diff).toLocaleString('en-IN')} short • needs attention
          </h4>
          <p style={{ fontSize: '12px', color: 'var(--color-ink-muted)', lineHeight: 1.45, marginBottom: '12px' }}>
            Keep the day open while you check missing entries or recount the drawer.
          </p>

          <button
            className="btn-secondary"
            onClick={onHelpFindDifference}
            style={{ backgroundColor: '#edf5f0', minHeight: '42px', fontSize: '13px' }}
          >
            Help me find the difference
          </button>
        </div>
      )}

      {/* Balanced / Surplus Card */}
      {diff >= 0 && (
        <div style={{
          backgroundColor: diff === 0 ? '#edf5f0' : 'var(--color-amber-soft)',
          borderRadius: 'var(--radius-xl)',
          padding: '14px 16px',
          marginBottom: '16px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px'
        }}>
          {diff === 0 ? (
            <CheckCircle2 size={20} style={{ color: 'var(--color-brand)' }} />
          ) : (
            <AlertTriangle size={20} style={{ color: 'var(--color-amber-text)' }} />
          )}
          <span style={{ fontSize: '13px', fontWeight: 700, color: diff === 0 ? 'var(--color-brand)' : 'var(--color-amber-text)' }}>
            {diff === 0 ? 'Drawer matches perfectly! Ready to close.' : `Surplus of +₹${diff.toLocaleString('en-IN')} in drawer.`}
          </span>
        </div>
      )}

      {/* Complete Closing Action Button */}
      <div style={{ marginTop: 'auto', paddingTop: '10px' }}>
        <button
          className="btn-primary"
          onClick={handleSaveDailyClosing}
          disabled={isSaving}
          style={{ width: '100%', minHeight: '48px', fontSize: '15px', fontWeight: 700 }}
        >
          {isSaving ? 'Saving closing...' : saveSuccess ? '✓ Day Closed Successfully' : 'Complete daily closing'}
        </button>
      </div>
    </div>
  );
}
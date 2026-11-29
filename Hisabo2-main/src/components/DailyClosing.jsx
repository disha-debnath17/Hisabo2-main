import React, { useState, useEffect } from 'react';
import { DollarSign, AlertCircle, CheckCircle2 } from 'lucide-react';
import { API_BASE, apiFetch } from '../services/api';

export default function DailyClosing({ onClose }) {
  const [recordedCash, setRecordedCash] = useState(0);
  const [loading, setLoading] = useState(true);
  const [denominations, setDenominations] = useState({
    500: 0,
    200: 0,
    100: 0,
    50: 0,
    20: 0,
    10: 0,
    coins: 0
  });

  useEffect(() => {
    apiFetch(`${API_BASE}/closing/today-cash`)
      .then(res => res.json())
      .then(data => {
        if (data.success) setRecordedCash(data.recordedCash);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleCountChange = (denom, val) => {
    setDenominations(prev => ({
      ...prev,
      [denom]: Math.max(0, parseInt(val) || 0)
    }));
  };

  const actualCash = Object.entries(denominations).reduce((sum, [denom, count]) => {
    return sum + (denom === 'coins' ? count : parseInt(denom) * count);
  }, 0);

  const difference = actualCash - recordedCash;
  const isShortage = difference < 0;
  const isExact = difference === 0;

  const handleCompleteClosing = async () => {
    try {
      const res = await apiFetch(`${API_BASE}/closing/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recordedCash,
          actualCash,
          breakdown: denominations
        })
      });
      const data = await res.json();
      if (data.success) {
        alert('✅ Daily closing record saved in MongoDB!');
        if (onClose) onClose();
      }
    } catch (err) {
      alert('❌ Failed to save closing: ' + err.message);
    }
  };

  return (
    <div className="p-4 rounded-2xl border" style={{ backgroundColor: '#fbf9f4', borderColor: '#e5efe8' }}>
      <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: '#e5efe8' }}>
        <div className="flex items-center gap-2">
          <DollarSign size={20} style={{ color: '#135d47' }} />
          <h3 className="font-semibold text-lg" style={{ color: '#1b2e25' }}>Daily Cash Closing</h3>
        </div>
        {onClose && (
          <button onClick={onClose} className="text-sm font-medium text-gray-500 hover:text-gray-700">
            Close
          </button>
        )}
      </div>

      {loading ? (
        <div className="py-8 text-center text-xs text-gray-500">Calculating today's cash...</div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 my-4">
            {[500, 200, 100, 50, 20, 10].map(d => (
              <div key={d} className="flex items-center justify-between p-2 rounded-lg bg-white border" style={{ borderColor: '#e5efe8' }}>
                <span className="text-xs font-semibold" style={{ color: '#1b2e25' }}>₹{d}</span>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={denominations[d] || ''}
                  onChange={(e) => handleCountChange(d, e.target.value)}
                  className="w-16 text-right px-2 py-1 text-sm border rounded bg-transparent focus:outline-none"
                  style={{ borderColor: '#e5efe8' }}
                />
              </div>
            ))}
            <div className="col-span-2 flex items-center justify-between p-2 rounded-lg bg-white border" style={{ borderColor: '#e5efe8' }}>
              <span className="text-xs font-semibold" style={{ color: '#1b2e25' }}>Coins Total (₹)</span>
              <input
                type="number"
                min="0"
                placeholder="0"
                value={denominations.coins || ''}
                onChange={(e) => handleCountChange('coins', e.target.value)}
                className="w-24 text-right px-2 py-1 text-sm border rounded bg-transparent focus:outline-none"
                style={{ borderColor: '#e5efe8' }}
              />
            </div>
          </div>

          <div
            className="p-3 rounded-xl border mb-4"
            style={{
              backgroundColor: isExact ? '#e5efe8' : isShortage ? '#feeceb' : '#fef4db',
              borderColor: isExact ? '#135d47' : isShortage ? '#e05347' : '#d99b26'
            }}
          >
            <div className="flex items-center justify-between text-xs font-medium">
              <span>App Recorded: ₹{recordedCash}</span>
              <span>Drawer Count: ₹{actualCash}</span>
            </div>
            <div className="mt-2 flex items-center gap-1.5 font-bold text-sm">
              {isExact ? (
                <>
                  <CheckCircle2 size={16} style={{ color: '#135d47' }} />
                  <span style={{ color: '#135d47' }}>Exact Match! Cash drawer is balanced.</span>
                </>
              ) : isShortage ? (
                <>
                  <AlertCircle size={16} style={{ color: '#e05347' }} />
                  <span style={{ color: '#e05347' }}>Shortage of ₹{Math.abs(difference)} detected.</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={16} style={{ color: '#d99b26' }} />
                  <span style={{ color: '#d99b26' }}>Surplus of +₹{difference} in drawer.</span>
                </>
              )}
            </div>
          </div>

          <button
            onClick={handleCompleteClosing}
            className="w-full py-2.5 rounded-xl font-medium text-white transition shadow-sm"
            style={{ backgroundColor: '#135d47' }}
          >
            Complete Daily Closing
          </button>
        </>
      )}
    </div>
  );
}
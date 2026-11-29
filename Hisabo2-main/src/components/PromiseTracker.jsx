import React, { useState, useEffect } from 'react';
import { Clock, Calendar } from 'lucide-react';
import { API_BASE, apiFetch } from '../services/api';

export default function PromiseTracker() {
  const [promises, setPromises] = useState([]);
  const [activeTab, setActiveTab] = useState('today');
  const [loading, setLoading] = useState(true);

  const fetchPromises = () => {
    apiFetch(`${API_BASE}/promises`)
      .then(res => res.json())
      .then(data => {
        if (data.success) setPromises(data.promises);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchPromises();
  }, []);

  const handleReschedule = async (id) => {
    try {
      const res = await apiFetch(`${API_BASE}/promises/${id}/reschedule`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ daysToAdd: 1 })
      });
      const data = await res.json();
      if (data.success) {
        fetchPromises();
      }
    } catch (err) {
      console.error('Failed to reschedule:', err);
    }
  };

  const handlePayment = async (id) => {
    const enteredAmount = window.prompt('Enter payment amount');
    if (enteredAmount === null) return;

    const amount = Number(enteredAmount);
    if (!Number.isFinite(amount) || amount <= 0) return;

    try {
      const res = await apiFetch(`${API_BASE}/promises/${id}/payment`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount })
      });
      const data = await res.json();
      if (data.success) {
        fetchPromises();
      }
    } catch (err) {
      console.error('Failed to record payment:', err);
    }
  };

  const todayStr = new Date().toDateString();

  const categorized = promises.reduce(
    (acc, p) => {
      if (p.status === 'PAID' || Number(p.amount) === 0) {
        acc.paid.push(p);
        return acc;
      }

      const pDate = new Date(p.dueDate);
      const pDateStr = pDate.toDateString();

      if (pDateStr === todayStr) {
        acc.today.push(p);
      } else if (pDate < new Date()) {
        acc.overdue.push(p);
      } else {
        acc.upcoming.push(p);
      }
      return acc;
    },
    { today: [], overdue: [], upcoming: [], paid: [] }
  );

  const currentList = categorized[activeTab] || [];

  return (
    <div className="p-4 rounded-2xl border" style={{ backgroundColor: '#fbf9f4', borderColor: '#e5efe8' }}>
      <div className="flex items-center gap-2 mb-3">
        <Clock size={18} style={{ color: '#135d47' }} />
        <h3 className="font-semibold text-base" style={{ color: '#1b2e25' }}>Promise & Follow-up Tracker</h3>
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ backgroundColor: '#feeceb', color: '#e05347' }}>
          {categorized.overdue.length} Overdue
        </span>
      </div>

      <div className="flex gap-2 p-1 rounded-xl mb-3 border" style={{ backgroundColor: '#e5efe8', borderColor: '#e5efe8' }}>
        {[
          { key: 'today', label: `Today (${categorized.today.length})` },
          { key: 'overdue', label: `Overdue (${categorized.overdue.length})` },
          { key: 'upcoming', label: `Upcoming (${categorized.upcoming.length})` },
          { key: 'paid', label: `Paid (${categorized.paid.length})` }
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className="flex-1 py-1.5 text-xs font-semibold rounded-lg transition"
            style={{
              backgroundColor: activeTab === tab.key ? '#ffffff' : 'transparent',
              color: activeTab === tab.key ? '#135d47' : '#1b2e25',
              boxShadow: activeTab === tab.key ? '0 1px 2px rgba(0,0,0,0.05)' : 'none'
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-6 text-xs text-gray-500">Loading promises from MongoDB...</div>
      ) : currentList.length === 0 ? (
        <div className="text-center py-6 text-xs text-gray-500">No promises in this category.</div>
      ) : (
        <div className="space-y-2">
          {currentList.map(p => (
            <div
              key={p._id}
              className="p-3 rounded-xl border bg-white"
              style={{
                borderColor: activeTab === 'overdue' ? '#feeceb' : '#e5efe8'
              }}
            >
              {activeTab === 'overdue' && (
                <div className="mb-2 rounded-lg px-2 py-1.5 text-[11px] font-semibold" style={{ backgroundColor: '#feeceb', color: '#e05347' }}>
                  Payment Overdue: {p.customerName} promised to pay ₹{p.amount} by {new Date(p.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}, but the payment has not been received yet.
                </div>
              )}
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-1.5">
                    <h4 className="font-semibold text-sm" style={{ color: '#1b2e25' }}>{p.customerName}</h4>
                    {p.phone && (
                      <a
                        href={`tel:${p.phone}`}
                        aria-label={`Call ${p.customerName}`}
                        className="text-xs"
                        style={{ color: '#135d47' }}
                      >
                        &#128222;
                      </a>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5 text-xs text-gray-500">
                    <Calendar size={12} />
                    <span>{new Date(p.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="font-bold text-sm block" style={{ color: activeTab === 'overdue' ? '#e05347' : '#135d47' }}>
                    ₹{p.amount}
                  </span>
                  {activeTab !== 'paid' && (
                    <div className="flex gap-1 justify-end">
                      <button
                        onClick={() => handleReschedule(p._id)}
                        className="text-[11px] font-semibold mt-1 px-2 py-0.5 rounded transition hover:opacity-80 active:scale-95"
                        style={{ backgroundColor: '#fef4db', color: '#1b2e25' }}
                      >
                        +1 Day Reschedule
                      </button>
                      <button
                        onClick={() => handlePayment(p._id)}
                        className="text-[11px] font-semibold mt-1 px-2 py-0.5 rounded transition hover:opacity-80 active:scale-95"
                        style={{ backgroundColor: '#e5efe8', color: '#135d47' }}
                      >
                        Pay
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
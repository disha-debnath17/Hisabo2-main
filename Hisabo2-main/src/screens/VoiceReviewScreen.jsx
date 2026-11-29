import React, { useState } from 'react';
import { ArrowLeft, Check, Trash2, User, CreditCard, Calendar } from 'lucide-react';
import { api } from '../services/api';

export default function VoiceReviewScreen({
  pendingEntries = [],
  onBack,
  onEntriesSaved,
  lang = 'en'
}) {
  const [entries, setEntries] = useState(
    pendingEntries.filter((item) => Number(item.amount) > 0)
  );
  const [submitting, setSubmitting] = useState(false);

  const handleRemove = (index) => {
    setEntries((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpdate = (index, field, value) => {
    setEntries((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const handleConfirmAll = async () => {
    if (entries.length === 0) return;
    setSubmitting(true);
    try {
      for (const entry of entries) {
        await api.commitShopMemory({
          customerName: entry.customerName || 'Customer',
          transactions: [
            {
              amount: Number(entry.amount),
              type: entry.type || 'GIVE',
              note: entry.note || 'Voice entry'
            }
          ]
        });
      }
      if (onEntriesSaved) onEntriesSaved();
      onBack();
    } catch (err) {
      console.error('Failed to commit voice review items:', err);
      alert('এন্ট্রি সেভ করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', backgroundColor: '#faf9f5' }}>
      {/* Top Header */}
      <div style={{ display: 'flex', alignItems: 'center', padding: '12px 16px', backgroundColor: '#ffffff', borderBottom: '1px solid #e2e8f0', gap: '12px' }}>
        <button
          type="button"
          onClick={onBack}
          style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <h2 style={{ fontSize: '16px', fontWeight: 800, margin: 0, color: '#1a1f1d' }}>AI Review Centre</h2>
          <div style={{ fontSize: '12px', color: '#68736d', fontWeight: 600 }}>{entries.length} pending review</div>
        </div>
      </div>

      {/* Review List */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {entries.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 16px', color: '#68736d', fontSize: '13px' }}>
            কোনো পেন্ডিং রিভিউ নেই। নতুন লেনদেন যোগ করতে মাইক চেপে বলুন।
          </div>
        ) : (
          entries.map((item, idx) => (
            <div
              key={idx}
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '14px',
                padding: '14px',
                border: '1px solid #e2e8f0',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{
                  padding: '3px 8px',
                  borderRadius: '6px',
                  fontSize: '11px',
                  fontWeight: 800,
                  backgroundColor: item.type === 'RECEIVE' ? '#edf5f0' : '#fee2e2',
                  color: item.type === 'RECEIVE' ? '#135d47' : '#bd3939'
                }}>
                  {item.type === 'RECEIVE' ? 'পেমেন্ট (GOT)' : 'বাকি (GAVE)'}
                </span>

                <button
                  type="button"
                  onClick={() => handleRemove(idx)}
                  style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '4px' }}
                >
                  <Trash2 size={16} />
                </button>
              </div>

              {/* Editable Name & Amount */}
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  value={item.customerName || ''}
                  onChange={(e) => handleUpdate(idx, 'customerName', e.target.value)}
                  placeholder="Customer Name"
                  style={{ flex: 1, padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                />
                <input
                  type="number"
                  value={item.amount || ''}
                  onChange={(e) => handleUpdate(idx, 'amount', e.target.value)}
                  placeholder="Amount"
                  style={{ width: '90px', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', fontWeight: 700 }}
                />
              </div>

              {/* Note */}
              <input
                type="text"
                value={item.note || ''}
                onChange={(e) => handleUpdate(idx, 'note', e.target.value)}
                placeholder="Note / items"
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', boxSizing: 'border-box' }}
              />
            </div>
          ))
        )}
      </div>

      {/* Confirm All Button */}
      {entries.length > 0 && (
        <div style={{ padding: '12px 16px', backgroundColor: '#ffffff', borderTop: '1px solid #e2e8f0' }}>
          <button
            type="button"
            disabled={submitting}
            onClick={handleConfirmAll}
            style={{
              width: '100%',
              height: '46px',
              backgroundColor: '#135d47',
              color: '#ffffff',
              border: 'none',
              borderRadius: '12px',
              fontSize: '14px',
              fontWeight: 800,
              cursor: submitting ? 'wait' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px'
            }}
          >
            <Check size={18} />
            {submitting ? 'সেভ হচ্ছে...' : `সব নিশ্চিত করুন (${entries.length})`}
          </button>
        </div>
      )}
    </div>
  );
}
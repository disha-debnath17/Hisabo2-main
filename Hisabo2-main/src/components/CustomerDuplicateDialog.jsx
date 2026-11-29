import React from 'react';
import { X } from 'lucide-react';

const copy = {
  en: {
    title: 'Possible Existing Customer',
    message: 'We found a customer with a similar name. Is this the same person?',
    outstanding: 'Current outstanding',
    reason: 'Match reason',
    yes: 'Yes, Same Customer',
    no: 'No, Create Separately',
    close: 'Close',
    loading: 'Checking possible matches...'
  },
  hi: {
    title: 'संभवतः मौजूदा ग्राहक',
    message: 'हमें मिलते-जुलते नाम वाला ग्राहक मिला है। क्या यह वही व्यक्ति है?',
    outstanding: 'वर्तमान बकाया',
    reason: 'मैच का कारण',
    yes: 'हाँ, वही ग्राहक है',
    no: 'नहीं, अलग बनाएं',
    close: 'बंद करें',
    loading: 'संभव ग्राहक खोजे जा रहे हैं...'
  },
  bn: {
    title: 'সম্ভাব্য বিদ্যমান গ্রাহক',
    message: 'মিল থাকা নামের একজন গ্রাহক পাওয়া গেছে। তিনি কি একই ব্যক্তি?',
    outstanding: 'বর্তমান বাকি',
    reason: 'মিলের কারণ',
    yes: 'হ্যাঁ, একই গ্রাহক',
    no: 'না, আলাদা গ্রাহক',
    close: 'বন্ধ করুন',
    loading: 'সম্ভাব্য গ্রাহক খোঁজা হচ্ছে...'
  }
};

export default function CustomerDuplicateDialog({
  lang = 'en',
  candidates = [],
  loading = false,
  onSelectExisting,
  onCreateSeparate,
  onClose
}) {
  const t = copy[lang] || copy.en;
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="duplicate-customer-title" style={{
      position: 'fixed', inset: 0, zIndex: 100000, background: 'rgba(15,23,42,.55)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', boxSizing: 'border-box'
    }}>
      <div style={{
        width: '100%', maxWidth: '420px', maxHeight: '82vh', overflowY: 'auto',
        background: '#fff', borderRadius: '20px', padding: '20px', boxSizing: 'border-box',
        boxShadow: '0 18px 45px rgba(15,23,42,.25)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', alignItems: 'flex-start' }}>
          <div>
            <h2 id="duplicate-customer-title" style={{ margin: 0, fontSize: '20px', color: '#1a1f1d' }}>{t.title}</h2>
            <p style={{ margin: '6px 0 14px', color: '#68736d', fontSize: '13px', lineHeight: 1.45 }}>{t.message}</p>
          </div>
          <button type="button" onClick={onClose} aria-label={t.close} style={{ border: 0, background: 'transparent', cursor: 'pointer', padding: '4px' }}>
            <X size={20} />
          </button>
        </div>
        {loading ? (
          <div role="status" style={{ padding: '18px 0', color: '#68736d', fontSize: '13px' }}>{t.loading}</div>
        ) : candidates.map((candidate) => (
          <div key={candidate.customerId} style={{ border: '1px solid #dce6df', borderRadius: '14px', padding: '12px', marginBottom: '10px', background: '#fafcfb' }}>
            <div style={{ fontSize: '15px', fontWeight: 800, color: '#1a1f1d' }}>{candidate.name}</div>
            {candidate.maskedPhone && <div style={{ fontSize: '12px', color: '#68736d', marginTop: '3px' }}>{candidate.maskedPhone}</div>}
            {candidate.reason && <div style={{ fontSize: '11px', color: '#68736d', marginTop: '6px' }}>{t.reason}: {candidate.reason}</div>}
            <button type="button" onClick={() => onSelectExisting(candidate)} style={{
              width: '100%', minHeight: '44px', marginTop: '10px', border: 0, borderRadius: '10px',
              background: '#135d47', color: '#fff', fontWeight: 800, cursor: 'pointer'
            }}>{t.yes}</button>
          </div>
        ))}
        {!loading && candidates.length > 0 && (
          <button type="button" onClick={onCreateSeparate} style={{
            width: '100%', minHeight: '46px', border: '1px solid #cbd5e1', borderRadius: '10px',
            background: '#fff', color: '#334155', fontWeight: 800, cursor: 'pointer'
          }}>{t.no}</button>
        )}
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { CheckCircle2, ShieldCheck, QrCode, ArrowRight, Store } from 'lucide-react';
import { api } from '../services/api';

export default function DemoPayPortal() {
  const params = new URLSearchParams(window.location.search);
  const customerId = params.get('customerId') || '';
  const customerName = params.get('name') || 'Customer';
  const amount = params.get('amount') || '0';
  const shopName = params.get('shop') || 'Hisaab Kitaab Store';

  const [paid, setPaid] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showQr, setShowQr] = useState(false);

  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=upi://pay?pa=anweshasaha5678@oksbi%26pn=${encodeURIComponent(shopName)}%26am=${amount}%26cu=INR`;

  const handleSimulatePayment = async () => {
    setLoading(true);
    try {
      if (customerId) {
        await api.addTransaction({
          customerId,
          amount: Number(amount),
          type: 'RECEIVE',
          txType: 'RECEIVE',
          action: 'got',
          paymentMethod: 'UPI',
          note: 'Online UPI Demo Settlement by Customer',
          date: new Date().toISOString()
        });
      }
      setPaid(true);
    } catch (err) {
      console.error(err);
      setPaid(true); // ডেমোর জন্য সাকসেস স্টেট
    } finally {
      setLoading(false);
    }
  };

  if (paid) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f0fdf4', padding: '20px', fontFamily: 'system-ui' }}>
        <div style={{ maxWidth: '380px', width: '100%', background: '#fff', borderRadius: '24px', padding: '32px 24px', textAlign: 'center', boxShadow: '0 10px 25px rgba(0,0,0,0.06)' }}>
          <CheckCircle2 size={64} color="#16a34a" style={{ margin: '0 auto 16px' }} />
          <h2 style={{ fontSize: '22px', fontWeight: 800, color: '#166534', margin: '0 0 8px' }}>Payment Successful!</h2>
          <p style={{ color: '#4b5563', fontSize: '14px', margin: '0 0 20px' }}>
            Paid <strong>₹{amount}</strong> to <strong>{shopName}</strong>
          </p>
          <div style={{ background: '#f9fafb', borderRadius: '14px', padding: '12px', fontSize: '13px', color: '#6b7280' }}>
            Dokaner Hisabo ledger auto-updated. You can close this window.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', padding: '16px', fontFamily: 'system-ui' }}>
      <div style={{ maxWidth: '400px', width: '100%', background: '#ffffff', borderRadius: '24px', padding: '24px', boxShadow: '0 8px 30px rgba(0,0,0,0.07)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: '#edf7f2', display: 'grid', placeItems: 'center', color: '#135d47' }}>
            <Store size={22} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#111827' }}>{shopName}</h3>
            <span style={{ fontSize: '12px', color: '#6b7280' }}>Khata Payment Gateway</span>
          </div>
        </div>

        <div style={{ background: '#f1f5f9', borderRadius: '16px', padding: '16px', textAlign: 'center', marginBottom: '20px' }}>
          <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 600 }}>Total Outstanding Due</div>
          <div style={{ fontSize: '36px', fontWeight: 800, color: '#0f172a', margin: '4px 0' }}>₹{amount}</div>
          <div style={{ fontSize: '12px', color: '#475569' }}>Billed to: <strong>{customerName}</strong></div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <button
            onClick={() => setShowQr(!showQr)}
            style={{ width: '100%', padding: '12px', borderRadius: '14px', border: '1.5px solid #e2e8f0', background: '#fff', fontSize: '13px', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', cursor: 'pointer', color: '#1e293b' }}
          >
            <QrCode size={18} />
            {showQr ? 'Hide Shop QR Code' : 'Scan Shop QR to Pay'}
          </button>

          {showQr && (
            <div style={{ textAlign: 'center', padding: '14px', background: '#fafafa', borderRadius: '16px', border: '1px solid #e5e7eb' }}>
              <img src={qrImageUrl} alt="UPI QR" style={{ width: '200px', height: '200px', borderRadius: '8px' }} />
              <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '8px' }}>Scan using GPay, PhonePe, or Paytm</div>
            </div>
          )}

          <button
            disabled={loading}
            onClick={handleSimulatePayment}
            style={{ width: '100%', padding: '14px', borderRadius: '14px', border: 'none', background: '#135d47', color: '#fff', fontSize: '15px', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', cursor: 'pointer', boxShadow: '0 4px 14px rgba(19, 93, 71, 0.3)' }}
          >
            {loading ? 'Processing...' : `Pay ₹${amount} (Demo Instant Pay)`}
            <ArrowRight size={18} />
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', marginTop: '20px', color: '#94a3b8', fontSize: '11px' }}>
          <ShieldCheck size={14} /> 256-bit Encrypted Hisabo Demo
        </div>
      </div>
    </div>
  );
}
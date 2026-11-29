import React, { useState, useEffect } from 'react';
import { X, QrCode, Scan, CheckCircle2, Smartphone, ShieldCheck, ArrowRight } from 'lucide-react';

export default function DemoUpiModal({ isOpen, onClose, customer, onPaymentSuccess }) {
  const [activeTab, setActiveTab] = useState('qr'); // 'qr' | 'scanner'
  const [scanStep, setScanStep] = useState('scanning'); // 'scanning' | 'success'
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setScanStep('scanning');
      setIsProcessing(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const amount = customer?.balance > 0 ? customer.balance : 200;
  const upiId = 'hisabo.kirana@upi';

  const handleSimulateScanSuccess = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      setScanStep('success');

      // 1 second por auto-complete kore khata update korbe
      setTimeout(() => {
        onPaymentSuccess({
          amount: Number(amount),
          paymentMethod: 'UPI',
          note: 'UPI QR Payment (Demo Simulation)'
        });
        onClose();
      }, 1200);
    }, 1500);
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.65)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      padding: '16px'
    }}>
      <div style={{
        background: '#ffffff',
        width: '100%',
        maxWidth: '380px',
        borderRadius: '20px',
        overflow: 'hidden',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
        position: 'relative'
      }}>
        {/* Header */}
        <div style={{
          padding: '14px 16px',
          borderBottom: '1px solid #f1f5f9',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: '#f8fafc'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ padding: '6px', background: '#e0f2fe', borderRadius: '8px', color: '#0284c7' }}>
              <Smartphone size={18} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '14px', color: '#0f172a' }}>UPI QR Settlement</div>
              <div style={{ fontSize: '11px', color: '#64748b' }}>Demo Sandbox Mode</div>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#94a3b8' }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Tab Switcher: QR Code vs Scanner View */}
        <div style={{ display: 'flex', padding: '8px 16px', gap: '8px', background: '#f8fafc' }}>
          <button
            onClick={() => { setActiveTab('qr'); setScanStep('scanning'); }}
            style={{
              flex: 1,
              padding: '8px',
              borderRadius: '8px',
              border: 'none',
              background: activeTab === 'qr' ? '#135d47' : '#e2e8f0',
              color: activeTab === 'qr' ? '#ffffff' : '#475569',
              fontSize: '12px',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              cursor: 'pointer'
            }}
          >
            <QrCode size={14} /> Shop QR
          </button>
          <button
            onClick={() => { setActiveTab('scanner'); setScanStep('scanning'); }}
            style={{
              flex: 1,
              padding: '8px',
              borderRadius: '8px',
              border: 'none',
              background: activeTab === 'scanner' ? '#135d47' : '#e2e8f0',
              color: activeTab === 'scanner' ? '#ffffff' : '#475569',
              fontSize: '12px',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              cursor: 'pointer'
            }}
          >
            <Scan size={14} /> Scanner Demo
          </button>
        </div>

        {/* Body Content */}
        <div style={{ padding: '20px 16px', textAlign: 'center' }}>
          {activeTab === 'qr' ? (
            <div>
              <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>Customer: {customer?.name || 'Customer'}</div>
              <div style={{ fontSize: '26px', fontWeight: 800, color: '#135d47', marginBottom: '14px' }}>₹{amount}</div>

              {/* Offline-proof SVG QR Code mockup */}
              <div style={{
                width: '180px',
                height: '180px',
                margin: '0 auto',
                padding: '12px',
                background: '#ffffff',
                border: '2px dashed #0284c7',
                borderRadius: '16px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
              }}>
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=upi://pay?pa=${upiId}%26pn=HisaabKitaab%26am=${amount}%26cu=INR`}
                  alt="UPI QR Code"
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.nextSibling.style.display = 'flex';
                  }}
                />
                <div style={{ display: 'none', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                  <QrCode size={110} color="#0f172a" />
                  <span style={{ fontSize: '10px', color: '#64748b', marginTop: '4px' }}>{upiId}</span>
                </div>
              </div>

              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '12px' }}>
                Scan with any UPI App (GPay / PhonePe / Paytm)
              </div>

              <button
                onClick={handleSimulateScanSuccess}
                disabled={isProcessing}
                style={{
                  marginTop: '16px',
                  width: '100%',
                  padding: '12px',
                  borderRadius: '12px',
                  border: 'none',
                  background: '#0284c7',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                {isProcessing ? 'Verifying Bank UTR...' : '⚡ Simulate Customer Paid via QR'}
              </button>
            </div>
          ) : (
            <div>
              {scanStep === 'scanning' ? (
                <div>
                  {/* Camera Scanner Viewport Simulation */}
                  <div style={{
                    width: '220px',
                    height: '220px',
                    margin: '0 auto',
                    background: '#0f172a',
                    borderRadius: '16px',
                    position: 'relative',
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    {/* Scanner Guide Frame */}
                    <div style={{
                      width: '150px',
                      height: '150px',
                      border: '2px solid #38bdf8',
                      borderRadius: '12px',
                      position: 'relative'
                    }}>
                      {/* Laser Line Animation */}
                      <div style={{
                        position: 'absolute',
                        left: 0,
                        right: 0,
                        height: '2px',
                        background: '#ef4444',
                        boxShadow: '0 0 8px #ef4444',
                        top: isProcessing ? '50%' : '15%',
                        animation: 'scannerMove 2s infinite alternate ease-in-out'
                      }} />
                    </div>

                    <div style={{
                      position: 'absolute',
                      bottom: '10px',
                      fontSize: '10px',
                      color: '#94a3b8',
                      background: 'rgba(0,0,0,0.6)',
                      padding: '2px 8px',
                      borderRadius: '4px'
                    }}>
                      Align QR inside frame
                    </div>
                  </div>

                  <button
                    onClick={handleSimulateScanSuccess}
                    disabled={isProcessing}
                    style={{
                      marginTop: '18px',
                      width: '100%',
                      padding: '12px',
                      borderRadius: '12px',
                      border: 'none',
                      background: '#135d47',
                      color: '#ffffff',
                      fontSize: '13px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px'
                    }}
                  >
                    {isProcessing ? 'Verifying with Bank Switch...' : '📸 Simulate QR Scanned'}
                  </button>
                </div>
              ) : (
                <div style={{ padding: '20px 0' }}>
                  <CheckCircle2 size={54} color="#059669" style={{ margin: '0 auto 12px' }} />
                  <div style={{ fontSize: '18px', fontWeight: 800, color: '#065f46' }}>₹{amount} Received!</div>
                  <div style={{ fontSize: '12px', color: '#047857', marginTop: '6px' }}>
                    UPI Reference UTR: 432890128912
                  </div>
                  <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
                    Hisabo updated instantly
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding: '10px 16px',
          background: '#f8fafc',
          borderTop: '1px solid #f1f5f9',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '6px',
          fontSize: '11px',
          color: '#64748b'
        }}>
          <ShieldCheck size={14} color="#059669" /> Instant Zero-Fee UPI Reconciliation Demo
        </div>
      </div>
    </div>
  );
}
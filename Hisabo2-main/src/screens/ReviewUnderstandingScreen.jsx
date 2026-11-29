import React, { useState } from 'react';
import { ArrowLeft, Send, QrCode, Copy, Check, ExternalLink } from 'lucide-react';

export default function ReminderPreviewScreen({
  promise,
  shopName = 'Hisaab Kitaab Store',
  lang = 'en',
  onBack
}) {
  const [copied, setCopied] = useState(false);

 
  const shopUpiId = localStorage.getItem('shop_upi_id') || 'anweshasaha@upi';
  const customerName = promise?.customerName || 'Customer';
  const amount = Number(promise?.amount) || 0;
  const dueDate = promise?.dueDate || 'Tomorrow';

  
  const upiPaymentUrl = `upi://pay?pa=${encodeURIComponent(shopUpiId)}&pn=${encodeURIComponent(shopName)}&am=${amount}&cu=INR&tn=${encodeURIComponent(`Payment to ${shopName}`)}`;


  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(upiPaymentUrl)}`;

 
  const reminderMessages = {
    en: `Hello ${customerName}, gentle reminder from ${shopName}. Your outstanding balance is ₹${amount}, due on ${dueDate}.\n\nPay directly via UPI: ${upiPaymentUrl}`,
    bn: `নমস্কার ${customerName}বাবু, ${shopName} থেকে বিনীত অনুরোধ। আপনার দোকানে বাকি ₹${amount}, দেওয়ার কথা ${dueDate}।\n\nসরাসরি UPI দিয়ে দিতে লিংকে ট্যাপ করুন: ${upiPaymentUrl}`,
    hi: `नमस्ते ${customerName} जी, ${shopName} की तरफ से बकाया याद दिला रहे हैं। आपका ₹${amount} बाकी है, जो ${dueDate} को देय है।\n\nUPI से तुरंत भुगतान करने के लिए टैप करें: ${upiPaymentUrl}`
  };

  const messageText = reminderMessages[lang] || reminderMessages.en;

  const handleSendWhatsApp = () => {
    const rawPhone = promise?.phone ? String(promise.phone).replace(/[^0-9]/g, '') : '';
    const phoneParam = rawPhone ? `phone=${rawPhone.length === 10 ? '91' + rawPhone : rawPhone}&` : '';
    const whatsappUrl = `https://api.whatsapp.com/send?${phoneParam}text=${encodeURIComponent(messageText)}`;
    window.open(whatsappUrl, '_blank');
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(upiPaymentUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="screen-content" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <button
          type="button"
          onClick={onBack}
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}
        >
          <ArrowLeft size={22} color="#1a1f1d" />
        </button>
        <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#1a1f1d', margin: 0 }}>
          {lang === 'bn' ? 'পেমেন্ট রিমাইন্ডার ও QR' : lang === 'hi' ? 'भुगतान रिमाइंडर और QR' : 'Payment Reminder & QR'}
        </h2>
      </div>

      {/* Customer Info Card */}
      <div className="card" style={{
        padding: '12px 16px',
        borderRadius: '14px',
        backgroundColor: '#ffffff',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div>
          <div style={{ fontSize: '15px', fontWeight: 800, color: '#1a1f1d' }}>{customerName}</div>
          <div style={{ fontSize: '12px', color: '#68736d', marginTop: '2px' }}>
            {lang === 'bn' ? `পরিশোধের দিন: ${dueDate}` : `Due: ${dueDate}`}
          </div>
        </div>
        <div style={{ fontSize: '20px', fontWeight: 800, color: '#bd3939' }}>
          ₹{amount.toLocaleString('en-IN')}
        </div>
      </div>

      {/* Live UPI QR Code Card */}
      <div className="card" style={{
        padding: '16px',
        textAlign: 'center',
        border: '1px solid var(--accent-border)',
        background: 'var(--surface)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', marginBottom: '10px' }}>
          <QrCode size={18} color="#135d47" />
          <span style={{ fontSize: '13px', fontWeight: 800, color: '#135d47', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            {lang === 'bn' ? 'দোকানের লাইভ পেমেন্ট QR' : 'Instant Scan & Pay'}
          </span>
        </div>

        <div style={{
          display: 'inline-block',
          padding: '10px',
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          boxShadow: '0 4px 14px rgba(0,0,0,0.06)',
          border: '1px solid #e2e8f0'
        }}>
          <img
            src={qrImageUrl}
            alt="UPI Payment QR Code"
            style={{ width: '180px', height: '180px', display: 'block' }}
          />
        </div>

        <p style={{ fontSize: '11px', color: '#68736d', margin: '8px 0 4px 0' }}>
          Google Pay • PhonePe • Paytm • BHIM
        </p>

        <button
          type="button"
          onClick={handleCopyLink}
          style={{
            marginTop: '6px',
            background: 'none',
            border: 'none',
            color: '#135d47',
            fontSize: '11px',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px'
          }}
        >
          {copied ? <Check size={13} /> : <Copy size={13} />}
          {copied ? 'UPI Link Copied' : 'Copy UPI Link'}
        </button>
      </div>

      {/* WhatsApp Message Preview */}
      <div>
        <label style={{ fontSize: '11px', fontWeight: 700, color: '#68736d', display: 'block', marginBottom: '6px' }}>
          {lang === 'bn' ? 'হোয়াটসঅ্যাপ প্রিভিউ' : 'WhatsApp Message Preview'}
        </label>
        <div style={{
          backgroundColor: '#e8f5e9',
          padding: '12px 14px',
          borderRadius: '12px',
          fontSize: '12px',
          color: '#1b5e20',
          lineHeight: '1.45',
          border: '1px solid #c8e6c9',
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word'
        }}>
          {messageText}
        </div>
      </div>

      {/* Action Button */}
      <button
        type="button"
        onClick={handleSendWhatsApp}
        style={{
          marginTop: 'auto',
          backgroundColor: '#25D366',
          color: '#ffffff',
          border: 'none',
          borderRadius: '12px',
          padding: '13px',
          fontSize: '14px',
          fontWeight: 700,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          cursor: 'pointer',
          boxShadow: '0 4px 12px rgba(37, 211, 102, 0.25)'
        }}
      >
        <Send size={16} />
        {lang === 'bn' ? 'WhatsApp-এ রিমাইন্ডার পাঠান' : 'Send WhatsApp Reminder'}
      </button>
    </div>
  );
}
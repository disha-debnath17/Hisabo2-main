import React, { useState } from 'react';
import { ArrowLeft, MessageCircle, MessageSquare, Phone, ShieldCheck, UserRound } from 'lucide-react';
import {
  createWhatsAppReminderMessage,
  getSMSReminderUrl,
  getWhatsAppReminderUrl
} from '../utils/whatsappReminder';

export default function ReminderPreviewScreen({
  promise,
  customerName = 'Customer',
  mobile = '',
  amount = 0,
  dueDate,
  shopName = '',
  lang = 'en',
  onBack,
}) {
  const [messageLang, setMessageLang] = useState(lang);
  const name = promise?.customerName || promise?.name || promise?.customerId?.name || customerName;
  const phone = promise?.phone || promise?.customerId?.phone || mobile;
  const promiseAmount = promise?.amount ?? amount;
  const promiseDueDate = promise?.dueDate || dueDate;

  const message = createWhatsAppReminderMessage({
    customerName: name,
    amount: promiseAmount,
    dueDate: promiseDueDate,
    shopName,
    lang: messageLang
  });

  const whatsappWebUrl = phone ? getWhatsAppReminderUrl(phone, message) : '';
  const smsUrl = getSMSReminderUrl(phone, message);

  const copy = {
    en: {
      title: 'Payment promise reminder',
      heading: 'A friendly payment reminder.',
      subtitle: 'Review the promise details before opening a messaging app.',
      to: 'TO',
      language: 'MESSAGE LANGUAGE',
      preview: 'MESSAGE PREVIEW',
      send: 'WhatsApp',
      sendSms: 'Send SMS',
      noPhone: 'Add a valid phone number to this customer’s khata to send a reminder.',
      disclaimer: 'WhatsApp Web will open directly with this message ready in chat. Review it and tap Send there; nothing is sent automatically.',
      back: 'Back to promises'
    },
    bn: {
      title: 'পেমেন্টের প্রতিশ্রুতির রিমাইন্ডার',
      heading: 'ভদ্রভাবে পেমেন্টের কথা মনে করান।',
      subtitle: 'মেসেজিং অ্যাপ খোলার আগে প্রতিশ্রুতির তথ্য দেখে নিন।',
      to: 'প্রাপক',
      language: 'বার্তার ভাষা',
      preview: 'বার্তার নমুনা',
      send: 'WhatsApp',
      sendSms: 'SMS পাঠান',
      noPhone: 'রিমাইন্ডার পাঠাতে কাস্টমারের খাতায় সঠিক ফোন নম্বর যোগ করুন।',
      disclaimer: 'সরাসরি WhatsApp-এর চ্যাটে বার্তাটি তৈরি অবস্থায় খুলবে। দেখে Send চাপুন; নিজে থেকে কোনো বার্তা পাঠানো হবে না।',
      back: 'প্রমিসে ফিরে যান'
    },
    hi: {
      title: 'भुगतान के वादे का रिमाइंडर',
      heading: 'भुगतान का एक विनम्र रिमाइंडर।',
      subtitle: 'मैसेजिंग ऐप खोलने से पहले वादे की जानकारी देख लें।',
      to: 'प्राप्तकर्ता',
      language: 'संदेश की भाषा',
      preview: 'संदेश का पूर्वावलोकन',
      send: 'WhatsApp',
      sendSms: 'SMS भेजें',
      noPhone: 'रिमाइंडर भेजने के लिए ग्राहक के खाते में सही फ़ोन नंबर जोड़ें।',
      disclaimer: 'सीधे WhatsApp चैट में संदेश तैयार मिलेगा। उसे देखकर Send दबाएँ; संदेश अपने-आप नहीं भेजा जाएगा।',
      back: 'वापस वादों पर जाएँ'
    }
  }[messageLang] || {
    title: 'Payment promise reminder',
    heading: 'A friendly payment reminder.',
    subtitle: 'Review the promise details before opening a messaging app.',
    to: 'TO',
    language: 'MESSAGE LANGUAGE',
    preview: 'MESSAGE PREVIEW',
    send: 'WhatsApp',
    sendSms: 'Send SMS',
    noPhone: 'Add a valid phone number to this customer’s khata to send a reminder.',
    disclaimer: 'WhatsApp will open directly with this message ready in chat. Review it and tap Send there.',
    back: 'Back to promises'
  };

  return (
    <div
      className="screen-content"
      style={{ padding: '12px 14px', gap: 0, overflow: 'hidden', height: '100%', boxSizing: 'border-box' }}
    >
      <div style={{
        flex: 1,
        minHeight: 0,
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        paddingBottom: '8px'
      }}>
        {/* Header Bar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            onClick={onBack}
            aria-label={copy.back}
            style={{
              width: '36px',
              height: '36px',
              flexShrink: 0,
              display: 'grid',
              placeItems: 'center',
              border: '1px solid #e3e9e4',
              borderRadius: '11px',
              background: '#ffffff',
              color: 'var(--color-ink)',
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(20, 45, 32, 0.06)'
            }}
          >
            <ArrowLeft size={19} />
          </button>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-brand)' }}>
              {copy.title}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--color-ink-muted)' }}>
              {copy.subtitle}
            </div>
          </div>
        </div>

        <div>
          <h1 style={{
            fontSize: '20px',
            lineHeight: 1.25,
            letterSpacing: '-0.35px',
            fontWeight: 800,
            color: 'var(--color-ink)',
            margin: '4px 0 0 0'
          }}>
            {copy.heading}
          </h1>
        </div>

        {/* Customer Info Card */}
        <div className="card" style={{ padding: '12px 14px', borderRadius: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '38px',
              height: '38px',
              flexShrink: 0,
              display: 'grid',
              placeItems: 'center',
              borderRadius: '12px',
              color: 'var(--color-brand)',
              background: '#eaf3ed'
            }}>
              <UserRound size={20} />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{
                fontSize: '10px',
                fontWeight: 800,
                letterSpacing: '0.07em',
                color: 'var(--color-ink-muted)',
                marginBottom: '2px'
              }}>
                {copy.to}
              </div>
              <div style={{
                fontSize: '15px',
                fontWeight: 800,
                color: 'var(--color-ink)',
                overflowWrap: 'anywhere'
              }}>
                {name}
              </div>
              {phone && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  marginTop: '3px',
                  color: 'var(--color-ink-muted)',
                  fontSize: '12px'
                }}>
                  <Phone size={12} /> {phone}
                </div>
              )}
            </div>
          </div>
          {!whatsappWebUrl && (
            <div
              role="status"
              style={{
                marginTop: '10px',
                padding: '8px 10px',
                borderRadius: '10px',
                background: '#fff7e6',
                color: '#855a11',
                fontSize: '11px',
                lineHeight: 1.4
              }}
            >
              {copy.noPhone}
            </div>
          )}
        </div>

        {/* Language Selection */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '8px'
        }}>
          <span style={{
            fontSize: '11px',
            fontWeight: 800,
            color: 'var(--color-ink-muted)',
            letterSpacing: '0.06em'
          }}>
            {copy.language}
          </span>
          <div role="group" aria-label={copy.language} style={{ display: 'flex', gap: '6px' }}>
            {[['en', 'EN'], ['bn', 'বাংলা'], ['hi', 'हिन्दी']].map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={messageLang === value}
                onClick={() => setMessageLang(value)}
                style={{
                  minHeight: '28px',
                  border: messageLang === value ? '1.5px solid var(--color-brand)' : '1px solid #e2e8f0',
                  borderRadius: '999px',
                  padding: '3px 10px',
                  backgroundColor: messageLang === value ? '#edf5f0' : '#ffffff',
                  color: messageLang === value ? 'var(--color-brand)' : 'var(--color-ink-muted)',
                  fontSize: '11px',
                  fontWeight: 800,
                  cursor: 'pointer'
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Message Preview Box */}
        <div style={{
          backgroundColor: '#edf5f0',
          borderRadius: '14px',
          padding: '12px 14px',
          border: '1px solid #d4e4d9',
          borderLeft: '4px solid var(--color-brand)',
          boxShadow: '0 2px 8px rgba(19, 93, 71, 0.05)'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            marginBottom: '6px',
            color: 'var(--color-brand)',
            fontSize: '11px',
            fontWeight: 800,
            letterSpacing: '0.05em'
          }}>
            <MessageCircle size={14} />
            {copy.preview}
          </div>
          <div style={{
            whiteSpace: 'pre-wrap',
            overflowWrap: 'anywhere',
            fontSize: '13px',
            color: 'var(--color-ink)',
            lineHeight: 1.5
          }}>
            {message}
          </div>
        </div>

        <div style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: '8px',
          padding: '8px 10px',
          borderRadius: '12px',
          background: '#f1f5f2'
        }}>
          <ShieldCheck size={16} color="var(--color-brand)" style={{ flexShrink: 0, marginTop: '2px' }} />
          <p style={{ fontSize: '10px', color: 'var(--color-ink-muted)', lineHeight: 1.4, margin: 0 }}>
            {copy.disclaimer}
          </p>
        </div>
      </div>

      {/* Action Buttons Section */}
      <div style={{
        flexShrink: 0,
        paddingTop: '10px',
        borderTop: '1px solid #ebe5d8',
        background: 'var(--color-paper)',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px'
      }}>
        {/* WhatsApp & SMS 2-Column Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '10px'
        }}>
          {/* WhatsApp Button */}
          {whatsappWebUrl ? (
            <a
              href={whatsappWebUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                height: '46px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '7px',
                border: 'none',
                borderRadius: '13px',
                background: '#25D366',
                color: '#ffffff',
                fontSize: '14px',
                fontWeight: 800,
                textDecoration: 'none',
                boxShadow: '0 4px 12px rgba(37, 211, 102, 0.28)',
                cursor: 'pointer'
              }}
            >
              <MessageCircle size={18} />
              <span>{copy.send}</span>
            </a>
          ) : (
            <button
              type="button"
              disabled
              style={{
                height: '46px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '7px',
                border: 'none',
                borderRadius: '13px',
                background: '#e2e8f0',
                color: '#94a3b8',
                fontSize: '14px',
                fontWeight: 800,
                cursor: 'not-allowed'
              }}
            >
              <MessageCircle size={18} />
              <span>{copy.send}</span>
            </button>
          )}

          {/* SMS Button */}
          {smsUrl ? (
            <a
              href={smsUrl}
              style={{
                height: '46px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '7px',
                border: '1.5px solid #cbd5e1',
                borderRadius: '13px',
                background: '#ffffff',
                color: '#0f5b44',
                fontSize: '14px',
                fontWeight: 800,
                textDecoration: 'none',
                boxShadow: '0 2px 6px rgba(0, 0, 0, 0.04)',
                cursor: 'pointer'
              }}
            >
              <MessageSquare size={17} />
              <span>{copy.sendSms}</span>
            </a>
          ) : (
            <button
              type="button"
              disabled
              style={{
                height: '46px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '7px',
                border: '1px solid #e2e8f0',
                borderRadius: '13px',
                background: '#f8fafc',
                color: '#94a3b8',
                fontSize: '14px',
                fontWeight: 800,
                cursor: 'not-allowed'
              }}
            >
              <MessageSquare size={17} />
              <span>{copy.sendSms}</span>
            </button>
          )}
        </div>

        {/* Back to Promises Button */}
        <button
          type="button"
          onClick={onBack}
          style={{
            width: '100%',
            height: '38px',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            background: '#ffffff',
            color: 'var(--color-ink-muted)',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          {copy.back}
        </button>
      </div>
    </div>
  );
}
import React, { useState } from 'react';
import {
  ArrowLeft, ArrowUpRight, ArrowDownLeft, Phone, Calendar,
  Clock, Package, Send, MessageSquare, X, MessageCircle
} from 'lucide-react';
import { triggerDirectMessage, formatReminderAmount } from '../utils/whatsappReminder';

const TRANSLATIONS = {
  en: {
    noPhone: 'No phone number',
    currentBalance: 'Current balance',
    toCollect: 'TO COLLECT',
    returnToCustomer: 'RETURN TO CUSTOMER',
    accountSettled: 'ALL CLEARED',
    totalReceived: 'Total payments received',
    goodsDescription: 'Goods taken and quantity',
    history: 'Transaction history',
    entries: 'entries',
    noTransactions: 'No transactions recorded yet.',
    addFirstPrompt: 'Use the buttons above to record a transaction',
    gave: 'GAVE',
    got: 'GOT',
    btnGive: 'Give udhaar',
    btnReceive: 'Receive payment',
    btnSendMessage: 'Send Reminder',
    btnCall: 'Call',
    btnWhatsApp: 'WhatsApp',
    btnSMS: 'SMS',
    modalTitle: 'Send Reminder Message',
    sendPrompt: 'Choose where you want to send the reminder and payment link:',
    sendVia: 'Send via',
    defaultUdhaar: 'Udhaar given',
    defaultPayment: 'Payment received',
    openingBalance: 'Opening balance from notebook',
    transactionSaved: 'Transaction recorded successfully.',
    refreshWarning: 'Transaction recorded, but customer details could not be refreshed. Try loading again.',
    date: 'Date',
    description: 'Description',
    type: 'Type',
    amount: 'Amount'
  },
  bn: {
    noPhone: 'ফোন নম্বর নেই',
    currentBalance: 'বর্তমান ব্যালেন্স',
    toCollect: 'বাকি পাবেন',
    returnToCustomer: 'কাস্টমারকে ফেরত দিতে হবে',
    accountSettled: 'হিসাব পরিষ্কার',
    totalReceived: 'মোট জমা পেয়েছেন',
    goodsDescription: 'নেওয়া মাল ও পরিমাণ',
    history: 'লেনদেন বিবরণী',
    entries: 'টি লেনদেন',
    noTransactions: 'এখনো কোনো লেনদেন যুক্ত করা হয়নি।',
    addFirstPrompt: 'উপরের বাটন চেপে লেনদেন যোগ করুন',
    gave: 'উধার',
    got: 'জমা',
    btnGive: 'উধার দিন',
    btnReceive: 'টাকা জমা নিন',
    btnSendMessage: 'তাগাদা পাঠান',
    btnCall: 'কল করুন',
    btnWhatsApp: 'WhatsApp',
    btnSMS: 'SMS',
    modalTitle: 'রিমাইন্ডার মেসেজ পাঠান',
    sendPrompt: 'কোথায় তাগাদা ও পেমেন্ট লিংক পাঠাতে চান নির্বাচন করুন:',
    sendVia: 'পাঠান',
    defaultUdhaar: 'উধার দেওয়া হয়েছে',
    defaultPayment: 'টাকা জমা নেওয়া হয়েছে',
    openingBalance: 'নোটবুক থেকে প্রাথমিক বাকি',
    transactionSaved: 'লেনদেন সফলভাবে সংরক্ষণ করা হয়েছে।',
    refreshWarning: 'লেনদেন সংরক্ষিত হয়েছে, কিন্তু গ্রাহকের তথ্য আপডেট করা যায়নি। আবার চেষ্টা করুন।',
    date: 'তারিখ',
    description: 'বিবরণ',
    type: 'ধরন',
    amount: 'টাকা'
  },
  hi: {
    noPhone: 'फोन नंबर उपलब्ध नहीं',
    currentBalance: 'वर्तमान बकाया',
    toCollect: 'लेना बाकी',
    returnToCustomer: 'ग्राहक को लौटाना है',
    accountSettled: 'हिसाब चुकता',
    totalReceived: 'कुल भुगतान मिला',
    goodsDescription: 'लिया गया सामान और मात्रा',
    history: 'लेन-देन विवरण',
    entries: 'प्रविष्टियां',
    noTransactions: 'अभी तक कोई लेन-देन दर्ज नहीं है।',
    addFirstPrompt: 'ऊपर दिए गए बटन से लेन-देन दर्ज करें',
    gave: 'उधार दिया',
    got: 'जमा मिला',
    btnGive: 'उधार दें',
    btnReceive: 'जमा लें',
    btnSendMessage: 'तगादा भेजें',
    btnCall: 'कॉल करें',
    btnWhatsApp: 'WhatsApp',
    btnSMS: 'SMS',
    modalTitle: 'तगादा संदेश भेजें',
    sendPrompt: 'चुनें कि आप तगादा और भुगतान लिंक कहाँ भेजना चाहते हैं:',
    sendVia: 'भेजें',
    defaultUdhaar: 'सामान उधार दिया',
    defaultPayment: 'रुपये जमा मिले',
    openingBalance: 'नोटबुक से शुरुआती बकाया',
    transactionSaved: 'लेन-देन सफलतापूर्वक दर्ज किया गया।',
    refreshWarning: 'लेन-देन दर्ज हुआ, लेकिन ग्राहक की जानकारी अपडेट नहीं हो सकी। फिर से कोशिश करें।',
    date: 'तारीख',
    description: 'विवरण',
    type: 'प्रकार',
    amount: 'राशि'
  }
};

export default function CustomerAccountScreen({
  customer,
  lang,
  successMessage,
  onBack,
  onGive,
  onReceive
}) {
  const currentLang = lang || localStorage.getItem('app_lang') || 'en';
  const t = TRANSLATIONS[currentLang] || TRANSLATIONS.en;

  const [showSendModal, setShowSendModal] = useState(false);
  const [selectedChannel, setSelectedChannel] = useState('whatsapp');

  const transactions = Array.isArray(customer?.transactions) ? customer.transactions : [];

  const rawBalance = Number(customer?.balance) || 0;
  const safeBalance = Math.abs(rawBalance) < 0.01 ? 0 : rawBalance;
  const displayAmount = formatReminderAmount ? formatReminderAmount(Math.abs(safeBalance)) : Math.round(Math.abs(safeBalance));

  const totalReceived = transactions.reduce((total, transaction) => {
    const type = String(transaction.type || '').toUpperCase();
    return type === 'RECEIVE' || type === 'GOT' || type === 'PAYMENT'
      ? total + (Number(transaction.amount) || 0)
      : total;
  }, 0);

  const goodsDescription = String(customer?.goodsDescription || '').trim();
  const isDue = safeBalance > 0;

  const localizedSuccessMessage = successMessage === 'Transaction recorded successfully.'
    ? t.transactionSaved
    : successMessage === 'Transaction recorded, but customer details could not be refreshed. Try loading again.'
      ? t.refreshWarning
      : successMessage;

  const getLocalizedNote = (note, isGive) => {
    if (!note) return isGive ? t.defaultUdhaar : t.defaultPayment;
    const normalizedNote = String(note).trim().toLowerCase().replace(/\s+/g, ' ');
    if (normalizedNote === 'opening balance from notebook') return t.openingBalance;

    const isDefaultGive = /^(উধার দেওয়া হয়েছে|udhaar given|सामान उधार दिया|বাকি|udhaar|give)$/i.test(normalizedNote);
    const isDefaultPayment = /^(টাকা জমা নেওয়া হয়েছে|payment received|रुपये जमा मिले|জমা|payment|got|receive)$/i.test(normalizedNote);
    if (isDefaultGive || isDefaultPayment) return isGive ? t.defaultUdhaar : t.defaultPayment;

    return note;
  };

  const handleAction = async (channel) => {
    try {
      await triggerDirectMessage({
        customer,
        amount: safeBalance,
        shopName: 'Hisaab Kitaab Store',
        channel,
        lang: currentLang
      });
    } catch (e) {
      console.error('Failed to trigger message action:', e);
    }
    setShowSendModal(false);
  };

  const balanceLabel = isDue ? t.toCollect : safeBalance < 0 ? t.returnToCustomer : t.accountSettled;

  return (
    <div className="screen-content">
      <div className="page-header">
        <div className="flex items-center gap-3">
          <button onClick={onBack} type="button" className="icon-btn" aria-label="Back">
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 className="header-title">{customer?.name || 'Customer'}</h1>
            <button
              type="button"
              className="btn-link"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: 2, color: customer?.phone ? 'var(--accent)' : 'var(--text-muted)' }}
              onClick={() => customer?.phone && handleAction('call')}
              disabled={!customer?.phone}
            >
              <Phone size={12} />
              <span>{customer?.phone || t.noPhone}</span>
            </button>
          </div>
        </div>
        <div className="page-header-actions">
          <button type="button" className="btn-secondary" onClick={onGive}>
            <ArrowUpRight size={15} /> {t.btnGive}
          </button>
          <button type="button" className="btn-primary" onClick={onReceive}>
            <ArrowDownLeft size={15} /> {t.btnReceive}
          </button>
        </div>
      </div>

      {localizedSuccessMessage && (
        <div className="notice success">{localizedSuccessMessage}</div>
      )}

      <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
        <div className="stat-card">
          <div className="stat-label">{t.currentBalance}</div>
          <div className={`stat-value ${isDue ? 'negative' : safeBalance < 0 ? '' : 'positive'}`}>
            ₹{displayAmount}
          </div>
          <div className="stat-hint">
            <span className={`badge ${isDue ? 'red' : safeBalance < 0 ? 'amber' : 'green'}`}>{balanceLabel}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">{t.totalReceived}</div>
          <div className="stat-value positive">₹{totalReceived.toLocaleString('en-IN')}</div>
          <div className="stat-hint">{transactions.length} {t.entries}</div>
        </div>
        {isDue && (
          <div className="stat-card">
            <div className="stat-label">{t.btnSendMessage}</div>
            <div className="flex gap-2" style={{ marginTop: 6, flexWrap: 'wrap' }}>
              <button type="button" className="btn-secondary" style={{ padding: '7px 12px', fontSize: 13 }} onClick={() => handleAction('whatsapp')}>
                <MessageCircle size={14} /> {t.btnWhatsApp}
              </button>
              <button type="button" className="btn-secondary" style={{ padding: '7px 12px', fontSize: 13 }} onClick={() => handleAction('sms')}>
                <MessageSquare size={14} /> {t.btnSMS}
              </button>
              <button type="button" className="btn-secondary" style={{ padding: '7px 12px', fontSize: 13 }} onClick={() => handleAction('call')}>
                <Phone size={14} /> {t.btnCall}
              </button>
            </div>
          </div>
        )}
      </div>

      {goodsDescription && (
        <div className="card flex items-start gap-3">
          <Package size={16} color="var(--accent)" style={{ marginTop: 2 }} />
          <div>
            <div className="section-label" style={{ marginBottom: 4 }}>{t.goodsDescription}</div>
            <div style={{ fontSize: 13, whiteSpace: 'pre-wrap' }}>{goodsDescription}</div>
          </div>
        </div>
      )}

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="flex items-center justify-between" style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)' }}>
          <span className="card-title">{t.history}</span>
          <span className="badge">{transactions.length} {t.entries}</span>
        </div>

        {transactions.length === 0 ? (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-secondary)' }}>
            <Clock size={24} color="var(--text-muted)" style={{ marginBottom: 8 }} />
            <div style={{ fontSize: 13 }}>{t.noTransactions}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{t.addFirstPrompt}</div>
          </div>
        ) : (
          <div className="table-wrap" style={{ border: 'none', borderRadius: 0, boxShadow: 'none' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>{t.date}</th>
                  <th>{t.description}</th>
                  <th>{t.type}</th>
                  <th className="num">{t.amount}</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tr, index) => {
                  const trType = String(tr.type || '').toUpperCase().trim();
                  const isGive = trType === 'GIVE' || trType === 'UDHAAR';
                  const formattedDate = tr.date
                    ? new Date(tr.date).toLocaleDateString(
                        currentLang === 'bn' ? 'bn-IN' : currentLang === 'hi' ? 'hi-IN' : 'en-IN',
                        { day: 'numeric', month: 'short', year: 'numeric' }
                      )
                    : 'Today';

                  return (
                    <tr key={tr._id || index}>
                      <td className="muted" style={{ whiteSpace: 'nowrap' }}>
                        <span className="flex items-center gap-1"><Calendar size={12} /> {formattedDate}</span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 550 }}>
                          {Array.isArray(tr.items) && tr.items.length > 0
                            ? tr.items.join(', ')
                            : getLocalizedNote(tr.note, isGive)}
                        </div>
                        {Array.isArray(tr.itemDetails) && tr.itemDetails.length > 0 && (
                          <div style={{ marginTop: 3 }}>
                            {tr.itemDetails.map((item, itemIndex) => (
                              <div key={`${item.name}-${itemIndex}`} className="muted" style={{ fontSize: 12 }}>
                                {item.name}: {item.quantity} {item.unit} · ₹{Number(item.price).toLocaleString('en-IN')}
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                      <td>
                        <span className={`badge ${isGive ? 'red' : 'green'}`}>{isGive ? t.gave : t.got}</span>
                      </td>
                      <td className={`num ${isGive ? 'amount-neg' : 'amount-pos'}`}>
                        ₹{Number(tr.amount).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showSendModal && (
        <div className="modal-overlay" onClick={() => setShowSendModal(false)}>
          <div className="modal" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{t.modalTitle}</h3>
              <button type="button" className="modal-close" onClick={() => setShowSendModal(false)} aria-label="Close">
                <X size={17} />
              </button>
            </div>

            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 14 }}>{t.sendPrompt}</p>

            <div className="card" style={{ marginBottom: 14, fontSize: 13 }}>
              <div className="flex justify-between" style={{ marginBottom: 4 }}>
                <span style={{ color: 'var(--text-secondary)' }}>গ্রাহক</span>
                <strong>{customer?.name}</strong>
              </div>
              <div className="flex justify-between" style={{ marginBottom: 4 }}>
                <span style={{ color: 'var(--text-secondary)' }}>ফোন</span>
                <strong>{customer?.phone || t.noPhone}</strong>
              </div>
              <div className="flex justify-between">
                <span style={{ color: 'var(--text-secondary)' }}>বকেয়া</span>
                <strong className="amount-neg">₹{displayAmount}</strong>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2" style={{ marginBottom: 14 }}>
              <button
                type="button"
                className={selectedChannel === 'whatsapp' ? 'btn-primary' : 'btn-secondary'}
                onClick={() => setSelectedChannel('whatsapp')}
              >
                <MessageCircle size={16} /> WhatsApp
              </button>
              <button
                type="button"
                className={selectedChannel === 'sms' ? 'btn-primary' : 'btn-secondary'}
                onClick={() => setSelectedChannel('sms')}
              >
                <MessageSquare size={16} /> SMS
              </button>
            </div>

            <button type="button" className="btn-primary" style={{ width: '100%' }} onClick={() => handleAction(selectedChannel)}>
              <Send size={15} /> {t.sendVia} {selectedChannel === 'whatsapp' ? 'WhatsApp' : 'SMS'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
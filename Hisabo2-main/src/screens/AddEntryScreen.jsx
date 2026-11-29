import React, { useEffect, useRef, useState, useCallback } from 'react';
import { ArrowLeft, Check, Calendar as CalendarIcon, Tag, CreditCard, Mic, Square, Loader2 } from 'lucide-react';
import { parseSpokenLedger } from '../utils/voiceParser';

const TEXTS = {
  en: {
    invalidAmount: 'Enter a valid amount.',
    invalidNote: 'Enter a short transaction note.',
    title: 'Add transaction',
    back: 'Back',
    saveError: 'Unable to save transaction.',
    balance: 'Balance',
    gave: 'YOU GAVE',
    got: 'YOU GOT',
    amountGiven: 'AMOUNT GIVEN *',
    amountReceived: 'AMOUNT RECEIVED *',
    paymentMethod: 'PAYMENT METHOD *',
    paymentMethods: { CASH: 'Cash', UPI: 'UPI', ONLINE: 'Online' },
    date: 'DATE *',
    description: 'DESCRIPTION *',
    descriptionPlaceholder: 'e.g. rice, oil, or payment note',
    voiceBtn: 'Speak',
    voiceStop: 'Stop',
    voiceListening: 'Listening… Speak amount (e.g. 200) or items',
    voiceProcessing: 'Processing spoken details...',
    voiceNoSpeech: 'Could not detect amount. Tap Speak and say 200 or 100 clearly.',
    saving: 'Saving...',
    saveUdhaar: (amount) => `Save Udhaar (₹${amount})`,
    savePayment: (amount) => `Save Payment (₹${amount})`
  },
  bn: {
    invalidAmount: 'সঠিক টাকার পরিমাণ লিখুন।',
    invalidNote: 'লেনদেনের সংক্ষিপ্ত বিবরণ লিখুন।',
    title: 'লেনদেন যোগ করুন',
    back: 'পিছনে যান',
    saveError: 'লেনদেন সেভ করতে সমস্যা হয়েছে।',
    balance: 'ব্যালেন্স',
    gave: 'আপনি দিয়েছেন',
    got: 'আপনি পেয়েছেন',
    amountGiven: 'দেওয়া টাকার পরিমাণ *',
    amountReceived: 'পাওয়া টাকার পরিমাণ *',
    paymentMethod: 'পেমেন্টের মাধ্যম *',
    paymentMethods: { CASH: 'নগদ', UPI: 'UPI', ONLINE: 'অনলাইন' },
    date: 'তারিখ *',
    description: 'বিবরণ *',
    descriptionPlaceholder: 'যেমন: চাল, তেল বা পেমেন্টের বিবরণ',
    voiceBtn: 'মুখে বলুন',
    voiceStop: 'থামুন',
    voiceListening: 'শুনছি… টাকার অঙ্ক (যেমন: ২০০) বা মালের নাম বলুন',
    voiceProcessing: 'হিসাব সাজানো হচ্ছে...',
    voiceNoSpeech: 'বোঝা যায়নি। আবার চাপ দিয়ে স্পষ্ট করে ১০০ বা ২০০ বলুন।',
    saving: 'সেভ হচ্ছে...',
    saveUdhaar: (amount) => `বাকি সেভ করুন (₹${amount})`,
    savePayment: (amount) => `পেমেন্ট সেভ করুন (₹${amount})`
  },
  hi: {
    invalidAmount: 'कृपया सही राशि दर्ज करें।',
    invalidNote: 'लेन-देन का छोटा विवरण दर्ज करें।',
    title: 'लेन-देन जोड़ें',
    back: 'वापस जाएं',
    saveError: 'लेन-देन सेव नहीं हो सका।',
    balance: 'बकाया',
    gave: 'आपने दिया',
    got: 'आपको मिला',
    amountGiven: 'दी गई राशि *',
    amountReceived: 'मिली हुई राशि *',
    paymentMethod: 'भुगतान का तरीका *',
    paymentMethods: { CASH: 'नकद', UPI: 'UPI', ONLINE: 'ऑनलाइन' },
    date: 'तारीख *',
    description: 'विवरण *',
    descriptionPlaceholder: 'जैसे: चावल, तेल या भुगतान का विवरण',
    voiceBtn: 'बोलें',
    voiceStop: 'रोकें',
    voiceListening: 'सुन रहा है… राशि बोलिए (जैसे: 200)',
    voiceProcessing: 'राशि पहचानी जा रही है...',
    voiceNoSpeech: 'आवाज़ नहीं मिली। कृपया 100 या 200 स्पष्ट बोलें।',
    saving: 'सेव हो रहा है...',
    saveUdhaar: (amount) => `उधार सेव करें (₹${amount})`,
    savePayment: (amount) => `भुगतान सेव करें (₹${amount})`
  }
};

export default function AddEntryScreen({ customer, initialType = 'GIVE', lang = 'en', onBack, onSaveEntry }) {
  const t = TEXTS[lang] || TEXTS.en;

  const [isGive, setIsGive] = useState(
    !(initialType === 'RECEIVE' || initialType === 'got' || initialType === 'payment')
  );
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // লাইভ ভয়েস স্টেট
  const [voiceListening, setVoiceListening] = useState(false);
  const [voiceProcessing, setVoiceProcessing] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState('');
  const [voiceStatusError, setVoiceStatusError] = useState(false);

  const recognitionRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const latestSpokenRef = useRef('');

  useEffect(() => () => {
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    try {
      recognitionRef.current?.abort?.();
    } catch (e) {}
  }, []);

  // কথা অনুযায়ী তাৎক্ষণিক ফর্ম আপডেট করার ইঞ্জিন
  const applyLiveTranscription = useCallback((spokenText) => {
    if (!spokenText || typeof spokenText !== 'string') return false;

    // voiceParser ইউটিলিটি ব্যবহার করে তথ্য আলাদা করা
    const parsed = parseSpokenLedger(spokenText);

    // ১. টাকার অঙ্ক আপডেট
    if (parsed.amount && parsed.amount > 0) {
      setAmount(String(parsed.amount));
    }

    // ২. উধার নাকি জমা সিলেক্ট করা
    if (parsed.type === 'RECEIVE') {
      setIsGive(false);
    } else if (parsed.type === 'GIVE') {
      // যদি স্পষ্টভাবে বাকি/উধার বা জিনিসের নাম থাকে
      const isGiveIntent = /(udhaar|borrow|credit|বাকি|ধার|উধার|নিল|দেওয়া|दिया|उधार)/i.test(spokenText);
      if (isGiveIntent) setIsGive(true);
    }

    // ৩. বিবরণ পরিষ্কার করা
    let cleanedNote = spokenText
      .replace(new RegExp(customer?.name || '', 'gi'), '')
      .replace(/(?:₹|rs\.?|taka|টাকা|रुपये?|\b\d+(\.\d+)?\b)/gi, '')
      .replace(/(paid|got|received|payment|jama|joma|udhaar|borrow|বাকি|জমা|দিল|নিল|টাকা|টাকার|নিলো|দিলো|শোধ)/gi, '')
      .trim();

    if (cleanedNote && cleanedNote.length > 1) {
      setNote(cleanedNote);
    } else if (!note) {
      setNote(isGive ? (lang === 'bn' ? 'বাকি দেওয়া হলো' : 'Udhaar') : (lang === 'bn' ? 'পেমেন্ট জমা' : 'Payment'));
    }

    if (parsed.amount && parsed.amount > 0) {
      setVoiceStatus(`✓ ₹${parsed.amount} যুক্ত হয়েছে`);
      setVoiceStatusError(false);
      return true;
    }
    return false;
  }, [customer?.name, isGive, lang, note]);

  const stopVoiceInput = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    setVoiceListening(false);

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
      recognitionRef.current = null;
    }

    // ফাইনাল কথাটি ফর্ম-এ পুশ করা
    if (latestSpokenRef.current) {
      applyLiveTranscription(latestSpokenRef.current);
    }
  }, [applyLiveTranscription]);

  // লাইভ স্পিচ লিসেনার
  const toggleVoiceInput = () => {
    if (voiceListening) {
      stopVoiceInput();
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceStatusError(true);
      setVoiceStatus('আপনার ব্রাউজারে স্পিচ রিকগনিশন সাপোর্ট নেই। Chrome ব্যবহার করুন।');
      return;
    }

    try {
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch (e) {}
      }

      latestSpokenRef.current = '';
      setVoiceStatusError(false);
      setVoiceStatus(t.voiceListening);
      setVoiceListening(true);

      const recognition = new SpeechRecognition();
      recognition.lang = lang === 'bn' ? 'bn-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
      recognition.interimResults = true;
      recognition.continuous = true;

      recognition.onstart = () => {
        setVoiceListening(true);
      };

      recognition.onresult = (event) => {
        let interimText = '';
        let finalText = '';

        for (let i = 0; i < event.results.length; i++) {
          const item = event.results[i];
          if (item.isFinal) {
            finalText += item[0].transcript + ' ';
          } else {
            interimText += item[0].transcript;
          }
        }

        const fullSpoken = (finalText + interimText).trim();
        if (fullSpoken) {
          latestSpokenRef.current = fullSpoken;
          setVoiceStatus(`“${fullSpoken}”`);

          applyLiveTranscription(fullSpoken);

          // কথা বলা শেষ করে ১.৫ সেকেন্ড চুপ থাকলেই স্বয়ংক্রিয়ভাবে ইনপুট বন্ধ হবে
          if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
          silenceTimerRef.current = setTimeout(() => {
            stopVoiceInput();
          }, 1500);
        }
      };

      recognition.onerror = (event) => {
        if (event.error === 'no-speech') return;
        if (event.error === 'not-allowed') {
          setVoiceStatus('মাইক্রোফোন ব্লক করা। ব্রাউজারে Mic পারমিশন দিন।');
          setVoiceStatusError(true);
          stopVoiceInput();
        } else if (event.error !== 'aborted') {
          console.warn('Speech engine warning:', event.error);
          stopVoiceInput();
        }
      };

      recognition.onend = () => {
        setVoiceListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error('Speech engine failed to start:', err);
      setVoiceListening(false);
      setVoiceStatusError(true);
      setVoiceStatus('মাইক্রোফোন চালু করা যায়নি।');
    }
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    const num = Number(amount);
    if (!num || num <= 0) {
      alert(t.invalidAmount);
      return;
    }

    const finalNote = note.trim() || (isGive ? (lang === 'bn' ? 'বাকি দেওয়া হলো' : 'Udhaar') : (lang === 'bn' ? 'পেমেন্ট জমা' : 'Payment'));

    setIsSubmitting(true);
    try {
      const txType = isGive ? 'GIVE' : 'RECEIVE';
      await onSaveEntry({
        customerId: customer?._id || customer?.id,
        amount: num,
        type: txType,
        txType: txType,
        action: isGive ? 'give' : 'got',
        note: finalNote,
        date: new Date(date).toISOString(),
        paymentMethod,
        clientTxId: `tx-${Date.now()}-${Math.random().toString(36).slice(2)}`
      });
    } catch (err) {
      console.error(err);
      alert(t.saveError);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="screen-content">
      <div style={{ maxWidth: 640, width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="page-header">
          <div className="flex items-center gap-3">
            <button onClick={onBack} type="button" className="icon-btn" aria-label={t.back}>
              <ArrowLeft size={16} />
            </button>
            <div>
              <h1 className="header-title" style={{ fontSize: 18 }}>{t.title}</h1>
              <p className="screen-subtitle">{customer?.name} · {t.balance}: ₹{Number(customer?.balance || 0).toLocaleString('en-IN')}</p>
            </div>
          </div>
        </div>

        <div className="segmented" style={{ width: '100%' }}>
          <button type="button" style={{ flex: 1 }} className={isGive ? 'active' : ''} onClick={() => setIsGive(true)}>
            {t.gave}
          </button>
          <button type="button" style={{ flex: 1 }} className={!isGive ? 'active' : ''} onClick={() => setIsGive(false)}>
            {t.got}
          </button>
        </div>

        <div className="card">
          <div className="flex items-center justify-between" style={{ marginBottom: 8 }}>
            <label className="field-label" style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.02em', color: 'var(--text-secondary)' }}>
              {isGive ? t.amountGiven : t.amountReceived}
            </label>
            <button
              type="button"
              onClick={toggleVoiceInput}
              disabled={isSubmitting || voiceProcessing}
              className={voiceListening ? 'btn-danger' : 'btn-secondary'}
              style={{ padding: '6px 14px', fontSize: 13 }}
            >
              {voiceProcessing ? <Loader2 size={14} className="animate-spin" /> : voiceListening ? <Square size={12} /> : <Mic size={14} />}
              {voiceProcessing ? t.voiceProcessing : voiceListening ? t.voiceStop : t.voiceBtn}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span style={{ fontSize: 22, fontWeight: 600, color: 'var(--text-secondary)' }}>₹</span>
            <input
              type="number"
              inputMode="decimal"
              autoFocus
              placeholder="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              style={{ width: '100%', border: 'none', outline: 'none', fontSize: 26, fontWeight: 650, color: 'var(--text)', backgroundColor: 'transparent', fontVariantNumeric: 'tabular-nums' }}
            />
          </div>

          {voiceStatus && (
            <div className={`notice ${voiceStatusError ? 'error' : 'success'}`} style={{ marginTop: 10 }}>
              {voiceStatus}
            </div>
          )}
        </div>

        <div className="card form-row">
          <div className="field">
            <label className="field-label flex items-center gap-1" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              <CreditCard size={13} /> {t.paymentMethod}
            </label>
            <div className="segmented">
              {['CASH', 'UPI', 'ONLINE'].map((pm) => (
                <button
                  key={pm}
                  type="button"
                  className={paymentMethod === pm ? 'active' : ''}
                  onClick={() => setPaymentMethod(pm)}
                >
                  {t.paymentMethods[pm] || pm}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label className="field-label flex items-center gap-1" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              <CalendarIcon size={13} /> {t.date}
            </label>
            <input type="date" className="input" required value={date} onChange={(e) => setDate(e.target.value)} />
          </div>

          <div className="field">
            <label className="field-label flex items-center gap-1" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              <Tag size={13} /> {t.description}
            </label>
            <input
              type="text"
              className="input"
              required
              maxLength={500}
              placeholder={t.descriptionPlaceholder}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>

        <button
          type="button"
          className="btn-primary"
          disabled={isSubmitting || !amount}
          onClick={handleSubmit}
          style={{ width: '100%', minHeight: 44 }}
        >
          <Check size={16} />
          {isSubmitting ? t.saving : isGive ? t.saveUdhaar(amount || 0) : t.savePayment(amount || 0)}
        </button>
      </div>
    </div>
  );
}
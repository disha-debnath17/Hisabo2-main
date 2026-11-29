import React, { useEffect, useState, useRef } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { api } from '../services/api';

export default function ListeningScreen({
  lang = 'en',
  onBack,
  onStopAndReview,
  onDiscard,
  initialTranscript = "Sunita took rice for ₹350. She'll pay ₹500 tomorrow. Remind me to order oil tomorrow morning."
}) {
  const processingText = {
    en: 'AI is organizing your entries...',
    bn: 'AI আপনার হিসাবগুলো সাজাচ্ছে...',
    hi: 'AI आपके हिसाब को व्यवस्थित कर रहा है...'
  }[lang] || 'AI is organizing your entries...';
  const [seconds, setSeconds] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const recognitionRef = useRef(null);

  // ১. রেকর্ডিং টাইমার
  useEffect(() => {
    const timer = setInterval(() => {
      setSeconds(s => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTimer = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  // ২. ব্রাউজার স্পিচ রিকগনিশন (Speech-to-Text)
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = lang === 'bn' ? 'bn-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';

      recognition.onstart = () => setIsListening(true);

      recognition.onresult = (event) => {
        let currentText = '';
        for (let i = 0; i < event.results.length; i++) {
          currentText += event.results[i][0].transcript + ' ';
        }
        setTranscript(currentText.trim());
      };

      recognition.onerror = (err) => {
        console.warn('Speech recognition warning/error:', err.error);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      try {
        recognition.start();
      } catch (err) {
        console.warn('Speech recognition already started:', err);
      }
    } else {
      // ব্রাউজার সাপোর্ট না থাকলে ডিফল্ট টেক্সট ফলব্যাক
      setTranscript(initialTranscript);
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [initialTranscript, lang]);

  // ৩. ব্যাকএন্ডে AI পার্সিং কল
  const handleStopAndReview = async () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);

    const spokenText = transcript.trim() || initialTranscript;

    try {
      setIsProcessing(true);
      // ব্যাকএন্ড API-এ ভয়েস ট্রান্সক্রিপ্ট পাঠানো
      const res = await api.parseVoiceTranscript(spokenText);
      
      if (res && res.parsed) {
        onStopAndReview(res.parsed);
      } else {
        onStopAndReview(null);
      }
    } catch (error) {
      console.error('Error parsing transcript via AI:', error);
      // অফলাইন বা ত্রুটি হলে ফলব্যাক সহ রিভিউতে পাঠানো
      onStopAndReview(null);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="screen-content" style={{ justifyContent: 'space-between' }}>
      <div>
        <div className="header-bar">
          <button className="icon-btn" onClick={onBack} disabled={isProcessing}>
            <ArrowLeft size={22} />
          </button>
          <span className="header-title">Listening</span>
        </div>

        <div style={{ marginBottom: '14px' }}>
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            backgroundColor: 'var(--color-red-soft)',
            color: 'var(--color-red-text)',
            borderRadius: 'var(--radius-full)',
            padding: '4px 12px',
            fontSize: '11px',
            fontWeight: 700,
            letterSpacing: '0.04em'
          }}>
            <span style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              backgroundColor: 'var(--color-red-text)',
              opacity: isListening ? 1 : 0.4
            }}></span>
            {isListening ? `RECORDING • ${formatTimer(seconds)}` : `PAUSED • ${formatTimer(seconds)}`}
          </span>
        </div>

        <h1 className="screen-title" style={{ fontSize: '24px', marginBottom: '4px' }}>
          {isProcessing ? 'Thinking...' : "I'm listening..."}
        </h1>
        <p className="screen-subtitle" style={{ marginBottom: '20px' }}>
          {isProcessing ? processingText : 'Speak naturally. You can pause to think.'}
        </p>

        {/* Dynamic Waveform Visualizer */}
        <div style={{
          backgroundColor: '#edf5f0',
          borderRadius: 'var(--radius-xl)',
          padding: '24px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '5px',
          marginBottom: '20px',
          height: '80px'
        }}>
          {[18, 32, 48, 26, 56, 38, 20, 44, 52, 28, 46, 34, 58, 24, 40, 18, 30].map((h, i) => (
            <div
              key={i}
              className="wave-bar"
              style={{
                height: isListening ? `${h}px` : '8px',
                transition: 'height 0.2s ease',
                animationDelay: `${(i * 0.08).toFixed(2)}s`
              }}
            />
          ))}
        </div>

        {/* Live Transcript Box */}
        <div className="card" style={{ padding: '16px 18px', marginBottom: '16px' }}>
          <div style={{ marginBottom: '8px' }}>
            <span className="pill-badge green" style={{ fontSize: '10px' }}>
              LIVE TRANSCRIPT
            </span>
          </div>

          <p style={{
            fontSize: '15px',
            fontWeight: 600,
            color: 'var(--color-ink)',
            lineHeight: 1.5,
            marginBottom: '10px',
            minHeight: '44px'
          }}>
            {transcript ? `“${transcript}”` : `“${initialTranscript}”`}
          </p>

          <div style={{ fontSize: '11px', color: 'var(--color-ink-muted)' }}>
            English + Hindi + Bengali • detected automatically
          </div>
        </div>

        <p style={{ fontSize: '12px', color: 'var(--color-ink-muted)', lineHeight: 1.45, padding: '0 4px' }}>
          Not quite right? You can edit the words and details on the next step.
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '20px' }}>
        <button
          className="btn-primary"
          onClick={handleStopAndReview}
          disabled={isProcessing}
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
        >
          {isProcessing ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              <span>Analyzing with AI...</span>
            </>
          ) : (
            'Stop & review'
          )}
        </button>
        <button
          className="btn-secondary"
          onClick={onDiscard}
          disabled={isProcessing}
        >
          Discard recording
        </button>
      </div>
    </div>
  );
}
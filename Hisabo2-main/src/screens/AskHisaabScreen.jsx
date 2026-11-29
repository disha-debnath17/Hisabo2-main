import React, { useEffect, useRef, useState, useCallback } from 'react';
import { ArrowLeft, Mic, Plus, RotateCcw, Send, Square, Loader2 } from 'lucide-react';
import { api } from '../services/api';

const SUGGESTED_QUESTIONS = {
  en: [
    'How much udhaar is outstanding?',
    'Who owes me the most money?',
    'How much did I sell today?',
    'Which payments are overdue?',
    'What payments are expected tomorrow?',
    'Summarise my shop today.',
    'What tasks are pending?'
  ],
  bn: [
    'দোকানে মোট কত টাকা বাকি আছে?',
    'কার কাছে সবচেয়ে বেশি বাকি?',
    'আজকে সারাদিনে কত বিক্রি হলো?',
    'কোন কোন পেমেন্ট ওভারডিউ হয়ে গেছে?',
    'কালকে কার কার টাকা দেওয়ার কথা?',
    'আজকের দোকানের একটা সংক্ষিপ্ত হিসাব দাও',
    'কোন কাজগুলো পেন্ডিং রয়েছে?'
  ],
  hi: [
    'दुकान का कुल कितना उधार बाकी है?',
    'किस पर सबसे ज्यादा उधार बाकी है?',
    'आज की कुल बिक्री कितनी हुई?',
    'कौन से भुगतान की तारीख निकल चुकी है?',
    'कल किस-किस से पैसे मिलने वाले हैं?',
    'आज की दुकान का पूरा हिसाब बताइए',
    'कौन-कौन से काम बाकी हैं?'
  ]
};

export default function AskHisaabScreen({ lang = 'en', onBack }) {
  const welcome = {
    en: "Namaste! I know your shop's records. Ask me about sales, udhaar, payments, promises or anything recorded in your Hisabo.",
    hi: 'नमस्ते! मैं आपके दुकान के रिकॉर्ड जानता हूं। बिक्री, उधार, भुगतान, वादे या Hisabo में दर्ज किसी भी बात के बारे में पूछें।',
    bn: 'নমস্কার! আমি আপনার দোকানের সমস্ত খাতার হিসাব জানি। বিক্রি, বাকি, জমা বা প্রমিজ নিয়ে যেকোনো প্রশ্ন মুখে বলুন বা টাইপ করুন।'
  };

  const [messages, setMessages] = useState([
    { role: 'assistant', content: welcome[lang] || welcome.en }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [retryMessage, setRetryMessage] = useState('');
  const [listening, setListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState('idle');

  const scrollRef = useRef(null);
  const recognitionRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const liveTranscriptRef = useRef('');
  const sendMessageRef = useRef(null);

  // টেক্সট-টু-স্পিচ (AI জবাব শোনার জন্য)
  const speechUtteranceRef = useRef(null);
  const speakingRef = useRef(false);
  const speakMessageRef = useRef(null); // যার জবাব বর্তমানে শোনা হচ্ছে

  const getVoiceLang = () => (lang === 'bn' ? 'bn-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN');

  const speakText = useCallback((text) => {
    if (!window.speechSynthesis) return;
    stopSpeaking();
    const utterance = new SpeechSynthesisUtterance(String(text));
    utterance.lang = getVoiceLang();
    utterance.rate = 0.95;
    utterance.pitch = 1;
    utterance.volume = 1;
    speechUtteranceRef.current = utterance;
    speakingRef.current = true;
    window.speechSynthesis.speak(utterance);
    utterance.onend = () => {
      speakingRef.current = false;
      speechUtteranceRef.current = null;
    };
    utterance.onerror = () => {
      speakingRef.current = false;
      speechUtteranceRef.current = null;
    };
  }, [lang]);

  const stopSpeaking = useCallback(() => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    speakingRef.current = false;
    speechUtteranceRef.current = null;
  }, []);

  const toggleSpeakMessage = useCallback((msgIndex, text) => {
    if (speakingRef.current && speakMessageRef.current === msgIndex) {
      stopSpeaking();
      speakMessageRef.current = null;
    } else {
      speakMessageRef.current = msgIndex;
      speakText(text);
    }
  }, [speakText, stopSpeaking]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => () => {
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    try { recognitionRef.current?.abort?.(); } catch (e) {}
    stopSpeaking();
  }, []);

  const sendMessage = useCallback(async (messageText) => {
    const text = String(messageText || '').trim();
    if (!text || loading) return;

    setError('');
    setRetryMessage('');
    setInput('');
    liveTranscriptRef.current = '';
    setMessages((current) => [...current, { role: 'user', content: text }]);
    setLoading(true);

    try {
      const recentHistory = messages
        .filter((message) => message.role === 'assistant' || message.role === 'user')
        .slice(-8);
      const response = await api.askHisaab(text, recentHistory);
      setMessages((current) => [...current, { role: 'assistant', content: response.answer }]);
    } catch (requestError) {
      setError(requestError.message || 'Unable to answer the question.');
      setRetryMessage(text);
    } finally {
      setLoading(false);
    }
  }, [loading, messages]);

  // স্টেল ক্লোজার গার্ড
  useEffect(() => {
    sendMessageRef.current = sendMessage;
  }, [sendMessage]);

  const clearConversation = () => {
    setMessages([{ role: 'assistant', content: welcome[lang] || welcome.en }]);
    setError('');
    setRetryMessage('');
  };

  const stopVoice = useCallback(() => {
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    setListening(false);
    setVoiceStatus('idle');

    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (e) {}
      recognitionRef.current = null;
    }
  }, []);

  // ব্রাউজার নেটিভ স্পিচ রিকগনিশন
  const startVoice = () => {
    setError('');
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError(lang === 'bn' ? 'আপনার ব্রাউজারে ভয়েস সাপোর্ট নেই। গুগল ক্রোম ব্যবহার করুন।' : 'Speech recognition not supported in this browser. Please use Google Chrome.');
      return;
    }

    try {
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch (e) {}
      }

      const recognition = new SpeechRecognition();
      recognition.lang = lang === 'bn' ? 'bn-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
      recognition.interimResults = true;
      recognition.continuous = true;

      recognition.onstart = () => {
        setListening(true);
        setVoiceStatus('listening');
        liveTranscriptRef.current = '';
        setError('');
      };

      recognition.onresult = (event) => {
        let interimText = '';
        let finalText = '';

        for (let i = 0; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalText += transcript + ' ';
          } else {
            interimText += transcript;
          }
        }

        const fullCurrentSpoken = (finalText + interimText).trim();
        if (fullCurrentSpoken) {
          liveTranscriptRef.current = fullCurrentSpoken;
          setInput(fullCurrentSpoken);

          // কথা বলা শেষ করে ১.৫ সেকেন্ড থামলে অটো-সেন্ড হবে
          if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
          silenceTimerRef.current = setTimeout(() => {
            stopVoice();
            const text = fullCurrentSpoken.trim();
            if (text && sendMessageRef.current) {
              sendMessageRef.current(text);
            } else if (text && !sendMessageRef.current) {
              // Fallback: directly add message if ref not ready yet
              setMessages((current) => [...current, { role: 'user', content: text }]);
              setInput('');
            }
          }, 1500);
        }
      };

      recognition.onerror = (event) => {
        if (event.error === 'no-speech') return;
        if (event.error === 'not-allowed') {
          setError(lang === 'bn' ? 'মাইক্রোফোন অনুমতি দেওয়া হয়নি। ব্রাউজার সেটিংসে অনুমতি দিন।' : 'Microphone permission denied.');
        } else if (event.error !== 'aborted') {
          console.warn('SpeechRecognition warning:', event.error);
        }
        stopVoice();
      };

      recognition.onend = () => {
        setListening(false);
        setVoiceStatus('idle');
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.warn('SpeechRecognition start failed:', err);
      setListening(false);
      setVoiceStatus('idle');
      setError(lang === 'bn' ? 'মাইক্রোফোন শুরু করা যায়নি। অনুমতি দিয়ে আবার চেষ্টা করুন।' : 'Microphone could not start. Please grant permission and try again.');
    }
  };

  const activeSuggestions = SUGGESTED_QUESTIONS[lang] || SUGGESTED_QUESTIONS.en;

  return (
    <div className="screen-content" style={{ padding: 0, gap: 0, overflow: 'hidden', height: '100%', boxSizing: 'border-box' }}>
      {/* Header */}
      <div style={{
        height: '56px',
        padding: '8px 14px',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        borderBottom: '1px solid #e2e8f0',
        backgroundColor: '#ffffff',
        flexShrink: 0
      }}>
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          style={{
            width: '38px',
            height: '38px',
            borderRadius: '11px',
            border: '1px solid #e2e8f0',
            background: '#ffffff',
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
            color: '#1a1f1d'
          }}
        >
          <ArrowLeft size={19} />
        </button>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 800, fontSize: '16px', color: '#1a1f1d' }}>Ask Hisabo AI</div>
          <div style={{ color: '#68736d', fontSize: '11px', fontWeight: 600 }}>
            {listening ? (lang === 'bn' ? '🔴 কথা শুনছি...' : '🔴 Listening to your voice...') : (lang === 'bn' ? 'দোকানের স্মার্ট হিসাব সহকারী' : 'Your personal shop intelligence assistant.')}
          </div>
        </div>

        <button
          type="button"
          onClick={clearConversation}
          title="New conversation"
          aria-label="New conversation"
          style={{
            width: '38px',
            height: '38px',
            border: 'none',
            borderRadius: '11px',
            background: '#edf7f2',
            color: '#135d47',
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer'
          }}
        >
          <Plus size={19} />
        </button>
      </div>

      {/* Messages Scroll Area */}
      <div ref={scrollRef} style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px', backgroundColor: '#faf9f5' }}>
        {messages.map((message, index) => (
          <div key={`${message.role}-${index}`} style={{ display: 'flex', justifyContent: message.role === 'user' ? 'flex-end' : 'flex-start', gap: '8px', alignItems: 'flex-end' }}>
            {message.role === 'assistant' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div style={{
                  maxWidth: '82%',
                  borderRadius: '16px 16px 16px 4px',
                  background: '#ffffff',
                  color: '#1a1f1d',
                  border: '1px solid #e2e8f0',
                  padding: '10px 14px',
                  fontSize: '13px',
                  lineHeight: 1.5,
                  whiteSpace: 'pre-wrap',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.03)'
                }}>
                  {message.content}
                </div>
              </div>
            )}
            {message.role === 'user' && (
              <div style={{
                maxWidth: '82%',
                borderRadius: '16px 16px 4px 16px',
                background: '#135d47',
                color: '#ffffff',
                border: 'none',
                padding: '10px 14px',
                fontSize: '13px',
                lineHeight: 1.5,
                whiteSpace: 'pre-wrap',
                boxShadow: '0 2px 6px rgba(0,0,0,0.03)'
              }}>
                {message.content}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#135d47', fontSize: '12px', fontWeight: 700, padding: '4px' }}>
            <Loader2 size={16} className="animate-spin" /> {lang === 'bn' ? 'দোকানের খাতা যাচাই করা হচ্ছে...' : 'Checking shop records with AI...'}
          </div>
        )}

        {/* Suggested Questions */}
        {messages.length === 1 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px', marginTop: '6px' }}>
            {activeSuggestions.map((question) => (
              <button
                key={question}
                type="button"
                onClick={() => sendMessage(question)}
                style={{
                  border: '1px solid #cfe0d4',
                  borderRadius: '999px',
                  background: '#ffffff',
                  color: '#135d47',
                  padding: '7px 12px',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
                }}
              >
                {question}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Voice / Error Banner */}
      {(error || listening || voiceStatus === 'processing') && (
        <div style={{
          margin: '0 12px 8px',
          padding: '8px 12px',
          borderRadius: '10px',
          background: listening ? '#ecfdf5' : '#fee2e2',
          color: listening ? '#047857' : '#dc2626',
          fontSize: '12px',
          fontWeight: 600,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
          border: listening ? '1px solid #a7f3d0' : '1px solid #fecaca'
        }}>
          <span>
            {listening
              ? (lang === 'bn' ? '🎙️ শুনছি... মুখে বলুন (থামলে নিজে থেকেই সেন্ড হবে)' : '🎙️ Listening... speak naturally (will auto-send on pause)')
              : error}
          </span>
          {listening ? (
            <button
              type="button"
              onClick={stopVoice}
              style={{ border: 'none', background: 'none', color: '#b91c1c', fontWeight: 800, cursor: 'pointer' }}
            >
              {lang === 'bn' ? 'থামুন' : 'Stop'}
            </button>
          ) : retryMessage ? (
            <button
              type="button"
              onClick={() => sendMessage(retryMessage)}
              style={{ border: 'none', background: 'none', color: 'inherit', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}
            >
              <RotateCcw size={14} /> Retry
            </button>
          ) : null}
        </div>
      )}

      {/* Input Bar */}
      <div style={{
        borderTop: '1px solid #e2e8f0',
        background: '#ffffff',
        padding: '10px 12px',
        display: 'flex',
        gap: '8px',
        alignItems: 'center',
        flexShrink: 0
      }}>
        <button
          type="button"
          onClick={listening ? stopVoice : startVoice}
          aria-label={listening ? 'Stop voice input' : 'Start voice input'}
          style={{
            width: '42px',
            height: '42px',
            flexShrink: 0,
            borderRadius: '12px',
            border: listening ? '2px solid #ef4444' : '1px solid #bbf7d0',
            background: listening ? '#fee2e2' : '#f0fdf4',
            color: listening ? '#ef4444' : '#135d47',
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
            boxShadow: listening ? '0 0 10px rgba(239, 68, 68, 0.3)' : 'none',
            transition: 'all 0.15s ease'
          }}
        >
          {listening ? <Square size={16} fill="#ef4444" /> : <Mic size={19} />}
        </button>

        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Enter') sendMessage(input); }}
          maxLength={2000}
          placeholder={listening ? (lang === 'bn' ? 'শুনছি, মুখে বলুন...' : 'Listening, speak now...') : (lang === 'bn' ? 'দোকান সম্পর্কে প্রশ্ন লিখুন...' : 'Ask about your shop records...')}
          style={{
            flex: 1,
            minWidth: 0,
            height: '42px',
            border: listening ? '1.5px solid #10b981' : '1px solid #cbd5e1',
            borderRadius: '12px',
            padding: '0 12px',
            fontSize: '13px',
            outline: 'none',
            backgroundColor: listening ? '#f0fdf4' : '#ffffff',
            boxSizing: 'border-box'
          }}
        />

        <button
          type="button"
          onClick={() => sendMessage(input)}
          disabled={!input.trim() || loading}
          aria-label="Send"
          style={{
            width: '42px',
            height: '42px',
            flexShrink: 0,
            borderRadius: '12px',
            border: 'none',
            background: input.trim() && !loading ? '#135d47' : '#e2e8f0',
            color: '#ffffff',
            display: 'grid',
            placeItems: 'center',
            cursor: input.trim() && !loading ? 'pointer' : 'default'
          }}
        >
          <Send size={18} />
        </button>
      </div>
    </div>
  );
}
import { useState, useRef, useEffect, useCallback } from 'react';

export function useLiveVoice({
  lang = 'bn',
  onTranscript,
  onFinalText,
  silenceDuration = 1500
}) {
  const [isListening, setIsListening] = useState(false);
  const [liveText, setLiveText] = useState('');
  const [error, setError] = useState('');

  const recognitionRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const isListeningRef = useRef(false);
  const latestTextRef = useRef('');

  // রি-রেন্ডারে যাতে হুক বারবার রিস্টার্ট না হয় তার জন্য রেফ ব্যবহার
  const onTranscriptRef = useRef(onTranscript);
  const onFinalTextRef = useRef(onFinalText);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
    onFinalTextRef.current = onFinalText;
  }, [onTranscript, onFinalText]);

  const getLocale = (l) => {
    if (l === 'bn') return 'bn-IN';
    if (l === 'hi') return 'hi-IN';
    return 'en-IN';
  };

  const stopListening = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }

    isListeningRef.current = false;
    setIsListening(false);

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // Safe ignore
      }
      recognitionRef.current = null;
    }
  }, []);

  const startListening = useCallback(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError('আপনার ব্রাউজারে ভয়েস সাপোর্ট নেই। গুগল ক্রোম ব্যবহার করুন।');
      return;
    }

    // আগের কোনো সেশন চললে বন্ধ করা
    stopListening();
    setError('');
    setLiveText('');
    latestTextRef.current = '';

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = getLocale(lang);
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        isListeningRef.current = true;
        setIsListening(true);
      };

      recognition.onresult = (event) => {
        let finalTranscript = '';
        let interimTranscript = '';

        for (let i = 0; i < event.results.length; i++) {
          const item = event.results[i];
          if (item.isFinal) {
            finalTranscript += item[0].transcript + ' ';
          } else {
            interimTranscript += item[0].transcript;
          }
        }

        const currentSpoken = (finalTranscript + interimTranscript).trim();
        if (!currentSpoken) return;

        latestTextRef.current = currentSpoken;
        setLiveText(currentSpoken);

        if (onTranscriptRef.current) {
          onTranscriptRef.current(currentSpoken);
        }

        // দোকানদার কথা শেষ করে থামলে স্বয়ংক্রিয়ভাবে ফাইনাল টেক্সট পাঠানো
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = setTimeout(() => {
          const finalText = latestTextRef.current;
          if (finalText && onFinalTextRef.current) {
            onFinalTextRef.current(finalText);
          }
          stopListening();
        }, silenceDuration);
      };

      recognition.onerror = (event) => {
        // no-speech বা aborted স্বাভাবিক ইউজার ইভেন্ট, ক্র্যাশ করানোর দরকার নেই
        if (event.error === 'no-speech') return;
        if (event.error === 'not-allowed') {
          setError('মাইক্রোফোন ব্লক করা রয়েছে। ব্রাউজার সেটিংসে গিয়ে Mic পারমিশন দিন।');
        } else if (event.error !== 'aborted') {
          console.warn('Speech engine warning:', event.error);
        }
        stopListening();
      };

      recognition.onend = () => {
        // যদি ইউজার নিজে না থামায় এবং কোনো কথা রেকর্ড হয়ে থাকে তবেই ফাইনাল কল হবে
        if (isListeningRef.current) {
          if (latestTextRef.current && onFinalTextRef.current) {
            onFinalTextRef.current(latestTextRef.current);
          }
          setIsListening(false);
          isListeningRef.current = false;
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error('Failed to start speech engine:', err);
      setError('মাইক্রোফোন চালু করা যায়নি।');
      setIsListening(false);
    }
  }, [lang, silenceDuration, stopListening]);

  const toggleListening = useCallback(() => {
    if (isListeningRef.current) {
      stopListening();
    } else {
      startListening();
    }
  }, [startListening, stopListening]);

  useEffect(() => {
    return () => {
      stopListening();
    };
  }, [stopListening]);

  return {
    isListening,
    liveText,
    error,
    startListening,
    stopListening,
    toggleListening
  };
}
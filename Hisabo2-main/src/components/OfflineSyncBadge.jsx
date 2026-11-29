import React, { useEffect, useState } from 'react';
import { WifiOff, RefreshCw, ShieldCheck } from 'lucide-react';
import { countQueuedEntries } from '../utils/offlineStatus.js';

const COPY = {
  en: {
    offline: 'Offline — will sync',
    queued: (n) => `· ${n} queued`,
    syncing: (n) => `Syncing ${n}…`,
    ready: 'Offline-ready'
  },
  bn: {
    offline: 'অফলাইন — পরে সিঙ্ক হবে',
    queued: (n) => `· ${n}টি জমা আছে`,
    syncing: (n) => `${n}টি সিঙ্ক হচ্ছে…`,
    ready: 'অফলাইনেও চলে'
  },
  hi: {
    offline: 'ऑफ़लाइन — बाद में sync होगा',
    queued: (n) => `· ${n} कतार में`,
    syncing: (n) => `${n} sync हो रहे…`,
    ready: 'ऑफ़लाइन-तैयार'
  }
};

// Explicit trust badge for voice capture: shows when the network drops,
// while queued entries drain after reconnect, and as an "offline-ready"
// chip during recording on a healthy connection.
export default function OfflineSyncBadge({ lang = 'en', active = false }) {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  const [queued, setQueued] = useState(() => (typeof localStorage === 'undefined' ? 0 : countQueuedEntries()));

  useEffect(() => {
    const update = () => {
      setOnline(navigator.onLine);
      setQueued(countQueuedEntries());
    };
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    const intervalId = window.setInterval(() => setQueued(countQueuedEntries()), 2000);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
      window.clearInterval(intervalId);
    };
  }, []);

  const t = COPY[lang] || COPY.en;

  if (!online) {
    return (
      <span className="badge amber" role="status">
        <WifiOff size={12} />
        {t.offline}{queued > 0 ? ` ${t.queued(queued)}` : ''}
      </span>
    );
  }

  if (queued > 0) {
    return (
      <span className="badge green" role="status">
        <RefreshCw size={12} className="animate-spin" />
        {t.syncing(queued)}
      </span>
    );
  }

  if (active) {
    return (
      <span className="badge green" role="status">
        <ShieldCheck size={12} />
        {t.ready}
      </span>
    );
  }

  return null;
}
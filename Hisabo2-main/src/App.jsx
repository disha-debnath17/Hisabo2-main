import React, { useState, useEffect, useRef } from 'react';
import { API_BASE, api, apiFetch } from './services/api';
import LoginScreen from './screens/LoginScreen';
import ForgotPasswordScreen from './screens/ForgotPasswordScreen';
import HomeScreen from './screens/HomeScreen';
import AddCustomerScreen from './screens/AddCustomerScreen';
import CustomerAccountScreen from './screens/CustomerAccountScreen';
import AddEntryScreen from './screens/AddEntryScreen';
import PaymentReceiptScreen from './screens/PaymentReceiptScreen';
import AskHisaabScreen from './screens/AskHisaabScreen';
import PromiseTrackerScreen from './screens/PromiseTrackerScreen';
import ReminderPreviewScreen from './screens/ReminderPreviewScreen';
import ShopTasksScreen from './screens/ShopTasksScreen';
import DemoPayPortal from './screens/DemoPayPortal';
import SideNav from './components/SideNav';
import LoadingScreen from './components/LoadingScreen';
import RecoveryScreen from './screens/RecoveryScreen';
import StatementsScreen from './screens/StatementsScreen';
import PromiseIntelligenceScreen from './screens/PromiseIntelligenceScreen';
import OfflineSyncBadge from './components/OfflineSyncBadge';
import UpiReconcileScreen from './screens/UpiReconcileScreen';
import { buildQuantityReview, parseQuantityItem } from './utils/voiceQuantity';
import { extractDueDate } from './utils/voiceDueDate';
import { dayKey, pendingFollowUps, markFollowReady } from './utils/promiseIntelligence';
import {
  monthKey, isAutoEnabled, getLastSentMonth, markMonthSent,
  appendStatementLog, runAutoStatements
} from './utils/monthlyStatement';
import CustomerDuplicateDialog from './components/CustomerDuplicateDialog';
import { translations } from './data/translations';
import { resolvePromiseCustomerId } from './utils/promiseCustomer';
import {
  ArrowLeft, UserPlus, Calendar, Plus, CheckCircle, Clock,
  Mic, Square, Loader2, Send, X, Search, Trash2, Check,
  Settings as SettingsIcon, Database, RefreshCw, Save, AlertTriangle, Bell
} from 'lucide-react';

const STORAGE_PROMISES_KEY = 'hisaab_promises_cache';
const getAccountPromisesKey = (accountId) => `${STORAGE_PROMISES_KEY}_${accountId}`;

const VOICE_TEXTS = {
  en: {
    headerTitle: 'Shop Memory (AI Voice)',
    starting: 'Starting microphone...',
    tapToStart: 'Tap to Start Speaking',
    recording: (sec) => `Recording (${sec}s)... Speak now`,
    micActive: (sec) => `Microphone active (${sec}s)... Tap below when done`,
    processing: 'AI is processing entry...',
    idleHint: 'Say: "Ramesh took ₹350 rice on udhaar" or "Shima paid ₹200"',
    stopBtn: 'Stop & Process Entry',
    orManual: 'TYPE THE FULL ENTRY: NAME + AMOUNT + ACTION',
    inputPlaceholder: 'e.g. Ramesh paid 200 or took 300 udhaar',
    alertShort: 'Recording was too short! Please speak clearly into the mic.',
    alertMicError: 'Could not access the microphone. Check browser permission and make sure a microphone is available.',
    alertMicMissing: 'No microphone was found. Connect a microphone and try again.',
    unsupported: 'Voice recording is not supported in this browser. Please enter the transaction text manually.',
    noSpeech: 'No voice recording or transcript was captured. Please check the microphone and try again.',
    recordingError: 'The recording could not be completed. Please try again.'
  },
  bn: {
    headerTitle: 'দোকানের খাতা (ভয়েস রেকর্ড)',
    starting: 'মাইক্রোফোন চালু হচ্ছে...',
    tapToStart: 'কথা বলতে ট্যাপ করুন',
    recording: (sec) => `রেকর্ড হচ্ছে (${sec} সেকেন্ড)... কথা বলুন`,
    micActive: (sec) => `মাইক চালু আছে (${sec} সেকেন্ড)... বলা শেষ হলে নিচে চাপুন`,
    processing: 'AI হিসাব রেকর্ড করছে...',
    idleHint: 'বলুন: "রমেশ ৩৫০ টাকার চাল বাকি নিল" বা "সীমা ২০০ টাকা দিল"',
    stopBtn: 'রেকর্ড বন্ধ করে হিসাব যুক্ত করুন',
    orManual: 'পুরো লেনদেন লিখুন: নাম + টাকা + কাজ',
    inputPlaceholder: 'যেমন: রমেশ ২০০ টাকা দিল বা ৩০০ টাকা বাকি নিল',
    alertShort: 'রেকর্ডিং খুব ছোট ছিল! অনুগ্রহ করে মাইকে কথা বলুন।',
    alertMicError: 'মাইক্রোফোন চালু করা যায়নি। ব্রাউজারের অনুমতি ও মাইক্রোফোন সংযোগ পরীক্ষা করুন।',
    alertMicMissing: 'কোনো মাইক্রোফোন পাওয়া যায়নি। মাইক্রোফোন সংযোগ করে আবার চেষ্টা করুন।',
    unsupported: 'এই ব্রাউজারে ভয়েস রেকর্ডিং চলে না। অনুগ্রহ করে লেনদেনের লেখা লিখুন।',
    noSpeech: 'কোনো কথা বা রেকর্ডিং পাওয়া যায়নি। মাইক্রোফোন পরীক্ষা করে আবার চেষ্টা করুন।',
    recordingError: 'রেকর্ডিং সম্পূর্ণ করা যায়নি। আবার চেষ্টা করুন।'
  },
  hi: {
    headerTitle: 'दुकान खाता (वॉयस रिकॉर्ड)',
    starting: 'माइक्रोफ़ोन शुरू हो रहा है...',
    tapToStart: 'बोलने के लिए टैप करें',
    recording: (sec) => `रिकॉर्डिंग जारी है (${sec} सेकंड)... बोलिए`,
    micActive: (sec) => `माइक चालू है (${sec} सेकंड)... पूरा होने पर नीचे दबाएं`,
    processing: 'AI हिसाब दर्ज कर रहा है...',
    idleHint: 'बोलिए: "रमेश ने ३५० का सामान उधार लिया" या "सुनीता ने २०० जमा किया"',
    stopBtn: 'रिकॉर्डिंग रोकें और खाता अपडेट करें',
    orManual: 'पूरा लेन-देन लिखें: नाम + राशि + काम',
    inputPlaceholder: 'जैसे: रमेश ने 200 दिए या 300 उधार लिए',
    alertShort: 'रिकॉर्डिंग बहुत छोटी थी! कृपया स्पष्ट रूप से बोलें।',
    alertMicError: 'माइक्रोफ़ोन शुरू नहीं हो सका। ब्राउज़र की अनुमति और माइक्रोफ़ोन जाँचें।',
    alertMicMissing: 'कोई माइक्रोफ़ोन नहीं मिला। माइक्रोफ़ोन जोड़कर फिर कोशिश करें।',
    unsupported: 'इस ब्राउज़र में वॉइस रिकॉर्डिंग समर्थित नहीं है। कृपया लेन-देन का पाठ लिखें।',
    noSpeech: 'कोई आवाज़ या रिकॉर्डिंग नहीं मिली। माइक्रोफ़ोन जाँचकर फिर कोशिश करें।',
    recordingError: 'रिकॉर्डिंग पूरी नहीं हो सकी। फिर से कोशिश करें।'
  }
};

export default function App() {
  const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  if (urlParams && urlParams.get('demoPay') === 'true') {
    return <DemoPayPortal />;
  }

  const [currentScreen, setCurrentScreen] = useState('home');
  const [authStatus, setAuthStatus] = useState('checking');
  const [bootReady, setBootReady] = useState(false);
  const [splashGone, setSplashGone] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [authError, setAuthError] = useState('');
  const [promiseStorageKey, setPromiseStorageKey] = useState(STORAGE_PROMISES_KEY);
  const [stats, setStats] = useState({
    totalToCollect: 0,
    customerCount: 0,
    receivedToday: 0,
    udhaarToday: 0
  });
  const [customers, setCustomers] = useState([]);

  const [promises, setPromises] = useState([]);
  const [selectedReminderPromise, setSelectedReminderPromise] = useState(null);

  const [currentReceipt, setCurrentReceipt] = useState(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerLoading, setCustomerLoading] = useState(false);
  const [customerError, setCustomerError] = useState('');
  const [transactionType, setTransactionType] = useState('GIVE');
  const [transactionNotice, setTransactionNotice] = useState('');
  const transactionSubmittingRef = useRef(false);
  const customerRequestRef = useRef(0);

  const [currentLang, setCurrentLang] = useState(() => {
    const savedLang = localStorage.getItem('app_lang');
    return ['en', 'bn', 'hi'].includes(savedLang) ? savedLang : 'en';
  });
  const t = translations[currentLang] || translations.en;

  useEffect(() => {
    document.documentElement.lang = currentLang;
  }, [currentLang]);

  useEffect(() => () => {
    clearInterval(timerRef.current);
    try {
      recognitionRef.current?.abort?.();
    } catch (error) {
      console.warn('Failed to stop speech recognition during cleanup:', error);
    }
    try {
      if (mediaRecorderRef.current?.state !== 'inactive') mediaRecorderRef.current?.stop();
    } catch (error) {
      console.warn('Failed to stop voice recording during cleanup:', error);
    }
    audioStreamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  const [selectedCustomerIds, setSelectedCustomerIds] = useState([]);
  const longPressTimerRef = useRef(null);
  const isLongPressRef = useRef(false);

  const [showPromiseModal, setShowPromiseModal] = useState(false);
  const [promiseDuplicateDialog, setPromiseDuplicateDialog] = useState(null);
  const [newPromiseData, setNewPromiseData] = useState({
    customerName: '',
    amount: '',
    dueDate: 'Tomorrow'
  });

  const [memoryListening, setMemoryListening] = useState(false);
  const [memoryStarting, setMemoryStarting] = useState(false);
  const [memoryProcessing, setMemoryProcessing] = useState(false);
  const [memoryRecordError, setMemoryRecordError] = useState('');
  const [memoryTranscript, setMemoryTranscript] = useState('');
  const [voiceReviewEntry, setVoiceReviewEntry] = useState(null);
  const [voiceDuplicateDialog, setVoiceDuplicateDialog] = useState(null);
  const [manualInputText, setManualInputText] = useState('');
  const [voiceLang, setVoiceLang] = useState(() => localStorage.getItem('hisaab_voice_lang') || '');
  const micLang = voiceLang || currentLang;
  const [longConversation, setLongConversation] = useState(() => localStorage.getItem('hisaab_voice_long') === '1');
  const longConversationRef = useRef(longConversation);
  const listeningIntentRef = useRef(false);
  const [recordSeconds, setRecordSeconds] = useState(0);

  const transcriptRef = useRef('');
  const mediaRecorderRef = useRef(null);
  const audioStreamRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordingMimeTypeRef = useRef('');
  const recordingStartedAtRef = useRef(0);
  const stoppingMemoryRef = useRef(false);
  const timerRef = useRef(null);
  const recognitionRef = useRef(null);

  const [shopInfo, setShopInfo] = useState({
    shopName: localStorage.getItem('shop_name') || 'My Kirana Store',
    ownerName: localStorage.getItem('shop_owner_name') || 'Friend'
  });

  const handleLanguageChange = async (newLang) => {
    if (!translations[newLang]) return;
    const previousLanguage = currentUser?.language;
    setCurrentLang(newLang);
    localStorage.setItem('app_lang', newLang);
    if (currentUser) {
      try {
        const response = await api.updateAccount({ language: newLang });
        setCurrentUser(response.user);
      } catch (error) {
        console.error('Failed to save language preference:', error);
        setCurrentLang(previousLanguage || 'en');
        localStorage.setItem('app_lang', previousLanguage || 'en');
        alert(error.message);
      }
    }
  };

  const syncLocalPromises = async (storageKey = promiseStorageKey) => {
    let cachedPromises;
    try {
      cachedPromises = JSON.parse(localStorage.getItem(storageKey) || 'null');
    } catch (error) {
      console.error('Failed to parse cached promises:', error);
      return [];
    }
    if (!Array.isArray(cachedPromises)) return [];

    let updatedPromises = cachedPromises;
    for (const promise of cachedPromises.filter((item) => String(item._id || '').startsWith('local_'))) {
      try {
        const response = await api.createPromise(promise);
        if (response?.promise) {
          updatedPromises = updatedPromises.map((item) =>
            item._id === promise._id ? response.promise : item
          );
        }
      } catch (error) {
        console.error('Failed to sync local promise:', error);
      }
    }

    if (updatedPromises !== cachedPromises) {
      setPromises(updatedPromises);
      localStorage.setItem(storageKey, JSON.stringify(updatedPromises));
    }
    return updatedPromises;
  };

  const loadData = async (storageKey = promiseStorageKey) => {
    try {
      const cachedPromises = await syncLocalPromises(storageKey);
      const [fetchedStats, fetchedCustomers, fetchedPromises] = await Promise.all([
        api.getDashboardStats().catch(() => ({ totalToCollect: 0, customerCount: 0, receivedToday: 0, udhaarToday: 0 })),
        api.getCustomers().catch(() => []),
        api.getPromises().catch((error) => {
          console.error('Failed to fetch promises:', error);
          return [];
        })
      ]);
      setStats(fetchedStats || { totalToCollect: 0, customerCount: 0, receivedToday: 0, udhaarToday: 0 });
      setCustomers(Array.isArray(fetchedCustomers) ? fetchedCustomers : []);

      if (Array.isArray(fetchedPromises) && fetchedPromises.length > 0) {
        const pendingLocalPromises = cachedPromises.filter((promise) =>
          String(promise._id || '').startsWith('local_') &&
          !fetchedPromises.some((serverPromise) => serverPromise.clientPromiseId === promise._id)
        );
        const reconciledPromises = [...fetchedPromises, ...pendingLocalPromises];
        setPromises(reconciledPromises);
        localStorage.setItem(storageKey, JSON.stringify(reconciledPromises));
      }
    } catch (err) {
      console.error('Error loading data:', err);
    }
  };

  const activateAccount = async (user) => {
    const accountStorageKey = getAccountPromisesKey(user.id);
    const accountQueueKey = `hisaab_offline_queue_${user.id}`;

    if (user.ownsLegacyData) {
      const legacyPromiseCache = localStorage.getItem(STORAGE_PROMISES_KEY);
      if (!localStorage.getItem(accountStorageKey) && legacyPromiseCache) {
        localStorage.setItem(accountStorageKey, legacyPromiseCache);
      }
      localStorage.removeItem(STORAGE_PROMISES_KEY);

      const legacyQueue = localStorage.getItem('hisaab_offline_queue');
      if (!localStorage.getItem(accountQueueKey) && legacyQueue) {
        localStorage.setItem(accountQueueKey, legacyQueue);
      }
      localStorage.removeItem('hisaab_offline_queue');
    } else {
      localStorage.removeItem(STORAGE_PROMISES_KEY);
      localStorage.removeItem('hisaab_offline_queue');
    }

    let cachedPromises = [];
    try {
      const stored = JSON.parse(localStorage.getItem(accountStorageKey) || '[]');
      if (Array.isArray(stored)) cachedPromises = stored;
    } catch (error) {
      console.error('Failed to parse account promise cache:', error);
    }

    setCurrentUser(user);
    setPromiseStorageKey(accountStorageKey);
    setPromises(cachedPromises);
    setCustomers([]);
    setStats({ totalToCollect: 0, customerCount: 0, receivedToday: 0, udhaarToday: 0 });
    setSelectedCustomer(null);
    setSelectedCustomerId('');
    setCurrentReceipt(null);
    setTransactionNotice('');
    setSelectedCustomerIds([]);
    setShopInfo({
      shopName: user.shopName || 'My Kirana Store',
      ownerName: user.name
    });
    setCurrentLang(user.language);
    setAuthError('');
    setAuthStatus('authenticated');
    setCurrentScreen('home');
    localStorage.setItem('shop_name', user.shopName || 'My Kirana Store');
    localStorage.setItem('shop_owner_name', user.name);
    localStorage.setItem('app_lang', user.language);

    await loadData(accountStorageKey);
  };

  const handleLogin = async (credentials) => {
    const response = await api.login(credentials);
    await activateAccount(response.user);
  };

  const handleRegister = async (accountData) => {
    const response = await api.register(accountData);
    await activateAccount(response.user);
  };

  const handleLogout = async () => {
    try {
      await api.logout();
      setCurrentUser(null);
      setAuthStatus('signed_out');
      setCustomers([]);
      setPromises([]);
      setStats({ totalToCollect: 0, customerCount: 0, receivedToday: 0, udhaarToday: 0 });
      setSelectedCustomer(null);
      setSelectedCustomerId('');
      setCurrentReceipt(null);
      setTransactionNotice('');
      setPromiseStorageKey(STORAGE_PROMISES_KEY);
      setShowSettingsModal(false);
      setAuthError('');
    } catch (error) {
      console.error('Failed to sign out:', error);
      alert(error.message);
    }
  };

  const loadCustomer = async (customerId) => {
    const requestId = ++customerRequestRef.current;
    setCustomerLoading(true);
    setCustomerError('');
    try {
      const [customer, transactions] = await Promise.all([
        api.getCustomer(customerId),
        api.getCustomerTransactions(customerId)
      ]);
      if (requestId !== customerRequestRef.current) return false;
      setSelectedCustomer({
        ...customer,
        transactions: Array.isArray(transactions) ? transactions : []
      });
      return true;
    } catch (error) {
      if (requestId === customerRequestRef.current) {
        console.error('Customer load error:', error);
        setCustomerError(t.customerLoadError);
      }
      return false;
    } finally {
      if (requestId === customerRequestRef.current) {
        setCustomerLoading(false);
      }
    }
  };

  const handleOpenCustomer = (customerId) => {
    setSelectedCustomerId(customerId || '');
    setSelectedCustomer(null);
    setTransactionNotice('');
    setCurrentScreen('customer_account');
    if (customerId) {
      loadCustomer(customerId);
    } else {
      setCustomerError(t.invalidCustomerId);
    }
  };

  const handleOpenPromiseCustomer = async (promise) => {
    let customerId = resolvePromiseCustomerId(promise, customers);
    if (!customerId) {
      try {
        const latestCustomers = await api.getCustomers();
        if (!Array.isArray(latestCustomers)) {
          throw new Error('Invalid customer list response.');
        }
        setCustomers(latestCustomers);
        customerId = resolvePromiseCustomerId(promise, latestCustomers);
      } catch (error) {
        console.error('Failed to resolve customer for promise:', error);
        alert(error.message || t.customerLoadError);
        return;
      }
    }

    if (!customerId) {
      alert(t.promiseCustomerNotFound);
      return;
    }

    handleOpenCustomer(customerId);
  };

  const executeDeleteCustomer = async (id) => {
    if (api.deleteCustomer) {
      return api.deleteCustomer(id);
    }
    const res = await apiFetch(`${API_BASE}/customers/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete customer');
    return res.json();
  };

  const handleSingleDelete = async (e, customer) => {
    e.stopPropagation();
    const confirmDelete = window.confirm(t.confirmDeleteCustomer(customer.name));
    if (!confirmDelete) return;

    try {
      await executeDeleteCustomer(customer._id);
      if (selectedCustomerId === customer._id) {
        setSelectedCustomerId('');
        setSelectedCustomer(null);
      }
      await loadData();
      alert(t.customerDeleted(customer.name));
    } catch (err) {
      console.error('Delete error:', err);
      alert(t.deleteCustomerError);
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedCustomerIds.length === 0) return;
    const count = selectedCustomerIds.length;
    const confirmDelete = window.confirm(t.confirmDeleteSelected(count));
    if (!confirmDelete) return;

    try {
      await Promise.all(selectedCustomerIds.map(id => executeDeleteCustomer(id)));
      setSelectedCustomerIds([]);
      await loadData();
      alert(t.customersDeleted(count));
    } catch (err) {
      console.error('Batch delete error:', err);
      alert(t.deleteSelectedError);
    }
  };

  const handleDeleteAllCustomers = async () => {
    if (customers.length === 0) {
      alert(t.noCustomersToDelete);
      return;
    }
    const confirmAll = window.confirm(t.confirmDeleteAll);
    if (!confirmAll) return;

    try {
      await Promise.all(customers.map(c => executeDeleteCustomer(c._id)));
      await loadData();
      alert(t.allCustomersDeleted);
      setShowSettingsModal(false);
    } catch (err) {
      alert(t.deleteAllError);
    }
  };

  const handleClearLocalStorage = async () => {
    const confirmClear = window.confirm(t.confirmClearStorage);
    if (!confirmClear) return;

    try {
      localStorage.removeItem(promiseStorageKey);
      setPromises([]);
      setShopInfo({
        shopName: currentUser?.shopName || 'My Kirana Store',
        ownerName: currentUser?.name || 'Friend'
      });
      setCurrentLang(currentUser?.language || 'en');
      localStorage.setItem('app_lang', currentUser?.language || 'en');
      localStorage.setItem('shop_name', currentUser?.shopName || 'My Kirana Store');
      localStorage.setItem('shop_owner_name', currentUser?.name || 'Friend');
      await loadData(promiseStorageKey);
      alert(t.storageCleared);
    } catch (error) {
      console.error('Failed to clear local account cache:', error);
      alert(error.message);
    }
  };

  const handleSaveShopSettings = async (e) => {
    e.preventDefault();
    try {
      const response = await api.updateAccount({
        name: shopInfo.ownerName,
        shopName: shopInfo.shopName
      });
      setCurrentUser(response.user);
      localStorage.setItem('shop_name', response.user.shopName || '');
      localStorage.setItem('shop_owner_name', response.user.name);
      alert(t.shopSaved);
      setShowSettingsModal(false);
    } catch (error) {
      console.error('Failed to save shop profile:', error);
      alert(error.message);
    }
  };

  const toggleSelectCustomer = (id) => {
    setSelectedCustomerIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleTouchStart = (id) => {
    isLongPressRef.current = false;
    longPressTimerRef.current = setTimeout(() => {
      isLongPressRef.current = true;
      toggleSelectCustomer(id);
      if (navigator.vibrate) navigator.vibrate(50);
    }, 450);
  };

  const handleTouchEnd = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
    }
  };

  // লেনদেন সেভ করার মেথড
  const handleSaveTransaction = async (transactionData) => {
    if (transactionSubmittingRef.current) return;
    if (!selectedCustomerId) {
      throw new Error('Select a customer before recording a transaction.');
    }

    transactionSubmittingRef.current = true;
    try {
      const incomingType = String(transactionData.type || transactionData.txType || transactionData.action || '')
        .toUpperCase()
        .trim();
      if (['RECEIVE', 'GOT', 'PAYMENT'].includes(incomingType)) {
        await syncLocalPromises();
      }

      const generatedClientTxId = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `tx-${Date.now()}-${Math.random().toString(36).slice(2)}`;

      await api.addTransaction({
        ...transactionData,
        customerId: selectedCustomerId,
        clientTxId: transactionData.clientTxId || generatedClientTxId
      });

      // ব্যাকগ্রাউন্ড অটো-রিমাইন্ডার ডিসপ্যাচ
      if (['GIVE', 'UDHAAR'].includes(incomingType)) {
        try {
          const targetCust = selectedCustomer || customers.find(c => c._id === selectedCustomerId);
          if (targetCust) {
            apiFetch(`${API_BASE}/ai/send-auto-reminder`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                customerId: selectedCustomerId,
                phone: targetCust.phone,
                name: targetCust.name,
                amount: transactionData.amount
              })
            }).catch((e) => console.warn('Auto reminder background dispatch note:', e));
          }
        } catch (e) {}
      }

      setTransactionNotice('Transaction recorded successfully.');
      setCurrentScreen('customer_account');
      const refreshed = await loadCustomer(selectedCustomerId);
      await loadData();
      if (!refreshed) {
        setTransactionNotice('Transaction recorded, but customer details could not be refreshed. Try loading again.');
      }
    } finally {
      transactionSubmittingRef.current = false;
    }
  };

  useEffect(() => {
    let active = true;
    const startedAt = Date.now();

    // লোডিং স্ক্রিন অন্তত ৪ সেকেন্ড দেখাবে, তারপর ধীরে ধীরে ফেড হবে
    const finishBoot = async () => {
      const wait = Math.max(0, 4000 - (Date.now() - startedAt));
      if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
      if (active) setBootReady(true);
    };

    // ব্যাকএন্ড রিস্টার্ট হওয়ার সময় সাময়িক নেটওয়ার্ক/503 এররে যাতে লগইন স্ক্রিনে না পাঠায়
    const restoreSession = async () => {
      for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
          const user = await api.getCurrentUser();
          if (active) await activateAccount(user);
          return;
        } catch (error) {
          if (!active) return;
          if (error.status === 401) {
            setAuthStatus('signed_out');
            return;
          }
          if (attempt < 2) {
            await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
            if (!active) return;
            continue;
          }
          setAuthError(error);
          setAuthStatus('signed_out');
        }
      }
    };

    (async () => {
      await restoreSession();
      await finishBoot();
    })();

    return () => {
      active = false;
    };
  }, []);

  // ভাঙা প্রতিশ্রুতির তাগাদা প্রতিদিন একবার স্বয়ংক্রিয়ভাবে প্রস্তুত হবে
  const followReadyRef = useRef('');
  useEffect(() => {
    const today = dayKey();
    if (followReadyRef.current === today || !promises.length) return;
    followReadyRef.current = today;
    markFollowReady(pendingFollowUps(promises).map((promise) => String(promise._id || promise.id)));
  }, [promises]);

  // মাসের প্রথম খোলায় স্বয়ংক্রিয় স্টেটমেন্ট পাঠানো (বিদ্যমান সার্ভার পাইপলাইন)
  const statementsJobRef = useRef('');
  useEffect(() => {
    if (!customers.length) return;
    const key = monthKey();
    if (!isAutoEnabled() || getLastSentMonth() === key || statementsJobRef.current === key) return;
    if (!customers.some((customer) => Number(customer.balance) > 0)) return;
    statementsJobRef.current = key;
    (async () => {
      const results = await runAutoStatements({
        customers,
        apiFetch,
        apiBase: API_BASE,
        shopName: shopInfo.shopName
      });
      appendStatementLog(results);
      markMonthSent(key);
    })();
  }, [customers, shopInfo.shopName]);

  useEffect(() => {
    if (!bootReady) return undefined;
    const timer = setTimeout(() => setSplashGone(true), 1400);
    return () => clearTimeout(timer);
  }, [bootReady]);

  const handleAddCustomer = async (newCustomer) => {
    try {
      await api.addCustomer(newCustomer);
      await loadData();
      setCurrentScreen('customer_khata');
    } catch (err) {
      alert(err.message || t.customerSaveError);
    }
  };

  const handleSavePromise = async (e) => {
    if (e) e.preventDefault();
    if (!newPromiseData.customerName.trim() || !newPromiseData.amount) {
      alert(t.customerNameAmountRequired);
      return;
    }

    const item = {
      _id: 'local_' + Date.now(),
      customerName: newPromiseData.customerName.trim(),
      amount: Number(newPromiseData.amount) || 0,
      dueDate: newPromiseData.dueDate.trim() || 'Tomorrow',
      status: 'pending'
    };

    let candidates = [];
    let matchUnavailable = false;
    try {
      const matchResult = await api.findCustomerMatches({
        name: newPromiseData.customerName.trim(),
        phone: ''
      });
      candidates = Array.isArray(matchResult?.candidates) ? matchResult.candidates : [];
    } catch (error) {
      matchUnavailable = true;
    }

    if (candidates.length > 0) {
      setPromiseDuplicateDialog({ item, candidates });
      return;
    }
    if (matchUnavailable) {
      const pendingItem = { ...item, identityResolutionRequired: true };
      const updated = [pendingItem, ...promises];
      setPromises(updated);
      localStorage.setItem(promiseStorageKey, JSON.stringify(updated));
      setShowPromiseModal(false);
      setNewPromiseData({ customerName: '', amount: '', dueDate: 'Tomorrow' });
      return;
    }

    await saveResolvedPromise({ ...item, createSeparate: true });
  };

  const saveResolvedPromise = async (item) => {
    const updated = [item, ...promises];
    setPromises(updated);
    localStorage.setItem(promiseStorageKey, JSON.stringify(updated));

    try {
      if (api.createPromise) {
        const response = await api.createPromise(item);
        if (response?.promise) {
          const syncedPromises = updated.map((promise) =>
            promise._id === item._id ? response.promise : promise
          );
          setPromises(syncedPromises);
          localStorage.setItem(promiseStorageKey, JSON.stringify(syncedPromises));
        }
      } else {
        await apiFetch(`${API_BASE}/promises`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(item)
        });
      }
    } catch (err) {
      console.warn('Saved to local storage; backend promise sync failed:', err);
    }

    setShowPromiseModal(false);
    setNewPromiseData({ customerName: '', amount: '', dueDate: 'Tomorrow' });
  };

  const blobToBase64 = (blob) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== 'string') {
          reject(new Error('The voice recording could not be read.'));
          return;
        }
        const separator = reader.result.indexOf(',');
        if (separator < 0) {
          reject(new Error('The voice recording data is invalid.'));
          return;
        }
        resolve(reader.result.slice(separator + 1));
      };
      reader.onerror = () => reject(reader.error || new Error('The voice recording could not be read.'));
      reader.readAsDataURL(blob);
    });
  };

  const normalizeVoiceAudio = async (blob) => {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor || blob.type.startsWith('audio/wav')) return blob;

    const audioContext = new AudioContextConstructor();
    try {
      const decodedAudio = await audioContext.decodeAudioData(await blob.arrayBuffer());
      const channelCount = 1;
      const bytesPerSample = 2;
      const dataLength = decodedAudio.length * channelCount * bytesPerSample;
      const wavBuffer = new ArrayBuffer(44 + dataLength);
      const view = new DataView(wavBuffer);
      const writeText = (offset, value) => {
        for (let index = 0; index < value.length; index += 1) {
          view.setUint8(offset + index, value.charCodeAt(index));
        }
      };

      writeText(0, 'RIFF');
      view.setUint32(4, 36 + dataLength, true);
      writeText(8, 'WAVE');
      writeText(12, 'fmt ');
      view.setUint32(16, 16, true);
      view.setUint16(20, 1, true);
      view.setUint16(22, channelCount, true);
      view.setUint32(24, decodedAudio.sampleRate, true);
      view.setUint32(28, decodedAudio.sampleRate * channelCount * bytesPerSample, true);
      view.setUint16(32, channelCount * bytesPerSample, true);
      view.setUint16(34, bytesPerSample * 8, true);
      writeText(36, 'data');
      view.setUint32(40, dataLength, true);

      const channelData = decodedAudio.getChannelData(0);
      let offset = 44;
      for (let frame = 0; frame < decodedAudio.length; frame += 1) {
        const sample = Math.max(-1, Math.min(1, channelData[frame]));
        view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
        offset += bytesPerSample;
      }

      return new Blob([wavBuffer], { type: 'audio/wav' });
    } catch (error) {
      console.warn('Could not convert recorded audio to WAV; sending original format:', error);
      return blob;
    } finally {
      if (audioContext.state !== 'closed') {
        try {
          await audioContext.close();
        } catch (error) {
          console.warn('Could not close temporary audio context:', error);
        }
      }
    }
  };

  const toggleMemoryVoice = async () => {
    const vText = VOICE_TEXTS[currentLang] || VOICE_TEXTS.en;

    if (memoryListening) {
      void stopMemoryAndSend();
      return;
    }
    if (memoryStarting || memoryProcessing || stoppingMemoryRef.current) return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const canRecordAudio = Boolean(
      navigator.mediaDevices?.getUserMedia &&
      typeof window.MediaRecorder === 'function'
    );
    if (!canRecordAudio && !SpeechRecognition) {
      setMemoryRecordError(vText.unsupported);
      alert(vText.unsupported);
      return;
    }

    setMemoryStarting(true);
    setMemoryTranscript('');
    setMemoryRecordError('');
    transcriptRef.current = '';
    audioChunksRef.current = [];
    try {
      let stream = null;
      let mediaRecorder = null;
      let recognitionStarted = false;

      if (canRecordAudio) {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
              channelCount: 1,
              sampleRate: 16000
            }
          });
        } catch (error) {
          if (!SpeechRecognition) throw error;
          console.warn('Audio recording unavailable; trying browser speech recognition:', error);
        }
      }

      if (stream) {
        audioStreamRef.current = stream;
        const mimeCandidates = [
          'audio/webm;codecs=opus',
          'audio/webm',
          'audio/mp4',
          'audio/ogg;codecs=opus'
        ];
        const supportedMimeType = typeof window.MediaRecorder.isTypeSupported === 'function'
          ? mimeCandidates.find((type) => window.MediaRecorder.isTypeSupported(type))
          : '';
        mediaRecorder = supportedMimeType
          ? new window.MediaRecorder(stream, { mimeType: supportedMimeType })
          : new window.MediaRecorder(stream);
        mediaRecorderRef.current = mediaRecorder;
        recordingMimeTypeRef.current = mediaRecorder.mimeType || supportedMimeType || '';
        mediaRecorder.ondataavailable = (event) => {
          if (event.data?.size > 0) audioChunksRef.current.push(event.data);
        };
        mediaRecorder.onerror = (event) => {
          console.error('MediaRecorder error:', event.error || event);
          setMemoryRecordError(vText.recordingError);
        };
        mediaRecorder.start(1000);
      }

      if (SpeechRecognition) {
        try {
          const rec = new SpeechRecognition();
          rec.continuous = true;
          rec.interimResults = true;
          rec.lang = micLang === 'bn' ? 'bn-IN' : micLang === 'hi' ? 'hi-IN' : 'en-IN';

          rec.onresult = (ev) => {
            const txt = Array.from(ev.results)
              .map((result) => result[0]?.transcript || '')
              .filter(Boolean)
              .join(' ')
              .trim();
            if (txt.trim()) {
              transcriptRef.current = txt.trim();
              setMemoryTranscript(txt.trim());
            }
          };

          rec.onerror = (e) => {
            console.warn('Speech recognition warning:', e);
            const errText = String(e.error || e.message || '');
            // Speech recognition failed but we may still have audio from MediaRecorder.
            // Only hard-stop if there is no mediaRecorder fallback available.
            if (!mediaRecorderRef.current) {
              listeningIntentRef.current = false;
              clearInterval(timerRef.current);
              recognitionRef.current = null;
              setMemoryListening(false);
              setMemoryRecordError(vText.recordingError);
            }
          };

          rec.onend = () => {
            // লং কনভার্সেশন মোডে Chrome সাইলেন্সে সেশন বন্ধ করলে মাইক আবার চালু রাখো
            if (longConversationRef.current && listeningIntentRef.current && !stoppingMemoryRef.current) {
              try { rec.start(); } catch { /* session already restarting */ }
            }
          };

          recognitionRef.current = rec;
          rec.start();
          recognitionStarted = true;
        } catch (e) {
          recognitionRef.current = null;
          console.warn('Browser speech recognition unavailable:', e);
        }
      }

      if (!mediaRecorder && !recognitionStarted) {
        throw new Error('The browser could not start voice capture.');
      }

      setMemoryStarting(false);
      listeningIntentRef.current = true;
      setMemoryListening(true);
      recordingStartedAtRef.current = Date.now();
      setRecordSeconds(0);
      timerRef.current = setInterval(() => {
        setRecordSeconds(Math.floor((Date.now() - recordingStartedAtRef.current) / 1000));
      }, 1000);
    } catch (err) {
      audioStreamRef.current?.getTracks().forEach((track) => track.stop());
      audioStreamRef.current = null;
      mediaRecorderRef.current = null;
      recognitionRef.current = null;
      setMemoryStarting(false);
      console.error('Microphone error:', err);
      const errorName = err?.name;
      const errorMessage = errorName === 'NotAllowedError' ||
        errorName === 'PermissionDeniedError' ||
        errorName === 'SecurityError'
        ? vText.alertMicError
        : errorName === 'NotFoundError'
          ? vText.alertMicMissing
          : vText.recordingError;
      setMemoryRecordError(errorMessage);
      alert(errorMessage);
    }
  };

  // কড়া গার্ড সহ নিরাপদ stopMemoryAndSend মেথড
  const stopMemoryAndSend = async () => {
    const vText = VOICE_TEXTS[currentLang] || VOICE_TEXTS.en;
    if (stoppingMemoryRef.current) return;
    stoppingMemoryRef.current = true;
    listeningIntentRef.current = false;
    clearInterval(timerRef.current);
    setMemoryListening(false);

    const spokenText = transcriptRef.current.trim() || manualInputText.trim();
    const duration = Date.now() - recordingStartedAtRef.current;

    // কোনো কথা না থাকলে বা রেকর্ডিং অতি সংক্ষিপ্ত হলে বাতিল করবে
    if (!spokenText && duration < 1400) {
      audioStreamRef.current?.getTracks().forEach((track) => track.stop());
      audioStreamRef.current = null;
      mediaRecorderRef.current = null;
      recognitionRef.current = null;
      recordingMimeTypeRef.current = '';
      audioChunksRef.current = [];
      stoppingMemoryRef.current = false;
      setMemoryStarting(false);
      setMemoryListening(false);
      setMemoryRecordError(vText.noSpeech || 'কোনো কথা শনাক্ত করা যায়নি।');
      return;
    }

    setMemoryProcessing(true);

    const recorder = mediaRecorderRef.current;
    const recognition = recognitionRef.current;
    const recognitionStopped = new Promise((resolve) => {
      if (!recognition) {
        resolve();
        return;
      }
      let timeoutId = setTimeout(resolve, 1500);
      const previousOnEnd = recognition.onend;
      recognition.onend = (event) => {
        clearTimeout(timeoutId);
        if (typeof previousOnEnd === 'function') previousOnEnd.call(recognition, event);
        resolve();
      };
      try {
        recognition.stop();
      } catch (error) {
        clearTimeout(timeoutId);
        resolve();
      }
    });

    const recordingStopped = recorder
      ? new Promise((resolve) => {
          let timeoutId;
          const finish = () => {
            clearTimeout(timeoutId);
            resolve(new Blob(audioChunksRef.current, {
              type: recordingMimeTypeRef.current || recorder.mimeType || 'audio/webm'
            }));
          };
          const fail = (event) => {
            console.error('MediaRecorder stop error:', event.error || event);
            setMemoryRecordError(vText.recordingError);
            finish();
          };
          recorder.addEventListener('stop', finish, { once: true });
          recorder.addEventListener('error', fail, { once: true });
          timeoutId = setTimeout(finish, 5000);
          if (recorder.state === 'inactive') {
            finish();
          } else {
            try {
              recorder.stop();
            } catch (error) {
              console.error('Failed to stop MediaRecorder:', error);
              setMemoryRecordError(vText.recordingError);
              finish();
            }
          }
        })
      : Promise.resolve(null);

    try {
      const [audioBlob] = await Promise.all([recordingStopped, recognitionStopped]);
      const finalText = transcriptRef.current.trim() || manualInputText.trim();

      // If there is no transcript and no usable audio, bail out early
      if (!finalText && (!audioBlob || audioBlob.size < 1000)) {
        setMemoryRecordError(vText.noSpeech || 'কোনো কথা শনাক্ত হয়নি। মাইকে স্পষ্ট করে বলুন।');
        return;
      }

      // Prepare audio for upload (only if we actually recorded something)
      let uploadBlob = null;
      let audioBase64 = '';
      let recordedMimeType = recordingMimeTypeRef.current || 'audio/webm';

      if (audioBlob && audioBlob.size > 1000) {
        try {
          uploadBlob = await normalizeVoiceAudio(audioBlob);
          if (uploadBlob) {
            audioBase64 = await blobToBase64(uploadBlob);
            recordedMimeType = uploadBlob.type || recordedMimeType;
          } else {
            audioBase64 = await blobToBase64(audioBlob);
            recordedMimeType = audioBlob.type || recordedMimeType;
          }
        } catch (audioErr) {
          console.warn('Audio normalization failed, sending raw blob:', audioErr);
          try {
            audioBase64 = await blobToBase64(audioBlob);
            recordedMimeType = audioBlob.type || recordedMimeType;
          } catch (e2) {
            console.error('Failed to read audio blob:', e2);
          }
        }
      }

      recordedMimeType = recordedMimeType.split(';')[0];

      await handleMemorySubmit({
        text: finalText,
        audioBase64,
        mimeType: recordedMimeType,
        lang: currentLang
      });
    } catch (error) {
      console.error('Failed to finish voice recording:', error);
      setMemoryRecordError(vText.recordingError);
    } finally {
      clearInterval(timerRef.current);
      audioStreamRef.current?.getTracks().forEach((track) => track.stop());
      audioStreamRef.current = null;
      mediaRecorderRef.current = null;
      recognitionRef.current = null;
      recordingMimeTypeRef.current = '';
      recordingStartedAtRef.current = 0;
      audioChunksRef.current = [];
      stoppingMemoryRef.current = false;
      setMemoryStarting(false);
      setMemoryListening(false);
      setMemoryProcessing(false);
    }
  };

  // ভ্যালিডেশন গার্ড সহ handleMemorySubmit
  const handleMemorySubmit = async (payload) => {
    try {
      setMemoryProcessing(true);
      const res = await api.parseVoiceInput({ ...payload, reviewOnly: true }, currentLang);
      setMemoryProcessing(false);

      if (res && res.success) {
        const parsedTransactions = res.parsedData?.transactions || res.transactions || res.parsed?.transactions || [];
        
        // যদি টাকার অঙ্ক না থাকে বা শূন্য হয়, তবে রিভিউ উইন্ডো খুলবে না
        // "2 litre doodh" / "2 pcs bread": ব্যাকএন্ড সংখ্যাটাকে টাকা ভেবে নেয়।
        // পরিমাণ+একক থাকলে এবং টাকার শব্দ না থাকলে স্টকের দামই সঠিক হিসাব।
        const quantityText = payload.text || '';
        const speaksQuantity = parseQuantityItem(quantityText);
        const speaksMoney = /taka|₹|\brs\.?\b|rupees?|টাকা|रुपये|পয়সা|paise/i.test(quantityText);
        if (speaksQuantity && !speaksMoney) {
          const pricedEntry = buildQuantityReview({
            text: quantityText,
            customers,
            backendName: res.customer?.name || res.parsedData?.customerName || res.customerName || '',
            backendBalance: res.customer?.balance,
            inventory: await api.getInventory().catch(() => [])
          });
          if (pricedEntry) {
            setMemoryRecordError('');
            setVoiceReviewEntry(pricedEntry);
            return;
          }
        }

        const validTransactions = parsedTransactions.filter(item => Number(item.amount) > 0);
        if (!validTransactions.length) {
          // পরিমাণ-ভিত্তিক কথা (যেমন "পাঁচ কিলো পেঁয়াজ") স্টকের দাম দিয়ে হিসাব হবে
          const quantityEntry = buildQuantityReview({
            text: payload.text || '',
            customers,
            backendName: res.customer?.name || res.parsedData?.customerName || res.customerName || '',
            backendBalance: res.customer?.balance,
            inventory: await api.getInventory().catch(() => [])
          });
          if (quantityEntry) {
            setMemoryRecordError('');
            setVoiceReviewEntry(quantityEntry);
            return;
          }
          const hint = payload.text && payload.text.length > 0
            ? 'টাকার অঙ্ক শনাক্ত করা যায়নি। স্পষ্ট করে টাকা ও নাম বলুন (যেমন: “রমেশ ২০০ টাকা দিল”).'
            : 'কোনো লেনদেন শনাক্ত করা যায়নি। দয়া করে স্পষ্ট করে বলুন অথবা ম্যানুয়ালি লিখুন।';
          setMemoryRecordError(hint);
          return;
        }

        setMemoryRecordError('');
        const detectedName = res.customer?.name || res.parsedData?.customerName || res.customerName || 'Customer';
        const matchedCustomer = customers.find((c) =>
          c.name?.trim().toLowerCase() === detectedName.trim().toLowerCase()
        );

        // কথায় বলা ডিউ ডেট (শুক্রবার/কাল/১০ তারিখ/next month) প্রতিশ্রুতি হিসেবে যুক্ত হবে
        const spokenDue = extractDueDate(payload.text || res.transcript || '');
        const todayNoon = new Date();
        todayNoon.setHours(12, 0, 0, 0);
        const spokenDueInDays = spokenDue
          ? Math.max(1, Math.round((spokenDue.getTime() - todayNoon.getTime()) / 86400000))
          : 0;

        setVoiceReviewEntry({
          transcript: payload.text || res.transcript || '',
          customerName: detectedName,
          openingBalance: Number(res.customer?.balance ?? matchedCustomer?.balance ?? 0),
          transactions: validTransactions.map((transaction) => ({
            ...transaction,
            amount: String(transaction.amount)
          })),
          promises: spokenDue ? [{
            amount: validTransactions.reduce((sum, transaction) => sum + Number(transaction.amount), 0),
            dueDate: spokenDue.toISOString(),
            dueInDays: spokenDueInDays,
            note: 'Spoken due date'
          }] : []
        });
      } else {
        const errorMessage = res?.error || t.voiceNotRecognized || 'কোনো হিসাব শনাক্ত করা যায়নি।';
        setMemoryRecordError(errorMessage);
      }
    } catch (err) {
      setMemoryProcessing(false);
      console.error('Voice processing error:', err);
      const errorMessage = err.message || t.voiceProcessingError;
      setMemoryRecordError(errorMessage);
    }
  };

  const handleConfirmVoiceEntry = async () => {
    if (!voiceReviewEntry) return;
    const transactions = voiceReviewEntry.transactions.map((transaction) => ({
      ...transaction,
      amount: Number(transaction.amount)
    }));
    if (!voiceReviewEntry.customerName.trim() || transactions.some((transaction) =>
      !Number.isFinite(transaction.amount) || transaction.amount <= 0
    )) {
      alert(reviewText.invalidEntry);
      return;
    }

    const matchResult = await api.findCustomerMatches({
      name: voiceReviewEntry.customerName.trim(),
      phone: voiceReviewEntry.phone || ''
    }).catch(() => ({ candidates: [] }));
    const candidates = Array.isArray(matchResult?.candidates) ? matchResult.candidates : [];
    if (candidates.length > 0) {
      setVoiceDuplicateDialog({ entry: voiceReviewEntry, transactions, candidates });
      return;
    }

    await commitVoiceResolution({ entry: voiceReviewEntry, transactions, createSeparate: true });
  };

  const commitVoiceResolution = async ({ entry, transactions, customerId, createSeparate = false }) => {
    try {
      setMemoryProcessing(true);
      const result = await api.confirmVoiceEntry({
        customerName: entry.customerName.trim(),
        phone: entry.phone || '',
        transactions,
        promises: entry.promises || [],
        saleItems: entry.saleItems || [],
        customerId,
        createSeparate
      });
      if (result?.stockWarning) alert(result.stockWarning);
      setVoiceReviewEntry(null);
      transcriptRef.current = '';
      setMemoryTranscript('');
      setManualInputText('');
      await loadData();
      if (result.customer?._id) {
        handleOpenCustomer(result.customer._id);
      } else {
        setCurrentScreen('customer_khata');
      }
    } catch (error) {
      console.error('Failed to confirm voice entry:', error);
      alert(error.message || t.voiceProcessingError);
    } finally {
      setMemoryProcessing(false);
    }
  };

  const discardVoiceReview = () => {
    setVoiceReviewEntry(null);
    setMemoryTranscript('');
    transcriptRef.current = '';
  };

  const updateVoiceReview = (update) => {
    setVoiceReviewEntry((entry) => entry ? { ...entry, ...update } : entry);
  };

  const filteredCustomers = customers.filter(c =>
    c.name?.toLowerCase().includes(searchQuery.toLowerCase().trim()) ||
    c.phone?.includes(searchQuery.trim())
  );

  const pendingDuesCustomers = customers.filter(c => Number(c.balance || 0) > 0);

  const vt = VOICE_TEXTS[currentLang] || VOICE_TEXTS.en;
  const reviewText = {
    en: {
      title: 'Review voice entry',
      back: 'Back',
      reviewHint: 'Check the details before saving.',
      heard: 'I heard',
      customer: 'CUSTOMER NAME *',
      customerPlaceholder: 'Enter customer name',
      movements: 'TRANSACTIONS',
      transactionType: 'Transaction type',
      amount: 'amount',
      udhaar: 'Udhaar taken',
      payment: 'Payment received',
      openingBalance: 'Previous balance',
      udhaarTotal: 'Udhaar added',
      paymentsTotal: 'Payments received',
      net: 'Balance after this entry',
      owesShop: (name, amount) => `${name} owes the shop ₹${amount.toLocaleString('en-IN')}`,
      returnDue: (name, amount) => `Shop owes ${name} ₹${amount.toLocaleString('en-IN')}`,
      settled: 'Settled — no balance due',
      confirm: 'Confirm entry',
      discard: 'Delete entry',
      noTranscript: 'No transcript available',
      invalidEntry: 'Enter a customer name and valid amounts for every transaction.'
    },
    bn: {
      title: 'ভয়েস এন্ট্রি যাচাই করুন',
      back: 'ফিরে যান',
      reviewHint: 'সেভ করার আগে হিসাবটি মিলিয়ে নিন।',
      heard: 'যা শুনেছি',
      customer: 'গ্রাহকের নাম *',
      customerPlaceholder: 'গ্রাহকের নাম লিখুন',
      movements: 'লেনদেন',
      transactionType: 'লেনদেনের ধরন',
      amount: 'টাকার পরিমাণ',
      udhaar: 'বাকি নিয়েছে',
      payment: 'জমা দিয়েছে',
      openingBalance: 'আগের বাকি',
      udhaarTotal: 'নতুন বাকি',
      paymentsTotal: 'জমা হয়েছে',
      net: 'এখনকার মোট ব্যালেন্স',
      owesShop: (name, amount) => `${name}-এর দোকানে ₹${amount.toLocaleString('en-IN')} বাকি`,
      returnDue: (name, amount) => `দোকানের ${name}-কে ₹${amount.toLocaleString('en-IN')} ফেরত দিতে হবে`,
      settled: 'হিসাব মিটেছে — কোনো বাকি নেই',
      confirm: 'নিশ্চিত করুন',
      discard: 'মুছে দিন',
      noTranscript: 'কোনো ট্রান্সক্রিপ্ট পাওয়া যায়নি',
      invalidEntry: 'গ্রাহকের নাম ও প্রতিটি লেনদেনের সঠিক টাকার পরিমাণ লিখুন।'
    },
    hi: {
      title: 'वॉयस एंट्री जांचें',
      back: 'वापस जाएं',
      reviewHint: 'सेव करने से पहले विवरण जाँचें।',
      heard: 'मैंने यह सुना',
      customer: 'ग्राहक का नाम *',
      customerPlaceholder: 'ग्राहक का नाम दर्ज करें',
      movements: 'लेन-देन',
      transactionType: 'लेन-देन का प्रकार',
      amount: 'राशि',
      udhaar: 'उधार लिया',
      payment: 'भुगतान मिला',
      openingBalance: 'पहले का बकाया',
      udhaarTotal: 'जोड़ा गया उधार',
      paymentsTotal: 'मिला हुआ भुगतान',
      net: 'अब कुल बकाया',
      owesShop: (name, amount) => `${name} पर दुकान का ₹${amount.toLocaleString('en-IN')} बाकी`,
      returnDue: (name, amount) => `दुकान को ${name} को ₹${amount.toLocaleString('en-IN')} लौटाने हैं`,
      settled: 'हिसाब बराबर — कोई बकाया नहीं',
      confirm: 'पुष्टि करें',
      discard: 'हटाएं',
      noTranscript: 'कोई ट्रांसक्रिप्ट उपलब्ध नहीं',
      invalidEntry: 'ग्राहक का नाम और हर लेन-देन की सही राशि दर्ज करें।'
    }
  }[currentLang] || {
    title: 'Review voice entry',
    back: 'Back',
    reviewHint: 'Check the details before saving.',
    heard: 'I heard',
    customer: 'CUSTOMER NAME *',
    customerPlaceholder: 'Enter customer name',
    movements: 'TRANSACTIONS',
    transactionType: 'Transaction type',
    amount: 'amount',
    udhaar: 'Udhaar taken',
    payment: 'Payment received',
    openingBalance: 'Previous balance',
    udhaarTotal: 'Udhaar added',
    paymentsTotal: 'Payments received',
    net: 'Balance after this entry',
    owesShop: (name, amount) => `${name} owes the shop ₹${amount.toLocaleString('en-IN')}`,
    returnDue: (name, amount) => `Shop owes ${name} ₹${amount.toLocaleString('en-IN')}`,
    settled: 'Settled — no balance due',
    confirm: 'Confirm entry',
    discard: 'Delete entry',
    noTranscript: 'No transcript available',
    invalidEntry: 'Enter a customer name and valid amounts for every transaction.'
  };

  const voiceReviewTotalsCents = voiceReviewEntry?.transactions.reduce((totals, transaction) => {
    const amountCents = Math.round((Number(transaction.amount) || 0) * 100);
    if (transaction.type === 'GIVE') totals.udhaar += amountCents;
    else totals.payment += amountCents;
    return totals;
  }, { udhaar: 0, payment: 0 });

  const voiceReviewTotals = voiceReviewTotalsCents
    ? {
        udhaar: voiceReviewTotalsCents.udhaar / 100,
        payment: voiceReviewTotalsCents.payment / 100
      }
    : null;

  const voiceReviewBalanceCents = voiceReviewEntry
    ? Math.round((Number(voiceReviewEntry.openingBalance) || 0) * 100) +
      voiceReviewTotalsCents.udhaar -
      voiceReviewTotalsCents.payment
    : 0;
  const voiceReviewBalance = voiceReviewBalanceCents / 100;

  const renderScreen = () => {
    switch (currentScreen) {
      case 'reminder_preview':
        return (
          <ReminderPreviewScreen
            promise={selectedReminderPromise}
            shopName={shopInfo.shopName}
            lang={currentLang}
            onBack={() => setCurrentScreen('promise_tracker')}
          />
        );

      case 'ask_hisaab':
        return (
          <AskHisaabScreen
            lang={currentLang}
            onBack={() => setCurrentScreen('home')}
          />
        );

      case 'home':
        return (
          <>
            {/* দোকানদারের জন্য অটো-অ্যালার্ট ব্যানার */}
            {pendingDuesCustomers.length > 0 && (
              <div style={{
                margin: '10px 16px 0 16px',
                padding: '10px 14px',
                background: '#fffbeb',
                border: '1px solid #fde68a',
                borderRadius: '14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                boxShadow: '0 2px 6px rgba(0,0,0,0.03)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Bell size={17} color="#d97706" />
                  <span style={{ fontSize: '12px', fontWeight: 700, color: '#92400e' }}>
                    {currentLang === 'bn'
                      ? `আজ ${pendingDuesCustomers.length} জন কাস্টমারের বকেয়া বাকি আছে!`
                      : currentLang === 'hi'
                        ? `आज ${pendingDuesCustomers.length} ग्राहकों का बकाया बाकी है!`
                        : `Auto Alert: ${pendingDuesCustomers.length} customers have pending dues!`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentScreen('customer_khata')}
                  style={{
                    background: '#d97706',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '20px',
                    padding: '3px 9px',
                    fontSize: '11px',
                    fontWeight: 800,
                    cursor: 'pointer'
                  }}
                >
                  View
                </button>
              </div>
            )}

            <HomeScreen
              data={{ shop: shopInfo, stats, customers, promises }}
              lang={currentLang}
              translations={translations}
              onNavigate={(screen) => setCurrentScreen(screen)}
              onRecordVoice={() => setCurrentScreen('shop_memory')}
              onManualEntry={() => setCurrentScreen('customer_khata')}
              onRefreshData={loadData}
              onOpenSettings={() => setShowSettingsModal(true)}
              onLogout={handleLogout}
            />
          </>
        );

      case 'khata':
      case 'customer_khata':
      case 'empty_khata':
        return (
          <div className="screen-content">
            {selectedCustomerIds.length > 0 ? (
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                backgroundColor: 'var(--color-brand, #135d47)',
                color: '#ffffff',
                padding: '10px 14px',
                borderRadius: '12px',
                boxShadow: '0 2px 8px rgba(19, 93, 71, 0.2)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setSelectedCustomerIds([])}
                    style={{ background: 'none', border: 'none', color: '#ffffff', cursor: 'pointer', padding: 0 }}
                    aria-label={t.cancelSelection}
                  >
                    <X size={20} />
                  </button>
                  <span style={{ fontSize: '14px', fontWeight: 800 }}>
                    {t.selectedCount(selectedCustomerIds.length)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleDeleteSelected}
                  style={{
                    backgroundColor: '#dc2626',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '6px 12px',
                    fontSize: '12px',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    cursor: 'pointer'
                  }}
                >
                  <Trash2 size={15} /> {t.deleteSelected}
                </button>
              </div>
            ) : (
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '8px',
                width: '100%',
                boxSizing: 'border-box'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                  <button
                    onClick={() => setCurrentScreen('home')}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}
                    type="button"
                    aria-label="Back to home"
                  >
                    <ArrowLeft size={22} color="var(--color-ink, #1a1f1d)" />
                  </button>
                  <h2 style={{
                    fontSize: '18px',
                    fontWeight: 800,
                    color: 'var(--color-ink, #1a1f1d)',
                    margin: 0
                  }}>
                    {t.customerKhata}
                  </h2>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchOpen(prev => !prev);
                      if (searchOpen) setSearchQuery('');
                    }}
                    aria-label={t.searchCustomers}
                    style={{
                      width: '34px',
                      height: '34px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      backgroundColor: searchOpen ? '#e2e8f0' : '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      color: '#1a1f1d'
                    }}
                  >
                    {searchOpen ? <X size={17} /> : <Search size={17} />}
                  </button>

                  <button
                    onClick={() => setCurrentScreen('add_customer')}
                    type="button"
                    style={{
                      padding: '7px 11px',
                      fontSize: '12px',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      cursor: 'pointer',
                      borderRadius: '8px',
                      backgroundColor: 'var(--color-brand, #135d47)',
                      color: '#ffffff',
                      border: 'none',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    <UserPlus size={14} /> {t.addCustomer}
                  </button>
                </div>
              </div>
            )}

            {selectedCustomerIds.length === 0 && customers.length > 0 && (
              <div className="card" style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                padding: '12px 14px',
                borderRadius: '14px',
                background: 'linear-gradient(135deg, #edf7f2, #ffffff)',
                border: '1px solid #d5e9dd'
              }}>
                <div>
                  <div style={{ fontSize: '10px', fontWeight: 800, color: '#68736d', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    {t.totalToCollect}
                  </div>
                  <div style={{ fontSize: '20px', fontWeight: 800, color: '#135d47', marginTop: '2px' }}>
                    ₹{Number(stats.totalToCollect || 0).toLocaleString(currentLang === 'bn' ? 'bn-BD' : currentLang === 'hi' ? 'hi-IN' : 'en-IN')}
                  </div>
                </div>
                <span style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  color: '#135d47',
                  background: '#ffffff',
                  border: '1px solid #d5e9dd',
                  borderRadius: '999px',
                  padding: '6px 9px',
                  whiteSpace: 'nowrap'
                }}>
                  {t.customerCount(customers.length)}
                </span>
              </div>
            )}

            {searchOpen && selectedCustomerIds.length === 0 && (
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center', width: '100%' }}>
                <Search size={15} color="#68736d" style={{ position: 'absolute', left: '10px', pointerEvents: 'none' }} />
                <input
                  type="text"
                  autoFocus
                  placeholder={t.searchCustomer}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 32px 8px 32px',
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    fontSize: '13px',
                    outline: 'none'
                  }}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    style={{
                      position: 'absolute',
                      right: '8px',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      padding: '4px',
                      color: '#68736d'
                    }}
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            )}

            {customers.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: '30px 14px', borderRadius: '16px' }}>
                <p style={{ color: 'var(--color-ink-muted, #68736d)', fontSize: '13px', marginBottom: '12px' }}>
                  {t.noCustomers}
                </p>
                <button
                  onClick={() => setCurrentScreen('add_customer')}
                  type="button"
                  style={{
                    padding: '9px 16px',
                    borderRadius: '8px',
                    backgroundColor: 'var(--color-brand, #135d47)',
                    color: '#fff',
                    border: 'none',
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontSize: '13px'
                  }}
                >
                  {t.createFirstCustomer}
                </button>
              </div>
            ) : filteredCustomers.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: '20px 14px', borderRadius: '14px' }}>
                <p style={{ color: '#68736d', fontSize: '13px', margin: 0 }}>
                  "{searchQuery}" {t.notFound}
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {filteredCustomers.map((c) => {
                  const isSelected = selectedCustomerIds.includes(c._id);
                  return (
                    <div
                      key={c._id || c.name}
                      className="card"
                      role="button"
                      tabIndex={0}
                      onTouchStart={() => handleTouchStart(c._id)}
                      onTouchEnd={handleTouchEnd}
                      onMouseDown={() => handleTouchStart(c._id)}
                      onMouseUp={handleTouchEnd}
                      onContextMenu={(e) => e.preventDefault()}
                      onClick={() => {
                        if (isLongPressRef.current) return;
                        if (selectedCustomerIds.length > 0) {
                          toggleSelectCustomer(c._id);
                        } else {
                          handleOpenCustomer(c._id);
                        }
                      }}
                      style={{
                        borderRadius: '14px',
                        padding: '11px 13px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '8px',
                        cursor: 'pointer',
                        backgroundColor: isSelected ? '#edf7f2' : '#ffffff',
                        border: isSelected ? '2px solid var(--color-brand, #135d47)' : '1px solid #eceae3',
                        transition: 'all 0.15s ease',
                        userSelect: 'none'
                      }}
                    >
                      <div style={{ minWidth: 0, flex: 1, display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {selectedCustomerIds.length > 0 ? (
                          <div style={{
                            width: '18px',
                            height: '18px',
                            borderRadius: '5px',
                            border: isSelected ? 'none' : '2px solid #94a3b8',
                            backgroundColor: isSelected ? '#135d47' : 'transparent',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                          }}>
                            {isSelected && <Check size={13} color="#ffffff" />}
                          </div>
                        ) : null}

                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{
                            fontSize: '14px',
                            fontWeight: 700,
                            color: 'var(--color-ink, #1a1f1d)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}>
                            {c.name}
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--color-ink-muted, #68736d)', marginTop: '1px' }}>
                            {c.phone || t.noPhone}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{
                            fontSize: '15px',
                            fontWeight: 800,
                            color: c.balance > 0 ? '#bd3939' : 'var(--color-brand, #135d47)'
                          }}>
                            ₹{c.balance || 0}
                          </div>
                          <span style={{
                            fontSize: '9px',
                            color: c.balance > 0 ? '#bd3939' : 'var(--color-brand, #135d47)',
                            textTransform: 'uppercase',
                            fontWeight: 700
                          }}>
                            {c.balance > 0 ? t.due : t.clear}
                          </span>
                        </div>

                        {selectedCustomerIds.length === 0 && (
                          <button
                            type="button"
                            onClick={(e) => handleSingleDelete(e, c)}
                            style={{
                              background: '#fee2e2',
                              border: 'none',
                              borderRadius: '8px',
                              width: '32px',
                              height: '32px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                              color: '#dc2626',
                              padding: 0
                            }}
                            title={t.deleteCustomer}
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );

      case 'add_customer':
        return (
          <AddCustomerScreen
            lang={currentLang}
            onBack={() => setCurrentScreen('customer_khata')}
            onAddCustomer={handleAddCustomer}
          />
        );

      case 'memory':
      case 'shop_memory':
        return voiceReviewEntry ? (
          <div className="screen-content voice-review-screen">
            <div className="voice-review-content">
              <div className="voice-review-header">
                <button
                  className="voice-review-back"
                  type="button"
                  onClick={discardVoiceReview}
                  disabled={memoryProcessing}
                  aria-label={reviewText.back}
                >
                  <ArrowLeft size={20} />
                </button>
                <div>
                  <h1 className="voice-review-title">{reviewText.title}</h1>
                  <p className="voice-review-hint">{reviewText.reviewHint}</p>
                </div>
              </div>

              <div className="voice-review-transcript">
                <div className="voice-review-transcript-icon" aria-hidden="true">
                  <Mic size={17} />
                </div>
                <div className="voice-review-transcript-content">
                  <div className="voice-review-label">{reviewText.heard}</div>
                  <div className="voice-review-transcript-text">
                    “{voiceReviewEntry.transcript || reviewText.noTranscript}”
                  </div>
                </div>
              </div>

              {voiceReviewEntry.saleItems?.length ? (
                <span className="badge green" style={{ alignSelf: 'flex-start' }}>
                  {currentLang === 'bn' ? 'সেভ করলে স্টক কমবে' : currentLang === 'hi' ? 'सेव पर स्टॉक घटेगा' : 'Stock updates on save'}
                </span>
              ) : null}

              <section className="voice-review-section">
                <label className="voice-review-label" htmlFor="voice-review-customer">
                  {reviewText.customer}
                </label>
                <input
                  id="voice-review-customer"
                  className="voice-review-customer-input"
                  type="text"
                  required
                  value={voiceReviewEntry.customerName}
                  placeholder={reviewText.customerPlaceholder}
                  aria-label={reviewText.customer}
                  onChange={(event) => {
                    const customerName = event.target.value;
                    const matchedCustomer = customers.find((customer) =>
                      customer.name?.trim().toLowerCase() === customerName.trim().toLowerCase()
                    );
                    updateVoiceReview({
                      customerName,
                      openingBalance: Number(matchedCustomer?.balance) || 0
                    });
                  }}
                  disabled={memoryProcessing}
                />
              </section>

              <section className="voice-review-section">
                <div className="voice-review-label">{reviewText.movements}</div>
                <div className="voice-review-transactions">
                  {voiceReviewEntry.transactions.map((transaction, index) => (
                    <div className="voice-review-transaction" key={`${index}-${transaction.type}`}>
                      <select
                        className="voice-review-type"
                        value={transaction.type}
                        disabled={memoryProcessing}
                        aria-label={`${reviewText.transactionType} ${index + 1}`}
                        onChange={(event) => setVoiceReviewEntry((entry) => ({
                          ...entry,
                          transactions: entry.transactions.map((item, itemIndex) =>
                            itemIndex === index ? { ...item, type: event.target.value } : item
                          )
                        }))}
                      >
                        <option value="GIVE">{reviewText.udhaar}</option>
                        <option value="RECEIVE">{reviewText.payment}</option>
                      </select>
                      <label className="voice-review-amount">
                        <span aria-hidden="true">₹</span>
                        <input
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={transaction.amount}
                          disabled={memoryProcessing}
                          aria-label={`${reviewText.transactionType} ${index + 1} ${reviewText.amount}`}
                          onChange={(event) => setVoiceReviewEntry((entry) => ({
                            ...entry,
                            transactions: entry.transactions.map((item, itemIndex) =>
                              itemIndex === index ? { ...item, amount: event.target.value } : item
                            )
                          }))}
                        />
                      </label>
                      <button
                        type="button"
                        className="voice-review-remove"
                        aria-label={reviewText.discard}
                        title={reviewText.discard}
                        disabled={memoryProcessing}
                        onClick={() => setVoiceReviewEntry((entry) => ({
                          ...entry,
                          transactions: entry.transactions.filter((_, itemIndex) => itemIndex !== index)
                        }))}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              <section className={`voice-review-balance ${voiceReviewBalance === 0 ? 'is-settled' : voiceReviewBalance < 0 ? 'is-refund' : 'is-due'}`}>
                <div className="voice-review-summary">
                  {[
                    [reviewText.openingBalance, voiceReviewEntry.openingBalance],
                    [reviewText.udhaarTotal, voiceReviewTotals.udhaar],
                    [reviewText.paymentsTotal, voiceReviewTotals.payment]
                  ].map(([label, amount]) => (
                    <div className="voice-review-summary-row" key={label}>
                      <span>{label}</span>
                      <strong>₹{Number(amount || 0).toLocaleString('en-IN')}</strong>
                    </div>
                  ))}
                </div>
                <div className="voice-review-result-label">
                  {voiceReviewBalance === 0
                    ? <CheckCircle size={16} aria-hidden="true" />
                    : <AlertTriangle size={15} aria-hidden="true" />}
                  <span>{reviewText.net}</span>
                </div>
                <div className="voice-review-result">
                  {voiceReviewBalance === 0
                    ? reviewText.settled
                    : voiceReviewBalance < 0
                      ? reviewText.returnDue(voiceReviewEntry.customerName || reviewText.customerPlaceholder, Math.abs(voiceReviewBalance))
                      : reviewText.owesShop(voiceReviewEntry.customerName || reviewText.customerPlaceholder, voiceReviewBalance)}
                </div>
              </section>
            </div>

            <div className="voice-review-actions">
              <button
                className="voice-review-delete"
                type="button"
                onClick={discardVoiceReview}
                disabled={memoryProcessing}
              >
                <Trash2 size={16} aria-hidden="true" />
                {reviewText.discard}
              </button>
              <button
                className="voice-review-confirm"
                type="button"
                onClick={handleConfirmVoiceEntry}
                disabled={memoryProcessing || !voiceReviewEntry.customerName.trim() || !voiceReviewEntry.transactions.length}
              >
                {memoryProcessing ? <Loader2 size={17} className="animate-spin" /> : <Check size={17} />}
                {reviewText.confirm}
              </button>
            </div>
          </div>
        ) : (
          <div className="screen-content memory-screen">
            <div className="page-header">
              <div className="flex items-center gap-3">
                <button onClick={() => setCurrentScreen('home')} className="icon-btn" type="button" aria-label="Back">
                  <ArrowLeft size={16} />
                </button>
                <div>
                  <h1 className="header-title">{vt.headerTitle}</h1>
                  <p className="screen-subtitle">{vt.idleHint}</p>
                </div>
              </div>
              <div className="page-header-actions">
                <span className="section-label">Voice</span>
                <div className="segmented">
                  {[{ id: 'en', label: 'English' }, { id: 'hi', label: 'हिंदी' }, { id: 'bn', label: 'বাংলা' }].map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      className={micLang === option.id ? 'active' : ''}
                      onClick={() => {
                        setVoiceLang(option.id);
                        localStorage.setItem('hisaab_voice_lang', option.id);
                      }}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className={longConversation ? 'btn-primary' : 'btn-secondary'}
                  style={{ padding: '6px 12px', fontSize: 12 }}
                  title={currentLang === 'bn' ? 'মাইক চালু থাকবে, থামলে আবার শুরু হবে' : currentLang === 'hi' ? 'माइक चालू रहेगा, रुकने पर फिर शुरू' : 'Mic stays on across pauses until you stop'}
                  onClick={() => {
                    const next = !longConversation;
                    setLongConversation(next);
                    longConversationRef.current = next;
                    localStorage.setItem('hisaab_voice_long', next ? '1' : '0');
                  }}
                >
                  {longConversation
                    ? (currentLang === 'bn' ? 'লং মোড চালু' : currentLang === 'hi' ? 'लंबा मोड चालू' : 'Long mode ON')
                    : (currentLang === 'bn' ? 'লং কথোপকথন' : currentLang === 'hi' ? 'लंबी बातचीत' : 'Long conversation')}
                </button>
              </div>
            </div>

            <div className={`card memory-stage${memoryListening ? ' is-listening' : ''}${memoryProcessing ? ' is-processing' : ''}`}>
              <div className="mic-orbit">
                {memoryListening && (
                  <>
                    <span className="mic-ring r1" aria-hidden="true" />
                    <span className="mic-ring r2" aria-hidden="true" />
                    <span className="mic-ring r3" aria-hidden="true" />
                  </>
                )}
                <button
                  onClick={toggleMemoryVoice}
                  type="button"
                  className="mic-button"
                  disabled={memoryStarting || memoryProcessing}
                  aria-label={memoryListening ? vt.stopBtn : vt.tapToStart}
                >
                  {memoryStarting
                    ? <Loader2 size={28} className="animate-spin" />
                    : memoryListening
                      ? <Square size={24} />
                      : <Mic size={30} />}
                </button>
              </div>

              {memoryListening && (
                <div className="voice-wave" aria-hidden="true">
                  {Array.from({ length: 9 }).map((_, index) => (
                    <span key={index} style={{ animationDelay: `${index * 0.09}s` }} />
                  ))}
                </div>
              )}

              <OfflineSyncBadge lang={currentLang} active={memoryListening || memoryStarting} />

              <div className="memory-status">
                {memoryListening && <span className="rec-dot" aria-hidden="true" />}
                {memoryStarting ? vt.starting : memoryListening ? vt.recording(recordSeconds) : vt.tapToStart}
              </div>

              <div className="memory-transcript">
                {memoryProcessing ? (
                  <span className="memory-processing-label">
                    <Loader2 size={15} className="animate-spin" /> {vt.processing}
                  </span>
                ) : memoryTranscript ? (
                  <span key={memoryTranscript} className="memory-transcript-text">“{memoryTranscript}”</span>
                ) : memoryListening ? (
                  <span className="memory-hint">{vt.micActive(recordSeconds)}</span>
                ) : (
                  <span className="memory-hint">{vt.idleHint}</span>
                )}
              </div>

              {memoryProcessing && (
                <div className="memory-progress" aria-hidden="true"><span /></div>
              )}

              {memoryListening && (
                <button onClick={toggleMemoryVoice} type="button" className="btn-danger memory-stop">
                  <Square size={14} /> {vt.stopBtn}
                </button>
              )}
            </div>

            {memoryRecordError && (
              <p role="alert" className="notice error memory-error">{memoryRecordError}</p>
            )}

            <div className="memory-manual">
              <div className="section-label" style={{ textAlign: 'center' }}>{vt.orManual}</div>
              <div className="flex gap-2">
                <input
                  type="text"
                  className="input"
                  placeholder={vt.inputPlaceholder}
                  value={manualInputText}
                  onChange={(e) => {
                    setManualInputText(e.target.value);
                    if (memoryRecordError) setMemoryRecordError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && manualInputText.trim() && !memoryListening && !memoryStarting && !memoryProcessing) {
                      handleMemorySubmit({ text: manualInputText.trim(), lang: currentLang });
                    }
                  }}
                  disabled={memoryListening || memoryStarting || memoryProcessing}
                />
                <button
                  type="button"
                  className="btn-primary memory-send"
                  onClick={() => {
                    if (manualInputText.trim() && !memoryListening && !memoryStarting && !memoryProcessing) {
                      handleMemorySubmit({ text: manualInputText.trim(), lang: currentLang });
                    }
                  }}
                  disabled={memoryListening || memoryStarting || memoryProcessing || !manualInputText.trim()}
                  aria-label={vt.orManual}
                >
                  <Send size={16} />
                </button>
              </div>
            </div>
          </div>
        );

      case 'upi_sync':
        return (
          <UpiReconcileScreen
            customers={customers}
            lang={currentLang}
            shopName={shopInfo.shopName}
            onRefresh={loadData}
          />
        );

      case 'promise_iq':
        return (
          <PromiseIntelligenceScreen
            promises={promises}
            customers={customers}
            lang={currentLang}
            shopName={shopInfo.shopName}
          />
        );

      case 'statements':
        return (
          <StatementsScreen
            customers={customers}
            lang={currentLang}
            shopName={shopInfo.shopName}
          />
        );

      case 'recovery':
        return (
          <RecoveryScreen
            customers={customers}
            lang={currentLang}
            onRefresh={loadData}
          />
        );

      case 'promises':
      case 'promise_tracker':
      case 'promise_details':
        return (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden' }}>
            <div style={{
              display: 'flex',
              justifyContent: 'flex-end',
              padding: '8px 16px 0 16px',
              flexShrink: 0
            }}>
              <button
                onClick={() => setShowPromiseModal(true)}
                type="button"
                style={{
                  padding: '7px 12px',
                  fontSize: '12px',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  borderRadius: '8px',
                  backgroundColor: 'var(--color-brand, #135d47)',
                  color: '#ffffff',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                <Plus size={15} /> {t.addPaymentPromise}
              </button>
            </div>

            <PromiseTrackerScreen
              promisesToday={promises}
              storageKey={promiseStorageKey}
              shopName={shopInfo.shopName}
              lang={currentLang}
              onBack={() => setCurrentScreen('home')}
              onSelectPromise={handleOpenPromiseCustomer}
              onViewMorePromises={() => {}}
              onNavigateReminder={(promise) => {
                setSelectedReminderPromise(promise);
                setCurrentScreen('reminder_preview');
              }}
            />
          </div>
        );

      case 'tasks':
      case 'shop_tasks':
      case 'daily_closing':
        return (
          <ShopTasksScreen
            customers={customers}
            lang={currentLang}
            onBack={currentScreen === 'shop_tasks' ? () => setCurrentScreen('home') : undefined}
          />
        );

      case 'receipt':
        return (
          <PaymentReceiptScreen
            receiptData={currentReceipt}
            shop={shopInfo}
            lang={currentLang}
            onBack={() => setCurrentScreen('home')}
            onReviewPromise={() => setCurrentScreen('home')}
          />
        );

      case 'customer_account':
        return customerLoading ? (
          <div className="screen-content">
            <p role="status">{t.loadingCustomer}</p>
          </div>
        ) : customerError ? (
          <div className="screen-content">
            <p role="alert" style={{ color: '#dc2626', fontSize: '13px', marginBottom: '12px' }}>
              {customerError}
            </p>
            {selectedCustomerId && (
              <button onClick={() => loadCustomer(selectedCustomerId)} type="button" style={{ padding: '7px 12px', borderRadius: '8px', cursor: 'pointer' }}>
                {t.tryAgain}
              </button>
            )}
          </div>
        ) : (
          <CustomerAccountScreen
            customer={selectedCustomer}
            lang={currentLang}
            successMessage={transactionNotice}
            onBack={() => setCurrentScreen('customer_khata')}
            onGive={() => {
              setTransactionType('GIVE');
              setCurrentScreen('add_entry');
            }}
            onReceive={() => {
              setTransactionType('RECEIVE');
              setCurrentScreen('add_entry');
            }}
            onSaveEntry={handleSaveTransaction}
          />
        );

      case 'add_entry':
        return selectedCustomer ? (
          <AddEntryScreen
            customer={selectedCustomer}
            initialType={transactionType}
            lang={currentLang}
            onBack={() => setCurrentScreen('customer_account')}
            onSaveEntry={handleSaveTransaction}
          />
        ) : (
          <div className="screen-content">
            {t.loadingCustomer}
          </div>
        );

      default:
        return (
          <HomeScreen
            data={{ shop: shopInfo, stats, customers, promises }}
            lang={currentLang}
            translations={translations}
            onNavigate={(screen) => setCurrentScreen(screen)}
            onRecordVoice={() => setCurrentScreen('shop_memory')}
            onManualEntry={() => setCurrentScreen('customer_khata')}
            onRefreshData={loadData}
            onOpenSettings={() => setShowSettingsModal(true)}
            onLogout={handleLogout}
          />
        );
    }
  };

  if (authStatus === 'checking' || !bootReady) {
    return <LoadingScreen lang={currentLang} />;
  }

  if (authStatus !== 'authenticated') {
    const resetToken = urlParams ? urlParams.get('resetToken') || '' : '';

    if (authStatus === 'forgot_password' || resetToken) {
      return (
        <div className="phone-frame auth-frame">
          <ForgotPasswordScreen
            lang={currentLang}
            initialToken={resetToken}
            onLanguageChange={handleLanguageChange}
            onBack={() => {
              if (resetToken) {
                const url = new URL(window.location.href);
                url.searchParams.delete('resetToken');
                window.history.replaceState({}, '', url.toString());
              }
              setAuthStatus('signed_out');
            }}
          />
        </div>
      );
    }

    return (
      <div className="phone-frame auth-frame">
        <LoginScreen
          lang={currentLang}
          initialError={authError}
          onLanguageChange={handleLanguageChange}
          onLogin={handleLogin}
          onRegister={handleRegister}
          onForgotPassword={() => setAuthStatus('forgot_password')}
        />
      </div>
    );
  }

  return (
    <>
      {!splashGone && (
        <div className={`splash-overlay${bootReady ? ' is-hidden' : ''}`}>
          <LoadingScreen lang={currentLang} />
        </div>
      )}
      <div className="app-shell">
      <SideNav
        currentScreen={currentScreen}
        lang={currentLang}
        translations={translations}
        onNavigate={(screen) => setCurrentScreen(screen)}
        user={currentUser}
        shopName={shopInfo.shopName}
        onLogout={handleLogout}
        onOpenSettings={() => setShowSettingsModal(true)}
      />

      <div className="app-main">
        <header className="topbar">
          <span className="topbar-title">{shopInfo.shopName || t.appName}</span>
          <div className="topbar-actions">
            <select
              className="select"
              style={{ width: 'auto', height: 34, fontSize: 13 }}
              value={currentLang}
              onChange={(event) => handleLanguageChange(event.target.value)}
              aria-label={t.appLanguage}
            >
              <option value="en">English</option>
              <option value="bn">বাংলা</option>
              <option value="hi">हिन्दी</option>
            </select>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setShowSettingsModal(true)}
              aria-label={t.settings}
              title={t.settings}
            >
              <SettingsIcon size={16} />
            </button>
          </div>
        </header>

        <main className="main-content">
          <div className="app-screen">
            {renderScreen()}
          </div>
        </main>
      </div>

      {showSettingsModal && (
        <div className="modal-overlay" onClick={() => setShowSettingsModal(false)}>
          <div className="modal" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{t.settings}</h3>
              <button type="button" className="modal-close" onClick={() => setShowSettingsModal(false)} aria-label="Close">
                <X size={17} />
              </button>
            </div>

            <div className="card" style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 14, fontWeight: 600 }}>{currentUser?.name}</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                {currentUser?.phone} · {currentUser?.email}
              </div>
              <button type="button" className="btn-secondary" style={{ marginTop: 10, padding: '6px 12px', fontSize: 13 }} onClick={handleLogout}>
                {t.accountSignOut}
              </button>
            </div>

            <form onSubmit={handleSaveShopSettings} className="form-row" style={{ marginBottom: 16 }}>
              <div className="field">
                <label className="field-label">{t.shopName}</label>
                <input
                  type="text"
                  className="input"
                  value={shopInfo.shopName}
                  onChange={(e) => setShopInfo({ ...shopInfo, shopName: e.target.value })}
                />
              </div>
              <div className="field">
                <label className="field-label">{t.ownerName}</label>
                <input
                  type="text"
                  className="input"
                  value={shopInfo.ownerName}
                  onChange={(e) => setShopInfo({ ...shopInfo, ownerName: e.target.value })}
                />
              </div>
              <button type="submit" className="btn-primary">
                <Save size={15} /> {t.saveDetails}
              </button>
            </form>

            <div style={{ marginBottom: 16 }}>
              <label className="field-label" style={{ display: 'block', marginBottom: 6 }}>{t.appLanguage}</label>
              <div className="segmented">
                {[
                  { id: 'en', label: 'English' },
                  { id: 'bn', label: 'বাংলা' },
                  { id: 'hi', label: 'हिन्दी' }
                ].map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    className={currentLang === l.id ? 'active' : ''}
                    onClick={() => handleLanguageChange(l.id)}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14, marginBottom: 14 }}>
              <div className="flex items-center gap-2" style={{ marginBottom: 4 }}>
                <Database size={15} color="var(--text-secondary)" />
                <span style={{ fontSize: 13, fontWeight: 600 }}>{t.localStorageSettings}</span>
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '0 0 8px 0' }}>
                {t.clearSavedSettings}
              </p>
              <button type="button" className="btn-secondary" style={{ width: '100%', fontSize: 13 }} onClick={handleClearLocalStorage}>
                <RefreshCw size={14} /> {t.clearLocalStorageButton}
              </button>
            </div>

            <div style={{ background: 'var(--danger-soft)', border: '1px solid var(--danger-border)', borderRadius: 'var(--radius-lg)', padding: 12 }}>
              <div className="flex items-center gap-2" style={{ marginBottom: 4 }}>
                <AlertTriangle size={15} color="var(--danger)" />
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--danger)' }}>{t.dangerZone}</span>
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '0 0 8px 0' }}>
                {t.deleteAllCustomersPrompt}
              </p>
              <button type="button" className="btn-danger" style={{ width: '100%', fontSize: 13 }} onClick={handleDeleteAllCustomers}>
                <Trash2 size={14} /> {t.deleteAllCustomersButton}
              </button>
            </div>
          </div>
        </div>
      )}

      {showPromiseModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.55)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: '16px',
          boxSizing: 'border-box'
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            padding: '20px',
            width: '100%',
            maxWidth: '380px',
            boxShadow: '0 12px 30px rgba(0,0,0,0.2)',
            boxSizing: 'border-box'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: '#1a1f1d' }}>{t.addPaymentPromise}</h3>
              <button
                type="button"
                onClick={() => setShowPromiseModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}
              >
                <X size={20} color="#68736d" />
              </button>
            </div>

            <form onSubmit={handleSavePromise} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 700, color: '#68736d', display: 'block', marginBottom: '4px' }}>
                  {t.promiseCustomerLabel}
                </label>
                <input
                  type="text"
                  placeholder={t.promiseCustomerPlaceholder}
                  required
                  value={newPromiseData.customerName}
                  onChange={(e) => setNewPromiseData({ ...newPromiseData, customerName: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    fontSize: '14px',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '11px', fontWeight: 700, color: '#68736d', display: 'block', marginBottom: '4px' }}>
                  {t.promiseAmountLabel}
                </label>
                <input
                  type="number"
                  placeholder={t.promiseAmountPlaceholder}
                  required
                  value={newPromiseData.amount}
                  onChange={(e) => setNewPromiseData({ ...newPromiseData, amount: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    fontSize: '14px',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '11px', fontWeight: 700, color: '#68736d', display: 'block', marginBottom: '4px' }}>
                  {t.promiseDueDateLabel}
                </label>
                <input
                  type="text"
                  placeholder={t.promiseDueDatePlaceholder}
                  value={newPromiseData.dueDate}
                  onChange={(e) => setNewPromiseData({ ...newPromiseData, dueDate: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    fontSize: '14px',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowPromiseModal(false)}
                  style={{
                    flex: 1,
                    padding: '11px',
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    background: '#f8fafc',
                    color: '#475569',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  style={{
                    flex: 1,
                    padding: '11px',
                    borderRadius: '10px',
                    backgroundColor: 'var(--color-brand, #135d47)',
                    color: '#fff',
                    border: 'none',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {t.savePromise}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {promiseDuplicateDialog && (
        <CustomerDuplicateDialog
          lang={currentLang}
          candidates={promiseDuplicateDialog.candidates}
          onClose={() => setPromiseDuplicateDialog(null)}
          onSelectExisting={(candidate) => {
            const resolvedItem = { ...promiseDuplicateDialog.item, customerId: candidate.customerId };
            setPromiseDuplicateDialog(null);
            void saveResolvedPromise(resolvedItem);
          }}
          onCreateSeparate={() => {
            const resolvedItem = { ...promiseDuplicateDialog.item, createSeparate: true };
            setPromiseDuplicateDialog(null);
            void saveResolvedPromise(resolvedItem);
          }}
        />
      )}

      {voiceDuplicateDialog && (
        <CustomerDuplicateDialog
          lang={currentLang}
          candidates={voiceDuplicateDialog.candidates}
          onClose={() => setVoiceDuplicateDialog(null)}
          onSelectExisting={(candidate) => {
            const pending = voiceDuplicateDialog;
            setVoiceDuplicateDialog(null);
            void commitVoiceResolution({
              entry: pending.entry,
              transactions: pending.transactions,
              customerId: candidate.customerId
            });
          }}
          onCreateSeparate={() => {
            const pending = voiceDuplicateDialog;
            setVoiceDuplicateDialog(null);
            void commitVoiceResolution({
              entry: pending.entry,
              transactions: pending.transactions,
              createSeparate: true
            });
          }}
        />
      )}
      </div>
    </>
  );
}
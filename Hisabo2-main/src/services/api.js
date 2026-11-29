import { translations } from '../data/translations';

// প্রোডাকশনে VITE_API_BASE সেট করলে সেটি ব্যবহার হবে (যেমন https://api.example.com/api
// অথবা same-origin হলে '/api')। না দিলে আগের মতো লোকাল ব্যাকএন্ড (Port 5000) auto-detect।
const configuredBase = (import.meta.env.VITE_API_BASE || '').trim().replace(/\/+$/, '');
export const API_BASE = configuredBase
  ? (configuredBase.startsWith('/') || configuredBase.endsWith('/api') ? configuredBase : `${configuredBase}/api`)
  : (typeof window !== 'undefined'
    ? `http://${window.location.hostname}:5000/api`
    : 'http://localhost:5000/api');

const OFFLINE_QUEUE_KEY = 'hisaab_offline_queue';

export const apiFetch = (input, options = {}) => fetch(input, {
  ...options,
  credentials: 'include'
});

const readResponse = async (response, fallbackMessage) => {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || fallbackMessage);
    error.status = response.status;
    throw error;
  }
  return data;
};

export const getOfflineQueue = () => {
  try {
    return JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || '[]');
  } catch (e) {
    return [];
  }
};

export const saveOfflineQueue = (queue) => {
  try {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
  } catch (e) {
    console.error('Failed to save offline queue', e);
  }
};

export const syncOfflineTransactions = async () => {
  if (!navigator.onLine) return;
  const queue = getOfflineQueue();
  if (!queue.length) return;

  const remaining = [];

  for (const item of queue) {
    try {
      const res = await apiFetch(`${API_BASE}${item.endpoint}`, {
        method: item.method || 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item.data)
      });
      
      if (!res.ok && res.status !== 409) {
        throw new Error('Sync failed');
      }
    } catch (err) {
      console.warn('Sync failed, keeping in queue:', err);
      remaining.push(item);
    }
  }

  saveOfflineQueue(remaining);
};

if (typeof window !== 'undefined') {
  window.addEventListener('online', syncOfflineTransactions);
}

export const api = {
  getCurrentUser: async () => {
    const response = await apiFetch(`${API_BASE}/auth/me`);
    const data = await readResponse(response, 'Unable to restore the saved session.');
    return data.user;
  },

  login: async (credentials) => {
    const response = await apiFetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials)
    });
    return readResponse(response, 'Unable to sign in.');
  },

  register: async (accountData) => {
    const response = await apiFetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(accountData)
    });
    return readResponse(response, 'Unable to create the account.');
  },

  updateAccount: async (updates) => {
    const response = await apiFetch(`${API_BASE}/auth/profile`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    return readResponse(response, 'Unable to update account details.');
  },

  logout: async () => {
    const response = await apiFetch(`${API_BASE}/auth/logout`, { method: 'POST' });
    return readResponse(response, 'Unable to sign out.');
  },

  forgotPassword: async (email) => {
    const response = await apiFetch(`${API_BASE}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    return readResponse(response, 'Unable to send reset email.');
  },

  resetPassword: async (token, password) => {
    const response = await apiFetch(`${API_BASE}/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, password })
    });
    return readResponse(response, 'Unable to reset password.');
  },

  getDashboardStats: async () => {
    const res = await apiFetch(`${API_BASE}/transactions/stats`);
    return readResponse(res, 'Failed to fetch stats');
  },

  getCustomers: async () => {
    const res = await apiFetch(`${API_BASE}/customers`);
    return readResponse(res, 'Failed to fetch customers');
  },

  findCustomerMatches: async ({ name, phone = '' }) => {
    const res = await apiFetch(`${API_BASE}/customers/matches`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, phone })
    });
    return readResponse(res, 'Failed to check possible duplicate customers');
  },

  getCustomer: async (id) => {
    const res = await apiFetch(`${API_BASE}/customers/${id}`);
    return readResponse(res, 'Failed to fetch customer');
  },

  addCustomer: async (customerData) => {
    const res = await apiFetch(`${API_BASE}/customers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(customerData)
    });
    return readResponse(res, 'Failed to add customer');
  },

  deleteCustomer: async (id) => {
    const res = await apiFetch(`${API_BASE}/customers/${id}`, {
      method: 'DELETE'
    });
    return readResponse(res, 'Failed to delete customer');
  },

  getCustomerTransactions: async (customerId) => {
    const res = await apiFetch(`${API_BASE}/transactions?customerId=${customerId}`);
    return readResponse(res, 'Failed to fetch transactions');
  },

  addTransaction: async (txData) => {
    const clientTxId = txData.clientTxId || `tx-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const finalData = { ...txData, clientTxId };

    if (!navigator.onLine) {
      const queue = getOfflineQueue();
      queue.push({
        endpoint: '/transactions',
        method: 'POST',
        data: finalData,
        timestamp: Date.now()
      });
      saveOfflineQueue(queue);
      return { success: true, offline: true, transaction: finalData };
    }

    try {
      const res = await apiFetch(`${API_BASE}/transactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(finalData)
      });
      if (!res.ok) {
        return readResponse(res, 'Failed to save transaction');
      }
      return res.json();
    } catch (err) {
      console.warn('Network unreachable, queuing transaction offline:', err);
      const queue = getOfflineQueue();
      queue.push({
        endpoint: '/transactions',
        method: 'POST',
        data: finalData,
        timestamp: Date.now()
      });
      saveOfflineQueue(queue);
      return { success: true, offlineFallback: true, transaction: finalData };
    }
  },

  commitShopMemory: async (payload) => {
    const transactions = payload.transactions || [];
    const customerName = transactions[0]?.customerName || 'Customer';

    const commitPayload = {
      customerName,
      transactions: transactions.map((t) => ({
        ...t,
        clientTxId: t.clientTxId || `tx-${Date.now()}-${Math.random().toString(36).slice(2)}`
      }))
    };

    if (!navigator.onLine) {
      const queue = getOfflineQueue();
      queue.push({
        endpoint: '/ai/confirm-voice',
        method: 'POST',
        data: commitPayload,
        timestamp: Date.now()
      });
      saveOfflineQueue(queue);
      return { success: true, offline: true };
    }

    try {
      const res = await apiFetch(`${API_BASE}/ai/confirm-voice`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(commitPayload)
      });
      return await readResponse(res, 'Unable to commit shop memory.');
    } catch (err) {
      console.warn('Failed to commit online, queued for background sync:', err);
      const queue = getOfflineQueue();
      queue.push({
        endpoint: '/ai/confirm-voice',
        method: 'POST',
        data: commitPayload,
        timestamp: Date.now()
      });
      saveOfflineQueue(queue);
      return { success: true, offlineFallback: true };
    }
  },

  getInventory: async () => {
    const res = await apiFetch(`${API_BASE}/inventory`);
    return readResponse(res, 'Failed to fetch inventory');
  },

  addInventoryItem: async (itemData) => {
    const res = await apiFetch(`${API_BASE}/inventory`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(itemData)
    });
    return readResponse(res, 'Failed to add inventory item');
  },

  updateInventoryItem: async (id, updates) => {
    const res = await apiFetch(`${API_BASE}/inventory/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    return readResponse(res, 'Failed to update inventory item');
  },

  restockInventoryItem: async (id, quantity) => {
    const res = await apiFetch(`${API_BASE}/inventory/${id}/restock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity })
    });
    return readResponse(res, 'Failed to restock inventory item');
  },

  getTodaySales: async () => {
    const res = await apiFetch(`${API_BASE}/sales/today`);
    return readResponse(res, 'Failed to fetch today’s sales');
  },

  createSale: async (saleData) => {
    const res = await apiFetch(`${API_BASE}/sales`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(saleData)
    });
    return readResponse(res, 'Failed to record sale');
  },

  getPromises: async () => {
    const res = await apiFetch(`${API_BASE}/promises`);
    const data = await readResponse(res, 'Failed to fetch promises');
    if (Array.isArray(data)) return data;
    if (Array.isArray(data.promises)) return data.promises;
    throw new Error('Invalid promises response');
  },

  createPromise: async (promiseData) => {
    const res = await apiFetch(`${API_BASE}/promises`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(promiseData)
    });
    return readResponse(res, 'Failed to save promise');
  },

  parseVoiceInput: async (payload, lang = 'en') => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 35000);
    try {
      const res = await apiFetch(`${API_BASE}/ai/parse-voice`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, lang }),
        signal: controller.signal
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const error = data.error || translations[lang]?.voiceProcessingError || translations.en.voiceProcessingError;
        throw new Error(data.detail ? `${error} ${data.detail}` : error);
      }
      return data;
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error(translations[lang]?.voiceTimeout || translations.en.voiceTimeout);
      }
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }
  },

  confirmVoiceEntry: async (entry) => {
    if (!navigator.onLine) {
      const queue = getOfflineQueue();
      const offlineEntry = {
        ...entry,
        clientVoiceId: entry.clientVoiceId || `voice-${Date.now()}-${Math.random().toString(36).slice(2)}`
      };
      queue.push({
        endpoint: '/ai/confirm-voice',
        method: 'POST',
        data: offlineEntry,
        timestamp: Date.now()
      });
      saveOfflineQueue(queue);
      return { success: true, offline: true };
    }
    const response = await apiFetch(`${API_BASE}/ai/confirm-voice`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry)
    });
    return readResponse(response, 'Unable to save the reviewed voice entry.');
  },

  askHisaab: async (message, history = []) => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 35000);
    try {
      const response = await apiFetch(`${API_BASE}/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, history }),
        signal: controller.signal
      });
      return await readResponse(response, 'Unable to answer the question.');
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error('The answer took too long. Please try again.');
      }
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }
  },

  parseVoiceItems: async (payload, lang = 'en') => {
    const res = await apiFetch(`${API_BASE}/ai/parse-item-details`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, lang })
    });
    return readResponse(res, 'Unable to understand the spoken item details.');
  },

  parseVoiceTranscript: async (text, lang = 'en') =>
    api.parseVoiceInput({ text }, lang)
};
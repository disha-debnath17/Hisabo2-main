import { API_BASE, apiFetch } from '../services/api';

const QUEUE_KEY = 'hisaab_offline_queue';
const getQueueKey = (accountId) => accountId ? `${QUEUE_KEY}_${accountId}` : QUEUE_KEY;

export const getOfflineQueue = (accountId) => {
  try {
    const queue = localStorage.getItem(getQueueKey(accountId));
    return queue ? JSON.parse(queue) : [];
  } catch (e) {
    console.error('Failed to read offline queue:', e);
    return [];
  }
};

export const addToOfflineQueue = (action, accountId) => {
  const queueKey = getQueueKey(accountId);
  const queue = getOfflineQueue(accountId);
  const item = {
    id: `queue_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
    timestamp: new Date().toISOString(),
    ...action
  };
  queue.push(item);
  localStorage.setItem(queueKey, JSON.stringify(queue));
  return queue.length;
};

export const clearOfflineQueue = (accountId) => {
  localStorage.removeItem(getQueueKey(accountId));
};

export const syncOfflineDataWithBackend = async (onItemSynced, accountId) => {
  const queueKey = getQueueKey(accountId);
  const queue = getOfflineQueue(accountId);
  if (queue.length === 0) return { syncedCount: 0, failedCount: 0 };

  const remaining = [];
  let syncedCount = 0;

  for (const item of queue) {
    try {
      if (item.type === 'TRANSACTION') {
        await apiFetch(`${API_BASE}/transactions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(item.payload)
        });
      } else if (item.type === 'BATCH_SYNC') {
        await apiFetch(`${API_BASE}/sync/batch`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(item.payload)
        });
      }
      syncedCount++;
      if (onItemSynced) onItemSynced(item);
    } catch (err) {
      remaining.push(item);
    }
  }

  localStorage.setItem(queueKey, JSON.stringify(remaining));
  return { syncedCount, failedCount: remaining.length };
};
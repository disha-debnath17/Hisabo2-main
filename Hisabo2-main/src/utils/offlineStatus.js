export const OFFLINE_QUEUE_PREFIX = 'hisaab_offline_queue';

// Counts entries waiting in the EXISTING offline sync queues (global + per-account).
// Read-only: never modifies the queues or the sync logic in api.js.
export function countQueuedEntries(storage = localStorage) {
  let total = 0;
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (key !== OFFLINE_QUEUE_PREFIX && !key.startsWith(`${OFFLINE_QUEUE_PREFIX}_`)) continue;
    try {
      const parsed = JSON.parse(storage.getItem(key) || '[]');
      if (Array.isArray(parsed)) total += parsed.length;
    } catch {
      // corrupted queue entry — ignore, sync logic owns repair
    }
  }
  return total;
}

export function describeSyncState({ online, queued }) {
  if (!online) return 'offline';
  if (queued > 0) return 'syncing';
  return 'ready';
}
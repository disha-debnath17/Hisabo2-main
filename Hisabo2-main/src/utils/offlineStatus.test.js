import test from 'node:test';
import assert from 'node:assert/strict';
import { countQueuedEntries, describeSyncState } from './offlineStatus.js';

function fakeStorage(entries) {
  const keys = Object.keys(entries);
  return {
    length: keys.length,
    key: (index) => keys[index],
    getItem: (key) => entries[key] ?? null
  };
}

test('counts global and per-account offline queues', () => {
  const storage = fakeStorage({
    hisaab_offline_queue: JSON.stringify([{ endpoint: '/transactions' }, { endpoint: '/transactions' }]),
    hisaab_offline_queue_acc1: JSON.stringify([{ endpoint: '/ai/confirm-voice' }]),
    hisaab_offline_queue_acc2: '[]',
    app_lang: 'en'
  });
  assert.equal(countQueuedEntries(storage), 3);
});

test('ignores corrupted queue payloads and unrelated keys', () => {
  const storage = fakeStorage({
    hisaab_offline_queue: '{not json',
    hisaab_offline_queue_acc1: JSON.stringify([1, 2]),
    shop_name: 'Store'
  });
  assert.equal(countQueuedEntries(storage), 2);
});

test('empty storage means nothing queued', () => {
  assert.equal(countQueuedEntries(fakeStorage({})), 0);
});

test('sync state description covers offline, syncing and ready', () => {
  assert.equal(describeSyncState({ online: false, queued: 0 }), 'offline');
  assert.equal(describeSyncState({ online: false, queued: 4 }), 'offline');
  assert.equal(describeSyncState({ online: true, queued: 4 }), 'syncing');
  assert.equal(describeSyncState({ online: true, queued: 0 }), 'ready');
});
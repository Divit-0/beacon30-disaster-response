import { openDB } from 'idb';
import api from './api';

const DB_NAME = 'beacon30-offline';
const DB_VERSION = 1;
const SOS_QUEUE_STORE = 'sosQueue';
const SHELTERS_STORE = 'sheltersCache';

function getDb() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(SOS_QUEUE_STORE)) {
        db.createObjectStore(SOS_QUEUE_STORE, {
          keyPath: 'queueId',
          autoIncrement: true,
        });
      }
      if (!db.objectStoreNames.contains(SHELTERS_STORE)) {
        db.createObjectStore(SHELTERS_STORE, {
          keyPath: 'key',
        });
      }
    },
  });
}

export async function queueSos(payload) {
  const db = await getDb();
  const entry = {
    payload,
    queuedAt: new Date().toISOString(),
  };
  const queueId = await db.add(SOS_QUEUE_STORE, entry);
  return { ...entry, queueId };
}

export async function getQueuedSos() {
  const db = await getDb();
  return db.getAll(SOS_QUEUE_STORE);
}

export async function getQueuedSosCount() {
  const db = await getDb();
  return db.count(SOS_QUEUE_STORE);
}

export async function removeQueuedSos(queueId) {
  const db = await getDb();
  return db.delete(SOS_QUEUE_STORE, queueId);
}

export async function cacheShelters(shelters) {
  const db = await getDb();
  await db.put(SHELTERS_STORE, {
    key: 'latest',
    shelters,
    updatedAt: new Date().toISOString(),
  });
}

export async function getCachedShelters() {
  const db = await getDb();
  const record = await db.get(SHELTERS_STORE, 'latest');
  return record?.shelters || [];
}

/**
 * Replays queued SOS requests in FIFO order to POST /api/sos.
 * Stops early if the network drops again.
 */
export async function syncQueuedSos() {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const remaining = await getQueuedSosCount();
    return { synced: 0, remaining };
  }

  const queued = await getQueuedSos();
  let synced = 0;

  for (const item of queued) {
    try {
      await api.post('/api/sos', item.payload);
      await removeQueuedSos(item.queueId);
      synced += 1;
    } catch (err) {
      // Stop on network/unreachable errors so remaining items stay queued.
      if (!err.response) {
        break;
      }
      // For validation/4xx errors, avoid infinite poison-pill loops.
      if (err.response.status >= 400 && err.response.status < 500) {
        await removeQueuedSos(item.queueId);
      } else {
        break;
      }
    }
  }

  const remaining = await getQueuedSosCount();
  return { synced, remaining };
}

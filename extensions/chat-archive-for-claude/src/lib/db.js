/**
 * IndexedDB access layer for Chat Archive & Search for Claude.
 *
 * Imported ONLY by the background service worker. All other extension pages
 * (popup, archive) go through chrome.runtime messages so there is a single
 * owner of the database connection.
 *
 * Database: "chat-archive", object store: "chats", keyPath: "id".
 * The id is the normalized conversation URL, so re-archiving the same
 * conversation overwrites (updates) the existing record.
 */

export const DB_NAME = 'chat-archive';
export const DB_VERSION = 1;
export const STORE_NAME = 'chats';

// Cached open-database promise so concurrent messages share one connection.
let dbPromise = null;

/**
 * Open (or create) the database. Returns a promise for the IDBDatabase.
 */
export function openDb() {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('updatedAt', 'updatedAt', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('IndexedDB open failed'));
  });

  // If opening failed, clear the cache so the next call can retry.
  dbPromise.catch(() => {
    dbPromise = null;
  });

  return dbPromise;
}

/**
 * Run `fn(store)` inside a transaction and resolve with the request result
 * once the transaction completes. `fn` must return an IDBRequest.
 */
async function withStore(mode, fn) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, mode);
    const request = fn(tx.objectStore(STORE_NAME));
    tx.oncomplete = () => resolve(request ? request.result : undefined);
    tx.onerror = () => reject(tx.error || new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
  });
}

/** Insert or update one chat record (keyed by record.id). */
export function putChat(record) {
  return withStore('readwrite', (store) => store.put(record));
}

/** Fetch one chat by id, or undefined when it does not exist. */
export function getChat(id) {
  return withStore('readonly', (store) => store.get(id));
}

/** Fetch every archived chat (full records, unsorted). */
export function getAllChats() {
  return withStore('readonly', (store) => store.getAll());
}

/** Delete one chat by id. */
export function deleteChat(id) {
  return withStore('readwrite', (store) => store.delete(id));
}

// VaultLink — IndexedDB storage for the link library.
//
// Stores:
//   items:   { id, url, canonUrl, title, site, note, folderId, tags[],
//              addedAt, thumb (dataURL string or null) }
//   folders: { id, name, createdAt }

var VAULT_DB_NAME = 'vaultlink';
var VAULT_DB_VERSION = 1;

var VaultDB = {
  _dbPromise: null,

  open: function () {
    if (VaultDB._dbPromise) return VaultDB._dbPromise;
    VaultDB._dbPromise = new Promise(function (resolve, reject) {
      var req = indexedDB.open(VAULT_DB_NAME, VAULT_DB_VERSION);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains('items')) {
          var store = db.createObjectStore('items', { keyPath: 'id' });
          store.createIndex('canonUrl', 'canonUrl', { unique: false });
        }
        if (!db.objectStoreNames.contains('folders')) {
          db.createObjectStore('folders', { keyPath: 'id' });
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
    return VaultDB._dbPromise;
  },

  _request: function (req) {
    return new Promise(function (resolve, reject) {
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  },

  addItem: function (item) {
    return VaultDB.open().then(function (db) {
      var tx = db.transaction('items', 'readwrite');
      return VaultDB._request(tx.objectStore('items').put(item));
    }).then(function () { return item; });
  },

  findByCanon: function (canonUrl) {
    return VaultDB.open().then(function (db) {
      var tx = db.transaction('items', 'readonly');
      var idx = tx.objectStore('items').index('canonUrl');
      return VaultDB._request(idx.get(canonUrl));
    });
  },

  listItems: function () {
    return VaultDB.open().then(function (db) {
      var tx = db.transaction('items', 'readonly');
      return VaultDB._request(tx.objectStore('items').getAll());
    }).then(function (all) {
      all.sort(function (a, b) { return b.addedAt - a.addedAt; });
      return all;
    });
  },

  updateItem: function (id, patch) {
    return VaultDB.open().then(function (db) {
      var tx = db.transaction('items', 'readwrite');
      var store = tx.objectStore('items');
      return VaultDB._request(store.get(id)).then(function (item) {
        if (!item) return null;
        Object.keys(patch).forEach(function (k) { item[k] = patch[k]; });
        return VaultDB._request(store.put(item)).then(function () { return item; });
      });
    });
  },

  deleteItems: function (ids) {
    return VaultDB.open().then(function (db) {
      var tx = db.transaction('items', 'readwrite');
      var store = tx.objectStore('items');
      ids.forEach(function (id) { store.delete(id); });
      return new Promise(function (resolve, reject) {
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { reject(tx.error); };
      });
    });
  },

  // Empties both stores without indexedDB.deleteDatabase: a delete blocks
  // (and every later open hangs) while the service worker still holds its
  // connection, so clearing in a transaction is the only safe wipe.
  wipeAll: function () {
    return VaultDB.open().then(function (db) {
      var tx = db.transaction(['items', 'folders'], 'readwrite');
      tx.objectStore('items').clear();
      tx.objectStore('folders').clear();
      return new Promise(function (resolve, reject) {
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { reject(tx.error); };
      });
    });
  },

  // Store a folder record exactly as given (backup restore keeps ids so
  // restored items' folderId still points at the right folder).
  putFolder: function (folder) {
    return VaultDB.open().then(function (db) {
      var tx = db.transaction('folders', 'readwrite');
      return VaultDB._request(tx.objectStore('folders').put(folder));
    }).then(function () { return folder; });
  },

  addFolder: function (name) {
    var folder = { id: crypto.randomUUID(), name: name, createdAt: Date.now() };
    return VaultDB.open().then(function (db) {
      var tx = db.transaction('folders', 'readwrite');
      return VaultDB._request(tx.objectStore('folders').put(folder));
    }).then(function () { return folder; });
  },

  listFolders: function () {
    return VaultDB.open().then(function (db) {
      var tx = db.transaction('folders', 'readonly');
      return VaultDB._request(tx.objectStore('folders').getAll());
    }).then(function (all) {
      all.sort(function (a, b) { return a.createdAt - b.createdAt; });
      return all;
    });
  },

  renameFolder: function (id, name) {
    return VaultDB.open().then(function (db) {
      var tx = db.transaction('folders', 'readwrite');
      var store = tx.objectStore('folders');
      return VaultDB._request(store.get(id)).then(function (f) {
        if (!f) return null;
        f.name = name;
        return VaultDB._request(store.put(f));
      });
    });
  },

  // Deleting a folder keeps its items (they fall back to "All").
  deleteFolder: function (id) {
    return VaultDB.open().then(function (db) {
      var tx = db.transaction(['folders', 'items'], 'readwrite');
      tx.objectStore('folders').delete(id);
      var itemStore = tx.objectStore('items');
      itemStore.getAll().onsuccess = function (e) {
        e.target.result.forEach(function (item) {
          if (item.folderId === id) { item.folderId = null; itemStore.put(item); }
        });
      };
      return new Promise(function (resolve, reject) {
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { reject(tx.error); };
      });
    });
  }
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = VaultDB;
} else {
  self.VaultDB = VaultDB;
}

// PeakRec — IndexedDB storage for recordings.
//
// Design: while recording, every MediaRecorder chunk is written here the
// moment it arrives. A crash (browser, extension, OS) loses at most the
// last ~1 second. An interrupted recording stays in the DB with status
// "recording" and the library page offers to recover it — WebM chunks
// concatenate into a playable stream as long as chunk 0 is present.
//
// Stores:
//   recordings: { id, startedAt, mimeType, status, duration, bytes, chunkCount }
//   chunks:     { recordingId, seq, blob }   key: [recordingId, seq]

var PEAKREC_DB_NAME = 'peakrec';
var PEAKREC_DB_VERSION = 1;

var PeakRecDB = {
  _dbPromise: null,

  open: function () {
    if (PeakRecDB._dbPromise) return PeakRecDB._dbPromise;
    PeakRecDB._dbPromise = new Promise(function (resolve, reject) {
      var req = indexedDB.open(PEAKREC_DB_NAME, PEAKREC_DB_VERSION);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains('recordings')) {
          db.createObjectStore('recordings', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('chunks')) {
          db.createObjectStore('chunks', { keyPath: ['recordingId', 'seq'] });
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
    return PeakRecDB._dbPromise;
  },

  // Promise wrapper around one IDB request.
  _request: function (req) {
    return new Promise(function (resolve, reject) {
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  },

  createRecording: function (meta) {
    return PeakRecDB.open().then(function (db) {
      var tx = db.transaction('recordings', 'readwrite');
      var record = {
        id: meta.id,
        startedAt: meta.startedAt,
        mimeType: meta.mimeType,
        status: 'recording',
        duration: 0,
        bytes: 0,
        chunkCount: 0
      };
      return PeakRecDB._request(tx.objectStore('recordings').put(record));
    });
  },

  appendChunk: function (recordingId, seq, blob) {
    return PeakRecDB.open().then(function (db) {
      var tx = db.transaction('chunks', 'readwrite');
      return PeakRecDB._request(tx.objectStore('chunks').put({
        recordingId: recordingId,
        seq: seq,
        blob: blob
      }));
    });
  },

  // Patch the metadata record (e.g. { status: 'done', duration, bytes }).
  updateRecording: function (id, patch) {
    return PeakRecDB.open().then(function (db) {
      var tx = db.transaction('recordings', 'readwrite');
      var store = tx.objectStore('recordings');
      return PeakRecDB._request(store.get(id)).then(function (rec) {
        if (!rec) return null;
        Object.keys(patch).forEach(function (k) { rec[k] = patch[k]; });
        return PeakRecDB._request(store.put(rec));
      });
    });
  },

  getRecording: function (id) {
    return PeakRecDB.open().then(function (db) {
      var tx = db.transaction('recordings', 'readonly');
      return PeakRecDB._request(tx.objectStore('recordings').get(id));
    });
  },

  listRecordings: function () {
    return PeakRecDB.open().then(function (db) {
      var tx = db.transaction('recordings', 'readonly');
      return PeakRecDB._request(tx.objectStore('recordings').getAll());
    }).then(function (all) {
      all.sort(function (a, b) { return b.startedAt - a.startedAt; });
      return all;
    });
  },

  // All chunk blobs for one recording, in order. Used to assemble the file.
  getChunkBlobs: function (recordingId) {
    return PeakRecDB.open().then(function (db) {
      var tx = db.transaction('chunks', 'readonly');
      var range = IDBKeyRange.bound([recordingId, 0], [recordingId, Infinity]);
      return PeakRecDB._request(tx.objectStore('chunks').getAll(range));
    }).then(function (rows) {
      rows.sort(function (a, b) { return a.seq - b.seq; });
      return rows.map(function (r) { return r.blob; });
    });
  },

  // Assemble one playable Blob from the stored chunks.
  assembleBlob: function (recordingId, mimeType) {
    return PeakRecDB.getChunkBlobs(recordingId).then(function (blobs) {
      return new Blob(blobs, { type: mimeType || 'video/webm' });
    });
  },

  deleteRecording: function (id) {
    return PeakRecDB.open().then(function (db) {
      var tx = db.transaction(['recordings', 'chunks'], 'readwrite');
      tx.objectStore('recordings').delete(id);
      var range = IDBKeyRange.bound([id, 0], [id, Infinity]);
      tx.objectStore('chunks').delete(range);
      return new Promise(function (resolve, reject) {
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { reject(tx.error); };
      });
    });
  }
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = PeakRecDB;
} else {
  self.PeakRecDB = PeakRecDB;
}

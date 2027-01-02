// VaultFiles — offline media copies in the extension's private storage
// (OPFS: invisible to the file explorer, available offline, reachable only
// from extension pages), optionally encrypted.
//
// VaultCrypto — AES-GCM file encryption keyed from the user's PIN via
// PBKDF2. Honest threat model: keeps casual snoops out of the stored
// bytes; it is not vault-grade against someone with your unlocked profile.
//
// Layout: one OPFS file per item, named by item id. Encrypted files start
// with a 12-byte IV, then the ciphertext. A marker in the item record
// (item.offline = { bytes, mime, enc }) says how to read it back.

var VaultCrypto = {
  ITERATIONS: 600000,

  _hex2buf: function (hex) {
    var out = new Uint8Array(hex.length / 2);
    for (var i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
    return out;
  },

  _buf2hex: function (buf) {
    return Array.from(new Uint8Array(buf))
      .map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  },

  // Derive the raw 256-bit file key from the PIN. The salt is separate from
  // the PIN-verify salt so the stored hash can never double as the key.
  deriveRawKey: function (pin, saltHex) {
    var enc = new TextEncoder();
    return crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits'])
      .then(function (base) {
        return crypto.subtle.deriveBits(
          { name: 'PBKDF2', salt: VaultCrypto._hex2buf(saltHex), iterations: VaultCrypto.ITERATIONS, hash: 'SHA-256' },
          base, 256);
      })
      .then(function (bits) { return VaultCrypto._buf2hex(bits); });
  },

  newSaltHex: function () {
    return VaultCrypto._buf2hex(crypto.getRandomValues(new Uint8Array(16)));
  },

  _importKey: function (rawHex) {
    return crypto.subtle.importKey('raw', VaultCrypto._hex2buf(rawHex),
      { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
  },

  // blob + raw key hex -> ArrayBuffer of IV || ciphertext
  encryptBlob: function (rawHex, blob) {
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return Promise.all([VaultCrypto._importKey(rawHex), blob.arrayBuffer()])
      .then(function (r) {
        return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, r[0], r[1]);
      })
      .then(function (ct) {
        var out = new Uint8Array(12 + ct.byteLength);
        out.set(iv, 0);
        out.set(new Uint8Array(ct), 12);
        return out.buffer;
      });
  },

  // ArrayBuffer of IV || ciphertext + raw key hex -> ArrayBuffer (plaintext)
  decryptBuffer: function (rawHex, buffer) {
    var bytes = new Uint8Array(buffer);
    var iv = bytes.slice(0, 12);
    var ct = bytes.slice(12);
    return VaultCrypto._importKey(rawHex).then(function (key) {
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv }, key, ct);
    });
  }
};

var VaultFiles = {
  _dir: function () {
    return navigator.storage.getDirectory().then(function (root) {
      return root.getDirectoryHandle('media', { create: true });
    });
  },

  // Store a blob for an item. rawKeyHex null = store plain.
  put: function (id, blob, rawKeyHex) {
    var prepared = rawKeyHex
      ? VaultCrypto.encryptBlob(rawKeyHex, blob)
      : blob.arrayBuffer();
    return Promise.all([VaultFiles._dir(), prepared]).then(function (r) {
      return r[0].getFileHandle(id, { create: true }).then(function (fh) {
        return fh.createWritable();
      }).then(function (w) {
        return w.write(r[1]).then(function () { return w.close(); });
      }).then(function () {
        return { bytes: blob.size, enc: !!rawKeyHex, mime: blob.type || 'application/octet-stream' };
      });
    });
  },

  // Read an item's stored copy back as a Blob of its original type.
  get: function (id, offlineMeta, rawKeyHex) {
    return VaultFiles._dir().then(function (dir) {
      return dir.getFileHandle(id);
    }).then(function (fh) { return fh.getFile(); })
      .then(function (file) {
        if (!offlineMeta || !offlineMeta.enc) {
          return file.slice(0, file.size, offlineMeta ? offlineMeta.mime : file.type);
        }
        if (!rawKeyHex) throw new Error('locked');
        return file.arrayBuffer().then(function (buf) {
          return VaultCrypto.decryptBuffer(rawKeyHex, buf);
        }).then(function (plain) {
          return new Blob([plain], { type: offlineMeta.mime });
        });
      });
  },

  // Raw stored bytes (still encrypted when a PIN is set) — for backups,
  // which must round-trip the files exactly as they sit on disk.
  getRaw: function (id) {
    return VaultFiles._dir().then(function (dir) { return dir.getFileHandle(id); })
      .then(function (fh) { return fh.getFile(); })
      .then(function (f) { return f.arrayBuffer(); });
  },

  putRaw: function (id, buffer) {
    return VaultFiles._dir().then(function (dir) {
      return dir.getFileHandle(id, { create: true });
    }).then(function (fh) { return fh.createWritable(); })
      .then(function (w) {
        return w.write(buffer).then(function () { return w.close(); });
      });
  },

  remove: function (id) {
    return VaultFiles._dir().then(function (dir) {
      return dir.removeEntry(id).catch(function () { /* already gone */ });
    });
  },

  removeAll: function () {
    return navigator.storage.getDirectory().then(function (root) {
      return root.removeEntry('media', { recursive: true }).catch(function () {});
    });
  },

  // Re-encrypt (or decrypt) every stored file when the PIN changes.
  // items: records with .offline meta. oldKey/newKey: raw hex or null.
  rekeyAll: function (items, oldKey, newKey) {
    var withFiles = items.filter(function (i) { return i.offline; });
    var chain = Promise.resolve([]);
    withFiles.forEach(function (item) {
      chain = chain.then(function (done) {
        return VaultFiles.get(item.id, item.offline, oldKey).then(function (blob) {
          return VaultFiles.put(item.id, blob, newKey);
        }).then(function (meta) {
          done.push({ id: item.id, offline: meta });
          return done;
        });
      });
    });
    return chain;
  },

  usage: function (items) {
    var total = 0;
    items.forEach(function (i) { if (i.offline) total += i.offline.bytes || 0; });
    return total;
  }
};

if (typeof self !== 'undefined') {
  self.VaultFiles = VaultFiles;
  self.VaultCrypto = VaultCrypto;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { VaultFiles: VaultFiles, VaultCrypto: VaultCrypto };
}

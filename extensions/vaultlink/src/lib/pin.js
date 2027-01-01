// VaultLink — PIN protection for the library (Pro feature; unlocked in dev
// builds). v1 scope: the PIN gates the library UI and throttles guessing.
// Honest limits (shown in the UI too): it protects against someone casually
// opening the library on your machine. It is not disk encryption — that
// ships with Pro local copies (AES-GCM over stored files) in v1.1.
//
// Key derivation: PBKDF2-SHA256, 310,000 iterations, 16-byte random salt
// (WebCrypto only — no external dependencies).

var VaultPin = {
  ITERATIONS: 600000, // OWASP 2025 figure; old records carry their own count

  // chrome.storage.local has documented failure modes where a call never
  // answers (crbug 344767727 / 344654368, LevelDB corruption dropping the
  // callback). The PIN record is tiny, so extension pages keep a mirror in
  // localStorage as a fallback; service workers have no localStorage and
  // simply skip the mirror.
  _mirrorWrite: function (rec) {
    try {
      if (typeof localStorage === 'undefined') return;
      if (rec) localStorage.setItem('vlPinMirror', JSON.stringify(rec));
      else localStorage.removeItem('vlPinMirror');
    } catch (e) { /* mirror is best-effort */ }
  },

  _mirrorRead: function () {
    try {
      if (typeof localStorage === 'undefined') return null;
      var m = localStorage.getItem('vlPinMirror');
      return m ? JSON.parse(m) : null;
    } catch (e) { return null; }
  },

  _buf2hex: function (buf) {
    return Array.from(new Uint8Array(buf)).map(function (b) {
      return b.toString(16).padStart(2, '0');
    }).join('');
  },

  _hex2buf: function (hex) {
    var out = new Uint8Array(hex.length / 2);
    for (var i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
    return out;
  },

  _derive: function (pin, saltBuf, iterations) {
    var enc = new TextEncoder();
    return crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits'])
      .then(function (key) {
        return crypto.subtle.deriveBits(
          { name: 'PBKDF2', hash: 'SHA-256', salt: saltBuf, iterations: iterations },
          key, 256);
      });
  },

  // Store a new PIN (or passphrase — longer is stronger, the UI says so).
  // The mirror is written first and the storage write is best-effort, so a
  // hung storage backend cannot freeze the Settings UI.
  setPin: function (pin) {
    var salt = crypto.getRandomValues(new Uint8Array(16));
    return VaultPin._derive(pin, salt, VaultPin.ITERATIONS).then(function (bits) {
      var record = {
        salt: VaultPin._buf2hex(salt.buffer),
        hash: VaultPin._buf2hex(bits),
        iterations: VaultPin.ITERATIONS,
        failures: 0,
        lockedUntil: 0
      };
      VaultPin._mirrorWrite(record);
      try {
        chrome.storage.local.set({ vlPin: record }).catch(function () {});
      } catch (e) { /* storage API threw synchronously */ }
      return true;
    });
  },

  // Reads storage with a 3s deadline; a hang or miss falls back to the
  // localStorage mirror so the lock still works on a broken profile.
  getRecord: function () {
    var fromStorage = new Promise(function (resolve) {
      try {
        chrome.storage.local.get('vlPin', function (r) {
          resolve((r && r.vlPin) || null);
        });
      } catch (e) { resolve(null); }
    });
    var deadline = new Promise(function (resolve) {
      setTimeout(function () { resolve('TIMEOUT'); }, 3000);
    });
    return Promise.race([fromStorage, deadline]).then(function (rec) {
      if (rec && rec !== 'TIMEOUT') {
        VaultPin._mirrorWrite(rec); // keep the fallback fresh
        return rec;
      }
      return VaultPin._mirrorRead();
    });
  },

  // Exponential backoff after failures: 0,0,0,2s,4s,8s,... capped at 60s.
  delayForFailures: function (failures) {
    if (failures < 3) return 0;
    return Math.min(Math.pow(2, failures - 2), 60) * 1000;
  },

  // Resolves { ok, waitMs } — waitMs > 0 means "locked out, try later".
  // A malformed record (from an older build, or corrupted storage) resolves
  // { ok: false, corrupt: true } instead of throwing, so the UI can offer a
  // reset rather than failing silently.
  verify: function (pin) {
    return VaultPin.getRecord().then(function (rec) {
      if (!rec) return { ok: true, waitMs: 0 }; // no PIN set
      if (!rec.salt || !rec.hash) return { ok: false, waitMs: 0, corrupt: true };
      var now = Date.now();
      if (rec.lockedUntil && now < rec.lockedUntil) {
        return { ok: false, waitMs: rec.lockedUntil - now };
      }
      return VaultPin._derive(pin, VaultPin._hex2buf(rec.salt),
        rec.iterations || VaultPin.ITERATIONS)
        .then(function (bits) {
          var match = VaultPin._buf2hex(bits) === rec.hash;
          if (match) { rec.failures = 0; rec.lockedUntil = 0; }
          else {
            rec.failures = (rec.failures || 0) + 1;
            rec.lockedUntil = VaultPin.delayForFailures(rec.failures)
              ? Date.now() + VaultPin.delayForFailures(rec.failures) : 0;
          }
          // Bookkeeping write is fire-and-forget: if this profile's extension
          // storage is broken, the user still gets their answer instead of a
          // silent hang.
          try {
            chrome.storage.local.set({ vlPin: rec }).catch(function () {});
          } catch (e) { /* storage API itself threw — nothing to do */ }
          return match ? { ok: true, waitMs: 0 }
            : { ok: false, waitMs: rec.lockedUntil ? rec.lockedUntil - Date.now() : 0 };
        })
        .catch(function () {
          // WebCrypto rejected (bad salt hex, bad iteration count, ...):
          // the record is unusable, not the user's PIN.
          return { ok: false, waitMs: 0, corrupt: true };
        });
    });
  },

  // Removing the PIN requires knowing it (checked by the caller via verify).
  clearPin: function () {
    VaultPin._mirrorWrite(null);
    try {
      return chrome.storage.local.remove('vlPin')
        .catch(function () {}).then(function () { return true; });
    } catch (e) { return Promise.resolve(true); }
  }
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = VaultPin;
} else {
  self.VaultPin = VaultPin;
}

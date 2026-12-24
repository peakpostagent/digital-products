// VaultLink — PIN protection for the library (Pro feature; unlocked in dev
// builds). v1 scope: the PIN gates the library UI and throttles guessing.
// Honest limits (shown in the UI too): it protects against someone casually
// opening the library on your machine. It is not disk encryption — that
// ships with Pro local copies (AES-GCM over stored files) in v1.1.
//
// Key derivation: PBKDF2-SHA256, 310,000 iterations, 16-byte random salt
// (WebCrypto only — no external dependencies).

var VaultPin = {
  ITERATIONS: 310000,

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
      return chrome.storage.local.set({ vlPin: record }).then(function () { return true; });
    });
  },

  getRecord: function () {
    return chrome.storage.local.get('vlPin').then(function (r) { return r.vlPin || null; });
  },

  // Exponential backoff after failures: 0,0,0,2s,4s,8s,... capped at 60s.
  delayForFailures: function (failures) {
    if (failures < 3) return 0;
    return Math.min(Math.pow(2, failures - 2), 60) * 1000;
  },

  // Resolves { ok, waitMs } — waitMs > 0 means "locked out, try later".
  verify: function (pin) {
    return VaultPin.getRecord().then(function (rec) {
      if (!rec) return { ok: true, waitMs: 0 }; // no PIN set
      var now = Date.now();
      if (rec.lockedUntil && now < rec.lockedUntil) {
        return { ok: false, waitMs: rec.lockedUntil - now };
      }
      return VaultPin._derive(pin, VaultPin._hex2buf(rec.salt), rec.iterations)
        .then(function (bits) {
          var match = VaultPin._buf2hex(bits) === rec.hash;
          if (match) {
            rec.failures = 0; rec.lockedUntil = 0;
            return chrome.storage.local.set({ vlPin: rec })
              .then(function () { return { ok: true, waitMs: 0 }; });
          }
          rec.failures = (rec.failures || 0) + 1;
          var wait = VaultPin.delayForFailures(rec.failures);
          rec.lockedUntil = wait ? Date.now() + wait : 0;
          return chrome.storage.local.set({ vlPin: rec })
            .then(function () { return { ok: false, waitMs: wait }; });
        });
    });
  },

  // Removing the PIN requires knowing it (checked by the caller via verify).
  clearPin: function () {
    return chrome.storage.local.remove('vlPin').then(function () { return true; });
  }
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = VaultPin;
} else {
  self.VaultPin = VaultPin;
}

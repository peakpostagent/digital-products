# PIN/password protection in Chrome extensions — research findings (2027-01-01)

Context: VaultLink's library lock (PBKDF2-SHA256 310k verifier in `chrome.storage.local`,
unlocked flag in `chrome.storage.session`, exponential backoff) and the field bug where
`chrome.storage.local` promises hang on one profile and storage survives remove+reinstall
of the unpacked build. Sources at the end; `[n]` markers refer to that list.

---

## 1. What established extensions actually do for lock screens

**Bitwarden (open source, best-documented reference)** [1][2][3]
- The PIN is a *convenience layer over a real key*, not a standalone gate. A PIN-derived
  key (account KDF: PBKDF2-SHA256 600k default, or Argon2id 64 MiB/t=3/p=4) encrypts the
  master "user key" that actually decrypts the vault.
- Where it lives depends on a user choice [3]:
  - "require master password on restart" ON → `pinKeyEncryptedUserKeyEphemeral`,
    memory/session only; gone when the browser closes.
  - OFF ("persistent" PIN) → `pinKeyEncryptedUserKey` written to disk in the extension's
    `Local Extension Settings` LevelDB (Chrome) / IndexedDB (Firefox).
- 5 failed PIN attempts → full logout: PIN settings are wiped and the master password is
  required again [2]. Logging out also wipes PIN settings.
- MV3 state: the service worker is ephemeral, so Bitwarden keeps session state in
  `chrome.storage.session` (10 MB, synchronized between the worker and extension pages)
  and propagates lock events by messaging, never by in-worker variables [1].

**1Password / LastPass** — keys held in memory / the desktop app; the extension locks
itself when the app locks. No public write-up of storage internals [4]; Bitwarden is the
usable reference design.

**`chrome.storage.session` properties (Chrome docs)** [5]: stored in memory, "will not be
persisted to disk"; cleared when the extension is disabled, reloaded, updated, or the
browser restarts; 10 MB limit; not exposed to content scripts unless `setAccessLevel()`
widens it. One 2022 caveat: `storage.session` changes leaked to content-script
`onChanged` listeners regardless of access level [6] — don't put secrets in the value,
only a boolean.

**Verdict for VaultLink:** the current shape (verifier in `storage.local`, unlocked flag
in `storage.session`) *is* the standard MV3 pattern for a UI gate. The structural gap vs.
password managers is that they encrypt the data with the PIN-derived key; VaultLink's
verifier only gates the UI. That's acceptable for v1 **if framed honestly** (see §4) and
the planned v1.1 AES-GCM encryption is the real fix: derive the key with the same PBKDF2
call and use it to encrypt the library, so the PIN stops being theater. Keep the unlocked
flag a bare boolean, default access level (trusted contexts only).

## 2. Does storage survive remove + re-add of an unpacked extension?

Yes — and it's explainable, though under-documented.

- The docs say `storage.local` is "cleared when the extension is removed" [5]. What they
  don't say: the actual disk cleanup is **deferred**. Chromium's `ExtensionGarbageCollector`
  sets a "needs storage garbage collection" pref at uninstall and deletes extension and
  isolated storage **on the next profile start** (crbug 85127, code review 11419307) [7][8].
- An unpacked extension's ID is a **hash of its directory path** — remove and re-add from
  the same folder (on any machine) and you get the same ID [9].
- Combine the two: remove the unpacked extension, re-add it from the same path *without
  restarting Chrome*, and the new install has the old ID and finds the old, not-yet-GC'd
  LevelDB. Storage "survives reinstall." This exactly matches what we saw.

**What reliably clears it:**
1. `chrome.storage.local.clear()` from the extension itself (DevTools console on the
   service worker) — the only programmatic guarantee.
2. Remove the extension, **restart Chrome**, then re-add (lets the GC run).
3. Chrome fully closed: delete `<profile>/Local Extension Settings/<id>/` and
   `<profile>/IndexedDB/chrome-extension_<id>_0.indexeddb.leveldb/`.
4. Load from a different folder path → different ID → fresh storage. (Or pin a stable ID
   on purpose with the manifest `key` property [9].)

**Verdict for VaultLink:** treat "user reinstalled" as *not* a storage reset. Two actions:
(a) add a dev note + smoke-test step that resets state via `storage.local.clear()`, never
via reinstall; (b) store a `schemaVersion` in storage and validate the `vlPin` record's
shape on read (pin.js already returns `corrupt: true` for malformed records — good),
since stale records from older builds will legitimately appear after "reinstalls."
Also relevant to the retirement playbook: uninstalling does not instantly purge user data.

## 3. Hanging `chrome.storage.local` promises — known conditions and defenses

No single canonical "promise never settles" crbug surfaced, but the failure class is real
and documented in pieces:

- A Chromium-extensions thread reports `chrome.storage.local` **undefined at service-worker
  start** (appears only after a few hundred ms) plus intermittent read/write errors and
  vanishing stored state, in ~0.1% of starts, some users hit far more often; crbugs
  344767727 / 344654368 are linked; a delay-and-retry fixed the reporter's crashes [10].
- LevelDB corruption handling has known-lossy paths: a 2015 Chromium review found that a
  corruption error from a `Get` was **dropped and never reached the restore path** — the
  callback never fires, i.e. a promise that never settles [11]. A "Database corrupted"
  error still exists in `lazy_leveldb.cc` [12]. Firefox has the same class of bug: one
  corrupted key makes `get`/`set`/`clear` all fail [13].
- Long-time MV3 contributors' blunt take in [10]: extension service workers are
  unreliable; treat storage as fallible.

**What robust extensions do:** never `await` extension storage bare. Pattern:
- Wrap every storage call in a `Promise.race` timeout (2–5 s). A timeout doesn't repair
  the store — it turns a silent hang into a visible error state.
- Retry once after ~200 ms (fixes the startup-race class) before declaring failure.
- On failure, show an explicit "storage unavailable" screen with guidance (restart
  Chrome; if persistent, the profile's extension storage is corrupted) instead of an
  infinite spinner — and instead of silently unlocking.
- For small critical records only, keep a read-mirror in the extension *page's*
  `localStorage` (pages still have it in MV3; only the worker doesn't). The `vlPin`
  record is tiny and changes rarely — mirror on write, fall back on read-timeout. Note
  the mirror also needs clearing in `clearPin()`.

**Verdict for VaultLink:** add a `storageGet(key, timeoutMs)` helper used by
`getRecord()`; fail *closed* with the explanatory error screen (a privacy product must
not fail open); mirror `vlPin` to page `localStorage` as the read fallback; keep the
existing fire-and-forget bookkeeping write (already correct).

## 4. Is PBKDF2-SHA256 @ 310k sane for a 4-digit PIN? Honest framing

- Current OWASP numbers [14]: Argon2id 19 MiB / t=2 / p=1 preferred; **PBKDF2-HMAC-SHA256
  600,000 iterations** where PBKDF2 is used. 310k is the older (2021–2023) figure.
- The brutal math: a 4-digit PIN is 10,000 candidates. The Bitwarden-PIN-bruteforce tool's
  own words: 10,000 options "can be done in a few minutes even for slow password hashes" —
  *at 600k iterations* [3]. Argon2id at OWASP params doesn't change the verdict: ~19 MiB ×
  10k guesses is still minutes on one machine. **No KDF rescues a 4-digit PIN from an
  offline attacker who has the verifier.** Iterations only matter once users pick
  passphrases.
- Therefore: bump `ITERATIONS` to **600,000** for new records (records already carry
  `iterations`, so old ones keep verifying — good), and don't bother with argon2-wasm:
  it adds a vendored wasm dependency (against the vanilla-JS convention), and buys nothing
  for the PIN case. WebCrypto PBKDF2 at 600k is ~0.3–0.5 s on typical hardware — fine for
  a lock screen.
- The defenses that actually fit the threat model: the existing exponential backoff (stops
  casual UI guessing), UI nudges toward passphrases (already present), and v1.1 encryption.
- **Store-listing framing (keep it this honest):**
  - Say: "PIN lock deters casual access to your library on a shared computer."
  - Say: "This is not encryption. Someone with access to your computer's files could
    bypass or brute-force a short PIN. Use a long passphrase for stronger protection."
  - Never say: "encrypted", "secure vault", "bank-grade", "military-grade" while data is
    stored in plaintext — that's both misleading-claims exposure under CWS policy and a
    trust grenade if anyone looks. After v1.1 ships AES-GCM, "encrypted with a key derived
    from your passphrase (PBKDF2-SHA256, 600k iterations)" becomes truthfully claimable.

## 5. Recovery UX when the user forgets the PIN

Industry pattern, in order of preference [2][15][16][17]:
1. **Stronger credential behind the PIN** (master password/account): Bitwarden wipes PIN
   settings after 5 failures or on logout and demands the master password. VaultLink has
   no account, so this rung doesn't exist.
2. **Recovery code generated at setup**: ExpressVPN Keys, Bitdefender, WatchGuard require
   a pre-generated recovery code to reset without data loss [15][16].
3. **Reset = wipe**: with no code, reset destroys the vault (NordPass deletes items,
   irreversible after 7 days [17]; Norton and Bitdefender wipe on reset). Nobody ships
   "forgot PIN → just remove the PIN, keep the data" — for a gate over readable data
   that's a one-click bypass, worse than no lock.

**Verdict for VaultLink:**
- At PIN setup, generate a **one-time recovery code** (e.g. 10 chars base32, ~50 bits),
  store it as a second PBKDF2 verifier next to `vlPin`, show it once with "save this —
  it's the only way back in without erasing your library."
- "Forgot PIN?" on the lock screen → accepts the recovery code → forces setting a new PIN.
- Final fallback: "Reset and erase library" with typed confirmation (e.g. type ERASE) —
  wipes `vlPin` *and* the library data together. Never wipe data automatically on failed
  attempts (no account behind it to restore from); keep backoff instead.
- In v1.1 (encrypted data), the recovery code should wrap the data key, Bitwarden-style,
  so it genuinely recovers the library rather than just the gate.

---

## Sources

1. Bitwarden blog — Manifest v3 architecture (ephemeral service worker, session storage, lock-state propagation): https://bitwarden.com/blog/bitwarden-manifest-v3/
2. Bitwarden Help — Unlock with PIN (5-attempt logout, PIN wiped on logout): https://bitwarden.com/help/unlock-with-pin/
3. bitwarden-pin-bruteforce (storage keys `pinKeyEncryptedUserKey` / `...Ephemeral`, KDF params, minutes-to-crack figures): https://github.com/jorianwoltjer/bitwarden-pin-bruteforce
4. 1Password community — extension locks with the desktop app: https://www.1password.community/1password-at-home-31/sending-numlockstate-messages-21935
5. Chrome extension storage API reference (local cleared on removal; session in-memory, 10 MB, clearing events, setAccessLevel, quota errors → `runtime.lastError`): https://developer.chrome.com/docs/extensions/reference/api/storage
6. Chromium-extensions thread — setAccessLevel scope + session `onChanged` leak to content scripts (2022): https://groups.google.com/a/chromium.org/g/chromium-extensions/c/il2DYn49HAw
7. Chromium `extension_garbage_collector.h` (extension + isolated storage GC'd when ExtensionSystem ready, i.e. at profile start): https://chromium.googlesource.com/chromium/src/+/main/chrome/browser/extensions/extension_garbage_collector.h
8. Chromium code review 11419307 / crbug 85127 — "Garbage Collect the Storage directory on next profile start after an extension uninstall": https://codereview.chromium.org/11419307/
9. Chrome docs — manifest `key` property; chromium-extensions threads on path-hash-derived unpacked IDs: https://developer.chrome.com/docs/extensions/reference/manifest/key and https://groups.google.com/a/chromium.org/g/chromium-extensions/c/MmPE0Zl1KoQ
10. Chromium-extensions thread — `chrome.storage.local` unavailable/erroring at service-worker start, ~0.1% of starts, retry workaround, crbugs 344767727/344654368: https://groups.google.com/a/chromium.org/g/chromium-extensions/c/cbERJLSL11A
11. Chromium code review 1428843002 — LevelDB corruption error from Get dropped, restore never called: https://codereview.chromium.org/1428843002/
12. Chromium-extensions thread — "Database corrupted" in `lazy_leveldb.cc`: https://groups.google.com/a/chromium.org/g/chromium-extensions/c/ya3vSeR55OU
13. Mozilla bug 1522188 — extension storage IndexedDB corrupted for some users; one bad key fails get/set/clear: https://bugzilla.mozilla.org/show_bug.cgi?id=1522188
14. OWASP Password Storage Cheat Sheet (Argon2id 19 MiB/t=2/p=1; PBKDF2-HMAC-SHA256 600k): https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
15. ExpressVPN Keys — recovery code required to reset vault password: https://www.expressvpn.com/support/knowledge-hub/unable-to-unlock-expresskeys/
16. Bitdefender SecurePass — reset only with recovery key, otherwise data deleted: https://www.bitdefender.com/consumer/support/answer/1520/
17. NordPass — reset deletes vault items, irreversible after 7 days: https://support.nordpass.com/hc/en-us/articles/5388857973905-How-to-reset-NordPass-account

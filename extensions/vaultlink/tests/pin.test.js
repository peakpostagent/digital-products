import { describe, it, expect, beforeEach, vi } from 'vitest';

// Minimal chrome.storage.local mock backed by an object.
const store = {};
globalThis.chrome = {
  storage: {
    local: {
      // getRecord uses the callback form (with a timeout race); keep the
      // promise form working too for any other caller.
      get: vi.fn((key, cb) => {
        const res = key in store ? { [key]: store[key] } : {};
        if (typeof cb === 'function') { cb(res); return; }
        return Promise.resolve(res);
      }),
      set: vi.fn((obj) => { Object.assign(store, obj); return Promise.resolve(); }),
      remove: vi.fn((key) => { delete store[key]; return Promise.resolve(); })
    }
  }
};

const VaultPin = (await import('../src/lib/pin.js')).default;
// Speed the KDF way up for tests only.
VaultPin.ITERATIONS = 1000;

beforeEach(() => {
  for (const k of Object.keys(store)) delete store[k];
  // Clear the localStorage mirror too when the test env provides one.
  try { globalThis.localStorage && localStorage.removeItem('vlPinMirror'); } catch (e) { /* node env */ }
});

describe('VaultPin', () => {
  it('accepts anything when no PIN is set', async () => {
    const res = await VaultPin.verify('whatever');
    expect(res.ok).toBe(true);
  });

  it('verifies the right PIN and rejects the wrong one', async () => {
    await VaultPin.setPin('4321');
    expect((await VaultPin.verify('4321')).ok).toBe(true);
    expect((await VaultPin.verify('0000')).ok).toBe(false);
  });

  it('stores a salted hash, never the PIN', async () => {
    await VaultPin.setPin('secret-pin');
    const rec = store.vlPin;
    expect(JSON.stringify(rec)).not.toContain('secret-pin');
    expect(rec.salt).toMatch(/^[0-9a-f]{32}$/);
    expect(rec.hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('different salts give different hashes for the same PIN', async () => {
    await VaultPin.setPin('1111');
    const first = store.vlPin.hash;
    await VaultPin.setPin('1111');
    expect(store.vlPin.hash).not.toBe(first);
  });

  it('throttles after repeated failures', async () => {
    await VaultPin.setPin('9999');
    await VaultPin.verify('0001');
    await VaultPin.verify('0002');
    const third = await VaultPin.verify('0003');
    expect(third.waitMs).toBeGreaterThan(0);
    // While locked out, even the RIGHT pin must wait.
    const during = await VaultPin.verify('9999');
    expect(during.ok).toBe(false);
    expect(during.waitMs).toBeGreaterThan(0);
  });

  it('backoff grows and caps at 60s', () => {
    expect(VaultPin.delayForFailures(0)).toBe(0);
    expect(VaultPin.delayForFailures(2)).toBe(0);
    expect(VaultPin.delayForFailures(3)).toBe(2000);
    expect(VaultPin.delayForFailures(4)).toBe(4000);
    expect(VaultPin.delayForFailures(10)).toBe(60000);
    expect(VaultPin.delayForFailures(50)).toBe(60000);
  });

  it('success resets the failure count', async () => {
    await VaultPin.setPin('7777');
    await VaultPin.verify('0001');
    await VaultPin.verify('0002');
    expect(store.vlPin.failures).toBe(2);
    await VaultPin.verify('7777');
    expect(store.vlPin.failures).toBe(0);
  });
});

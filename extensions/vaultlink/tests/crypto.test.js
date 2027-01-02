import { describe, it, expect } from 'vitest';

const { VaultCrypto } = await import('../src/lib/vault-files.js');
// Speed the KDF way up for tests only.
VaultCrypto.ITERATIONS = 1000;

describe('VaultCrypto', () => {
  it('derives the same key from the same PIN and salt', async () => {
    const salt = VaultCrypto.newSaltHex();
    const a = await VaultCrypto.deriveRawKey('1234', salt);
    const b = await VaultCrypto.deriveRawKey('1234', salt);
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
  });

  it('different salts give different keys', async () => {
    const a = await VaultCrypto.deriveRawKey('1234', VaultCrypto.newSaltHex());
    const b = await VaultCrypto.deriveRawKey('1234', VaultCrypto.newSaltHex());
    expect(a).not.toBe(b);
  });

  it('encrypts and decrypts a blob back to the same bytes', async () => {
    const key = await VaultCrypto.deriveRawKey('9999', VaultCrypto.newSaltHex());
    const original = new Uint8Array([1, 2, 3, 250, 251, 252, 0, 77]);
    const blob = new Blob([original], { type: 'video/mp4' });
    const stored = await VaultCrypto.encryptBlob(key, blob);
    // ciphertext must not contain the plaintext run
    expect(new Uint8Array(stored).join(',')).not.toContain('1,2,3,250,251,252');
    const plain = await VaultCrypto.decryptBuffer(key, stored);
    expect([...new Uint8Array(plain)]).toEqual([...original]);
  });

  it('the wrong key fails to decrypt', async () => {
    const salt = VaultCrypto.newSaltHex();
    const right = await VaultCrypto.deriveRawKey('1234', salt);
    const wrong = await VaultCrypto.deriveRawKey('4321', salt);
    const stored = await VaultCrypto.encryptBlob(right, new Blob([new Uint8Array([9, 9, 9])]));
    await expect(VaultCrypto.decryptBuffer(wrong, stored)).rejects.toThrow();
  });
});

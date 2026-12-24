import { describe, it, expect } from 'vitest';
import VaultCanon from '../src/lib/canon.js';

describe('canonicalize', () => {
  it('collapses X status URLs from every host to x.com/i/status', () => {
    const want = 'https://x.com/i/status/1234567890';
    expect(VaultCanon.canonicalize('https://x.com/someuser/status/1234567890')).toBe(want);
    expect(VaultCanon.canonicalize('https://twitter.com/other/status/1234567890?s=20&t=abc')).toBe(want);
    expect(VaultCanon.canonicalize('https://mobile.twitter.com/a/statuses/1234567890')).toBe(want);
    expect(VaultCanon.canonicalize('https://www.x.com/a/status/1234567890#m')).toBe(want);
  });

  it('keeps distinct statuses distinct', () => {
    expect(VaultCanon.canonicalize('https://x.com/u/status/111'))
      .not.toBe(VaultCanon.canonicalize('https://x.com/u/status/222'));
  });

  it('strips tracking params and fragments elsewhere', () => {
    expect(VaultCanon.canonicalize('https://vimeo.com/12345?utm_source=mail&ref=home#t=10'))
      .toBe('https://vimeo.com/12345');
  });

  it('keeps meaningful params', () => {
    expect(VaultCanon.canonicalize('https://example.com/watch?v=abc&utm_medium=x'))
      .toBe('https://example.com/watch?v=abc');
  });

  it('normalizes www and trailing slashes', () => {
    expect(VaultCanon.canonicalize('https://www.example.com/a/'))
      .toBe(VaultCanon.canonicalize('https://example.com/a'));
  });

  it('survives garbage input', () => {
    expect(VaultCanon.canonicalize('not a url')).toBe('not a url');
    expect(VaultCanon.canonicalize('')).toBe('');
    expect(VaultCanon.canonicalize(null)).toBe('');
  });
});

describe('site', () => {
  it('labels twitter.com as x.com', () => {
    expect(VaultCanon.site('https://twitter.com/a/status/1')).toBe('x.com');
  });
  it('strips www', () => {
    expect(VaultCanon.site('https://www.vimeo.com/1')).toBe('vimeo.com');
  });
  it('returns empty for garbage', () => {
    expect(VaultCanon.site('nope')).toBe('');
  });
});

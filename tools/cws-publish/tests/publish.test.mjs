import { afterEach, describe, expect, it, vi } from 'vitest';
import { createVerify, generateKeyPairSync } from 'node:crypto';
import { buildJwt, createClient, resolveItem } from '../publish.mjs';

const ID = 'oahaipcejmlamohcchffgpcnfbidaklj';
const BASE = `publishers/pub/items/${ID}`;
const client = () => createClient({ token: 't', publisherId: 'pub', pollMs: 1, maxPolls: 3 });

// Replace fetch with canned replies, given in order.
function mockFetch(...replies) {
  const fn = vi.fn();
  for (const [status, body] of replies) fn.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));
  vi.stubGlobal('fetch', fn);
  return fn;
}
afterEach(() => vi.unstubAllGlobals());

describe('resolveItem', () => {
  it('accepts names and IDs, rejects anything else', () => {
    expect(resolveItem('security-headers')).toBe(ID);
    expect(resolveItem(ID)).toBe(ID);
    expect(() => resolveItem('nope')).toThrow(/Unknown item/);
    expect(() => resolveItem('constructor')).toThrow(/Unknown item/);
  });
});

describe('buildJwt', () => {
  it('signs the claims Google expects', () => {
    const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const key = { client_email: 'a@b.test', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) };
    const [head, claims, sig] = buildJwt(key, 1000).split('.');
    expect(JSON.parse(Buffer.from(claims, 'base64url'))).toEqual({
      iss: 'a@b.test', scope: 'https://www.googleapis.com/auth/chromewebstore',
      aud: 'https://oauth2.googleapis.com/token', iat: 1000, exp: 4600
    });
    expect(createVerify('RSA-SHA256').update(`${head}.${claims}`).verify(publicKey, sig, 'base64url')).toBe(true);
  });
});

describe('client', () => {
  it('uploads and waits for background processing', async () => {
    const f = mockFetch([200, { uploadState: 'IN_PROGRESS' }], [200, { lastAsyncUploadState: 'IN_PROGRESS' }], [200, { lastAsyncUploadState: 'SUCCEEDED' }]);
    expect((await client().upload(ID, Buffer.from('zip'))).uploadState).toBe('SUCCEEDED');
    expect(f.mock.calls[0][0]).toBe(`https://chromewebstore.googleapis.com/upload/v2/${BASE}:upload`);
    expect(f.mock.calls[0][1].method).toBe('POST');
  });
  it('reports failed and never-finishing uploads', async () => {
    mockFetch([200, { uploadState: 'FAILED' }]);
    await expect(client().upload(ID, Buffer.from('z'))).rejects.toThrow(/FAILED/);
    mockFetch([200, { uploadState: 'IN_PROGRESS' }], ...Array(3).fill([200, { lastAsyncUploadState: 'IN_PROGRESS' }]));
    await expect(client().upload(ID, Buffer.from('z'))).rejects.toThrow(/IN_PROGRESS/);
  });
  it('submits for review without skipping it', async () => {
    const f = mockFetch([200, { state: 'PENDING_REVIEW' }]);
    await client().submit(ID);
    expect(f.mock.calls[0][0]).toBe(`https://chromewebstore.googleapis.com/v2/${BASE}:publish`);
    expect(f.mock.calls[0][1].body).toBe('{}');
  });
  it('builds the stats query', async () => {
    const f = mockFetch([200, {}], [200, { rating: 5, ratingCount: '2' }]);
    expect(await client().stats(ID, new Date('2027-01-03T00:00:00Z'))).toEqual({ metricRows: [], rating: 5, ratingCount: '2' });
    const q = new URL(f.mock.calls[0][0]).searchParams;
    expect([q.get('timeSpec.firstDate.year'), q.get('timeSpec.firstDate.month'), q.get('timeSpec.firstDate.day')]).toEqual(['2026', '12', '27']);
    expect(q.getAll('metrics')).toContain('users-7d');
  });
  it('turns HTTP errors into readable errors', async () => {
    mockFetch([403, { error: { message: 'no access' } }]);
    await expect(client().status(ID)).rejects.toThrow(/HTTP 403.*no access/);
  });
});

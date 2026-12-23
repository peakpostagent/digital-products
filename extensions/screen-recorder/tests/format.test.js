import { describe, it, expect } from 'vitest';
import PeakRecFormat from '../src/lib/format.js';

describe('pickMimeType', () => {
  it('returns the first supported candidate', () => {
    const supported = (t) => t === 'video/webm;codecs=vp8,opus';
    expect(PeakRecFormat.pickMimeType(supported)).toBe('video/webm;codecs=vp8,opus');
  });

  it('prefers vp9 when everything is supported', () => {
    expect(PeakRecFormat.pickMimeType(() => true)).toBe('video/webm;codecs=vp9,opus');
  });

  it('falls back to plain webm when nothing matches', () => {
    expect(PeakRecFormat.pickMimeType(() => false)).toBe('video/webm');
  });

  it('treats a throwing checker as unsupported', () => {
    expect(PeakRecFormat.pickMimeType(() => { throw new Error('boom'); })).toBe('video/webm');
  });
});

describe('buildFilename', () => {
  it('formats the timestamp with zero padding', () => {
    const d = new Date(2026, 0, 5, 9, 7, 3); // Jan 5 2026, 09:07:03
    expect(PeakRecFormat.buildFilename(d, 'webm'))
      .toBe('screen-recording-2026-01-05_09-07-03.webm');
  });

  it('defaults the extension to webm', () => {
    const d = new Date(2026, 11, 23, 14, 30, 0);
    expect(PeakRecFormat.buildFilename(d)).toMatch(/\.webm$/);
  });
});

describe('formatDuration', () => {
  it('formats sub-hour durations as m:ss', () => {
    expect(PeakRecFormat.formatDuration(65000)).toBe('1:05');
  });

  it('formats hour-plus durations as h:mm:ss', () => {
    expect(PeakRecFormat.formatDuration(3723000)).toBe('1:02:03');
  });

  it('clamps negatives and empty values to 0:00', () => {
    expect(PeakRecFormat.formatDuration(-5)).toBe('0:00');
    expect(PeakRecFormat.formatDuration(undefined)).toBe('0:00');
  });
});

describe('formatBytes', () => {
  it('scales through the units', () => {
    expect(PeakRecFormat.formatBytes(512)).toBe('512 B');
    expect(PeakRecFormat.formatBytes(2048)).toBe('2.0 KB');
    expect(PeakRecFormat.formatBytes(12900000)).toBe('12.3 MB');
    expect(PeakRecFormat.formatBytes(2147483648)).toBe('2.00 GB');
  });
});

describe('extForMime', () => {
  it('maps webm and mp4 mime types to their extensions', () => {
    expect(PeakRecFormat.extForMime('video/webm;codecs=vp9,opus')).toBe('webm');
    expect(PeakRecFormat.extForMime('video/mp4')).toBe('mp4');
    expect(PeakRecFormat.extForMime(undefined)).toBe('webm');
  });
});

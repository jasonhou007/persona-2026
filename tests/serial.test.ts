import { describe, expect, it } from 'vitest';
import { SERIAL_PATTERN, fnv1a, parseSerial, serialFor } from '../src/core/serial';

describe('fnv1a', () => {
  it('is a stable 32-bit hash', () => {
    expect(fnv1a('')).toBe(0x811c9dc5);
    expect(fnv1a('a')).toBe(0xe40c292c);
    expect(fnv1a('0123')).toBe(fnv1a('0123'));
  });
});

describe('serialFor', () => {
  it('formats as RS-2026-XXXX with 4 uppercase hex chars', () => {
    const s = serialFor([0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2], 11);
    expect(s).toMatch(SERIAL_PATTERN);
    expect(s.startsWith('RS-2026-')).toBe(true);
    expect(s.slice(-4)).toMatch(/^[0-9A-F]{4}$/);
  });
  it('is deterministic for the same answers', () => {
    const a = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1];
    expect(serialFor(a, 3)).toBe(serialFor(a, 3));
  });
  it('encodes the persona index in the first hex char', () => {
    for (let i = 0; i < 16; i++) {
      const s = serialFor([2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2], i);
      expect(parseInt(s.slice(-4, -3), 16)).toBe(i);
      expect(parseSerial(s)?.personaIndex).toBe(i);
    }
  });
  it('varies with answers', () => {
    const set = new Set<string>();
    for (let i = 0; i < 16; i++) set.add(serialFor([i % 4, Math.floor(i / 4) % 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 0));
    expect(set.size).toBeGreaterThanOrEqual(12);
  });
  it('parseSerial rejects malformed input', () => {
    expect(parseSerial('RS-2026-XXXX')).toBeNull();
    expect(parseSerial('')).toBeNull();
    expect(parseSerial('RS-2026-8a3f')).toBeNull();
  });
});

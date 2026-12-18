import { describe, expect, it } from 'vitest';
import { assess } from '../src/core/assessment';
import { PERSONAS } from '../src/content/personas';
import { bitsFromIndex, strategyAnswers } from '../test-utils/persona-strategies';
import { TAGLINE, bestMatchFor, buildShareText, resolveShareUrl } from '../src/share/text';

const a = assess(strategyAnswers(bitsFromIndex(11)));

describe('buildShareText', () => {
  it('includes brand, title, verdict, serial, best match and the tagline', () => {
    const t = buildShareText(a, { url: null });
    expect(t).toContain('2026 人设鉴定所');
    expect(t).toContain(a.persona.title);
    expect(t).toContain(a.persona.verdict);
    expect(t).toContain(a.serial);
    expect(t).toContain(PERSONAS[15 - 11].title);
    expect(t).toContain(TAGLINE);
    expect(t).not.toContain('http');
  });
  it('appends the url as the last line when provided', () => {
    const t = buildShareText(a, { url: 'https://example.com/' });
    expect(t.endsWith('https://example.com/')).toBe(true);
  });
  it('has four lines without a url and five with one', () => {
    expect(buildShareText(a, { url: null }).split('\n')).toHaveLength(4);
    expect(buildShareText(a, { url: 'https://e.example' }).split('\n')).toHaveLength(5);
  });
});

describe('bestMatchFor', () => {
  it('returns the persona referenced by bestMatchId', () => {
    expect(bestMatchFor(a.persona).id).toBe(a.persona.bestMatchId);
  });
});

describe('resolveShareUrl', () => {
  it('prefers the configured public url and strips trailing slashes', () => {
    expect(resolveShareUrl('https://p.example/app///', { protocol: 'https:', origin: 'https://x', pathname: '/y' })).toBe('https://p.example/app');
  });
  it('falls back to the current http(s) location', () => {
    expect(resolveShareUrl(undefined, { protocol: 'https:', origin: 'https://x.io', pathname: '/persona/' })).toBe('https://x.io/persona/');
    expect(resolveShareUrl(null, { protocol: 'http:', origin: 'http://localhost:4173', pathname: '/' })).toBe('http://localhost:4173/');
  });
  it('omits the url on file:// or without location', () => {
    expect(resolveShareUrl(undefined, { protocol: 'file:', origin: 'null', pathname: '/x/index.html' })).toBeNull();
    expect(resolveShareUrl(undefined, undefined)).toBeNull();
  });
});

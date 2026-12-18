import { describe, expect, it } from 'vitest';
import { fitFontSize, wrapText } from '../src/share/card-layout';

const cjk = (s: string) => [...s].length * 30; // 每个字 30px

describe('wrapText', () => {
  it('breaks by measured width and keeps every line under maxWidth', () => {
    expect(wrapText('一二三四五六七', 90, cjk)).toEqual(['一二三', '四五六', '七']);
  });
  it('returns an empty array for empty text', () => {
    expect(wrapText('', 100, cjk)).toEqual([]);
  });
  it('keeps explicit newlines', () => {
    expect(wrapText('ab\ncd', 1000, (s) => s.length * 10)).toEqual(['ab', 'cd']);
  });
  it('handles mixed widths like latin digits inside Chinese', () => {
    const measure = (s: string) => [...s].reduce((n, ch) => n + (/\d/.test(ch) ? 16 : 30), 0);
    expect(wrapText('2026年人设', 96, measure)).toEqual(['2026年', '人设']);
  });
});

describe('fitFontSize', () => {
  it('shrinks in steps of 2 until the text fits maxWidth, with a floor', () => {
    const measure = (s: string, size: number) => [...s].length * size;
    expect(fitFontSize('一二三四五六七', 600, 96, 56, measure)).toBe(84); // 7 字：7×84=588 ≤ 600
    expect(fitFontSize('短', 600, 96, 56, measure)).toBe(96);
    expect(fitFontSize('一二三四五六七八九十十一十二十三', 300, 96, 56, measure)).toBe(56);
  });
});

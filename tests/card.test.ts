import { describe, expect, it } from 'vitest';
import { assess } from '../src/core/assessment';
import { PERSONAS } from '../src/content/personas';
import { bitsFromIndex, strategyAnswers } from '../test-utils/persona-strategies';
import { CARD_HEIGHT, CARD_TITLE_MAX_WIDTH, CARD_WIDTH, drawCard } from '../src/share/card';
import { fitFontSize } from '../src/share/card-layout';

interface Call {
  m: string;
  a: unknown[];
  style: string;
}

/** 用 Proxy 记录所有绘制调用；measureText 按当前 font 的字号 × 字数估算宽度。 */
function mockCtx() {
  const calls: Call[] = [];
  const props: Record<string, unknown> = {};
  let style = '';
  let fontPx = 30;
  const ctx = new Proxy(props, {
    get(target, key: string) {
      if (key === '__calls') return calls;
      if (key === 'measureText') {
        return (s: string) => ({ width: [...String(s)].length * fontPx });
      }
      if (key in target) return target[key];
      return (...a: unknown[]) => {
        calls.push({ m: key, a, style });
      };
    },
    set(_target, key: string, value: unknown) {
      if (key === 'fillStyle' || key === 'strokeStyle') style = String(value);
      if (key === 'font') {
        const m = /(\d+(?:\.\d+)?)px/.exec(String(value));
        if (m) fontPx = Number(m[1]);
      }
      props[key] = value;
      calls.push({ m: `set:${key}`, a: [value], style });
      return true;
    },
  });
  return ctx as unknown as CanvasRenderingContext2D & { __calls: Call[] };
}

const sample = () => assess(strategyAnswers(bitsFromIndex(13)));
const fillTexts = (ctx: { __calls: Call[] }) => ctx.__calls.filter((c) => c.m === 'fillText').map((c) => String(c.a[0]));

describe('drawCard', () => {
  it('fills a 1080x1440 card and writes title, verdict, serial, dimension names and prophecy', () => {
    const ctx = mockCtx();
    const a = sample();
    drawCard(ctx, a, PERSONAS[2], { qr: null, publicUrl: null });
    expect(CARD_WIDTH).toBe(1080);
    expect(CARD_HEIGHT).toBe(1440);
    expect(ctx.__calls.some((c) => c.m === 'fillRect' && c.a[0] === 0 && c.a[1] === 0 && c.a[2] === CARD_WIDTH && c.a[3] === CARD_HEIGHT && c.style === '#f4eee3')).toBe(true);
    const texts = fillTexts(ctx);
    expect(texts).toContain(a.persona.title);
    expect(texts.join('')).toContain(a.persona.verdict);
    expect(texts.join('')).toContain(a.serial); // 编号逐字绘制以实现字距
    expect(texts.join('')).toContain(a.persona.prophecy);
    expect(texts.join('')).toContain(PERSONAS[2].title);
    for (const n of ['卷力', '人机含量', '社交电量', '玄学指数']) expect(texts).toContain(n);
    for (const v of Object.values(a.scores)) expect(texts).toContain(String(v));
    expect(texts.join('')).toContain('年度人设鉴定书');
    expect(texts.join('')).toContain('2027');
  });
  it('draws the QR modules only when a matrix is provided', () => {
    const withQr = mockCtx();
    drawCard(withQr, sample(), PERSONAS[2], { qr: [[true, false], [false, true]], publicUrl: 'https://x.example' });
    const noQr = mockCtx();
    drawCard(noQr, sample(), PERSONAS[2], { qr: null, publicUrl: null });
    const darkRects = (ctx: { __calls: Call[] }) => ctx.__calls.filter((c) => c.m === 'fillRect' && c.style === '#1f1b17').length;
    expect(darkRects(withQr) - darkRects(noQr)).toBe(2);
    expect(fillTexts(withQr)).toContain('扫码测你的');
    expect(fillTexts(noQr)).not.toContain('扫码测你的');
  });
  it('uses only system font stacks', () => {
    const ctx = mockCtx();
    drawCard(ctx, sample(), PERSONAS[2], { qr: null, publicUrl: null });
    const fonts = ctx.__calls.filter((c) => c.m === 'set:font').map((c) => String(c.a[0]));
    expect(fonts.length).toBeGreaterThan(5);
    for (const f of fonts) {
      expect(f).toMatch(/px/);
      expect(f).not.toMatch(/https?:|@font-face|url\(/);
      expect(f).toMatch(/serif|sans-serif/);
    }
  });
  it('keeps every persona title on a single line on the card, well above the minimum size', () => {
    // 全角按 1em、ASCII 按 0.6em 估算，比真实字形略宽，留出余量
    const measure = (s: string, size: number) => [...s].reduce((n, ch) => n + (/[ -~]/.test(ch) ? 0.6 : 1) * size, 0);
    for (const p of PERSONAS) {
      const size = fitFontSize(p.title, CARD_TITLE_MAX_WIDTH, 96, 56, measure);
      expect(size, p.title).toBeGreaterThanOrEqual(64);
    }
  });
});

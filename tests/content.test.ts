import { describe, expect, it } from 'vitest';
import { INTERLUDES, QUESTIONS } from '../src/content/questions';
import { PERSONAS } from '../src/content/personas';
import { DIMENSION_META, DIMENSION_ORDER } from '../src/content/dimensions';
import { DIMENSIONS, type Dimension } from '../src/core/types';

// 内容红线：政治、色情、地域/性别/年龄歧视、外貌羞辱、疾病、真实品牌与产品、真实人物。
const BANNED = [
  /习近平|共产党|政府|国家领导|台湾|政治|领导人/,
  /色情|裸|性爱|约炮|做爱/,
  /河南人|东北人|地域黑|外地人|乡下人/,
  /女司机|剩女|处女|直男癌|大妈|老头|老太太/,
  /胖子|丑八怪|矮子|秃头|身材差|长得丑|减肥/,
  /抑郁|癌症|精神病|残疾|自闭症|猝死|绝症/,
  /苹果|华为|小米|腾讯|阿里|字节|百度|ChatGPT|GPT|DeepSeek|豆包|Kimi|元宝|微信|淘宝|京东|拼多多|抖音|小红书|微博|美团|饿了么|星巴克|瑞幸|茅台|iPhone|支付宝|B站|知乎/,
];
const ABSOLUTE_PROPHECY = /一定|必定|肯定|注定|百分之百/;

describe('questions', () => {
  it('has exactly 15 questions, each with 4 non-empty options and at least one effect', () => {
    expect(QUESTIONS).toHaveLength(15);
    for (const q of QUESTIONS) {
      expect(q.options).toHaveLength(4);
      expect(q.text.length).toBeGreaterThan(0);
      expect(q.topic.length).toBeGreaterThan(0);
      for (const o of q.options) {
        expect(o.text.length).toBeGreaterThan(0);
        const keys = Object.keys(o.effects) as Dimension[];
        expect(keys.length).toBeGreaterThan(0);
        for (const k of keys) expect(DIMENSIONS).toContain(k);
        for (const v of Object.values(o.effects)) expect([-2, -1, 1, 2]).toContain(v);
      }
    }
  });
  it('has unique ids q01..q15 and unique option texts within a question', () => {
    expect(QUESTIONS.map((q) => q.id)).toEqual(Array.from({ length: 15 }, (_, i) => `q${String(i + 1).padStart(2, '0')}`));
    for (const q of QUESTIONS) expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
  });
  it('touches every dimension in at least 6 questions', () => {
    for (const d of DIMENSIONS) {
      const touched = QUESTIONS.filter((q) => q.options.some((o) => d in o.effects)).length;
      expect(touched, d).toBeGreaterThanOrEqual(6);
    }
  });
  it('has interludes after question 5 and 10', () => {
    expect(INTERLUDES.map((i) => i.afterQuestion)).toEqual([5, 10]);
    for (const i of INTERLUDES) expect(i.text.length).toBeGreaterThan(4);
  });
});

describe('personas', () => {
  it('has 16 complete personas indexed 0..15 with id p00..p15', () => {
    expect(PERSONAS).toHaveLength(16);
    PERSONAS.forEach((p, i) => {
      expect(p.index).toBe(i);
      expect(p.id).toBe(`p${String(i).padStart(2, '0')}`);
      expect(p.title.length).toBeGreaterThan(2);
      expect(p.verdict.length).toBeGreaterThan(10);
      expect(p.manual).toHaveLength(3);
      for (const m of p.manual) expect(m.length).toBeGreaterThan(4);
      expect(p.prophecy.length).toBeGreaterThan(6);
    });
  });
  it('has unique titles', () => {
    expect(new Set(PERSONAS.map((p) => p.title)).size).toBe(16);
  });
  it('pairs best matches as exact opposites (15 - index), mutual and not self', () => {
    for (const p of PERSONAS) {
      const match = PERSONAS[15 - p.index];
      expect(p.bestMatchId).toBe(match.id);
      expect(match.bestMatchId).toBe(p.id);
      expect(p.bestMatchId).not.toBe(p.id);
    }
  });
  it('gives every title that would wrap on a 375px screen a semantic break with ≥ 2 characters per line', () => {
    // 375px 下称号可用宽约 225px，34px 字号加 0.04em 字距约放 6.3 个全角字；ASCII 按半宽估算
    const units = (s: string) => [...s].reduce((n, ch) => n + (/[ -~]/.test(ch) ? 0.55 : 1), 0);
    for (const p of PERSONAS) {
      if (units(p.title) <= 6.3) continue;
      const chars = [...p.title];
      expect(p.titleBreakAfter, `${p.title} needs titleBreakAfter`).toBeDefined();
      const at = p.titleBreakAfter!;
      expect(at, p.title).toBeGreaterThanOrEqual(2);
      expect(at, p.title).toBeLessThanOrEqual(chars.length - 2);
      expect(chars[at - 1], `${p.title}: line 1 must not end with an opening mark`).not.toMatch(/[「『（(]/);
      expect(chars[at], `${p.title}: line 2 must not start with closing punctuation`).not.toMatch(/[」』）)·，。！？、]/);
    }
  });
});

describe('content red lines', () => {
  const allText = [
    ...QUESTIONS.flatMap((q) => [q.text, ...q.options.map((o) => o.text)]),
    ...INTERLUDES.map((i) => i.text),
    ...PERSONAS.flatMap((p) => [p.title, p.verdict, ...p.manual, p.prophecy]),
    ...Object.values(DIMENSION_META).flatMap((m) => [m.name, m.lowLabel, m.highLabel, m.hint]),
  ].join('\n');
  it('contains no banned topics, brands or real people', () => {
    for (const re of BANNED) expect(allText.match(re), String(re)).toBeNull();
  });
  it('keeps prophecies non-absolute', () => {
    for (const p of PERSONAS) expect(p.prophecy.match(ABSOLUTE_PROPHECY), p.id).toBeNull();
  });
});

describe('dimensions', () => {
  it('defines meta for all four dimensions in fixed order', () => {
    expect(DIMENSION_ORDER).toEqual([...DIMENSIONS]);
    for (const d of DIMENSIONS) {
      expect(DIMENSION_META[d].id).toBe(d);
      expect(DIMENSION_META[d].name.length).toBeGreaterThan(0);
      expect(DIMENSION_META[d].lowLabel.length).toBeGreaterThan(0);
      expect(DIMENSION_META[d].highLabel.length).toBeGreaterThan(0);
    }
  });
});

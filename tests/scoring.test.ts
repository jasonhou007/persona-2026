import { describe, expect, it } from 'vitest';
import { QUESTIONS } from '../src/content/questions';
import { DIMENSIONS, type DimensionScores } from '../src/core/types';
import { THRESHOLD, normalize, rawScores, rawStats, scoreAnswers } from '../src/core/scoring';
import { bitsFromIndex, mulberry32, randomAnswers, strategyAnswers } from '../test-utils/persona-strategies';

describe('rawStats', () => {
  it('derives min / mid / max per dimension from the question bank', () => {
    const s = rawStats(QUESTIONS);
    for (const d of DIMENSIONS) {
      expect(s[d].min).toBeLessThan(s[d].mid);
      expect(s[d].mid).toBeLessThan(s[d].max);
    }
  });
  it('puts the midpoint at the expected score of a uniform random respondent', () => {
    const s = rawStats(QUESTIONS);
    const rng = mulberry32(7);
    const totals: Record<string, number> = { grind: 0, ai: 0, social: 0, mystic: 0 };
    const N = 5000;
    for (let k = 0; k < N; k++) {
      const answers = randomAnswers(rng);
      QUESTIONS.forEach((q, i) => {
        const effects = q.options[answers[i]].effects;
        for (const d of DIMENSIONS) totals[d] += effects[d] ?? 0;
      });
    }
    for (const d of DIMENSIONS) expect(totals[d] / N).toBeCloseTo(s[d].mid, 0);
  });
});

describe('normalize', () => {
  it('maps the midpoint to exactly 50 and the extremes to 0 and 100', () => {
    expect(normalize(2, -4, 2, 10)).toBe(50);
    expect(normalize(10, -4, 2, 10)).toBe(100);
    expect(normalize(-4, -4, 2, 10)).toBe(0);
    expect(normalize(6, -4, 2, 10)).toBe(75);
    expect(normalize(-1, -4, 2, 10)).toBe(25);
  });
  it('clamps out-of-range raw values', () => {
    expect(normalize(99, -4, 2, 10)).toBe(100);
    expect(normalize(-99, -4, 2, 10)).toBe(0);
  });
});

describe('scoreAnswers', () => {
  it('maps all-high strategy answers to scores ≥ 50 and all-low to < 50 on every dimension', () => {
    const high = scoreAnswers(strategyAnswers(bitsFromIndex(15)));
    const low = scoreAnswers(strategyAnswers(bitsFromIndex(0)));
    for (const d of DIMENSIONS) {
      expect(high[d]).toBeGreaterThanOrEqual(THRESHOLD);
      expect(low[d]).toBeLessThan(THRESHOLD);
    }
  });
  it('produces integers within 0..100 across many answer sets', () => {
    const seen = new Set<number>();
    const rng = mulberry32(99);
    for (let k = 0; k < 500; k++) {
      const s = scoreAnswers(randomAnswers(rng));
      for (const d of DIMENSIONS) {
        expect(Number.isInteger(s[d])).toBe(true);
        expect(s[d]).toBeGreaterThanOrEqual(0);
        expect(s[d]).toBeLessThanOrEqual(100);
        seen.add(s[d]);
      }
    }
    expect(seen.size).toBeGreaterThan(30);
  });
  it('centers uniform random respondents near 50 on average', () => {
    const rng = mulberry32(2026);
    const sums: DimensionScores = { grind: 0, ai: 0, social: 0, mystic: 0 };
    const N = 4000;
    for (let k = 0; k < N; k++) {
      const s = scoreAnswers(randomAnswers(rng));
      for (const d of DIMENSIONS) sums[d] += s[d];
    }
    for (const d of DIMENSIONS) expect(sums[d] / N, d).toBeGreaterThan(40);
    for (const d of DIMENSIONS) expect(sums[d] / N, d).toBeLessThan(60);
  });
  it('is deterministic', () => {
    const a = [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2];
    expect(scoreAnswers(a)).toEqual(scoreAnswers(a));
  });
  it('treats unanswered questions as no effect in the raw sums', () => {
    expect(rawScores([undefined, undefined])).toEqual({ grind: 0, ai: 0, social: 0, mystic: 0 });
    expect(rawScores([undefined, 0, undefined])).toEqual({ grind: 2, ai: 0, social: 0, mystic: 0 });
    expect(scoreAnswers([undefined, 0, undefined])).toEqual(scoreAnswers([undefined, 0, undefined]));
  });
});

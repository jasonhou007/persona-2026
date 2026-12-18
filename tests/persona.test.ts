import { describe, expect, it } from 'vitest';
import { PERSONAS } from '../src/content/personas';
import { personaFor, personaIndex } from '../src/core/persona';
import { scoreAnswers } from '../src/core/scoring';
import { bitsFromIndex, mulberry32, randomAnswers, strategyAnswers } from '../test-utils/persona-strategies';

describe('personaIndex', () => {
  it('encodes grind*8 + ai*4 + social*2 + mystic with ≥ 50 counting as high', () => {
    expect(personaIndex({ grind: 90, ai: 10, social: 90, mystic: 10 })).toBe(10);
    expect(personaIndex({ grind: 50, ai: 49, social: 50, mystic: 49 })).toBe(10);
    expect(personaIndex({ grind: 0, ai: 100, social: 0, mystic: 100 })).toBe(5);
    expect(personaIndex({ grind: 100, ai: 100, social: 100, mystic: 100 })).toBe(15);
  });
});

describe('personaFor', () => {
  it('reaches every one of the 16 personas with its strategy vector, with complete copy', () => {
    for (let i = 0; i < 16; i++) {
      const answers = strategyAnswers(bitsFromIndex(i));
      const p = personaFor(scoreAnswers(answers));
      expect(p.index, `persona ${i}`).toBe(i);
      expect(p.title.length).toBeGreaterThan(0);
      expect(p.verdict.length).toBeGreaterThan(0);
      expect(p.manual).toHaveLength(3);
      expect(p.manual.every((m) => m.length > 0)).toBe(true);
      expect(p.prophecy.length).toBeGreaterThan(0);
      expect(p.bestMatchId).toMatch(/^p\d\d$/);
    }
  });
  it('hits all 16 personas over 20k random answer sets, each between 2% and 12%', () => {
    const rng = mulberry32(20261219);
    const counts = new Array<number>(16).fill(0);
    const N = 20000;
    for (let k = 0; k < N; k++) counts[personaIndex(scoreAnswers(randomAnswers(rng)))]++;
    for (let i = 0; i < 16; i++) {
      const ratio = counts[i] / N;
      expect(ratio, `persona ${i} (${PERSONAS[i].title})`).toBeGreaterThan(0.02);
      expect(ratio, `persona ${i} (${PERSONAS[i].title})`).toBeLessThan(0.12);
    }
  });
  it('best match is the exact opposite persona', () => {
    for (const p of PERSONAS) expect(PERSONAS[15 - p.index].id).toBe(p.bestMatchId);
  });
  it('is deterministic for identical answers', () => {
    const answers = strategyAnswers(bitsFromIndex(9));
    expect(personaFor(scoreAnswers(answers)).id).toBe(personaFor(scoreAnswers(answers)).id);
  });
});

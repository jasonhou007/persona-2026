import { describe, expect, it } from 'vitest';
import { assess, isCompleteAnswers } from '../src/core/assessment';
import { bitsFromIndex, strategyAnswers } from '../test-utils/persona-strategies';

describe('assess', () => {
  it('combines scores, persona and serial into one object', () => {
    const answers = strategyAnswers(bitsFromIndex(15));
    const a = assess(answers);
    expect(a.answers).toEqual(answers);
    expect(Object.keys(a.scores).sort()).toEqual(['ai', 'grind', 'mystic', 'social']);
    expect(a.persona.index).toBe(15);
    expect(a.serial).toMatch(/^RS-2026-[0-9A-F]{4}$/);
  });
  it('throws on answers of the wrong length', () => {
    expect(() => assess([0, 1, 2])).toThrow();
  });
  it('isCompleteAnswers validates length and range', () => {
    expect(isCompleteAnswers(strategyAnswers(bitsFromIndex(0)))).toBe(true);
    expect(isCompleteAnswers([0, 1, 2])).toBe(false);
    expect(isCompleteAnswers(new Array(15).fill(4))).toBe(false);
    expect(isCompleteAnswers(new Array(15).fill('1'))).toBe(false);
    expect(isCompleteAnswers(null)).toBe(false);
  });
});

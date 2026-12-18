import { beforeEach, describe, expect, it } from 'vitest';
import { FakeStorage } from '../test-utils/fake-storage';
import { assess } from '../src/core/assessment';
import { bitsFromIndex, strategyAnswers } from '../test-utils/persona-strategies';
import { KEYS, clearProgress, clearResult, loadProgress, loadResult, saveProgress, saveResult } from '../src/core/storage';

const good = () => assess(strategyAnswers(bitsFromIndex(7))).answers;

describe('result storage', () => {
  let s: FakeStorage;
  beforeEach(() => {
    s = new FakeStorage();
  });
  it('round-trips a result', () => {
    expect(saveResult(s, good())).toBe(true);
    const r = loadResult(s);
    expect(r?.answers).toEqual(good());
    expect(typeof r?.completedAt).toBe('string');
    expect(Number.isNaN(Date.parse(r!.completedAt))).toBe(false);
  });
  it('returns null when nothing stored', () => {
    expect(loadResult(s)).toBeNull();
  });
  it('ignores and removes corrupt JSON', () => {
    s.setItem(KEYS.result, '{nope');
    expect(loadResult(s)).toBeNull();
    expect(s.getItem(KEYS.result)).toBeNull();
  });
  it('ignores and removes wrong version or invalid answers', () => {
    s.setItem(KEYS.result, JSON.stringify({ v: 2, answers: good(), completedAt: new Date().toISOString() }));
    expect(loadResult(s)).toBeNull();
    s.setItem(KEYS.result, JSON.stringify({ v: 1, answers: [0, 1, 2], completedAt: new Date().toISOString() }));
    expect(loadResult(s)).toBeNull();
    s.setItem(KEYS.result, JSON.stringify({ v: 1, answers: new Array(15).fill(7), completedAt: 'x' }));
    expect(loadResult(s)).toBeNull();
  });
  it('clear removes the result', () => {
    saveResult(s, good());
    clearResult(s);
    expect(loadResult(s)).toBeNull();
  });
  it('reports failure when storage throws', () => {
    s.failOnSet = true;
    expect(saveResult(s, good())).toBe(false);
  });
});

describe('progress storage', () => {
  let s: FakeStorage;
  beforeEach(() => {
    s = new FakeStorage();
  });
  it('round-trips progress', () => {
    expect(saveProgress(s, { v: 1, index: 5, answers: [0, 1, 2, 3, 0] })).toBe(true);
    expect(loadProgress(s)).toEqual({ v: 1, index: 5, answers: [0, 1, 2, 3, 0] });
  });
  it('rejects index out of range or answers longer than index', () => {
    s.setItem(KEYS.progress, JSON.stringify({ v: 1, index: 15, answers: new Array(15).fill(0) }));
    expect(loadProgress(s)).toBeNull();
    s.setItem(KEYS.progress, JSON.stringify({ v: 1, index: 2, answers: [0, 1, 2, 3] }));
    expect(loadProgress(s)).toBeNull();
    s.setItem(KEYS.progress, JSON.stringify({ v: 1, index: 1, answers: [9] }));
    expect(loadProgress(s)).toBeNull();
  });
  it('a finished quiz is not progress (index 0 with no answers is ignored)', () => {
    s.setItem(KEYS.progress, JSON.stringify({ v: 1, index: 0, answers: [] }));
    expect(loadProgress(s)).toBeNull();
  });
  it('clear removes progress', () => {
    saveProgress(s, { v: 1, index: 1, answers: [0] });
    clearProgress(s);
    expect(loadProgress(s)).toBeNull();
  });
  it('tolerates a null storage', () => {
    expect(loadResult(null)).toBeNull();
    expect(saveResult(null, good())).toBe(false);
    expect(loadProgress(null)).toBeNull();
    expect(saveProgress(null, { v: 1, index: 1, answers: [0] })).toBe(false);
    expect(() => clearResult(null)).not.toThrow();
    expect(() => clearProgress(null)).not.toThrow();
  });
});

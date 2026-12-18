import { QUESTION_COUNT } from '../content/questions';
import { isCompleteAnswers } from './assessment';
import type { Answers, Progress, StoredResult } from './types';

export const KEYS = {
  result: 'persona2026.v1.result',
  progress: 'persona2026.v1.progress',
} as const;

/** 只依赖 Storage 的最小接口，便于测试注入假实现。 */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** 探测 localStorage 是否真的可写（隐私模式、配额、被策略禁用都会抛错）。 */
export function detectStorage(): StorageLike | null {
  try {
    const s = globalThis.localStorage;
    if (!s) return null;
    const probe = '__persona_probe__';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

export function saveResult(storage: StorageLike | null, answers: Answers): boolean {
  if (!storage) return false;
  try {
    const payload: StoredResult = { v: 1, answers, completedAt: new Date().toISOString() };
    storage.setItem(KEYS.result, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

/** 读取并校验；结构非法或 JSON 损坏时删除该键并视为没有存过。 */
function loadJson<T>(storage: StorageLike | null, key: string, isValid: (v: unknown) => v is T): T | null {
  if (!storage) return null;
  let raw: string | null;
  try {
    raw = storage.getItem(key);
  } catch {
    return null;
  }
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = undefined;
  }
  if (parsed === undefined || !isValid(parsed)) {
    try {
      storage.removeItem(key);
    } catch {
      /* 删不掉也无妨，下次仍会被判为无效 */
    }
    return null;
  }
  return parsed;
}

export function loadResult(storage: StorageLike | null): StoredResult | null {
  return loadJson(storage, KEYS.result, isValidResult);
}

function isValidResult(v: unknown): v is StoredResult {
  if (!v || typeof v !== 'object') return false;
  const o = v as Record<string, unknown>;
  return o.v === 1 && isCompleteAnswers(o.answers) && typeof o.completedAt === 'string' && !Number.isNaN(Date.parse(o.completedAt));
}

export function clearResult(storage: StorageLike | null): void {
  try {
    storage?.removeItem(KEYS.result);
  } catch {
    /* 存储不可用时静默 */
  }
}

export function saveProgress(storage: StorageLike | null, progress: Progress): boolean {
  if (!storage) return false;
  try {
    storage.setItem(KEYS.progress, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

export function loadProgress(storage: StorageLike | null): Progress | null {
  return loadJson(storage, KEYS.progress, isValidProgress);
}

function isValidProgress(v: unknown): v is Progress {
  if (!v || typeof v !== 'object') return false;
  const o = v as Record<string, unknown>;
  if (o.v !== 1 || !Number.isInteger(o.index)) return false;
  const index = o.index as number;
  if (index <= 0 || index >= QUESTION_COUNT) return false;
  const answers = o.answers;
  if (!Array.isArray(answers) || answers.length !== index) return false;
  return answers.every((n) => Number.isInteger(n) && n >= 0 && n <= 3);
}

export function clearProgress(storage: StorageLike | null): void {
  try {
    storage?.removeItem(KEYS.progress);
  } catch {
    /* 存储不可用时静默 */
  }
}

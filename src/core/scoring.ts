import { QUESTIONS } from '../content/questions';
import { DIMENSIONS, type Dimension, type DimensionScores, type PartialAnswers, type Question } from './types';

/** 高/低的阈值：归一化后 ≥ 50 记为该维度「高」。 */
export const THRESHOLD = 50;

export interface RawStat {
  min: number;
  /** 全部选项随机作答时的期望原始分，归一化后恰好是 50。 */
  mid: number;
  max: number;
}
export type RawStats = Record<Dimension, RawStat>;

export function rawScores(answers: PartialAnswers, questions: Question[] = QUESTIONS): Record<Dimension, number> {
  const raw: Record<Dimension, number> = { grind: 0, ai: 0, social: 0, mystic: 0 };
  questions.forEach((q, i) => {
    const pick = answers[i];
    if (pick === undefined) return;
    const effects = q.options[pick]?.effects ?? {};
    for (const d of DIMENSIONS) raw[d] += effects[d] ?? 0;
  });
  return raw;
}

export function rawStats(questions: Question[] = QUESTIONS): RawStats {
  const stats = {} as RawStats;
  for (const d of DIMENSIONS) stats[d] = { min: 0, mid: 0, max: 0 };
  for (const q of questions) {
    for (const d of DIMENSIONS) {
      const values = q.options.map((o) => o.effects[d] ?? 0);
      stats[d].min += Math.min(...values);
      stats[d].max += Math.max(...values);
      stats[d].mid += values.reduce((a, b) => a + b, 0) / values.length;
    }
  }
  return stats;
}

/** 分段线性：mid 对应 50，max 对应 100，min 对应 0，结果取整并夹到 [0, 100]。 */
export function normalize(raw: number, min: number, mid: number, max: number): number {
  let score: number;
  if (raw >= mid) score = max === mid ? 100 : 50 + (50 * (raw - mid)) / (max - mid);
  else score = min === mid ? 0 : 50 - (50 * (mid - raw)) / (mid - min);
  return Math.min(100, Math.max(0, Math.round(score)));
}

export function scoreAnswers(answers: PartialAnswers, questions: Question[] = QUESTIONS): DimensionScores {
  const raw = rawScores(answers, questions);
  const stats = rawStats(questions);
  const out = { grind: 0, ai: 0, social: 0, mystic: 0 } as DimensionScores;
  for (const d of DIMENSIONS) out[d] = normalize(raw[d], stats[d].min, stats[d].mid, stats[d].max);
  return out;
}

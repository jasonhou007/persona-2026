import { QUESTIONS } from '../src/content/questions';
import { DIMENSIONS, type Dimension } from '../src/core/types';

export type Bit = 0 | 1;

/** 指定四个维度的高(1)/低(0)，逐题选择使「带符号加权和」最大的选项（并列取前者）。 */
export function strategyAnswers(bits: Record<Dimension, Bit>): number[] {
  return QUESTIONS.map((q) => {
    let best = 0;
    let bestScore = -Infinity;
    q.options.forEach((o, i) => {
      const s = DIMENSIONS.reduce((acc, d) => acc + (bits[d] ? 1 : -1) * (o.effects[d] ?? 0), 0);
      if (s > bestScore) {
        bestScore = s;
        best = i;
      }
    });
    return best;
  });
}

export function bitsFromIndex(index: number): Record<Dimension, Bit> {
  return {
    grind: ((index >> 3) & 1) as Bit,
    ai: ((index >> 2) & 1) as Bit,
    social: ((index >> 1) & 1) as Bit,
    mystic: (index & 1) as Bit,
  };
}

export function randomAnswers(rng: () => number): number[] {
  return QUESTIONS.map(() => Math.floor(rng() * 4));
}

/** 确定性伪随机（mulberry32），让分布测试可复现。 */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

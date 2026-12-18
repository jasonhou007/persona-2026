import { PERSONAS } from '../content/personas';
import { THRESHOLD } from './scoring';
import type { DimensionScores, Persona } from './types';

/** 四维各取高/低，组成 4 位二进制：卷力·8 + 人机·4 + 社交·2 + 玄学。 */
export function personaIndex(scores: DimensionScores): number {
  const bit = (v: number) => (v >= THRESHOLD ? 1 : 0);
  return bit(scores.grind) * 8 + bit(scores.ai) * 4 + bit(scores.social) * 2 + bit(scores.mystic);
}

export function personaFor(scores: DimensionScores, personas: Persona[] = PERSONAS): Persona {
  return personas[personaIndex(scores)];
}

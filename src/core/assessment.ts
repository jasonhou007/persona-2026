import { PERSONAS } from '../content/personas';
import { QUESTION_COUNT } from '../content/questions';
import { personaFor } from './persona';
import { scoreAnswers } from './scoring';
import { serialFor } from './serial';
import type { Answers, Assessment } from './types';

export function isCompleteAnswers(value: unknown): value is Answers {
  return (
    Array.isArray(value) &&
    value.length === QUESTION_COUNT &&
    value.every((n) => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= 3)
  );
}

/** 完整答案 → 四维分 + 人设 + 编号。纯函数，不触碰存储。 */
export function assess(answers: Answers): Assessment {
  if (!isCompleteAnswers(answers)) throw new Error(`answers must be ${QUESTION_COUNT} integers in 0..3`);
  const scores = scoreAnswers(answers);
  const persona = personaFor(scores, PERSONAS);
  return { answers: [...answers], scores, persona, serial: serialFor(answers, persona.index) };
}

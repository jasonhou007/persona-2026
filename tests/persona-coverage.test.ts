import { describe, expect, it } from 'vitest';
import { assess } from '../src/core/assessment';
import { bitsFromIndex, mulberry32, randomAnswers, strategyAnswers } from '../test-utils/persona-strategies';
import { personaIndex } from '../src/core/persona';
import { scoreAnswers } from '../src/core/scoring';

// 枚举证据：16 个人设各给出一组能到达它的答案、四维分、编号，以及随机作答下的出现频率。
describe('persona coverage report', () => {
  it('enumerates all 16 personas with concrete answers and logs the distribution', () => {
    const rng = mulberry32(20261219);
    const counts = new Array<number>(16).fill(0);
    const N = 20000;
    for (let k = 0; k < N; k++) counts[personaIndex(scoreAnswers(randomAnswers(rng)))]++;

    const rows = [];
    for (let i = 0; i < 16; i++) {
      const answers = strategyAnswers(bitsFromIndex(i));
      const a = assess(answers);
      expect(a.persona.index).toBe(i);
      expect(a.persona.title).toBeTruthy();
      expect(a.persona.verdict).toBeTruthy();
      expect(a.persona.manual.length).toBe(3);
      expect(a.persona.prophecy).toBeTruthy();
      rows.push({
        index: i,
        title: a.persona.title,
        answers: answers.join(''),
        grind: a.scores.grind,
        ai: a.scores.ai,
        social: a.scores.social,
        mystic: a.scores.mystic,
        serial: a.serial,
        randomShare: `${((counts[i] / N) * 100).toFixed(1)}%`,
      });
    }
    console.log(`\n${rows.map((r) => `${String(r.index).padStart(2)}  ${r.title.padEnd(10, '　')}  answers=${r.answers}  卷力${r.grind} 人机${r.ai} 社交${r.social} 玄学${r.mystic}  ${r.serial}  随机占比 ${r.randomShare}`).join('\n')}`);
    expect(rows.length).toBe(16);
  });
});

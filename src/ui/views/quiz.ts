import type { Question } from '../../core/types';
import { escapeHtml } from '../dom';
import { chevronLeftIcon } from '../icons';

export interface QuizProps {
  question: Question;
  index: number;
  total: number;
  selected: number | undefined;
}

const KEYS = ['甲', '乙', '丙', '丁'];

export function quizView({ question, index, total, selected }: QuizProps): string {
  const percent = Math.floor(((index + 1) / total) * 100);
  const back = index === 0
    ? `<button type="button" class="btn-back" data-action="home">${chevronLeftIcon}<span>首页</span></button>`
    : `<button type="button" class="btn-back" data-action="back">${chevronLeftIcon}<span>上一题</span></button>`;
  const options = question.options
    .map((o, i) => {
      const pressed = selected === i ? 'true' : 'false';
      return `<button type="button" class="option${selected === i ? ' is-selected' : ''}" data-action="option" data-index="${i}" aria-pressed="${pressed}">
        <span class="option-key" aria-hidden="true">${KEYS[i]}</span>
        <span class="option-text">${escapeHtml(o.text)}</span>
      </button>`;
    })
    .join('\n');
  return `<section class="screen screen-quiz" data-screen="quiz" data-question="${question.id}">
    <header class="quiz-top">
      ${back}
      <p class="progress-text" aria-live="polite">第 ${index + 1} 题 / 共 ${total} 题</p>
    </header>
    <div class="progress-track" aria-hidden="true"><span class="progress-fill" style="--progress:${percent}%"></span></div>
    <p class="question-topic">${escapeHtml(question.topic)}</p>
    <h2 class="question" id="question-text" tabindex="-1">${escapeHtml(question.text)}</h2>
    <div class="options" role="group" aria-labelledby="question-text">
      ${options}
    </div>
    <p class="quiz-hint sr-only">按 1 到 4 键也可以选择对应选项。</p>
  </section>`;
}

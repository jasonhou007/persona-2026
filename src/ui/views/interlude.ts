import { escapeHtml } from '../dom';

export interface InterludeProps {
  afterQuestion: 5 | 10;
  text: string;
}

export function interludeView({ afterQuestion, text }: InterludeProps): string {
  const step = afterQuestion === 5 ? '1/3' : '2/3';
  return `<section class="screen screen-interlude" data-screen="interlude" role="status">
    <p class="interlude-step">鉴定进度 ${step}</p>
    <p class="interlude-text">${escapeHtml(text)}</p>
    <button type="button" class="btn btn-primary" data-action="continue">继续</button>
  </section>`;
}

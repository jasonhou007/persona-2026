import { BRAND, TAGLINE } from '../../share/text';
import { stampSvg } from '../stamp';

export interface HomeProps {
  hasResult: boolean;
  /** 作答中的下一题下标（0 起），没有进行中的作答则为 null。 */
  progressIndex: number | null;
}

export function homeView({ hasResult, progressIndex }: HomeProps): string {
  const primary = hasResult
    ? `<button type="button" class="btn btn-primary" data-action="view-result">查看上次结果</button>
       <button type="button" class="btn btn-ghost" data-action="retake">重新鉴定</button>`
    : `<button type="button" class="btn btn-primary" data-action="start">开始鉴定</button>`;
  const resume = progressIndex !== null ? `<button type="button" class="btn btn-link" data-action="resume">继续答题（第 ${progressIndex + 1} 题）</button>` : '';
  return `<section class="screen screen-home" data-screen="home">
    <div class="brand-mark" aria-hidden="true">${stampSvg('stamp-rough-home')}</div>
    <h1 class="brand-title">${BRAND}</h1>
    <p class="tagline">${TAGLINE}</p>
    <div class="home-actions">
      ${primary}
      ${resume}
    </div>
    <p class="privacy">不收集任何个人信息，结果只保存在你自己的手机或电脑里。</p>
  </section>`;
}

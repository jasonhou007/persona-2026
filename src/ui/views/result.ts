import { BRAND, bestMatchFor } from '../../share/text';
import type { Assessment, Persona } from '../../core/types';
import { dimensionBars } from '../dimensions';
import { escapeHtml } from '../dom';
import { cardIcon, copyIcon, redoIcon, shareIcon } from '../icons';
import { stampSvg } from '../stamp';

export interface ResultProps {
  assessment: Assessment;
  storageOk: boolean;
  canShare: boolean;
}

/** 称号 HTML：长称号在语义断点处插入只在窄屏生效的 <br>，兜底不支持 text-wrap: balance 的 WebView。 */
export function personaTitleHtml(persona: Persona): string {
  const chars = [...persona.title];
  const at = persona.titleBreakAfter;
  if (at === undefined || at <= 0 || at >= chars.length) return escapeHtml(persona.title);
  return `${escapeHtml(chars.slice(0, at).join(''))}<br class="title-br">${escapeHtml(chars.slice(at).join(''))}`;
}

export function resultView({ assessment: a, storageOk, canShare }: ResultProps): string {
  const { persona } = a;
  const best = bestMatchFor(persona);
  const manual = persona.manual.map((m) => `<li>${escapeHtml(m)}</li>`).join('');
  const shareButton = canShare
    ? `<button type="button" class="btn btn-ghost" data-action="share">${shareIcon}<span>分享</span></button>`
    : '';
  return `<section class="screen screen-result" data-screen="result">
    <article class="certificate" aria-labelledby="persona-title">
      <header class="cert-head">
        <p class="cert-brand">${BRAND}</p>
        <p class="cert-title">年度人设鉴定书</p>
      </header>
      <div class="persona-block">
        <p class="persona-label">年度人设</p>
        <h1 class="persona-title" id="persona-title" tabindex="-1" data-test="persona-title">${personaTitleHtml(persona)}</h1>
        <div class="stamp" data-test="stamp" aria-hidden="true">${stampSvg('stamp-rough-result')}</div>
      </div>
      <p class="verdict">${escapeHtml(persona.verdict)}</p>
      <section class="cert-section" aria-labelledby="manual-title">
        <h2 class="section-title" id="manual-title">人设说明书</h2>
        <ol class="manual">${manual}</ol>
      </section>
      <section class="cert-section" aria-labelledby="dims-title">
        <h2 class="section-title" id="dims-title">四维鉴定</h2>
        ${dimensionBars(a.scores)}
      </section>
      <section class="cert-section prophecy" aria-labelledby="prophecy-title">
        <h2 class="section-title" id="prophecy-title">2027 年一句预言</h2>
        <p class="prophecy-text">${escapeHtml(persona.prophecy)}</p>
      </section>
      <p class="best-match">最搭人设：<span class="best-match-title">${escapeHtml(best.title)}</span></p>
      <footer class="cert-foot">
        <p class="serial">编号 <span class="serial-value" data-test="serial">${a.serial}</span></p>
        <p class="cert-date">鉴定日期 ${escapeHtml(new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' }))}</p>
      </footer>
    </article>
    <div class="actions">
      <button type="button" class="btn btn-primary" data-action="card">${cardIcon}<span>生成鉴定书</span></button>
      <button type="button" class="btn btn-ghost" data-action="copy">${copyIcon}<span>复制结果</span></button>
      ${shareButton}
      <button type="button" class="btn btn-ghost" data-action="retake">${redoIcon}<span>再测一次</span></button>
      <button type="button" class="btn btn-link" data-action="home">回到首页</button>
    </div>
    ${storageOk ? '' : '<p class="storage-warn" role="status">本次结果无法保存在本机（浏览器禁用了存储），建议保存鉴定书或复制文字。</p>'}
  </section>`;
}

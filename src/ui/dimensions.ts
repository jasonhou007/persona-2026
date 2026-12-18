import { DIMENSION_META, DIMENSION_ORDER } from '../content/dimensions';
import type { DimensionScores } from '../core/types';
import { safeStyleValue } from './dom';

/**
 * 四维条形图（dataviz 规则）：
 * - 单系列 → 四条同色（朱红），不配图例，标题已说明画的是什么；
 * - 细条（12px）、数据端 4px 圆角、基线端直角；
 * - 数值直接标在条尾，文字用文本色而不是系列色；
 * - 两极标签说明 0 与 100 的含义；装饰性的轨道/填充 aria-hidden，数值本身是可读文本。
 */
export function dimensionBars(scores: DimensionScores): string {
  const rows = DIMENSION_ORDER.map((d) => {
    const m = DIMENSION_META[d];
    const v = Math.max(0, Math.min(100, Math.round(scores[d])));
    return `<li class="dim-row">
      <div class="dim-head"><span class="dim-name">${m.name}</span><span class="dim-value" data-test="score-${d}">${v}</span></div>
      <div class="dim-track" aria-hidden="true"><span class="dim-fill" style="--value:${safeStyleValue(`${v}%`)}"></span></div>
      <div class="dim-poles"><span>${m.lowLabel}</span><span>${m.highLabel}</span></div>
    </li>`;
  });
  return `<ul class="dims" role="list">${rows.join('')}</ul>`;
}

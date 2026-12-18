import { describe, expect, it } from 'vitest';
import { dimensionBars } from '../src/ui/dimensions';

describe('dimensionBars', () => {
  it('renders one row per dimension with name, value, pole labels and an aria-hidden bar', () => {
    const html = dimensionBars({ grind: 72, ai: 18, social: 50, mystic: 0 });
    expect((html.match(/class="dim-row"/g) ?? []).length).toBe(4);
    expect(html).toContain('data-test="score-grind"');
    expect(html).toContain('data-test="score-ai"');
    expect(html).toContain('data-test="score-social"');
    expect(html).toContain('data-test="score-mystic"');
    expect(html).toContain('style="--value:72%"');
    expect(html).toContain('style="--value:0%"');
    expect(html).toContain('摸鱼');
    expect(html).toContain('内卷');
    expect(html).toContain('亲力亲为');
    expect(html).toContain('水逆退散');
    expect(html).toContain('aria-hidden="true"');
    // 文字用文本色，不用系列色；单系列不需要图例
    expect(html).not.toContain('legend');
  });
  it('clamps values to 0..100', () => {
    const html = dimensionBars({ grind: 120, ai: -5, social: 50, mystic: 50 });
    expect(html).toContain('style="--value:100%"');
    expect(html).toContain('style="--value:0%"');
  });
});

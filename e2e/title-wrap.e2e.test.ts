import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Browser, Page } from 'playwright';
import { PERSONAS } from '../src/content/personas';
import { KEYS } from '../src/core/storage';
import { baseUrl, launchBrowser, personaAnswers, settleAnimations, visible } from './helpers';

const DIR = 'docs/screenshots';
const WIDTHS = [375, 390];

/** 用 Range 逐字取矩形，按纵向位置聚成行：得到称号在当前宽度下真实的断行结果。 */
function titleLines(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const h1 = document.querySelector('[data-test="persona-title"]') as HTMLElement;
    const walker = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    const lines: { top: number; text: string }[] = [];
    let node = walker.nextNode();
    while (node) {
      const s = node.textContent ?? '';
      for (let i = 0; i < s.length; i++) {
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const rect = range.getClientRects()[0];
        if (!rect) continue;
        const top = Math.round(rect.top);
        let line = lines.find((l) => Math.abs(l.top - top) < 6);
        if (!line) {
          line = { top, text: '' };
          lines.push(line);
        }
        line.text += s[i];
      }
      node = walker.nextNode();
    }
    return lines.sort((a, b) => a.top - b.top).map((l) => l.text.trim());
  });
}

/** 直接把一份完成的结果写进 localStorage，省掉 16 次完整答题。 */
async function openResultFor(browser: Browser, width: number, personaIndex: number, disableBalance: boolean): Promise<{ page: Page; lines: string[] }> {
  const context = await browser.newContext({ viewport: { width, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'zh-CN' });
  const page = await context.newPage();
  await page.goto(baseUrl());
  await page.evaluate(
    ({ key, answers }) => localStorage.setItem(key, JSON.stringify({ v: 1, answers, completedAt: new Date().toISOString() })),
    { key: KEYS.result, answers: personaAnswers(personaIndex) },
  );
  await page.reload();
  if (disableBalance) {
    await page.addStyleTag({ content: '.persona-title, .question { text-wrap: auto !important; } .verdict, .prophecy-text { text-wrap: auto !important; }' });
  }
  await page.click('[data-action="view-result"]');
  await visible(page, '[data-test="persona-title"]');
  await settleAnimations(page);
  const lines = await titleLines(page);
  return { page, lines };
}

describe('title wrapping: no single-character orphan lines at 375px and 390px', () => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launchBrowser();
  });
  afterAll(async () => {
    await browser.close();
  });

  for (const width of WIDTHS) {
    for (const disableBalance of [false, true]) {
      const mode = disableBalance ? 'with text-wrap: balance disabled (WebView fallback = semantic <br> only)' : 'with text-wrap: balance';
      it(`${width}px ${mode}: all 16 titles keep ≥ 2 characters on every line`, async () => {
        const report: string[] = [];
        for (const persona of PERSONAS) {
          const { page, lines } = await openResultFor(browser, width, persona.index, disableBalance);
          expect(lines.join(''), persona.title).toBe(persona.title);
          for (const line of lines) {
            expect([...line].length, `${persona.title} @${width}px: orphan line "${line}"`).toBeGreaterThanOrEqual(2);
          }
          report.push(`${persona.title} → ${lines.join(' / ')}`);
          if (width === 375 && !disableBalance && (persona.index === 15 || persona.index === 0)) {
            await page.screenshot({ path: `${DIR}/mobile-375-result-persona-${String(persona.index).padStart(2, '0')}.png`, fullPage: true });
          }
          await page.context().close();
        }
        console.log(`[title-wrap] ${width}px ${mode}\n  ${report.join('\n  ')}`);
      }, 180_000);
    }
  }

  it('keeps the title on one line on desktop (the narrow-screen <br> is hidden)', async () => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
    const page = await context.newPage();
    await page.goto(baseUrl());
    await page.evaluate(
      ({ key, answers }) => localStorage.setItem(key, JSON.stringify({ v: 1, answers, completedAt: new Date().toISOString() })),
      { key: KEYS.result, answers: personaAnswers(15) },
    );
    await page.reload();
    await page.click('[data-action="view-result"]');
    await visible(page, '[data-test="persona-title"]');
    const lines = await titleLines(page);
    expect(lines).toEqual(['六边形玄学卷王']);
    await context.close();
  });
});

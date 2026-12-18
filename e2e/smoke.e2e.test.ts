import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Browser, Page } from 'playwright';
import { KEYS } from '../src/core/storage';
import { DIMENSION_META } from '../src/content/dimensions';
import { answerAll, expectText, launchBrowser, MOBILE, newPage, personaAnswers, text, visible } from './helpers';

const stored = (page: Page, key: string) => page.evaluate((k) => localStorage.getItem(k), key);
const option = (page: Page, index: number) => page.locator(`[data-action="option"][data-index="${index}"]`);

describe('smoke: full quiz flow on the production build', () => {
  let browser: Browser;
  let page: Page;

  beforeAll(async () => {
    browser = await launchBrowser();
    page = await newPage(browser, MOBILE);
  });
  afterAll(async () => {
    await browser.close();
  });

  it('starts empty: home shows the privacy line and no saved result', async () => {
    await visible(page, '[data-action="start"]');
    expect(await text(page, '.privacy')).toContain('不收集任何个人信息');
    expect(await stored(page, KEYS.result)).toBeNull();
    expect(await page.title()).toContain('2026 人设鉴定所');
  });

  it('runs home → 15 questions with 2 interludes → result with scores and serial', async () => {
    await page.click('[data-action="start"]');
    const answers = personaAnswers(15);
    await answerAll(page, answers);

    await visible(page, '[data-test="persona-title"]');
    expect(await text(page, '[data-test="persona-title"]')).toBe('六边形玄学卷王');
    for (const d of ['grind', 'ai', 'social', 'mystic'] as const) {
      const value = await text(page, `[data-test="score-${d}"]`);
      expect(value).toMatch(/^\d+$/);
      expect(Number(value)).toBeGreaterThanOrEqual(50);
      expect(await page.locator('.dim-row', { hasText: DIMENSION_META[d].name }).count()).toBe(1);
    }
    expect(await text(page, '[data-test="serial"]')).toMatch(/^RS-2026-F[0-9A-F]{3}$/);
    await visible(page, '[data-test="stamp"] svg');

    const saved = await stored(page, KEYS.result);
    expect(saved).not.toBeNull();
    expect(JSON.parse(saved!).answers).toEqual(answers);
    expect(await stored(page, KEYS.progress)).toBeNull();
    await page.screenshot({ path: 'docs/screenshots/smoke-result-mobile.png', fullPage: true });
  });

  it('persists the result: reloading shows 查看上次结果 and the same persona', async () => {
    await page.reload();
    await visible(page, '[data-action="view-result"]');
    await page.click('[data-action="view-result"]');
    expect(await text(page, '[data-test="persona-title"]')).toBe('六边形玄学卷王');
  });

  it('resumes in-progress answers after a reload mid-quiz', async () => {
    await page.click('[data-action="retake"]');
    const answers = personaAnswers(0);
    for (let i = 0; i < 3; i++) await option(page, answers[i]).click();
    await expectText(page, '.progress-text', '第 4 题');
    expect(JSON.parse((await stored(page, KEYS.progress))!)).toMatchObject({ v: 1, index: 3, answers: answers.slice(0, 3) });
    await page.reload();
    await visible(page, '[data-action="resume"]');
    await page.click('[data-action="resume"]');
    await expectText(page, '.progress-text', '第 4 题');
    await page.click('[data-action="back"]');
    await expectText(page, '.progress-text', '第 3 题');
    expect(await option(page, answers[2]).getAttribute('aria-pressed')).toBe('true');
  });

  it('再测一次 resets the saved result and returns to question 1', async () => {
    const answers = personaAnswers(0);
    // 上一个用例停在第 3 题（下标 2），从它开始重新作答直到完成
    await answerAll(page, answers.slice(2), 2);
    expect(await text(page, '[data-test="persona-title"]')).toBe('原生态待机人类');
    for (const d of ['grind', 'ai', 'social', 'mystic'] as const) {
      expect(Number(await text(page, `[data-test="score-${d}"]`))).toBeLessThan(50);
    }
    expect((await text(page, '[data-test="serial"]')).startsWith('RS-2026-0')).toBe(true);
    await page.click('[data-action="retake"]');
    await expectText(page, '.progress-text', '第 1 题');
    expect(await stored(page, KEYS.result)).toBeNull();
    expect(await stored(page, KEYS.progress)).toBeNull();
    expect(await page.locator('[data-action="option"][aria-pressed="true"]').count()).toBe(0);
  });

  it('generates a 1080x1440 jpeg card and offers long-press saving', async () => {
    const answers = personaAnswers(9);
    await answerAll(page, answers);
    expect(await text(page, '[data-test="persona-title"]')).toBe('闭关开光的卷王');
    await page.click('[data-action="card"]');
    const img = await visible(page, '.modal img');
    const src = await img.getAttribute('src');
    expect(src).toMatch(/^data:image\/jpeg;base64,/);
    const size = await page.evaluate(() => {
      const image = document.querySelector('.modal img') as HTMLImageElement;
      return [image.naturalWidth, image.naturalHeight];
    });
    expect(size).toEqual([1080, 1440]);
    expect(await text(page, '.modal-text')).toContain('长按');
    expect(await page.evaluate(() => document.activeElement?.getAttribute('data-action'))).toBe('close-modal');
    await page.keyboard.press('Escape');
    expect(await page.locator('.modal').count()).toBe(0);
  });

  it('copies the text result to the clipboard', async () => {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(page.url()).origin });
    await page.click('[data-action="copy"]');
    await expectText(page, '.toast', '已复制');
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    expect(clip).toContain('2026 人设鉴定所');
    expect(clip).toContain('闭关开光的卷王');
    expect(clip).toMatch(/RS-2026-9[0-9A-F]{3}/);
    expect(clip).toContain('15 道题 · 1 分钟');
    expect(clip).toContain(new URL(page.url()).origin);
  });

  it('is keyboard operable: number keys answer, back button navigates, focus lands on the question', async () => {
    await page.click('[data-action="retake"]');
    await page.keyboard.press('2');
    await expectText(page, '.progress-text', '第 2 题');
    expect(await page.evaluate(() => document.activeElement?.className)).toBe('question');
    await page.keyboard.press('4');
    await expectText(page, '.progress-text', '第 3 题');
    await page.click('[data-action="back"]');
    await expectText(page, '.progress-text', '第 2 题');
    expect(await option(page, 3).getAttribute('aria-pressed')).toBe('true');
  });

  it('renders the final state immediately under prefers-reduced-motion', async () => {
    const context = await browser.newContext({ viewport: { width: MOBILE.width, height: MOBILE.height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: 'reduce', locale: 'zh-CN' });
    const reduced = await context.newPage();
    await reduced.goto(page.url());
    await reduced.evaluate((k) => localStorage.removeItem(k), KEYS.result);
    await reduced.evaluate((k) => localStorage.removeItem(k), KEYS.progress);
    await reduced.reload();
    await reduced.click('[data-action="start"]');
    await answerAll(reduced, personaAnswers(15));
    await visible(reduced, '[data-test="persona-title"]');
    const styles = await reduced.evaluate(() => {
      const stamp = document.querySelector('[data-test="stamp"]') as HTMLElement;
      const fill = document.querySelector('.dim-fill') as HTMLElement;
      return {
        stampAnimation: getComputedStyle(stamp).animationName,
        stampOpacity: getComputedStyle(stamp).opacity,
        fillAnimation: getComputedStyle(fill).animationName,
        fillWidth: fill.getBoundingClientRect().width,
      };
    });
    expect(styles.stampAnimation).toBe('none');
    expect(styles.fillAnimation).toBe('none');
    expect(Number(styles.stampOpacity)).toBeGreaterThan(0.5);
    expect(styles.fillWidth).toBeGreaterThan(10);
    await reduced.screenshot({ path: 'docs/screenshots/smoke-result-mobile-reduced-motion.png', fullPage: true });
    await context.close();
  });
});

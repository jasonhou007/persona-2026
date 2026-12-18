import { chromium, type Browser, type Locator, type Page } from 'playwright';
import { expect } from 'vitest';
import { bitsFromIndex, strategyAnswers } from '../test-utils/persona-strategies';

export function baseUrl(): string {
  const url = process.env.E2E_BASE_URL;
  if (!url) throw new Error('E2E_BASE_URL is not set; run through vitest.e2e.config.ts');
  return url;
}

/** 用系统自带的 Chrome（channel: 'chrome'），不下载浏览器。 */
export async function launchBrowser(): Promise<Browser> {
  return chromium.launch({ channel: 'chrome' });
}

export interface Viewport {
  width: number;
  height: number;
  deviceScaleFactor?: number;
  isMobile?: boolean;
  hasTouch?: boolean;
  reducedMotion?: 'reduce' | 'no-preference';
}

export function contextOptions(viewport: Viewport): Parameters<Browser['newContext']>[0] {
  return {
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: viewport.deviceScaleFactor ?? 1,
    isMobile: viewport.isMobile ?? false,
    hasTouch: viewport.hasTouch ?? false,
    reducedMotion: viewport.reducedMotion ?? 'no-preference',
    locale: 'zh-CN',
  };
}

export async function newPage(browser: Browser, viewport: Viewport): Promise<Page> {
  const context = await browser.newContext(contextOptions(viewport));
  const page = await context.newPage();
  // 可选的事件追踪：E2E_TRACE=1 时把指针事件记到 window.__ev，定位点按落空/重复触发的问题
  await page.addInitScript(() => {
    const w = window as unknown as { __ev: string[] };
    w.__ev = [];
    for (const type of ['pointerdown', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'click']) {
      document.addEventListener(type, (e) => {
        const target = e.target as HTMLElement | null;
        const action = target?.closest?.('[data-action]')?.getAttribute('data-action');
        w.__ev.push(`${type}:${action ?? target?.tagName}@${Math.round(performance.now())}`);
      }, true);
    }
  });
  await page.goto(baseUrl());
  return page;
}

/** 等到元素可见再返回，代替 Playwright 的 expect(locator).toBeVisible()；超时时打印页面状态便于定位。 */
export async function visible(page: Page, selector: string): Promise<Locator> {
  const locator = page.locator(selector).first();
  try {
    await locator.waitFor({ state: 'visible', timeout: 5000 });
  } catch (err) {
    const snapshot = await page
      .evaluate(() => ({
        screen: document.querySelector('[data-screen]')?.getAttribute('data-screen'),
        actions: [...document.querySelectorAll<HTMLElement>('[data-action]')].map((e) => `${e.dataset.action}${e.dataset.index ?? ''}`).join(','),
        progress: document.querySelector('.progress-text')?.textContent,
        modal: Boolean(document.querySelector('.modal')),
        events: ((window as unknown as { __ev?: string[] }).__ev ?? []).slice(-12),
      }))
      .catch(() => 'unavailable');
    console.error(`[e2e] "${selector}" not visible; page state:`, JSON.stringify(snapshot));
    throw err;
  }
  return locator;
}

export async function text(page: Page, selector: string): Promise<string> {
  return (await (await visible(page, selector)).textContent())?.trim() ?? '';
}

/** 能到达指定人设的一组答案。 */
export function personaAnswers(index: number): number[] {
  return strategyAnswers(bitsFromIndex(index));
}

/** 等当前屏幕上的 CSS 动画跑完，避免点按落在仍在位移/淡入的元素上。 */
export async function settleAnimations(page: Page): Promise<void> {
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
}

/** 从当前题开始逐题点选；第 5、10 题后点「继续」过场。from 是第一项答案对应题目的 0 起下标。 */
export async function answerAll(page: Page, answers: number[], from = 0): Promise<void> {
  for (let i = 0; i < answers.length; i++) {
    await visible(page, '.question');
    await settleAnimations(page);
    await page.locator(`[data-action="option"][data-index="${answers[i]}"]`).click();
    const next = from + i + 1;
    if (next === 5 || next === 10) {
      await visible(page, '[data-action="continue"]');
      await settleAnimations(page);
      await page.locator('[data-action="continue"]').click();
    }
  }
}

export const expectText = async (page: Page, selector: string, expected: string | RegExp): Promise<void> => {
  await expect.poll(async () => (await page.locator(selector).first().textContent())?.trim() ?? '', { timeout: 5000 }).toMatch(expected);
};

export const MOBILE: Viewport = { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
export const DESKTOP: Viewport = { width: 1440, height: 900, deviceScaleFactor: 1 };

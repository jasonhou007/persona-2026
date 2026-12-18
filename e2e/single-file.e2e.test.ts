import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Browser, Page } from 'playwright';
import { KEYS } from '../src/core/storage';
import { answerAll, launchBrowser, MOBILE, personaAnswers, settleAnimations, visible } from './helpers';

// 单文件构建：双击 dist-single/index.html（file://）就能完整玩一遍。
describe('single-file build opened from file://', () => {
  let browser: Browser;
  let page: Page;

  beforeAll(async () => {
    browser = await launchBrowser();
    const context = await browser.newContext({ viewport: { width: MOBILE.width, height: MOBILE.height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'zh-CN' });
    page = await context.newPage();
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.goto(pathToFileURL(resolve('dist-single/index.html')).href);
    await visible(page, '[data-action="start"]');
    expect(errors).toEqual([]);
  });
  afterAll(async () => {
    await browser.close();
  });

  it('plays through, saves the result locally and renders the card', async () => {
    await page.click('[data-action="start"]');
    await answerAll(page, personaAnswers(12));
    await visible(page, '[data-test="persona-title"]');
    expect(await page.locator('[data-test="persona-title"]').textContent()).toBe('赛博苦行僧');
    expect(await page.evaluate((k) => localStorage.getItem(k), KEYS.result)).not.toBeNull();
    await settleAnimations(page);
    await page.click('[data-action="card"]');
    await visible(page, '.modal img');
    const src = await page.locator('.modal img').getAttribute('src');
    expect(src).toMatch(/^data:image\/jpeg;base64,/);
    await page.click('[data-action="close-modal"]');
    // file:// 下没有可分享的链接，复制结果不含 http
    await page.click('[data-action="copy"]');
    await visible(page, '.toast, .modal-textarea');
    const hasTextarea = (await page.locator('.modal-textarea').count()) > 0;
    expect(hasTextarea || (await page.locator('.toast').textContent())?.includes('已复制')).toBe(true);
    if (hasTextarea) expect(await page.locator('.modal-textarea').inputValue()).not.toContain('file://');
  });
});

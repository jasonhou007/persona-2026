import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Browser, Page } from 'playwright';
import { answerAll, DESKTOP, launchBrowser, MOBILE, newPage, personaAnswers, settleAnimations, visible } from './helpers';

const DIR = 'docs/screenshots';
const VIEWPORTS = [
  { name: 'mobile', viewport: MOBILE },
  { name: 'desktop', viewport: DESKTOP },
];

/** 等印章与条形动效结束后再截图，保证截到的是最终状态；把鼠标移开避免截到 hover 态。 */
async function settle(page: Page): Promise<void> {
  await page.mouse.move(0, 0);
  await page.waitForTimeout(1400);
  await settleAnimations(page);
}

async function saveCardImage(page: Page, file: string): Promise<void> {
  const img = await visible(page, '.modal img');
  const src = await img.getAttribute('src');
  expect(src).toMatch(/^data:image\/jpeg;base64,/);
  writeFileSync(file, Buffer.from(src!.split(',')[1], 'base64'));
}

async function openPage(browser: Browser, viewport: (typeof VIEWPORTS)[number]['viewport']): Promise<Page> {
  const page = await newPage(browser, viewport);
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(page.url()).origin });
  return page;
}

describe('screenshots: home, quiz, interlude, result x2 and card on mobile & desktop', () => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launchBrowser();
  });
  afterAll(async () => {
    await browser.close();
  });

  for (const { name, viewport } of VIEWPORTS) {
    it(`${name}: captures every screen`, async () => {
      const page = await openPage(browser, viewport);
      const answers = personaAnswers(15);

      await settle(page);
      await page.screenshot({ path: `${DIR}/${name}-home.png`, fullPage: true });

      // 过场页（答完第 5 题）：最后一题手动点，避免 answerAll 顺手把「继续」也点了
      await page.click('[data-action="start"]');
      await answerAll(page, answers.slice(0, 4));
      await visible(page, '.question');
      await settleAnimations(page);
      await page.locator(`[data-action="option"][data-index="${answers[4]}"]`).click();
      await settle(page);
      await visible(page, '[data-action="continue"]');
      await page.screenshot({ path: `${DIR}/${name}-interlude.png`, fullPage: true });

      // 答题中间页（第 8 题）
      await page.click('[data-action="continue"]');
      await answerAll(page, answers.slice(5, 7), 5);
      await settle(page);
      expect(await page.locator('.progress-text').textContent()).toContain('第 8 题');
      await page.screenshot({ path: `${DIR}/${name}-quiz-q08.png`, fullPage: true });

      // 结果页：人设 15（全高）+ 鉴定书卡片
      await answerAll(page, answers.slice(7), 7);
      await settle(page);
      expect(await page.locator('[data-test="persona-title"]').textContent()).toBe('六边形玄学卷王');
      await page.screenshot({ path: `${DIR}/${name}-result-persona-15.png`, fullPage: true });
      await page.click('[data-action="card"]');
      await visible(page, '.modal img');
      await saveCardImage(page, `${DIR}/${name}-card-persona-15.jpg`);
      await page.screenshot({ path: `${DIR}/${name}-card-modal-persona-15.png`, fullPage: false });
      await page.click('[data-action="close-modal"]');

      // 结果页：人设 0
      await page.click('[data-action="retake"]');
      await answerAll(page, personaAnswers(0));
      await settle(page);
      expect(await page.locator('[data-test="persona-title"]').textContent()).toBe('原生态待机人类');
      await page.screenshot({ path: `${DIR}/${name}-result-persona-00.png`, fullPage: true });
      await page.context().close();
    });
  }

  it('draws the QR code and uses the public url when VITE_PUBLIC_URL is configured at build time', async () => {
    const page = await openPage(browser, MOBILE);
    execSync('VITE_PUBLIC_URL=https://example.com/persona-2026/ node scripts/gen-qr.mjs && VITE_PUBLIC_URL=https://example.com/persona-2026/ npx vite build --logLevel warn', { stdio: 'inherit' });
    try {
      await page.reload();
      await page.click('[data-action="start"]');
      await answerAll(page, personaAnswers(5));
      await visible(page, '[data-test="persona-title"]');
      await page.click('[data-action="card"]');
      await saveCardImage(page, `${DIR}/card-with-qr-persona-05.jpg`);
      await page.click('[data-action="close-modal"]');
      await page.click('[data-action="copy"]');
      await visible(page, '.toast');
      const clip = await page.evaluate(() => navigator.clipboard.readText());
      expect(clip).toContain('https://example.com/persona-2026');
      const html = await page.evaluate(async () => (await fetch('./', { cache: 'no-store' })).text());
      expect(html).toContain('property="og:image" content="https://example.com/persona-2026/og.png"');
    } finally {
      await page.context().close();
      // 恢复默认构建（无公开地址），让后续读取 dist/ 的检查针对默认产物
      execSync('node scripts/gen-qr.mjs && npx vite build --logLevel warn', { stdio: 'inherit' });
    }
  }, 180_000);
});

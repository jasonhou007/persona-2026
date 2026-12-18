// 用 Playwright（系统 Chrome）把 SVG 印章渲染成 PNG 图标与 og.png。运行：npm run icons
// 生成物提交到仓库，只有改了图标设计时才需要重跑。
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const PAPER = '#f4eee3';
const SEAL = '#b3362b';
const SERIF = "'Songti SC','STSong','Noto Serif CJK SC','Source Han Serif SC','SimSun',serif";
const SANS = "-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei','Noto Sans CJK SC',sans-serif";

/** 印章 SVG：方框 + 「鉴」字 + 年份，与页面里的印章同一套语言。 */
function seal(size, { withYear = true } = {}) {
  const s = size;
  const inset = s * 0.05;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">
  <g fill="none" stroke="${SEAL}">
    <rect x="${inset}" y="${inset}" width="${s - inset * 2}" height="${s - inset * 2}" rx="${s * 0.09}" stroke-width="${s * 0.045}"/>
    <rect x="${s * 0.15}" y="${s * 0.15}" width="${s * 0.7}" height="${s * 0.7}" rx="${s * 0.03}" stroke-width="${s * 0.012}"/>
  </g>
  ${withYear ? `<text x="${s / 2}" y="${s * 0.3}" font-family=${JSON.stringify(SANS)} font-size="${s * 0.09}" font-weight="600" letter-spacing="${s * 0.02}" fill="${SEAL}" text-anchor="middle">2026</text>` : ''}
  <text x="${s / 2}" y="${s * (withYear ? 0.72 : 0.74)}" font-family=${JSON.stringify(SERIF)} font-size="${s * 0.42}" font-weight="700" fill="${SEAL}" text-anchor="middle">鉴</text>
</svg>`;
}

const page = (body, background = PAPER) => `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>
  html,body{margin:0;width:100%;height:100%;background:${background};overflow:hidden}
  .center{display:flex;align-items:center;justify-content:center;width:100%;height:100%}
</style></head><body>${body}</body></html>`;

async function shot(browser, html, width, height, file) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  await p.setContent(html, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: file, omitBackground: false });
  await ctx.close();
  console.log('[icons] wrote', file);
}

mkdirSync('public/icons', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });

// 普通图标：纸底圆角 + 印章铺满
for (const size of [180, 192, 512]) {
  const radius = size * 0.2;
  await shot(
    browser,
    page(`<div class="center"><div style="width:${size}px;height:${size}px;border-radius:${radius}px;background:${PAPER};overflow:hidden;box-shadow:inset 0 0 0 1px rgba(31,27,23,.08)">${seal(size * 0.86)}</div></div>`).replace(
      '<div class="center">',
      `<div class="center" style="padding:${size * 0.07}px">`,
    ),
    size,
    size,
    `public/icons/icon-${size}.png`,
  );
}

// maskable 图标：纸底铺满，印章缩到安全区内
{
  const size = 512;
  await shot(
    browser,
    page(`<div class="center">${seal(size * 0.6)}</div>`),
    size,
    size,
    'public/icons/icon-maskable-512.png',
  );
}

// 分享预览图 1200×630
{
  const w = 1200;
  const h = 630;
  await shot(
    browser,
    page(`<div style="position:relative;width:100%;height:100%;padding:0 96px;display:flex;flex-direction:column;justify-content:center;box-sizing:border-box">
      <div style="position:absolute;inset:32px;border:2px solid ${SEAL};opacity:.55"></div>
      <div style="position:absolute;inset:44px;border:1px solid #1f1b17;opacity:.5"></div>
      <div style="font-family:${SANS};font-size:26px;letter-spacing:.34em;color:#5a524a;margin-bottom:20px">2026 人设鉴定所</div>
      <div style="font-family:${SERIF};font-size:88px;font-weight:700;letter-spacing:.1em;color:#1f1b17;line-height:1.15">年度人设鉴定书</div>
      <div style="font-family:${SANS};font-size:30px;letter-spacing:.1em;color:#5a524a;margin-top:28px">15 道题 · 1 分钟 · 测你的 2026 年度人设</div>
      <div style="position:absolute;right:72px;top:50%;transform:translateY(-50%) rotate(-12deg)">${seal(260)}</div>
    </div>`),
    w,
    h,
    'public/og.png',
  );
}

await browser.close();

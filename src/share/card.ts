import { DIMENSION_META, DIMENSION_ORDER } from '../content/dimensions';
import { TAGLINE } from './text';
import { fitFontSize, wrapText } from './card-layout';
import type { Assessment, Persona } from '../core/types';

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1440;

export interface CardOptions {
  width?: number;
  height?: number;
  /** 构建期生成的二维码模块矩阵；为 null 时不画。 */
  qr?: readonly (readonly boolean[])[] | null;
  publicUrl?: string | null;
}

const COLOR = { paper: '#f4eee3', ink: '#1f1b17', ink2: '#5a524a', seal: '#b3362b', track: '#ecd9cf', line: '#d8cdbb' };
const SERIF = '"Songti SC","STSong","Noto Serif CJK SC","Source Han Serif SC","SimSun",serif';
const SANS = '-apple-system,BlinkMacSystemFont,"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
const MARGIN = 150;
const CONTENT_WIDTH = CARD_WIDTH - MARGIN * 2;
/** 称号永远单行：超出时按字号自适应缩小到 56px 为止（最长的称号也远用不到这个下限）。 */
export const CARD_TITLE_MAX_WIDTH = CONTENT_WIDTH - 120;

type Ctx = CanvasRenderingContext2D;

function font(ctx: Ctx, size: number, family: string, weight = '400'): void {
  ctx.font = `${weight} ${size}px ${family}`;
}

function width(ctx: Ctx, text: string): number {
  return ctx.measureText(text).width;
}

function drawCentered(ctx: Ctx, text: string, cx: number, y: number): void {
  ctx.fillText(text, cx - width(ctx, text) / 2, y);
}

function drawRight(ctx: Ctx, text: string, right: number, y: number): void {
  ctx.fillText(text, right - width(ctx, text), y);
}

/** 逐字绘制以实现字距（Canvas 的 letterSpacing 兼容性还不够）。 */
function drawSpaced(ctx: Ctx, text: string, cx: number, y: number, spacing: number): void {
  const chars = [...text];
  const widths = chars.map((c) => width(ctx, c));
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
  let x = cx - total / 2;
  chars.forEach((c, i) => {
    ctx.fillText(c, x, y);
    x += widths[i] + spacing;
  });
}

function roundRectPath(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.arc(x + w - radius, y + radius, radius, -Math.PI / 2, 0);
  ctx.lineTo(x + w, y + h - radius);
  ctx.arc(x + w - radius, y + h - radius, radius, 0, Math.PI / 2);
  ctx.lineTo(x + radius, y + h);
  ctx.arc(x + radius, y + h - radius, radius, Math.PI / 2, Math.PI);
  ctx.lineTo(x, y + radius);
  ctx.arc(x + radius, y + radius, radius, Math.PI, Math.PI * 1.5);
  ctx.closePath();
}

/** 条形：基线端直角，数据端 4px 圆角（dataviz 规则，与页面一致）。 */
function fillBar(ctx: Ctx, x: number, y: number, w: number, h: number, color: string): void {
  const r = Math.min(4, w / 2);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w - r, y);
  ctx.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();
}

function divider(ctx: Ctx, cx: number, y: number, half: number): void {
  ctx.strokeStyle = COLOR.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - half, y);
  ctx.lineTo(cx - 24, y);
  ctx.moveTo(cx + 24, y);
  ctx.lineTo(cx + half, y);
  ctx.stroke();
  ctx.fillStyle = COLOR.seal;
  ctx.save();
  ctx.translate(cx, y);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-6, -6, 12, 12);
  ctx.restore();
}

function drawStamp(ctx: Ctx, cx: number, cy: number, size: number): void {
  const h = size / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((-12 * Math.PI) / 180);
  ctx.strokeStyle = COLOR.seal;
  ctx.lineWidth = size * 0.045;
  roundRectPath(ctx, -h, -h, size, size, size * 0.09);
  ctx.stroke();
  ctx.lineWidth = size * 0.012;
  roundRectPath(ctx, -h * 0.8, -h * 0.8, size * 0.8, size * 0.8, size * 0.03);
  ctx.stroke();
  ctx.fillStyle = COLOR.seal;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  font(ctx, size * 0.1, SANS, '600');
  drawCentered(ctx, '2026', 0, -h * 0.5);
  font(ctx, size * 0.21, SERIF, '700');
  const col = size * 0.14;
  drawCentered(ctx, '人', -col, -h * 0.02);
  drawCentered(ctx, '设', col, -h * 0.02);
  drawCentered(ctx, '鉴', -col, h * 0.36);
  drawCentered(ctx, '定', col, h * 0.36);
  ctx.restore();
}

function drawQr(ctx: Ctx, matrix: readonly (readonly boolean[])[], x: number, y: number, size: number): void {
  const n = matrix.length;
  const quiet = 2;
  const module = size / (n + quiet * 2);
  ctx.fillStyle = COLOR.paper;
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = COLOR.ink;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!matrix[r][c]) continue;
      ctx.fillRect(Math.round(x + (c + quiet) * module), Math.round(y + (r + quiet) * module), Math.ceil(module), Math.ceil(module));
    }
  }
}

/**
 * 在 1080×1440 的坐标系里绘制鉴定书。只依赖传入的 2D 上下文，不访问页面 DOM，
 * 因此可以用记录调用的假上下文做单元测试。
 */
export function drawCard(ctx: Ctx, assessment: Assessment, bestMatch: Persona, opts: CardOptions = {}): void {
  const W = opts.width ?? CARD_WIDTH;
  const H = opts.height ?? CARD_HEIGHT;
  ctx.save();
  ctx.fillStyle = COLOR.paper;
  ctx.fillRect(0, 0, W, H);
  if (W !== CARD_WIDTH || H !== CARD_HEIGHT) ctx.scale(W / CARD_WIDTH, H / CARD_HEIGHT);

  const cx = CARD_WIDTH / 2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // 双线边框 + 四角朱点
  ctx.strokeStyle = COLOR.seal;
  ctx.lineWidth = 3;
  ctx.strokeRect(40, 40, CARD_WIDTH - 80, CARD_HEIGHT - 80);
  ctx.strokeStyle = COLOR.ink;
  ctx.lineWidth = 1;
  ctx.strokeRect(56, 56, CARD_WIDTH - 112, CARD_HEIGHT - 112);
  ctx.fillStyle = COLOR.seal;
  for (const [x, y] of [[56, 56], [CARD_WIDTH - 56, 56], [56, CARD_HEIGHT - 56], [CARD_WIDTH - 56, CARD_HEIGHT - 56]]) {
    ctx.fillRect(x - 5, y - 5, 10, 10);
  }

  // 品牌、标题
  ctx.fillStyle = COLOR.ink2;
  font(ctx, 30, SANS, '500');
  drawSpaced(ctx, '2026 人设鉴定所', cx, 150, 10);
  ctx.fillStyle = COLOR.ink;
  font(ctx, 76, SERIF, '700');
  drawCentered(ctx, '年度人设鉴定书', cx, 250);
  divider(ctx, cx, 300, 140);

  // 称号
  font(ctx, 96, SERIF, '700');
  const titleSize = fitFontSize(assessment.persona.title, CARD_TITLE_MAX_WIDTH, 96, 56, (s, size) => {
    font(ctx, size, SERIF, '700');
    return width(ctx, s);
  });
  font(ctx, titleSize, SERIF, '700');
  drawCentered(ctx, assessment.persona.title, cx, 430);

  // 判词
  font(ctx, 32, SANS);
  ctx.fillStyle = COLOR.ink2;
  const verdict = wrapText(assessment.persona.verdict, CONTENT_WIDTH - 20, (s) => width(ctx, s)).slice(0, 3);
  verdict.forEach((line, i) => drawCentered(ctx, line, cx, 520 + i * 50));
  let y = 520 + (verdict.length - 1) * 50;

  // 四维
  divider(ctx, cx, y + 55, 140);
  font(ctx, 26, SANS, '600');
  drawSpaced(ctx, '四维鉴定', cx, y + 110, 8);
  y += 170;
  const trackX = 330;
  const trackW = 460;
  for (const d of DIMENSION_ORDER) {
    const v = Math.max(0, Math.min(100, assessment.scores[d]));
    ctx.fillStyle = COLOR.ink;
    font(ctx, 30, SANS, '600');
    ctx.fillText(DIMENSION_META[d].name, MARGIN, y);
    roundRectPath(ctx, trackX, y - 24, trackW, 14, 4);
    ctx.fillStyle = COLOR.track;
    ctx.fill();
    if (v > 0) fillBar(ctx, trackX, y - 24, (trackW * v) / 100, 14, COLOR.seal);
    ctx.fillStyle = COLOR.ink;
    font(ctx, 30, SANS, '600');
    drawRight(ctx, String(v), CARD_WIDTH - MARGIN, y);
    ctx.fillStyle = COLOR.ink2;
    font(ctx, 20, SANS);
    ctx.fillText(DIMENSION_META[d].lowLabel, trackX, y + 26);
    drawRight(ctx, DIMENSION_META[d].highLabel, trackX + trackW, y + 26);
    y += 70;
  }

  // 2027 预言
  font(ctx, 26, SANS, '600');
  ctx.fillStyle = COLOR.ink2;
  drawSpaced(ctx, '2027 年一句预言', cx, y + 60, 8);
  ctx.fillStyle = COLOR.ink;
  font(ctx, 34, SERIF, '600');
  const prophecy = wrapText(assessment.persona.prophecy, CONTENT_WIDTH + 80, (s) => width(ctx, s)).slice(0, 2);
  prophecy.forEach((line, i) => drawCentered(ctx, line, cx, y + 110 + i * 46));
  y += 110 + (prophecy.length - 1) * 46;

  // 最搭人设
  ctx.fillStyle = COLOR.ink2;
  font(ctx, 28, SANS);
  drawCentered(ctx, `最搭人设：${bestMatch.title}`, cx, y + 56);

  // 编号 + 落款
  ctx.fillStyle = COLOR.ink2;
  font(ctx, 22, SANS);
  ctx.fillText('编号', MARGIN, 1282);
  ctx.fillStyle = COLOR.ink;
  font(ctx, 44, SANS, '700');
  drawSpaced(ctx, assessment.serial, MARGIN + width(ctx, 'RS-2026-XXXX') / 2 + 10, 1330, 4);
  ctx.fillStyle = COLOR.ink2;
  font(ctx, 22, SANS);
  ctx.fillText(TAGLINE, MARGIN, 1374);

  // 印章（右上，避开标题）
  drawStamp(ctx, 925, 150, 190);

  // 二维码（右下，仅当构建时配置了公开地址）
  if (opts.qr && opts.qr.length > 0) {
    drawQr(ctx, opts.qr, 850, 1210, 160);
    ctx.fillStyle = COLOR.ink2;
    font(ctx, 24, SANS);
    drawRight(ctx, '扫码测你的', 820, 1280);
    drawRight(ctx, '2026 年度人设', 820, 1314);
  }

  ctx.restore();
}

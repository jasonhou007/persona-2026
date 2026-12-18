import { PERSONAS } from '../content/personas';
import type { Assessment } from '../core/types';
import { CARD_HEIGHT, CARD_WIDTH, drawCard } from './card';
import { bestMatchFor } from './text';

export interface RenderCardOptions {
  publicUrl: string | null;
  qr: readonly (readonly boolean[])[] | null;
}

/** 需要真实 DOM：创建 1080×1440 画布，绘制后导出 JPEG data URL（体积远小于 PNG，便于长按保存）。 */
export function renderCardDataUrl(assessment: Assessment, opts: RenderCardOptions): string {
  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas 2d unavailable');
  drawCard(ctx, assessment, bestMatchFor(assessment.persona, PERSONAS), opts);
  const url = canvas.toDataURL('image/jpeg', 0.92);
  if (!url.startsWith('data:image/')) throw new Error('canvas export failed');
  return url;
}

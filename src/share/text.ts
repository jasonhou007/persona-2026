import { PERSONAS } from '../content/personas';
import type { Assessment, Persona } from '../core/types';

export const BRAND = '2026 人设鉴定所';
export const TAGLINE = '15 道题 · 1 分钟 · 测你的 2026 年度人设';

export interface LocationLike {
  protocol: string;
  origin: string;
  pathname: string;
}

/**
 * 分享链接：优先用构建时配置的公开地址；否则在 http(s) 下用当前页面地址；
 * file:// 打开时没有可分享的地址，返回 null，文字里就不放链接。
 */
export function resolveShareUrl(publicUrl: string | null | undefined, loc: LocationLike | undefined): string | null {
  if (publicUrl) return publicUrl.replace(/\/+$/, '');
  if (loc && (loc.protocol === 'https:' || loc.protocol === 'http:')) return `${loc.origin}${loc.pathname}`;
  return null;
}

export function bestMatchFor(persona: Persona, personas: Persona[] = PERSONAS): Persona {
  return personas.find((p) => p.id === persona.bestMatchId) ?? personas[15 - persona.index];
}

export function buildShareText(a: Assessment, opts: { url?: string | null; personas?: Persona[] } = {}): string {
  const lines = [
    `我在「${BRAND}」被鉴定为：${a.persona.title}`,
    a.persona.verdict,
    `编号 ${a.serial} · 最搭人设：${bestMatchFor(a.persona, opts.personas).title}`,
    TAGLINE,
  ];
  if (opts.url) lines.push(opts.url);
  return lines.join('\n');
}

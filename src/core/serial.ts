export const SERIAL_PREFIX = 'RS-2026';
/** 形如 RS-2026-8A3F：数字部分 2026 + 4 位十六进制共 8 位。 */
export const SERIAL_PATTERN = /^RS-2026-[0-9A-F]{4}$/;

/** FNV-1a 32 位哈希，纯整数运算，跨平台结果一致。 */
export function fnv1a(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

/** 答案指纹：取哈希低 12 位。 */
export function answerFingerprint(answers: number[]): number {
  return fnv1a(answers.join('')) & 0xfff;
}

/**
 * 编号由答案确定性生成：首字符是人设序号（16 个人设恰好 4 bit），
 * 后三个字符是答案指纹。同一组答案永远得到同一个编号。
 */
export function serialFor(answers: number[], personaIndex: number): string {
  const value = ((personaIndex & 0xf) << 12) | answerFingerprint(answers);
  return `${SERIAL_PREFIX}-${value.toString(16).toUpperCase().padStart(4, '0')}`;
}

export function parseSerial(serial: string): { personaIndex: number; fingerprint: number } | null {
  if (!SERIAL_PATTERN.test(serial)) return null;
  const value = parseInt(serial.slice(-4), 16);
  return { personaIndex: value >> 12, fingerprint: value & 0xfff };
}

/** 按字符逐个测量换行（中文没有空格，逐字换行最稳），显式换行符保留为段落分隔。 */
export function wrapText(text: string, maxWidth: number, measure: (s: string) => number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (const ch of paragraph) {
      if (line && measure(line + ch) > maxWidth) {
        lines.push(line);
        line = ch;
      } else {
        line += ch;
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

/** 从 start 每次减 2 直到文本放进 maxWidth，最小不低于 min。 */
export function fitFontSize(text: string, maxWidth: number, start: number, min: number, measure: (s: string, size: number) => number): number {
  for (let size = start; size >= min; size -= 2) {
    if (measure(text, size) <= maxWidth) return size;
  }
  return min;
}

/** 内容全部是站内原创文案，不渲染用户输入；这个转义只作为最后一道防线。 */
export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
}

/** 把字符串塞进 style="--x:…" 这类属性前，只放行字母数字和 % . - 空格。 */
export function safeStyleValue(v: string): string {
  return v.replace(/[^a-zA-Z0-9%.\- ]/g, '');
}

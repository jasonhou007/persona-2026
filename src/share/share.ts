export type CopyResult = 'clipboard' | 'exec' | 'failed';
export type ShareResult = 'shared' | 'cancelled' | 'failed';

export function canUseWebShare(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

export function isInWeChat(ua: string = typeof navigator !== 'undefined' ? navigator.userAgent : ''): boolean {
  return /MicroMessenger/i.test(ua);
}

/** 优先 Async Clipboard API，失败回退 execCommand，再失败交给调用方展示文字。 */
export async function copyText(text: string): Promise<CopyResult> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return 'clipboard';
    }
  } catch {
    /* 回退到下一种方式 */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok ? 'exec' : 'failed';
  } catch {
    return 'failed';
  }
}

export function dataUrlToBlob(dataUrl: string): Blob | null {
  try {
    const [header, payload] = dataUrl.split(',');
    const mime = /data:([^;]+)/.exec(header)?.[1] ?? 'application/octet-stream';
    const bin = atob(payload);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  } catch {
    return null;
  }
}

/** <a download> 在 iOS Safari 13+ 与 Android Chrome 可用；微信 WebView 多半会拦截，调用方据此提示长按。 */
export function downloadDataUrl(dataUrl: string, filename: string): boolean {
  try {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  } catch {
    return false;
  }
}

function isAbort(err: unknown): boolean {
  return err instanceof Error && (err.name === 'AbortError' || /abort|cancel/i.test(err.message));
}

/** 优先分享图片文件，不支持时退回分享文字；用户取消不算失败。dataUrl 为 null 时只分享文字。 */
export async function shareCard(dataUrl: string | null, text: string, title: string): Promise<ShareResult> {
  if (!canUseWebShare()) return 'failed';
  const blob = dataUrl ? dataUrlToBlob(dataUrl) : null;
  if (blob && typeof navigator.canShare === 'function') {
    const file = new File([blob], 'persona-2026.jpg', { type: blob.type });
    try {
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], text, title });
        return 'shared';
      }
    } catch (err) {
      if (isAbort(err)) return 'cancelled';
    }
  }
  try {
    await navigator.share({ text, title });
    return 'shared';
  } catch (err) {
    if (isAbort(err)) return 'cancelled';
    return 'failed';
  }
}

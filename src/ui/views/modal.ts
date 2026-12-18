import { escapeHtml } from '../dom';
import { closeIcon, copyIcon, downloadIcon } from '../icons';

export interface CardModalProps {
  title: string;
  inWeChat: boolean;
  canDownload: boolean;
}

export function cardModalView(dataUrl: string, { title, inWeChat, canDownload }: CardModalProps): string {
  const wechatHint = inWeChat ? '；微信内如无法长按保存，请点右上角「···」选择「在浏览器打开」' : '';
  const download = canDownload
    ? `<button type="button" class="btn btn-primary" data-action="download">${downloadIcon}<span>保存图片</span></button>`
    : '';
  return `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
    <div class="modal-card">
      <div class="modal-top">
        <p class="modal-title" id="modal-title">2026 年度人设鉴定书</p>
        <button type="button" class="btn-icon" data-action="close-modal" aria-label="关闭">${closeIcon}</button>
      </div>
      <img class="modal-image" src="${dataUrl}" alt="2026 年度人设鉴定书：${escapeHtml(title)}" width="1080" height="1440" />
      <p class="modal-text">长按图片即可保存到相册${wechatHint}。</p>
      <div class="modal-actions">
        ${download}
        <button type="button" class="btn btn-ghost" data-action="copy">${copyIcon}<span>复制文字结果</span></button>
      </div>
    </div>
  </div>`;
}

export function textModalView(text: string): string {
  return `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
    <div class="modal-card">
      <div class="modal-top">
        <p class="modal-title" id="modal-title">复制文字结果</p>
        <button type="button" class="btn-icon" data-action="close-modal" aria-label="关闭">${closeIcon}</button>
      </div>
      <p class="modal-text">长按下方文字全选并复制。</p>
      <textarea class="modal-textarea" readonly rows="6">${escapeHtml(text)}</textarea>
    </div>
  </div>`;
}

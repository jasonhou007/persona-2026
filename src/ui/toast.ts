/** 轻提示：同一时刻只保留一个，自动消失。 */
export function showToast(root: HTMLElement, message: string, ms = 2400): void {
  root.querySelector('.toast')?.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.textContent = message;
  root.appendChild(el);
  window.setTimeout(() => el.remove(), ms);
}

// 16px 线性图标，currentColor，跟随按钮文字颜色。
const svg = (body: string) =>
  `<svg class="icon" viewBox="0 0 16 16" width="16" height="16" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;

export const chevronLeftIcon = svg(`<path d="M10 3 5 8l5 5"/>`);
export const cardIcon = svg(`<rect x="2.5" y="2.5" width="11" height="11" rx="1.5"/><path d="M5 5.5h6M5 8h6M5 10.5h3.5"/>`);
export const copyIcon = svg(`<rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 5.5v-2a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2"/>`);
export const shareIcon = svg(`<path d="M8 2.5v8"/><path d="M4.5 6 8 2.5 11.5 6"/><path d="M3 9.5v3a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-3"/>`);
export const downloadIcon = svg(`<path d="M8 2.5v8"/><path d="M4.5 7 8 10.5 11.5 7"/><path d="M3 13.5h10"/>`);
export const closeIcon = svg(`<path d="M4 4l8 8M12 4l-8 8"/>`);
export const redoIcon = svg(`<path d="M13 8a5 5 0 1 1-1.5-3.6"/><path d="M13 2.5V6h-3.5"/>`);

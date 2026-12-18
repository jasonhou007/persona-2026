/**
 * 自绘的装饰性印章：朱红方框 + 「人设 / 鉴定」四字 + 年份。
 * 纯装饰，调用方负责加 aria-hidden；不模仿任何真实机构或公章样式。
 */
export function stampSvg(filterId = 'stamp-rough'): string {
  return `<svg class="stamp-svg" viewBox="0 0 160 160" xmlns="http://www.w3.org/2000/svg" focusable="false" aria-hidden="true">
  <defs>
    <filter id="${filterId}" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="noise"/>
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.4" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
  </defs>
  <g filter="url(#${filterId})" fill="none" stroke="currentColor">
    <rect x="8" y="8" width="144" height="144" rx="14" stroke-width="8"/>
    <rect x="24" y="24" width="112" height="112" rx="4" stroke-width="2"/>
  </g>
  <g fill="currentColor" font-family="var(--font-serif)" font-weight="700" text-anchor="middle" filter="url(#${filterId})">
    <text x="80" y="48" font-size="15" letter-spacing="3" font-family="var(--font-sans)">2026</text>
    <text x="58" y="94" font-size="34">人</text>
    <text x="102" y="94" font-size="34">设</text>
    <text x="58" y="130" font-size="34">鉴</text>
    <text x="102" y="130" font-size="34">定</text>
  </g>
</svg>`;
}

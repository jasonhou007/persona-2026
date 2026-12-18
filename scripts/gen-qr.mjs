// 构建前运行：若配置了 VITE_PUBLIC_URL，则把它编成二维码模块矩阵写进 src/generated/qr.ts。
// 运行时只需要画方块，不必携带 QR 库；未配置时导出 null，卡片不画二维码。
import { mkdirSync, writeFileSync } from 'node:fs';
import qrcode from 'qrcode-generator';

const url = process.env.VITE_PUBLIC_URL?.trim();
let body = 'null';
if (url) {
  const qr = qrcode(0, 'M');
  qr.addData(url);
  qr.make();
  const n = qr.getModuleCount();
  const rows = [];
  for (let r = 0; r < n; r++) {
    const row = [];
    for (let c = 0; c < n; c++) row.push(qr.isDark(r, c));
    rows.push(row);
  }
  body = JSON.stringify(rows);
  console.log(`[gen-qr] QR for ${url} (${n}x${n})`);
} else {
  console.log('[gen-qr] VITE_PUBLIC_URL not set, QR disabled');
}

mkdirSync('src/generated', { recursive: true });
writeFileSync(
  'src/generated/qr.ts',
  `// 由 scripts/gen-qr.mjs 生成，勿手改。\nexport const QR_MATRIX: boolean[][] | null = ${body};\n`,
);

import { defineConfig } from 'vitest/config';
import { mkdirSync } from 'node:fs';

// e2e：先对生产构建跑 build，再用 vite preview 起本地服务，Playwright 用系统 Chrome 访问。
export default defineConfig({
  test: {
    include: ['e2e/**/*.e2e.test.ts'],
    globalSetup: 'e2e/global-setup.ts',
    testTimeout: 120_000,
    hookTimeout: 180_000,
    fileParallelism: false,
    reporters: ['default', ['json', { outputFile: 'docs/screenshots/e2e-report.json' }]],
  },
  plugins: [
    {
      name: 'persona:ensure-screenshots-dir',
      configResolved() {
        mkdirSync('docs/screenshots', { recursive: true });
      },
    },
  ],
});

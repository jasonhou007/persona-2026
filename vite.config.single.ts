import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// 单文件构建：JS、CSS 内联进 index.html，双击即可玩。输出到 dist-single/，不影响 dist/。
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  build: { target: 'es2018', cssTarget: 'es2018', outDir: 'dist-single' },
});

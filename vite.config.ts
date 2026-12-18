import { defineConfig, type Plugin } from 'vite';

/**
 * 配置了 VITE_PUBLIC_URL 时，把分享卡片里相对路径的 og:image 改成绝对地址；
 * 爬虫只认绝对地址。未配置时保持 ./og.png，至少在同一站点内可用。
 */
function ogAbsoluteUrl(publicUrl: string | undefined): Plugin {
  return {
    name: 'persona:og-absolute-url',
    apply: 'build',
    transformIndexHtml(html) {
      if (!publicUrl) return html;
      const base = publicUrl.replace(/\/+$/, '');
      return html
        .replace('property="og:image" content="./og.png"', `property="og:image" content="${base}/og.png"`)
        .replace('name="twitter:image" content="./og.png"', `name="twitter:image" content="${base}/og.png"`)
        .replace('property="og:url" content=""', `property="og:url" content="${base}/"`);
    },
  };
}

export default defineConfig(() => ({
  base: './',
  plugins: [ogAbsoluteUrl(process.env.VITE_PUBLIC_URL)],
  build: { target: 'es2018', cssTarget: 'es2018', assetsInlineLimit: 4096 },
  server: { port: 5173 },
}));

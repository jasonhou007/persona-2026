import { defineConfig, type Plugin } from 'vite';

/**
 * 配置了 VITE_PUBLIC_URL 时，把分享预览图改成绝对地址并补上 og:url；
 * 爬虫只认绝对地址。未配置时保持相对路径 ./og.png。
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
        .replace(
          '<meta property="og:image" content="',
          `<meta property="og:url" content="${base}/" />\n    <meta property="og:image" content="`,
        );
    },
  };
}

export default defineConfig(() => ({
  base: './',
  plugins: [ogAbsoluteUrl(process.env.VITE_PUBLIC_URL)],
  build: { target: 'es2018', cssTarget: 'es2018', assetsInlineLimit: 4096 },
  server: { port: 5173 },
}));

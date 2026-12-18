import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

describe('bundle size', () => {
  it('ships first-screen JS under 150KB gzipped', () => {
    const dir = 'dist/assets';
    expect(statSync(dir).isDirectory()).toBe(true);
    const files = readdirSync(dir).filter((f) => f.endsWith('.js'));
    expect(files.length).toBeGreaterThan(0);
    const report = files.map((f) => {
      const raw = readFileSync(`${dir}/${f}`);
      return { file: f, rawBytes: raw.length, gzipBytes: gzipSync(raw).length };
    });
    const total = report.reduce((n, r) => n + r.gzipBytes, 0);
    const css = readdirSync(dir).filter((f) => f.endsWith('.css')).map((f) => {
      const raw = readFileSync(`${dir}/${f}`);
      return { file: f, rawBytes: raw.length, gzipBytes: gzipSync(raw).length };
    });
    mkdirSync('docs/screenshots', { recursive: true });
    writeFileSync('docs/screenshots/bundle-size.json', JSON.stringify({ js: report, css, jsGzipTotal: total, limitBytes: 150 * 1024 }, null, 2));
    console.log('[bundle] js gzip total', total, 'bytes;', report.map((r) => `${r.file}=${r.gzipBytes}`).join(' '), '| css gzip', css.map((c) => c.gzipBytes).join(' '));
    expect(total).toBeLessThan(150 * 1024);
  });

  it('single-file build inlines JS and CSS into dist-single/index.html', () => {
    expect(statSync('dist-single/index.html').isFile()).toBe(true);
    const html = readFileSync('dist-single/index.html', 'utf8');
    expect(html).not.toMatch(/<script[^>]+src=/);
    expect(html).not.toMatch(/<link[^>]+rel="stylesheet"/);
    expect(html).toContain('2026 人设鉴定所');
  });
});

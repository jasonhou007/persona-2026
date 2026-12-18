import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { startStaticServer, stopStaticServer } from './static-server';
import type { Server } from 'node:http';

// 对生产构建做验证：先在子进程里 build（含单文件版，避免在测试进程里留下 Vite 句柄），
// 再用零依赖静态服务器托管 dist/，把地址交给测试。
let server: Server | undefined;

export default async function setup(): Promise<void> {
  mkdirSync('docs/screenshots', { recursive: true });
  execSync('node scripts/gen-qr.mjs && npx vite build --logLevel warn', { stdio: 'inherit' });
  execSync('npx vite build --config vite.config.single.ts --logLevel warn', { stdio: 'inherit' });
  server = await startStaticServer(resolve('dist'), 4173);
  process.env.E2E_BASE_URL = 'http://127.0.0.1:4173/';
}

export async function teardown(): Promise<void> {
  if (server) await stopStaticServer(server);
}

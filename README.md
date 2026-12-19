# 2026 人设鉴定所

15 道题 · 1 分钟 · 测你的 2026 年度人设。一个纯前端、移动优先的中文网页小应用：答完 15 道趣味单选题，得到 16 个「年度人设」之一，并能生成一张可保存、可分享的「2026 年度人设鉴定书」卡片。

**线上地址：<https://jasonhou007.github.io/persona-2026/>**（GitHub Pages，推送到 `main` 自动构建发布）。

![结果页截图](docs/screenshots/mobile-result-persona-15.png)

- 纯静态站点：无后端、无账号、无统计上报、无 Cookie；所有状态只存在浏览器 localStorage。
- 纯前端依赖为零：原生 TypeScript + Vite，首屏 JS 约 16KB（gzip）。
- 卡片用 Canvas 2D 直接绘制（1080×1440），iOS Safari、Android Chrome、微信内置浏览器都可用。
- 可「添加到主屏幕」（Web App Manifest + 图标）。

## 功能

| 页面 | 内容 |
|---|---|
| 首页 | 品牌、一句话介绍、「开始鉴定」；本地有上次结果时提供「查看上次结果 / 重新鉴定」，有未完成的作答时提供「继续答题」；一行隐私说明 |
| 答题 | 15 道单选题，每题 4 个选项（甲乙丙丁），一次一题，进度条，可回上一题；第 5、10 题后各有一句过场文案；键盘 1–4 可直接选 |
| 结果页 | 年度人设称号、判词、3 条人设说明书、四维条形图、2027 年一句预言、最搭人设、8 位编号（如 `RS-2026-8A3F`），以及「盖章」动画 |
| 分享 | 生成 3:4 鉴定书卡片（长按保存 / 下载）、复制文字结果（含链接）、支持时调起系统分享（Web Share API）、配置公开地址后卡片带二维码 |

四维：卷力（摸鱼 ↔ 内卷）、人机含量（亲力亲为 ↔ AI 满级）、社交电量（飞行模式 ↔ 满电在线）、玄学指数（只信自己 ↔ 水逆退散）。四维各取高/低组合成 16 个人设。

## 本地运行

需要 Node.js 20.19+ 或 22.12+（本项目在 Node 24 上开发）。

```bash
npm install
npm run dev        # http://localhost:5173
```

## 构建

```bash
npm run build          # 生产构建 → dist/（可直接托管到任意静态托管）
npm run build:single   # 单文件构建 → dist-single/index.html（JS、CSS 内联，双击即可玩）
npm run preview        # 本地预览 dist/ → http://localhost:4173
```

`dist/` 使用相对路径（`base: './'`），部署在域名根目录或任意子路径下都可以，不需要任何环境变量。

## 测试

```bash
npm test              # Vitest 单元测试（计分、人设可达性、编号、存储、内容、视图、卡片绘制）
npm run test:e2e      # Playwright 冒烟测试 + 体积检查（会先执行生产构建；使用系统 Chrome）
npm run screenshots   # 对生产构建截图 → docs/screenshots/
npm run typecheck     # tsc --noEmit
```

e2e 通过 `channel: 'chrome'` 使用本机已安装的 Google Chrome，不会额外下载浏览器。

冒烟测试覆盖：首页 → 15 题（含两次过场）→ 结果页四维与编号 → localStorage 写入 → 刷新后「查看上次结果」→ 作答中途刷新可继续 → 「再测一次」重置 → 卡片生成为 1080×1440 JPEG → 复制到剪贴板 → 键盘作答 → `prefers-reduced-motion` 下直接呈现最终状态。另有 `e2e/title-wrap` 在 375px 与 390px 下分别以开启 / 关闭 `text-wrap: balance` 枚举 16 个称号，断言结果页没有单字孤行。

单测里的 `tests/persona-coverage.test.ts` 会枚举 16 个人设：为每个人设给出一组能到达它的具体答案、四维分、编号和随机作答下的出现频率（实测 3.7%–8.4%），并断言没有任何字段为空。

## 部署

### GitHub Pages

已上线：<https://jasonhou007.github.io/persona-2026/>。仓库 Settings → Pages 的来源是「GitHub Actions」，`.github/workflows/pages.yml` 在每次推送 `main` 时自动构建并发布：`actions/configure-pages` → `npm ci && npm run build` → `actions/upload-pages-artifact` 上传 `dist/` → `actions/deploy-pages`。构建时设置了 `VITE_PUBLIC_URL=https://jasonhou007.github.io/persona-2026/`，所以鉴定书卡片带二维码，复制结果的链接和 `og:url` / `og:image` 都是绝对地址。

换账号或仓库名重新部署：新建公开仓库，Settings → Pages 选「GitHub Actions」，推送 `main`，再把工作流里的 `VITE_PUBLIC_URL` 改成新地址。站点会落在 `https://<用户名>.github.io/<仓库名>/` 这样的子路径下，本项目用相对路径（manifest 的 `start_url` 和图标也是 `./`），无需其它改动。

### Vercel

- Framework Preset 选 **Vite**，Build Command `npm run build`，Output Directory `dist`。无需其他配置。

### 对象存储（OSS / COS / S3 / Cloudflare R2 等）

- 把 `dist/` 目录内的全部文件上传到 Bucket（保持目录结构），开启静态网站托管即可。`index.html` 为默认首页。
- 如果只想发一个文件：上传 `dist-single/index.html` 即可，双击或在浏览器打开都能玩；这种形式下 manifest 与图标不会生效，「添加到主屏幕」不可用，其它功能完整。

## 修改题目和人设文案

所有文案都在 `src/content/` 下，改完跑 `npm test` 即可校验：

| 文件 | 内容 |
|---|---|
| `src/content/questions.ts` | 15 道题（`QUESTIONS`）和两句过场文案（`INTERLUDES`）。每个选项的 `effects` 是对该维度的增减分，取值 `-2 / -1 / 1 / 2`，至少写一项 |
| `src/content/personas.ts` | 16 个人设：称号、判词、3 条说明书、2027 预言、最搭人设。`index` 固定为 `卷力·8 + 人机·4 + 社交·2 + 玄学`（高 = 1），`bestMatchId` 指向 `15 - index` 的人设；375px 下放不进一行的长称号用 `titleBreakAfter` 标注在第几个字后断行（窄屏专用，每行至少 2 字），单测会检查该有的都有 |
| `src/content/dimensions.ts` | 四维的名称、两极标签和说明 |

计分规则（`src/core/scoring.ts`）：每维先把所选选项的 `effects` 求和得到原始分，再按题库推出最小值、最大值和「随机作答的期望值」，分段线性归一化到 0–100，期望值恰好对应 50。因此改了 `effects` 之后不需要手调阈值，但请看一眼 `tests/persona.test.ts`：它会用 16 个贪心策略向量验证 16 个人设仍然全部可达，并用两万组随机答案检查每个人设的出现频率在 2%–12% 之间；不可达或分布失衡时会直接报出是哪个人设。

内容红线由 `tests/content.test.ts` 的词表检查（政治、色情、歧视与外貌羞辱、疾病、真实品牌与产品、真实人物），预言不得出现「一定 / 必定 / 肯定 / 注定」等绝对断言。

## 设置 VITE_PUBLIC_URL

构建时可选的公开地址，用于三件事：复制文字时的链接、卡片右下角的二维码、`og:image` / `og:url` 的绝对地址。

```bash
# 命令行
VITE_PUBLIC_URL=https://example.com/persona-2026/ npm run build
# 或 .env.production
VITE_PUBLIC_URL=https://example.com/persona-2026/
```

未配置时：链接回退为当前页面地址（`file://` 打开时省略链接），不画二维码，`og:image` 保持相对路径 `./og.png`。

二维码在构建前由 `scripts/gen-qr.mjs` 用 `qrcode-generator` 生成模块矩阵写入 `src/generated/qr.ts`（已 gitignore），运行时只负责画方块，所以生产包里没有二维码库。

## 项目结构

```
index.html                  元信息、Open Graph、manifest、图标、noscript
public/                     manifest.webmanifest、icons/*.png、og.png、favicon.svg、robots.txt
src/
  main.ts · app.ts          入口；状态机与事件委托（唯一有副作用的 UI 模块）
  core/                     纯函数：types、scoring、persona、serial、assessment、storage
  content/                  dimensions.ts、questions.ts、personas.ts
  ui/                       返回 HTML 字符串的视图（home/quiz/interlude/result/modal）、四维条形图、印章、图标
  share/                    text.ts（分享文字）、card.ts + card-layout.ts（Canvas 绘制）、card-render.ts、share.ts
  styles/                   tokens.css、base.css、components.css、animations.css
scripts/                    gen-qr.mjs、gen-icons.mjs（用 Playwright 渲染 PNG 图标）
tests/                      Vitest 单元测试
e2e/                        Playwright 冒烟测试、截图、体积检查
docs/                       设计文档、实现计划、截图
```

设计与计分的完整说明见 [docs/superpowers/specs/2026-12-19-persona-2026-design.md](docs/superpowers/specs/2026-12-19-persona-2026-design.md)。

## 无障碍与动效

- 全部操作可用键盘完成：Tab / Enter / Space，答题时数字键 1–4 直接选择；切换题目后焦点落在题目上。
- 印章与条形图动画在 `prefers-reduced-motion: reduce` 时关闭，直接呈现最终状态。
- 正文对比度 ≥ 4.5:1，条形图数值直接标注为文字。

## 隐私

不收集任何个人信息。作答进度与上次结果只写入本机浏览器的 localStorage（`persona2026.v1.progress` / `persona2026.v1.result`），页面不会向任何服务器发送数据；清除浏览器站点数据即可删除。

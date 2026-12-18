# 「2026 人设鉴定所」交付报告

- 日期：2026-12-19
- 分支：`jasonhou007/persona-2026`（未推送、未发布）
- 设计文档：`docs/superpowers/specs/2026-12-19-persona-2026-design.md`
- 实现计划：`docs/superpowers/plans/2026-12-19-persona-2026.md`

## 1. 结果摘要

从零完成了一个纯静态、移动优先的中文网页应用：首页 → 15 题（第 5、10 题后各一句过场）→ 16 个人设之一的结果页（称号、判词、说明书、四维条形图、2027 预言、最搭人设、编号、盖章动画）→ 鉴定书卡片（Canvas 1080×1440，长按保存 / 下载 / 系统分享）、复制文字（含链接）。无后端、无上报、无 Cookie，状态只存 localStorage。附带 PWA manifest 与图标、Open Graph 元信息、单文件构建、76 个单元测试、12 个 Playwright 端到端测试、截图与 Lighthouse 报告。

## 2. 关键设计决定

| 议题 | 决定 |
|---|---|
| 框架 | 原生 TypeScript，零运行时依赖；首屏 JS 15.6KB（gzip） |
| 编号「8 位」 | `RS-2026-XXXX`：数字部分 `2026XXXX` 共 8 位；首字符 = 人设序号（4 bit），后 3 位 = 答案指纹（FNV-1a 低 12 位） |
| 计分 | 每维 effects 求和后按题库推出的 min / max / 「随机作答期望值」分段线性归一化到 0–100，期望值恰好 = 50，阈值 50 |
| 最搭人设 | 四维完全相反的人设（序号 15 − index），16 人设两两配对 |
| 四维展示 | 按 dataviz 规则用横向条形（单系列同色、12px 细条、数据端 4px 圆角、数值在条尾、两极标签、不用雷达图），对比度用 skill 自带 `contrast()` 计算 |
| 二维码 | 构建时由 `VITE_PUBLIC_URL` 生成模块矩阵写入 `src/generated/qr.ts`，运行时只画方块；未配置则不画 |
| 卡片 | Canvas 2D，导出 JPEG(0.92) data URL，弹层 `<img>` 供长按保存；`<a download>` 作辅助；微信内提示「在浏览器打开」 |
| PWA | manifest + 180/192/512(+maskable) PNG + theme-color + apple-touch-icon；不写 Service Worker（Chrome 108+/112+ 安装已不要求） |
| 单文件 | `vite-plugin-singlefile`，`npm run build:single` → `dist-single/index.html`（52.7KB），e2e 验证 `file://` 打开可完整玩 |
| 作答进度 | 作答中实时写 localStorage，刷新后首页出现「继续答题（第 N 题）」 |
| OG | 相对路径 `./og.png`；配置 `VITE_PUBLIC_URL` 时由极小插件改为绝对地址并补 `og:url` |
| 可点击容器的动效 | 选项区与过场页只做淡入不做位移，避免快速点按落空（e2e 中发现过一次） |

## 3. 16 个人设（称号 + 判词）

| # | 称号 | 判词 |
|---|---|---|
| 0 | 原生态待机人类 | 不卷、不社交、不靠 AI 也不信命，2026 年你把自己活成了一台超长待机的功能机，信号不多，但从不死机。 |
| 1 | 转发锦鲤的隐士 | 你的社交电量常年底部 20%，但水逆期间该转的锦鲤一条没落，隐居也隐得很有仪式感。 |
| 2 | 人间清醒社交咖 | 局局都到、班照上、账算得比谁都清，你是朋友圈里最会玩、也最不容易被忽悠的那个。 |
| 3 | 行走的锦鲤本鲤 | 别人转发锦鲤，你就是那条锦鲤：不卷、不靠 AI，靠脸熟和好运气把 2026 年混得风生水起。 |
| 4 | AI 饲养的快乐宅 | 你把生活外包给 AI 的程度已经接近甲方，但你宅得清醒、不迷信，只信提示词写得好不好。 |
| 5 | 赛博锦鲤 | 你让 AI 干活、让锦鲤转运，自己负责躺平，2026 年最会分配资源的就是你。 |
| 6 | 效率型社交达人 | 你用 AI 把活干完，再把省下的时间全拿去社交，理性得让人想给你递一张名片。 |
| 7 | AI 带飞的锦鲤 | AI 替你加班，锦鲤替你转运，你替大家活跃气氛——2026 年你是团队里最不可替代的氛围资源。 |
| 8 | 亲自内卷的苦行僧 | 别人靠 AI 提效、靠玄学减压，你靠自己硬扛，2026 年你没有捷径，全是脚印。 |
| 9 | 闭关开光的卷王 | 你一边拼命一边拜，桌上的摆件比同事还多，2026 年你卷得虔诚，宅得坚定。 |
| 10 | 人间清醒型卷王 | 你卷得明明白白，社交得清清楚楚，不用 AI 也不信命，只信把事说清楚、把人处明白。 |
| 11 | 开过光的卷王 | 你卷得最凶，也拜得最勤，2026 年把「尽人事听天命」执行成了双向冲刺。 |
| 12 | 赛博苦行僧 | 你把自己和 AI 都用到了极限，不社交不迷信，只信下一个版本会更强，2026 年你是沉默的效率怪物。 |
| 13 | 赛博卷王·开光版 | 白天和 AI 并肩作战，深夜对着星盘复盘，2026 年你卷得有科技感，宅得有信仰。 |
| 14 | 人形永动机 | AI 帮你提效，社交给你充电，你把 2026 年过成了四倍速，唯一的问题是：你到底什么时候睡？ |
| 15 | 六边形玄学卷王 | 卷力拉满、AI 满级、社交在线、玄学加持，2026 年你唯一需要鉴定的是：你还是不是人类。 |

16 个人设枚举（`npx vitest run tests/persona-coverage.test.ts --reporter=verbose`）给出每组可达答案、四维分与编号；随机作答 2 万次下各人设占比 3.7%–8.4%，无 undefined、无空文案。

## 4. 验证证据

| 项目 | 命令 | 结果 |
|---|---|---|
| 类型检查 | `npm run typecheck` | 通过 |
| 单元测试 | `npm test` | 12 个文件 79 个用例全部通过 |
| 生产构建 | `npm run build` | `dist/`：index.html 2.82KB、JS 38.69KB（gzip 15.6KB）、CSS 11.27KB（gzip 3.2KB） |
| 单文件构建 | `npm run build:single` | `dist-single/index.html` 52.7KB |
| 端到端 | `npm run test:e2e` | 17 个用例通过：冒烟 9（完整流程、持久化、续答、重置、卡片 1080×1440 JPEG、剪贴板、键盘、reduced-motion）+ 体积检查 2 + 单文件 `file://` 1 + 称号断行 5（375/390px × balance 开/关 + 桌面单行） |
| 截图 | `npm run screenshots` | 3 个用例通过，产物见下 |
| Lighthouse（移动 / 桌面） | `lighthouse` 12，系统 Chrome headless | Performance 100 / Accessibility 100 / Best Practices 100 / SEO 100（FCP 1.1s，LCP 1.2s，TBT 0ms，CLS 0） |

截图（`docs/screenshots/`）：

- 移动 390×844：`mobile-home.png`、`mobile-quiz-q08.png`、`mobile-interlude.png`、`mobile-result-persona-15.png`、`mobile-result-persona-00.png`、`mobile-card-persona-15.jpg`（生成的卡片）、`mobile-card-modal-persona-15.png`
- 桌面 1440×900：`desktop-home.png`、`desktop-quiz-q08.png`、`desktop-interlude.png`、`desktop-result-persona-15.png`、`desktop-result-persona-00.png`、`desktop-card-persona-15.jpg`、`desktop-card-modal-persona-15.png`
- 其它：`card-with-qr-persona-05.jpg`（配置 `VITE_PUBLIC_URL` 后带二维码的卡片）、`smoke-result-mobile-reduced-motion.png`、`bundle-size.json`、`lighthouse-mobile.json`、`lighthouse-desktop.json`、`e2e-report.json`

## 5. 本地预览

```bash
npm install          # 如遇 npm 缓存权限错误，加 --cache /tmp/npm-cache
npm run dev          # http://localhost:5173
npm run build && npm run preview   # 预览生产构建 http://localhost:4173
# 或直接双击 dist-single/index.html
```

## 6. 已知限制与下一步建议

- 未在真实 iOS / Android / 微信设备上手工验证，只用 Chrome 模拟了视口与触摸；Canvas + data URL 长按保存是这三类环境都支持的路径，但建议发布前各真机过一遍。微信对 data URL 长按保存不稳定，弹层已提示「在浏览器打开」。
- 没有 Service Worker，不做离线缓存；安装到主屏幕在 Chrome 108+ / iOS Safari 均可用。
- 分享链接依赖 `VITE_PUBLIC_URL`；未配置时用当前页面地址，`file://` 下省略链接。
- 发布步骤（待 owner 授权）：合并到 `main` → 推送 → 按 README 部署到 GitHub Pages / Vercel / 对象存储，构建时设置 `VITE_PUBLIC_URL` → 真机抽查 → 在微信/朋友圈发一条带卡片的链接验证抓取预览。
- 换成常青版或其它主题：题目与 16 个人设都在 `src/content/`，改 `effects` 后跑 `npm test`，可达性测试会指出哪个人设不可达；品牌名、`TAGLINE`、编号前缀分别在 `src/share/text.ts` 与 `src/core/serial.ts`；视觉 token 在 `src/styles/tokens.css`，印章文字在 `src/ui/stamp.ts`，图标重跑 `npm run icons`。

## 7. 追加修复：窄屏称号的单字孤行（2026-12-19）

问题：结果页 7 字称号在手机上折成「六边形玄学卷 / 王」，末行只剩一个字（见修复前的 `mobile-result-persona-15.png`、`mobile-result-persona-00.png`）。

改法：

1. `.persona-title` 与 `.question` 加 `text-wrap: balance`，`.verdict` / `.prophecy-text` 加 `text-wrap: pretty`（支持的浏览器直接把两行长度拉平）。
2. 兜底：`Persona.titleBreakAfter`（按码点计的语义断点）写进 12 个长称号的内容里，`resultView` 在该处插入 `<br class="title-br">`，CSS 只在 <480px 显示；不支持 balance 的 WebView 也按语义断成「六边形 / 玄学卷王」「原生态 / 待机人类」「赛博卷王· / 开光版」这样的两行，每行 ≥ 2 字。单测校验：375px 下会折行的称号都必须有断点，且断点两侧各 ≥ 2 字、行首不是收尾标点、行尾不是起始标点。
3. 鉴定书卡片上的称号一直是单行（字号 96→56px 自适应），新增单测断言 16 个称号在卡片上都 ≥ 64px，不会碰到下限，不存在折行问题。
4. 新增 `e2e/title-wrap.e2e.test.ts`：用 `Range.getClientRects` 逐字测行，在 375px 与 390px 下分别以「开启 balance」和「强制关闭 balance（纯兜底）」两种方式枚举 16 个称号，断言每行 ≥ 2 字；桌面端断言仍为单行。

验证：`npm test` 79 个单测、`npm run test:e2e` 17 个用例（含新增 5 个）全部通过；`npm run screenshots` 已重拍。

新截图：`docs/screenshots/mobile-result-persona-15.png`、`mobile-result-persona-00.png`（390×844，已覆盖）、新增 `mobile-375-result-persona-15.png`、`mobile-375-result-persona-00.png`（375×812）；`mobile-quiz-q08.png`、`desktop-*` 也因题干启用 balance 而重拍。

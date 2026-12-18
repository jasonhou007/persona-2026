# 「2026 人设鉴定所」设计文档

- 日期：2026-12-19
- 状态：已确认（产品负责人已授权直接交付，本文档由开发者整理并自查）
- 范围：纯前端、移动优先的中文网页应用；MVP 一次做完

## 1. 目标与非目标

### 目标

1. 用户在 1 分钟内答完 15 道单选题，得到一个「2026 年度人设」结果页。
2. 结果页足够好看、足够好笑，让用户愿意生成「年度人设鉴定书」卡片并晒出去。
3. 传播闭环：结果页 → 保存/分享卡片或文字 → 朋友打开链接跟着测。
4. 纯静态站点，无后端、无账号、无上报；`dist/` 双击即玩（额外提供单文件构建）。

### 非目标（本期不做）

- 账号体系、手机号、微信授权、任何统计上报、Cookie。
- 真实的迷信断言、付费、排行榜、多人对比。
- Service Worker / 离线缓存（见 §9.3 的决定与理由）。
- 国际化、深色模式（「鉴定书」视觉固定为纸感浅色）。

## 2. 关键决定（未指定细节的自主决定，摘要）

| 议题 | 决定 | 理由 |
|---|---|---|
| 框架 | 原生 TypeScript，不引入 React/Preact/Svelte | 四个界面、状态极简；首屏 JS 体积最小、依赖最少 |
| 四维展示 | 横向条形（meter 风格 + 两极标签），不用雷达图 | 4 个类别的「量」比较，条形最易读；dataviz 规则：单系列同色、细条、端点 4px 圆角、数值在条尾 |
| 编号格式 | `RS-2026-XXXX`，`XXXX` 为 4 位大写十六进制（数字部分 `2026XXXX` 共 8 位） | 规格示例为 `RS-2026-8A3F`；首字符 = 人设序号（16 人设恰好 4 bit），后 3 位 = 答案指纹 |
| 最搭人设 | 四维完全相反的那个人设（序号 = 15 − 本人序号） | 互补最自然、最好笑，且 16 人设两两配对无遗漏 |
| 阈值 | 每维归一化到 0–100，阈值固定 50，`≥ 50` 为高 | 简单、可解释；单测枚举保证 16 个组合全部可达 |
| 二维码 | 构建时由 `VITE_PUBLIC_URL` 生成模块矩阵写入 `src/generated/qr.ts`，运行时只画方块 | 运行时零 QR 库；未配置则导出 `null`，卡片不画 |
| 卡片导出 | Canvas 2D 绘制 1080×1440，导出 JPEG（质量 0.92）data URL，在弹层里以 `<img>` 展示供长按保存 | 不依赖 html2canvas/foreignObject；iOS Safari、Android Chrome、微信 WebView 都支持 data URL 图片长按 |
| PWA | manifest + PNG 图标（180/192/512 + maskable 512）+ theme-color，不写 Service Worker | Chrome 108+（Android）/112+（桌面）安装已不要求 SW；iOS 「添加到主屏幕」只需 manifest + apple-touch-icon |
| 单文件构建 | 独立配置 `vite.config.single.ts` + `vite-plugin-singlefile`，输出 `dist-single/` | 主构建保持可缓存的多文件；单文件用于「双击即玩」 |
| 作答进度 | 作答过程中实时写入 localStorage，首页出现「继续答题（第 N 题）」 | 防止误刷新丢答案；成本极低 |
| 微信保存 | 弹层内提示「微信内如无法长按保存，请点右上角 › 在浏览器打开」 | 纯静态无法提供 https 图片地址，微信对 data URL 长按保存支持不稳定 |

## 3. 架构

### 3.1 分层

```
index.html                      元信息、OG、manifest、图标、noscript
public/                         manifest.webmanifest、icons/*.png、og.png、favicon.svg
src/
  main.ts                       入口：读存储 → 构建初始状态 → mount(app)
  app.ts                        状态机 + 事件绑定（唯一有副作用的 UI 模块）
  config.ts                     PUBLIC_URL（来自 VITE_PUBLIC_URL）
  core/                         纯函数，无 DOM
    types.ts                    Dimension、Question、Persona、Assessment 等类型
    scoring.ts                  answers → 四维分（0–100）
    persona.ts                  四维分 → 人设
    serial.ts                   answers → RS-2026-XXXX
    assessment.ts               answers → Assessment（组合上面三者）
    storage.ts                  localStorage 读写 + 校验 + 降级（可注入 Storage）
  content/                      纯数据
    dimensions.ts               四维元信息（名称、两极标签、说明）
    questions.ts                15 道题 + 2 段过场文案
    personas.ts                 16 个人设
  ui/                           返回 HTML 字符串的视图 + 少量 DOM 工具
    views/home.ts  views/quiz.ts  views/interlude.ts  views/result.ts
    dimensions.ts               四维条形图 HTML（dataviz 规则）
    stamp.ts                    印章 SVG
    icons.ts                    其它内联 SVG 图标
    dom.ts                      el/h/escapeHtml/focus 等工具
    toast.ts                    轻提示
  share/
    card.ts                     drawCard(ctx, assessment, options) —— 只画，不碰页面
    card-layout.ts              纯函数：文本换行、字号自适应
    card-render.ts              创建 canvas → drawCard → data URL（需要 DOM）
    text.ts                     buildShareText(result, { url }) 纯函数
    share.ts                    navigator.share / 剪贴板 / 下载 的特性检测与降级
  generated/qr.ts               构建脚本生成（gitignore），QR_MATRIX: boolean[][] | null
  styles/                       tokens.css、base.css、components.css、animations.css
scripts/
  gen-qr.mjs                    生成 src/generated/qr.ts
  gen-icons.mjs                 用 Playwright 把 SVG 印章渲染成 PNG 图标与 og.png
docs/
  superpowers/specs/            本文档
  superpowers/plans/            实现计划
  screenshots/                  验证截图
test-utils/                     仅测试使用：人设策略向量、假 Storage
tests/                          Vitest 单元测试（与 src 同构的目录）
e2e/                            Playwright 冒烟测试与截图（vitest e2e 项目）
```

### 3.2 状态机

```ts
type Screen =
  | { name: 'home' }
  | { name: 'quiz'; index: number }            // 0..14
  | { name: 'interlude'; afterQuestion: 5 | 10 }
  | { name: 'result'; assessment: Assessment }

interface AppState {
  screen: Screen;
  answers: (number | undefined)[];             // 长度恒为 15
  savedResult: StoredResult | null;            // 上次完成的结果
  inProgress: Progress | null;                 // 未完成的进度
  storageOk: boolean;                          // localStorage 是否可写
}
```

流转：

- 首页「开始鉴定」/「重新鉴定」→ 清空作答 → `quiz{0}`。
- 首页「继续答题（第 N 题）」→ `quiz{N}`。
- 首页「查看上次结果」→ `result{assess(savedResult.answers)}`。
- 答题：点选项 → 记录答案、写进度 → 若 index ∈ {4, 9}（第 5/10 题）→ `interlude`；若 index = 14 → 写结果、清进度 → `result`；否则 → `quiz{index+1}`。
- 过场「继续」→ `quiz{afterQuestion}`。
- 答题「上一题」→ `quiz{index-1}`（第 1 题时回到首页，保留进度）。
- 结果页「再测一次」→ 清结果与进度 → `quiz{0}`。
- 结果页「回到首页」→ `home`。

### 3.3 组件（视图）

| 视图 | 内容 | 无障碍 |
|---|---|---|
| Home | 品牌印章 + 「2026 人设鉴定所」；一句话介绍；主按钮（开始鉴定 / 查看上次结果）；次按钮（重新鉴定 / 继续答题）；隐私说明 | 按钮真实 `<button>`；标题 `h1` |
| Quiz | 顶部：退出到首页的「‹ 上一题」、进度文字「第 N 题 / 共 15 题」、进度条；题目 `h2`；四个选项按钮（甲乙丙丁）；键盘 1–4 快捷键 | 选项 `button[aria-pressed]`；切换题目后焦点移到题目标题（`tabindex=-1`） |
| Interlude | 「鉴定进度 1/3」、一句过场、「继续」 | `role=status` |
| Result | 称号 `h1`、判词、说明书 `<ol>`、四维条形图、2027 预言、最搭人设、编号、印章动画、操作区 | 结果标题容器 `aria-live=polite`；条形图为文字直标，装饰部分 `aria-hidden` |
| CardModal | `<img>` 卡片预览、保存/下载按钮、长按提示、关闭 | `role=dialog aria-modal`，Esc 关闭，焦点陷阱 |
| Toast | 复制成功/失败等轻提示 | `role=status` |

### 3.4 视觉系统

- 纸：`--paper #f4eee3`（页面）、`--paper-2 #fbf7ef`（卡片）
- 墨：`--ink #1f1b17`（对纸 14.8:1）、`--ink-2 #5a524a`（次要文字，对纸 6.6:1）、`--ink-3 #8a8177`（3.3:1，仅装饰，不用于文字）
- 朱：`--seal #b3362b`（对纸 5.2:1，白字在其上 6.0:1）、`--seal-deep #8f2a21`、`--seal-soft #ecd9cf`（条形轨道，朱色对其 4.4:1）
- 线：`--line #d8cdbb`、`--line-2 #e9e1d2`
- 字体：标题 `"Songti SC","STSong","Noto Serif CJK SC","Source Han Serif SC","SimSun",serif`；正文 `-apple-system,BlinkMacSystemFont,"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC",sans-serif`。不加载网络字体。
- 布局：移动优先；内容列最大宽 560px，桌面居中；纸卡双线边框（证书感）。
- 动效：印章「盖下」（scale 2.2→1，rotate −25°→−12°，520ms，延迟 700ms）；条形从 0 增长；题目切换淡入。`prefers-reduced-motion: reduce` 时全部关闭并直接呈现最终状态。
- 长称号断行：称号与题干用 `text-wrap: balance` 让多行长度接近；375px 下放不进一行的称号（≥ 约 6.3 个全角字）在内容里标注语义断点 `titleBreakAfter`，视图在该处插入只在 <480px 生效的 `<br class="title-br">`，作为不支持 balance 的 WebView 的兜底，保证每行 ≥ 2 字。鉴定书卡片上的称号始终单行，字号在 96→56px 间自适应。e2e 在 375px 与 390px 下分别以开启/关闭 balance 两种方式枚举 16 个称号，断言没有单字行。
- 对比度（已用 dataviz 校验脚本的 `contrast()` 计算）：正文 ≥ 4.5:1；条形标记对纸面 ≥ 3:1（朱色 5.2:1，对轨道 4.4:1）。

## 4. 数据模型

```ts
type Dimension = 'grind' | 'ai' | 'social' | 'mystic';

interface DimensionMeta {
  id: Dimension;
  name: string;          // 卷力
  lowLabel: string;      // 摸鱼
  highLabel: string;     // 内卷
  hint: string;          // 一句解释
}

interface QuestionOption {
  text: string;
  effects: Partial<Record<Dimension, number>>;   // 取值 {-2,-1,1,2}，至少一项
}

interface Question {
  id: string;            // 'q01'..'q15'
  topic: string;         // 主题标签（工作与学习 / AI 工具 / ...）
  text: string;
  options: [QuestionOption, QuestionOption, QuestionOption, QuestionOption];
}

interface Interlude { afterQuestion: 5 | 10; text: string; }

interface Persona {
  id: string;            // 'p00'..'p15'
  index: number;         // 0..15 = grind*8 + ai*4 + social*2 + mystic（1 = 高）
  title: string;         // 称号
  verdict: string;       // 判词（一句）
  manual: [string, string, string];   // 人设说明书 3 条
  prophecy: string;      // 2027 一句预言
  bestMatchId: string;   // 最搭人设
}

type DimensionScores = Record<Dimension, number>;   // 0..100 整数

interface Assessment {
  answers: number[];
  scores: DimensionScores;
  persona: Persona;
  serial: string;        // 'RS-2026-XXXX'
}

interface StoredResult { v: 1; answers: number[]; completedAt: string; }   // localStorage: persona2026.v1.result
interface Progress { v: 1; index: number; answers: number[]; }             // localStorage: persona2026.v1.progress
```

## 5. 计分规则

1. 原始分：`raw_d = Σ effects_d(第 i 题所选选项)`。
2. 区间：对每维由题库推出三个数——`min_d = Σ_i min_options effects_d`，`max_d = Σ_i max_options effects_d`，`mid_d = Σ_i (该题四个选项 effects 之和 / 4)`，即「全部选项随机作答」的期望原始分（不手填）。
3. 归一化（分段线性）：`raw ≥ mid` 时 `score = 50 + 50·(raw − mid)/(max − mid)`；`raw < mid` 时 `score = 50 − 50·(mid − raw)/(mid − min)`；四舍五入并夹到 `[0, 100]`。这样 50 分恰好代表「随机作答的平均水平」，各维度的高/低比例天然接近一半一半。
4. 阈值：每维 50；`high_d = score_d ≥ 50`。
5. 人设：`index = grind·8 + ai·4 + social·2 + mystic`，取 `personas[index]`。
6. 稳定性：同一组答案永远得到同一结果（纯函数、无随机）。
7. 可达性保证：单测用 16 个「贪心策略向量」（对每维取高/低，逐题选加权和最大的选项）验证 16 个人设全部可达；另用 2 万组随机答案验证每个人设出现频率在 2%–12% 之间（实测 3.7%–8.4%）。

编号：`fnv1a(答案串 "0123...")` → 取低 12 位 → `hex = (persona.index << 12) | (hash & 0xFFF)` → 大写 4 位 → `RS-2026-${hex}`。

## 6. 内容大纲

### 6.1 四维

| 维度 | 低端 | 高端 | 说明 |
|---|---|---|---|
| 卷力 grind | 摸鱼 | 内卷 | 对工作/学习的推进力 |
| 人机含量 ai | 亲力亲为 | AI 满级 | 对 AI 工具的依赖程度 |
| 社交电量 social | 飞行模式 | 满电在线 | 社交的欲望与续航 |
| 玄学指数 mystic | 只信自己 | 水逆退散 | 对运势、仪式、锦鲤的信任度 |

### 6.2 题目主题（15 题）

| # | 主题 | 题目方向 | 触及维度 |
|---|---|---|---|
| 1 | 作息 | 早上闹钟响了你先干什么 | 卷力、社交 |
| 2 | 工作 | 群里丢来一个任务你怎么接 | 卷力、人机、社交 |
| 3 | AI 工具 | 写东西卡住了第一反应 | 人机、卷力 |
| 4 | AI 工具 | 近一个月用 AI 的频率 | 人机 |
| 5 | 社交 | 周五晚朋友约你出门 | 社交 |
| — | 过场 | 鉴定进度 1/3 ·「初步判断，你不是机器人。」 | |
| 6 | 周末 | 周末完全没有安排 | 社交、卷力 |
| 7 | 消费 | 大促那天你怎么买 | 玄学、卷力、社交 |
| 8 | 存钱 | 你怎么管钱 | 卷力、人机、玄学 |
| 9 | 玄学 | 对「水逆」的态度 | 玄学 |
| 10 | 工作 | 重要日子（面试/答辩/大考前） | 玄学、卷力 |
| — | 过场 | 鉴定进度 2/3 ·「人设轮廓已经出现，请勿中途逃跑。」 | |
| 11 | 作息 | 手机日均屏幕时间 | 人机、卷力、社交 |
| 12 | AI 工具 | 群里在聊一个你不懂的新工具 | 人机、卷力 |
| 13 | 年度情绪 | 2026 年你的整体情绪 | 玄学、社交、卷力 |
| 14 | 作息 | 假期最后一晚你在干嘛 | 卷力、社交、玄学 |
| 15 | 展望 | 2027 年你给自己定的目标 | 卷力、人机、社交、玄学 |

选项标号用「甲 / 乙 / 丙 / 丁」。题目与文案全部原创，贴近 2026 年中国都市年轻人的生活，不使用可能过时的网络热梗。

### 6.3 16 个人设（称号 + 判词）

| 序号 | 卷力 | 人机 | 社交 | 玄学 | 称号 | 判词 |
|---|---|---|---|---|---|---|
| 0 | 低 | 低 | 低 | 低 | 原生态待机人类 | 不卷、不社交、不靠 AI 也不信命，2026 年你把自己活成了一台超长待机的功能机，信号不多，但从不死机。 |
| 1 | 低 | 低 | 低 | 高 | 转发锦鲤的隐士 | 你的社交电量常年底部 20%，但水逆期间该转的锦鲤一条没落，隐居也隐得很有仪式感。 |
| 2 | 低 | 低 | 高 | 低 | 人间清醒社交咖 | 局局都到、班照上、账算得比谁都清，你是朋友圈里最会玩、也最不容易被忽悠的那个。 |
| 3 | 低 | 低 | 高 | 高 | 行走的锦鲤本鲤 | 别人转发锦鲤，你就是那条锦鲤：不卷、不靠 AI，靠脸熟和好运气把 2026 年混得风生水起。 |
| 4 | 低 | 高 | 低 | 低 | AI 饲养的快乐宅 | 你把生活外包给 AI 的程度已经接近甲方，但你宅得清醒、不迷信，只信提示词写得好不好。 |
| 5 | 低 | 高 | 低 | 高 | 赛博锦鲤 | 你让 AI 干活、让锦鲤转运，自己负责躺平，2026 年最会分配资源的就是你。 |
| 6 | 低 | 高 | 高 | 低 | 效率型社交达人 | 你用 AI 把活干完，再把省下的时间全拿去社交，理性得让人想给你递一张名片。 |
| 7 | 低 | 高 | 高 | 高 | AI 带飞的锦鲤 | AI 替你加班，锦鲤替你转运，你替大家活跃气氛——2026 年你是团队里最不可替代的氛围资源。 |
| 8 | 高 | 低 | 低 | 低 | 亲自内卷的苦行僧 | 别人靠 AI 提效、靠玄学减压，你靠自己硬扛，2026 年你没有捷径，全是脚印。 |
| 9 | 高 | 低 | 低 | 高 | 闭关开光的卷王 | 你一边拼命一边拜，桌上的摆件比同事还多，2026 年你卷得虔诚，宅得坚定。 |
| 10 | 高 | 低 | 高 | 低 | 人间清醒型卷王 | 你卷得明明白白，社交得清清楚楚，不用 AI 也不信命，只信把事说清楚、把人处明白。 |
| 11 | 高 | 低 | 高 | 高 | 开过光的卷王 | 你卷得最凶，也拜得最勤，2026 年把「尽人事听天命」执行成了双向冲刺。 |
| 12 | 高 | 高 | 低 | 低 | 赛博苦行僧 | 你把自己和 AI 都用到了极限，不社交不迷信，只信下一个版本会更强，2026 年你是沉默的效率怪物。 |
| 13 | 高 | 高 | 低 | 高 | 赛博卷王·开光版 | 白天和 AI 并肩作战，深夜对着星盘复盘，2026 年你卷得有科技感，宅得有信仰。 |
| 14 | 高 | 高 | 高 | 低 | 人形永动机 | AI 帮你提效，社交给你充电，你把 2026 年过成了四倍速，唯一的问题是：你到底什么时候睡？ |
| 15 | 高 | 高 | 高 | 高 | 六边形玄学卷王 | 卷力拉满、AI 满级、社交在线、玄学加持，2026 年你唯一需要鉴定的是：你还是不是人类。 |

最搭人设 = 序号 `15 − index` 的人设（四维全反）。说明书 3 条与 2027 预言在 `src/content/personas.ts` 中按同样语气撰写（自嘲、亲切、好笑不刻薄；预言用娱乐口吻，如「建议」「大概率」「不保证」）。

### 6.4 内容红线（单测 `content.test.ts` 以词表检查）

不出现：政治相关词、色情词、地域/性别/年龄歧视与外貌羞辱词、疾病名、真实品牌/产品名、真实人物姓名；预言不得出现「一定」「必定」「肯定」等绝对断言。

## 7. 分享

### 7.1 文字

`buildShareText(assessment, { url })`：

```
我在「2026 人设鉴定所」被鉴定为：{称号}
{判词}
编号 {serial} · 最搭人设：{最搭称号}
15 道题 · 1 分钟 · 测你的 2026 年度人设
{url}（仅当 url 存在）
```

`url` 来源：`VITE_PUBLIC_URL`（去掉末尾斜杠）→ 否则 `location.protocol` 为 http/https 时取 `location.origin + location.pathname` → 否则省略。

### 7.2 卡片

- 尺寸 1080×1440（3:4），Canvas 2D，导出 `image/jpeg` 0.92 的 data URL。
- 版式（自上而下）：双线边框 → 品牌「2026 人设鉴定所」→ 标题「年度人设鉴定书」→ 称号（宋体，字号自适应一行）→ 判词（换行 ≤ 3 行）→ 四维条形（与页面同一数据）→ 「2027 年一句预言」→ 「最搭人设」→ 编号 → 印章（右上，旋转 −12°）→ 底部一句话 + 二维码（右下，仅当配置了 `VITE_PUBLIC_URL`）。
- 字体全部使用系统字体栈；无外部图片。
- `drawCard(ctx, assessment, options)` 不访问页面 DOM；`renderCardDataUrl` 负责创建 canvas。

### 7.3 分享动作

- 「生成鉴定书」→ 弹层展示 `<img src=dataURL>`；「保存图片」尝试 `<a download>`；提示长按保存；微信提示「在浏览器打开」。
- 「复制结果」→ `navigator.clipboard.writeText`，失败回退 `execCommand('copy')`，再失败则弹层展示文字供手动复制。
- 「分享」仅在 `navigator.share` 存在时显示，优先 `share({ files })` 分享图片，失败回退 `share({ text })`。

## 8. 存储与隐私

- 只用 localStorage，键名 `persona2026.v1.result` / `persona2026.v1.progress`；无 Cookie、无网络请求、无上报。
- 读取时校验结构（版本、答案长度、取值范围），非法即忽略并删除；结果页上的人设文案永远由答案重新推导，不信任存储里的文字。
- localStorage 不可用（隐私模式/配额/被禁用）：捕获异常，应用以内存态运行，结果页提示「本次结果无法保存在本机」。

## 9. 错误处理

| 场景 | 处理 |
|---|---|
| 存储损坏/版本不符 | 忽略并清除，按首次使用处理 |
| 存储不可写 | 内存态运行 + 结果页提示 |
| Canvas/toDataURL 抛错 | 隐藏保存入口并提示「可复制文字结果分享」 |
| 剪贴板不可用 | 回退 execCommand，再回退到可手动复制的文字弹层 |
| Web Share 不可用/用户取消 | 不显示入口 / 取消不报错；非取消错误回退复制 |
| 减少动效偏好 | 关闭印章与条形动画，直接呈现 |
| JS 被禁用 | `<noscript>` 显示说明文字 |

## 10. 性能

- 无运行时依赖；预估首屏 JS（gzip）< 60KB，目标 < 150KB；e2e 中以脚本断言 `dist/assets/*.js` gzip 总量 < 150KB。
- 图标与插画均为内联 SVG / Canvas 自绘；无网络字体；无 CDN 脚本。
- 构建目标 `es2018`，兼容微信内置浏览器与 iOS Safari。

## 11. PWA 与元信息

- `public/manifest.webmanifest`：name「2026 人设鉴定所」、short_name「人设鉴定所」、start_url `./`、display standalone、background/theme = 纸色、icons 192/512/maskable 512。
- `scripts/gen-icons.mjs` 用 Playwright 把印章 SVG 渲染为 180/192/512（含 maskable）PNG，提交到 `public/icons/`；同时生成 1200×630 的 `og.png`。
- `index.html`：title「2026 人设鉴定所 · 测你的年度人设」、description、`og:title/description/type/locale/image`、`twitter:card`、theme-color、apple-touch-icon、manifest。
- `og:image`/`og:url` 在配置了 `VITE_PUBLIC_URL` 时通过一个极小的 `transformIndexHtml` 插件改成绝对地址，否则保持相对路径。

## 12. 测试策略

| 层 | 工具 | 覆盖 |
|---|---|---|
| 单元 | Vitest | 计分归一化与极值；16 人设可达（策略向量 + 随机分布）；编号格式/确定性/人设位；存储校验/损坏/不可用降级；分享文字；内容完整性（15 题 × 4 选项、16 人设字段齐全、最搭互指、红线词表）；视图 HTML（首页/答题/过场/结果/四维）；卡片绘制（mock ctx 记录调用）、文本换行与字号自适应 |
| 冒烟 | Playwright（系统 Chrome） | 对生产构建完整走 15 题：结果页出现、四维与编号存在、localStorage 写入、「再测一次」重置 |
| 截图 | Playwright | 首页、答题中间页、过场、结果页 ×2 人设、卡片图；移动 390×844 与桌面 1440×900 各一组 → `docs/screenshots/` |
| 体积 | 脚本断言 | 首屏 JS gzip < 150KB |
| Lighthouse | 尝试运行 | 移动端 Performance / Accessibility ≥ 90；无法运行则在报告中说明 |

## 13. 自查

- 无占位符：所有未指定细节均在 §2 给出决定。
- 无矛盾：编号示例（`RS-2026-8A3F`）与「8 位」的解释统一为数字部分 8 位；「最搭人设」定义与 16 人设表一致（两两配对）。
- 无歧义：作答→过场→结果的状态流转、存储键名、阈值、卡片尺寸均已写明具体值。

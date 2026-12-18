import type { Interlude, Question } from '../core/types';

// 15 道题。effects 的取值 {-2,-1,1,2}；分数按「随机作答的平均水平 = 50」归一化（见 core/scoring.ts）。
export const QUESTIONS: Question[] = [
  {
    id: 'q01',
    topic: '作息',
    text: '早上闹钟响了，你的第一反应是？',
    options: [
      { text: '立刻起床，边刷牙边把今天的任务在脑子里过一遍', effects: { grind: 2 } },
      { text: '先摸手机把没回的消息回一遍，别的出门再说', effects: { social: 1, grind: -1 } },
      { text: '再睡十分钟，第三个闹钟才是真的', effects: { grind: -1 } },
      { text: '闭眼盘算今天能不能请假', effects: { grind: -2 } },
    ],
  },
  {
    id: 'q02',
    topic: '工作与学习',
    text: '领导或老师在群里丢来一个任务，你会？',
    options: [
      { text: '五分钟内回「收到」，然后立刻开工', effects: { grind: 2 } },
      { text: '先回「收到」，再把能交给 AI 的部分先丢给 AI', effects: { ai: 1, grind: 1 } },
      { text: '先在群里问问有没有人想一起扛', effects: { social: 1, grind: -1 } },
      { text: '等到截止前两小时再处理，反正来得及', effects: { grind: -2 } },
    ],
  },
  {
    id: 'q03',
    topic: 'AI 工具',
    text: '写东西卡住了，你的第一反应是？',
    options: [
      { text: '打开 AI 工具，让它先出三版我来挑', effects: { ai: 2 } },
      { text: '自己先硬写，实在不行再让 AI 润色', effects: { ai: 1, grind: 1 } },
      { text: '把以前的旧稿翻出来改一改', effects: { ai: -1 } },
      { text: '去倒杯水，等灵感自己回来', effects: { ai: -1, grind: -1 } },
    ],
  },
  {
    id: 'q04',
    topic: 'AI 工具',
    text: '过去一个月，你用 AI 工具的频率是？',
    options: [
      { text: '几乎每天，它已经是我最熟的同事', effects: { ai: 2 } },
      { text: '一周几次，主要让它总结和润色', effects: { ai: 1 } },
      { text: '别人推荐了才试一下', effects: { ai: -1 } },
      { text: '几乎不用，我更信自己动手', effects: { ai: -2 } },
    ],
  },
  {
    id: 'q05',
    topic: '社交',
    text: '周五晚上朋友约你出门，你的真实反应是？',
    options: [
      { text: '立刻开始想穿什么', effects: { social: 2 } },
      { text: '问清楚还有谁去，大概率会去', effects: { social: 1 } },
      { text: '心动，但想起这一周的班，还是婉拒了', effects: { social: -1 } },
      { text: '周五晚上是我的独处充电夜，不去', effects: { social: -2 } },
    ],
  },
  {
    id: 'q06',
    topic: '周末',
    text: '周末完全没有安排，你会？',
    options: [
      { text: '约人出门，一个人的周末等于浪费', effects: { social: 2 } },
      { text: '趁机把上周没干完的活干完，再学点新东西', effects: { grind: 2, social: -1 } },
      { text: '在家躺着，手机刷到没电为止', effects: { grind: -1, social: -1 } },
      { text: '一个人出门，公园、咖啡馆或书店待一下午', effects: { social: -1 } },
    ],
  },
  {
    id: 'q07',
    topic: '消费',
    text: '购物节大促那天，你的状态是？',
    options: [
      { text: '提前两周做攻略，零点准时下单', effects: { grind: 1 } },
      { text: '跟朋友拼单，买什么不重要，热闹重要', effects: { social: 1 } },
      { text: '先看看今天的运势，再决定要不要下单', effects: { mystic: 2 } },
      { text: '东西早就买齐了，大促与我无关', effects: { mystic: -1 } },
    ],
  },
  {
    id: 'q08',
    topic: '存钱',
    text: '关于存钱，你的 2026 年度状况是？',
    options: [
      { text: '发工资先转存，账记到小数点后两位', effects: { grind: 2 } },
      { text: '交给记账 App 和 AI 帮我盯着，我只负责不花超', effects: { ai: 1 } },
      { text: '想存，但月底总是「意外」清零，可能是最近财运不太好', effects: { mystic: 1, grind: -1 } },
      { text: '钱是用来花的，存钱这事明年再说', effects: { grind: -1 } },
    ],
  },
  {
    id: 'q09',
    topic: '玄学',
    text: '朋友说最近「水逆」，你的态度是？',
    options: [
      { text: '信，水逆期间重要的事我都不签', effects: { mystic: 2 } },
      { text: '半信半疑，但转发一下也不亏', effects: { mystic: 1 } },
      { text: '不信，但我尊重别人的信仰', effects: { mystic: -1 } },
      { text: '运势文案都是冷读术，我可以给你讲讲原理', effects: { mystic: -2 } },
    ],
  },
  {
    id: 'q10',
    topic: '工作与学习',
    text: '面试、答辩或大考前一晚，你会？',
    options: [
      { text: '早就准备好了，再模拟演练三遍', effects: { grind: 2 } },
      { text: '准备归准备，还是会挑个幸运色穿上', effects: { mystic: 1, grind: 1 } },
      { text: '拜一下，转发一条锦鲤，就当复习了', effects: { mystic: 2 } },
      { text: '什么都不做，到时候临场发挥', effects: { grind: -2 } },
    ],
  },
  {
    id: 'q11',
    topic: '作息',
    text: '2026 年你的手机日均屏幕使用时间大概是？',
    options: [
      { text: '十小时以上，大半在刷群聊和短视频', effects: { social: 1, grind: -1 } },
      { text: '八小时左右，工作文档和 AI 对话框都开着', effects: { ai: 1, grind: 1 } },
      { text: '五小时以内，够用就行', effects: { ai: -1, social: -1, grind: 1 } },
      { text: '我把统计关了，眼不见为净', effects: { grind: -1 } },
    ],
  },
  {
    id: 'q12',
    topic: 'AI 工具',
    text: '群里在聊一个你不太懂的新工具，你会？',
    options: [
      { text: '当晚就注册试用，第二天在群里发使用心得', effects: { ai: 2, grind: 1 } },
      { text: '先收藏，等有空了研究', effects: { ai: 1 } },
      { text: '看大家讨论，先不折腾', effects: { ai: -1 } },
      { text: '又来新工具？我手上的方法够用了', effects: { ai: -2 } },
    ],
  },
  {
    id: 'q13',
    topic: '年度情绪',
    text: '如果用一个词形容你的 2026，最接近的是？',
    options: [
      { text: '充实，像跑了一场没终点的马拉松', effects: { grind: 1 } },
      { text: '起伏，全靠朋友把我捞起来', effects: { social: 2 } },
      { text: '平淡，运势说今年「宜蛰伏」', effects: { mystic: 1, social: -1 } },
      { text: '麻木，偶尔想辞职去看海', effects: { grind: -2 } },
    ],
  },
  {
    id: 'q14',
    topic: '作息',
    text: '假期最后一晚，你通常在？',
    options: [
      { text: '焦虑到失眠，把明天的衣服和日程提前摆好', effects: { grind: 1 } },
      { text: '补作业或补工作到凌晨', effects: { grind: 2, social: -1 } },
      { text: '约朋友吃最后一顿，假期要有仪式感', effects: { social: 2 } },
      { text: '做个冥想、看看明日运势，早点睡', effects: { mystic: 2, grind: -1 } },
    ],
  },
  {
    id: 'q15',
    topic: '展望',
    text: '2027 年，你给自己定的目标是？',
    options: [
      { text: '升职加薪考证上岸，一个都不能少', effects: { grind: 2, social: -1 } },
      { text: '把 AI 用明白，让它替我干一半的活', effects: { ai: 2 } },
      { text: '多认识有趣的人，少待在家里', effects: { social: 2 } },
      { text: '希望宇宙对我好一点，我负责保持善良', effects: { mystic: 2 } },
    ],
  },
];

export const INTERLUDES: Interlude[] = [
  { afterQuestion: 5, text: '鉴定进度 1/3：初步判断，你不是机器人。' },
  { afterQuestion: 10, text: '鉴定进度 2/3：人设轮廓已经出现，请勿中途逃跑。' },
];

export const QUESTION_COUNT = QUESTIONS.length;

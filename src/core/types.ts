export type Dimension = 'grind' | 'ai' | 'social' | 'mystic';
export const DIMENSIONS = ['grind', 'ai', 'social', 'mystic'] as const;
export type DimensionScores = Record<Dimension, number>;

/** 完整答案：每题所选选项的下标（0..3）。 */
export type Answers = number[];
/** 作答中的答案，未答的题为 undefined。 */
export type PartialAnswers = (number | undefined)[];

export interface QuestionOption {
  text: string;
  /** 各维度增减分，取值 {-2,-1,1,2}，至少一项。 */
  effects: Partial<Record<Dimension, number>>;
}

export interface Question {
  id: string;
  topic: string;
  text: string;
  options: [QuestionOption, QuestionOption, QuestionOption, QuestionOption];
}

/** 答完第 afterQuestion 题后展示的一句过场文案。 */
export interface Interlude {
  afterQuestion: 5 | 10;
  text: string;
}

export interface Persona {
  id: string;
  /** 0..15 = 卷力·8 + 人机·4 + 社交·2 + 玄学（高 = 1） */
  index: number;
  title: string;
  /** 窄屏上在第几个字符（按码点计）之后断行，避免长称号留下单字孤行；短称号不设。 */
  titleBreakAfter?: number;
  verdict: string;
  manual: [string, string, string];
  prophecy: string;
  bestMatchId: string;
}

export interface Assessment {
  answers: Answers;
  scores: DimensionScores;
  persona: Persona;
  serial: string;
}

export interface StoredResult {
  v: 1;
  answers: Answers;
  completedAt: string;
}

export interface Progress {
  v: 1;
  /** 下一题的下标，answers 的长度恒等于 index。 */
  index: number;
  answers: Answers;
}

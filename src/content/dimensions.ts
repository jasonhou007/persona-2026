import type { Dimension } from '../core/types';

export interface DimensionMeta {
  id: Dimension;
  name: string;
  lowLabel: string;
  highLabel: string;
  hint: string;
}

export const DIMENSION_ORDER: Dimension[] = ['grind', 'ai', 'social', 'mystic'];

export const DIMENSION_META: Record<Dimension, DimensionMeta> = {
  grind: { id: 'grind', name: '卷力', lowLabel: '摸鱼', highLabel: '内卷', hint: '对工作和学习的推进力' },
  ai: { id: 'ai', name: '人机含量', lowLabel: '亲力亲为', highLabel: 'AI 满级', hint: '对 AI 工具的依赖程度' },
  social: { id: 'social', name: '社交电量', lowLabel: '飞行模式', highLabel: '满电在线', hint: '社交的欲望与续航' },
  mystic: { id: 'mystic', name: '玄学指数', lowLabel: '只信自己', highLabel: '水逆退散', hint: '对运势和仪式的信任度' },
};

/**
 * constants.js - 前后端共享常量（唯一事实来源）
 *
 * 前端通过 `npm run build` 生成 public/js/constants.js，
 * 后端直接从本文件 import，避免两侧硬编码漂移。
 */

// 六方向偏移量（立方坐标 q, r, s）
export const HEX_DIRS = [
  { q: 1, r: -1, s: 0 },
  { q: 1, r: 0, s: -1 },
  { q: 0, r: 1, s: -1 },
  { q: -1, r: 1, s: 0 },
  { q: -1, r: 0, s: 1 },
  { q: 0, r: -1, s: 1 },
];

// 玩家颜色配置
export const PLAYER_COLORS = [
  { name: '红方', color: '#e74c3c', light: '#fadbd8', dark: '#922b21' },
  { name: '蓝方', color: '#3498db', light: '#d4e6f1', dark: '#1a5276' },
  { name: '绿方', color: '#27ae60', light: '#d5f5e3', dark: '#1e8449' },
  { name: '紫方', color: '#8e44ad', light: '#e8daef', dark: '#6c3483' },
  { name: '橙方', color: '#e67e22', light: '#fdebd0', dark: '#af601a' },
  { name: '青方', color: '#16a085', light: '#d1f2eb', dark: '#0e6655' },
];

// 不同人数对应的玩家位置
export const PLAYER_POSITIONS = {
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 4],
  6: [0, 1, 2, 3, 4, 5],
};

// 六个母区中心坐标（由棋盘几何得出）
export const ZONE_CENTERS = [
  { q: -3, r: -3 },  // home_0
  { q: -6, r: 3 },   // home_1
  { q: -3, r: 6 },   // home_2
  { q: 3, r: 3 },    // home_3
  { q: 6, r: -3 },   // home_4
  { q: 3, r: -6 },   // home_5
];

// 地形配色（渲染与图例共用）
export const TERRAIN_COLORS = {
  normal:     { color: '#2a2a3e', border: '#3a3a52' },
  teleporter: { color: '#6c3483', border: '#a569bd' },
  obstacle:   { color: '#4a4a5e', border: '#6a6a7e' },
  speed:      { color: '#7d6608', border: '#f1c40f' },
  ice:        { color: '#1a5276', border: '#5dade2' },
  collapse:   { color: '#7e5109', border: '#e67e22' },
};

// 棋子类型（图标与描述）
export const PIECE_TYPES_UI = {
  pawn:     { name: '兵',   icon: '●', desc: '基础移动和跳跃' },
  assassin: { name: '刺客', icon: '◆', desc: '可跨越两格障碍' },
  shield:   { name: '盾牌', icon: '■', desc: '敌方无法跳过' },
  mage:     { name: '法师', icon: '★', desc: '可改变周围地形' },
  scout:    { name: '斥候', icon: '▲', desc: '可连续步行两格' },
};

// 传送阵配对样式（渲染与图例共用）
export const TELEPORTER_PAIR_STYLES = [
  { color: '#1abc9c', fill: '#0e6655', border: '#1abc9c', label: '①' },
  { color: '#e74c3c', fill: '#78281f', border: '#e74c3c', label: '②' },
  { color: '#f39c12', fill: '#7d6608', border: '#f39c12', label: '③' },
  { color: '#9b59b6', fill: '#4a235a', border: '#9b59b6', label: '④' },
];

// 移动类型对应的高亮色
export const MOVE_HIGHLIGHT_COLORS = {
  step:           'rgba(79,195,247,0.25)',
  hop:            'rgba(102,187,106,0.3)',
  assassin_leap:  'rgba(255,107,157,0.3)',
  scout_dash:     'rgba(255,167,38,0.3)',
  mage_target:    'rgba(165,105,189,0.35)',
};

// 六个区域的底色与边框色
export const ZONE_COLORS = {
  home_0: 'rgba(231,76,60,0.08)',
  home_1: 'rgba(52,152,219,0.08)',
  home_2: 'rgba(39,174,96,0.08)',
  home_3: 'rgba(142,68,173,0.08)',
  home_4: 'rgba(230,126,34,0.08)',
  home_5: 'rgba(22,160,133,0.08)',
  center: 'transparent',
};

export const ZONE_BORDER_COLORS = {
  home_0: 'rgba(231,76,60,0.3)',
  home_1: 'rgba(52,152,219,0.3)',
  home_2: 'rgba(39,174,96,0.3)',
  home_3: 'rgba(142,68,173,0.3)',
  home_4: 'rgba(230,126,34,0.3)',
  home_5: 'rgba(22,160,133,0.3)',
  center: '#3a3a52',
};

// 难度中文名
export const AI_LEVEL_NAMES = { easy: '简单', medium: '中等', hard: '困难' };

// 模式中文名
export const MODE_NAMES = {
  classic:  '🏁 经典模式',
  points:   '💎 积分模式',
  survival: '⚔️ 生存模式',
};

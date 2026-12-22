/**
 * board.js - 六角星棋盘生成与坐标系统
 * 使用立方坐标 (q, r, s)，其中 q + r + s = 0
 * 标准跳棋星形棋盘：中心六边形(半径4) + 6个三角臂(各10格) = 121格
 */

import { HEX_DIRS, PLAYER_COLORS, PLAYER_POSITIONS } from './constants.js';

export const BOARD_RADIUS = 4;
export { HEX_DIRS, PLAYER_COLORS, PLAYER_POSITIONS };

export function cellKey(q, r) {
  return `${q},${r}`;
}

/**
 * 判断坐标属于哪个区域
 * 规则：星形 = 至少两个绝对值 ≤ BOARD_RADIUS
 */
function getZone(q, r, s) {
  const aq = Math.abs(q), ar = Math.abs(r), as = Math.abs(s);
  const within = (aq <= BOARD_RADIUS) + (ar <= BOARD_RADIUS) + (as <= BOARD_RADIUS);
  if (within < 2) return null; // 不在棋盘内
  if (within === 3) return 'center';

  // 六个三角臂
  if (s > BOARD_RADIUS) return 'home_0';
  if (q < -BOARD_RADIUS) return 'home_1';
  if (r > BOARD_RADIUS) return 'home_2';
  if (s < -BOARD_RADIUS) return 'home_3';
  if (q > BOARD_RADIUS) return 'home_4';
  if (r < -BOARD_RADIUS) return 'home_5';

  return 'center';
}

/**
 * 生成完整星形棋盘
 * @returns {Object} 棋盘对象 { "q,r": cellData }
 */
export function generateStarBoard() {
  const board = {};
  for (let q = -8; q <= 8; q++) {
    for (let r = -8; r <= 8; r++) {
      const s = -q - r;
      if (Math.abs(s) > 8) continue;
      const zone = getZone(q, r, s);
      if (!zone) continue;
      board[cellKey(q, r)] = {
        q, r, s,
        terrain: 'normal',
        terrainData: null,
        zone,
        piece: null,
        resourceValue: 0,
      };
    }
  }
  return board;
}

/**
 * 获取某个玩家的母区 (Home zone)
 */
export function getHomeZone(playerIndex) {
  return `home_${playerIndex}`;
}

/**
 * 获取某个玩家的目标区 (对面的臂)
 */
export function getTargetZone(playerIndex) {
  return `home_${(playerIndex + 3) % 6}`;
}

/**
 * 获取相邻格子坐标
 */
export function getNeighborCoords(q, r) {
  return HEX_DIRS.map(d => ({
    q: q + d.q,
    r: r + d.r,
    s: -(q + d.q) - (r + d.r),
  }));
}

/**
 * 两点之间的六角距离
 */
export function hexDistance(q1, r1, q2, r2) {
  const s1 = -q1 - r1, s2 = -q2 - r2;
  return Math.max(Math.abs(q1 - q2), Math.abs(r1 - r2), Math.abs(s1 - s2));
}


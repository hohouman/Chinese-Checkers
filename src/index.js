/**
 * index.js - Cloudflare Worker 主入口
 * 处理 HTTP API 路由 + WebSocket 升级到 Durable Object
 */

export { GameRoom } from './game-room.js';

export default {
  // Cron Trigger：定期清理旧数据（需在 wrangler.toml 配置）
  async scheduled(event, env, ctx) {
    ctx.waitUntil(handleDataCleanup(env));
  },

  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;

    // CORS 预检
    if (request.method === 'OPTIONS') {
      return corsResponse();
    }

    try {
      // ==================== API 路由 ====================

      // 创建/获取玩家
      if (path === '/api/player' && request.method === 'POST') {
        return cors(await handleCreatePlayer(request, env));
      }

      if (path === '/api/player' && request.method === 'GET') {
        const playerId = url.searchParams.get('id');
        return cors(await handleGetPlayer(playerId, env));
      }

      // 匹配队列
      if (path === '/api/matchmaking' && request.method === 'POST') {
        return cors(await handleMatchmaking(request, env));
      }

      // 排行榜
      if (path === '/api/leaderboard') {
        return cors(await handleLeaderboard(env));
      }

      // 数据清理（由 cron trigger 或带密钥的手动调用）
      if (path === '/api/admin/cleanup' && request.method === 'POST') {
        const auth = request.headers.get('Authorization') || '';
        if (!env.ADMIN_SECRET || auth !== `Bearer ${env.ADMIN_SECRET}`) {
          return cors(Response.json({ error: '未授权' }, { status: 401 }));
        }
        return cors(await handleDataCleanup(env));
      }

      // WebSocket 连接到游戏房间
      if (path.startsWith('/api/rooms/') && path.endsWith('/ws')) {
        const roomId = path.split('/api/rooms/')[1].replace('/ws', '');
        return handleRoomWebSocket(request, env, roomId);
      }

      // 获取房间状态
      if (path.startsWith('/api/rooms/') && path.endsWith('/state')) {
        const roomId = path.split('/api/rooms/')[1].replace('/state', '');
        return cors(await handleRoomState(env, roomId));
      }

      // 不匹配任何API路由 → 交给 assets 处理 (index.html等)
      return env.ASSETS
        ? env.ASSETS.fetch(request)
        : new Response('Not Found', { status: 404 });

    } catch (err) {
      console.error('Worker error:', err);
      return cors(Response.json({ error: err.message }, { status: 500 }));
    }
  },
};

// ==================== 处理函数 ====================

// 会话缓存 TTL：30 天
const SESSION_TTL = 86400 * 30;

/**
 * 把玩家数据镜像到 KV（DB 不可用时的降级读取源）
 */
async function cacheSession(env, player) {
  if (!env.SESSIONS) return;
  await env.SESSIONS.put(`player:${player.id}`, JSON.stringify({
    id: player.id,
    name: player.name,
    rating: player.rating ?? 1000,
    games_played: player.games_played ?? 0,
    games_won: player.games_won ?? 0,
    createdAt: Date.now(),
  }), { expirationTtl: SESSION_TTL });
}

/**
 * 查找同名且有对局记录的玩家（历史遗留的身份关联）
 */
async function findRecordedPlayer(env, name) {
  if (!env.DB) return null;
  try {
    return await env.DB.prepare(
      'SELECT * FROM players WHERE name = ? AND games_played > 0 ORDER BY rating DESC LIMIT 1'
    ).bind(name).first();
  } catch (e) {
    return null;
  }
}

async function handleCreatePlayer(request, env) {
  const { name, id: existingId } = await request.json();
  if (typeof name !== 'string' || !name.trim() || name.length > 20) {
    return Response.json({ error: '名称无效' }, { status: 400 });
  }
  const cleanName = name.trim();

  // 已有 ID：先尝试按 ID 更新（保留积分）
  if (existingId && env.DB) {
    try {
      const row = await env.DB.prepare('SELECT * FROM players WHERE id = ?')
        .bind(existingId).first();
      if (row) {
        await env.DB.prepare(
          'UPDATE players SET name = ?, last_seen = datetime(\'now\') WHERE id = ?'
        ).bind(cleanName, existingId).run();
        const updated = { ...row, name: cleanName };
        await cacheSession(env, updated);
        return Response.json({ id: existingId, name: cleanName, rating: row.rating });
      }
    } catch (e) {
      console.error('DB update error:', e);
    }
    // DB 中找不到该 ID，尝试 KV 缓存
    const cached = await env.SESSIONS?.get(`player:${existingId}`, 'json');
    if (cached) {
      const updated = { ...cached, name: cleanName };
      await cacheSession(env, updated);
      return Response.json({ id: existingId, name: cleanName, rating: updated.rating ?? 1000 });
    }
  }

  // 无有效 ID：检查是否已有同名玩家（避免重复建档）
  const recorded = await findRecordedPlayer(env, cleanName);
  if (recorded) {
    await cacheSession(env, { ...recorded, name: cleanName });
    return Response.json({ id: recorded.id, name: cleanName, rating: recorded.rating });
  }

  // 新建玩家
  const id = crypto.randomUUID();
  try {
    await env.DB.prepare('INSERT INTO players (id, name) VALUES (?, ?)')
      .bind(id, cleanName).run();
  } catch (e) {
    console.error('DB insert error:', e);
  }
  const player = { id, name: cleanName, rating: 1000, games_played: 0, games_won: 0 };
  await cacheSession(env, player);
  return Response.json({ id, name: cleanName, rating: 1000 });
}

async function handleGetPlayer(playerId, env) {
  if (!playerId) return Response.json({ error: '缺少ID' }, { status: 400 });

  // 优先从 DB 获取最新数据（rating 源）
  try {
    const row = await env.DB.prepare(
      'SELECT * FROM players WHERE id = ?'
    ).bind(playerId).first();
    if (row) return Response.json(row);
  } catch (e) { /* DB 不可用时 fallback KV */ }

  // DB 查不到或失败，尝试 KV
  const cached = await env.SESSIONS.get(`player:${playerId}`, 'json');
  if (cached) {
    // 确保返回的数据始终包含 rating
    return Response.json({
      id: cached.id,
      name: cached.name,
      rating: cached.rating ?? 1000,
      games_played: cached.games_played ?? 0,
      games_won: cached.games_won ?? 0,
    });
  }

  return Response.json({ error: '玩家不存在' }, { status: 404 });
}

async function handleMatchmaking(request, env) {
  const { playerId, playerName, mode = 'classic', playerCount = 2 } = await request.json();

  // 查找可用房间
  const queueKey = `queue:${mode}:${playerCount}`;
  const queue = await env.SESSIONS.get(queueKey, 'json') || [];

  // 清理过期条目 (30秒超时)
  const now = Date.now();
  const active = queue.filter(q => now - q.timestamp < 30000 && q.playerId !== playerId);

  if (active.length > 0) {
    // 找到匹配，加入房间
    const match = active[0];
    const remaining = active.slice(1);
    await env.SESSIONS.put(queueKey, JSON.stringify(remaining), { expirationTtl: 120 });
    return Response.json({ roomId: match.roomId, action: 'join' });
  }

  // 没有匹配，创建新房间等待
  const roomId = crypto.randomUUID().slice(0, 8);
  active.push({ playerId, playerName, roomId, mode, playerCount, timestamp: now });
  await env.SESSIONS.put(queueKey, JSON.stringify(active), { expirationTtl: 120 });

  return Response.json({ roomId, action: 'create' });
}

async function handleLeaderboard(env) {
  try {
    const { results } = await env.DB.prepare(
      `SELECT id, name, rating, games_played, games_won,
       CASE WHEN games_played > 0
         THEN ROUND(CAST(games_won AS REAL) / games_played * 100, 1)
         ELSE 0 END AS win_rate
       FROM players WHERE games_played >= 1 ORDER BY rating DESC LIMIT 50`
    ).all();
    return Response.json({ leaderboard: results || [] });
  } catch (e) {
    return Response.json({ leaderboard: [] });
  }
}

async function handleDataCleanup(env) {
  const results = { games: 0, gamePlayers: 0, inactivePlayers: 0 };
  try {
    const db = env.DB;
    if (!db) return Response.json({ error: 'DB not available' }, { status: 503 });

    // 清理90天前的对局记录
    const deletedPlayers = await db.prepare(
      `DELETE FROM game_players WHERE game_id IN (
        SELECT id FROM games WHERE finished_at < datetime('now', '-90 days')
      )`
    ).run();
    results.gamePlayers = deletedPlayers.meta?.changes || 0;

    const deletedGames = await db.prepare(
      `DELETE FROM games WHERE finished_at < datetime('now', '-90 days')`
    ).run();
    results.games = deletedGames.meta?.changes || 0;

    // 清理180天未活跃且无对局记录的玩家
    const deletedInactive = await db.prepare(
      `DELETE FROM players WHERE last_seen < datetime('now', '-180 days')
       AND games_played = 0`
    ).run();
    results.inactivePlayers = deletedInactive.meta?.changes || 0;

    return Response.json({ success: true, cleaned: results });
  } catch (e) {
    console.error('Cleanup error:', e);
    return Response.json({ error: e.message, partial: results }, { status: 500 });
  }
}

function handleRoomWebSocket(request, env, roomId) {
  const id = env.GAME_ROOM.idFromName(roomId);
  const room = env.GAME_ROOM.get(id);
  return room.fetch(request);
}

async function handleRoomState(env, roomId) {
  const id = env.GAME_ROOM.idFromName(roomId);
  const room = env.GAME_ROOM.get(id);
  return room.fetch(new Request('https://room/state'));
}

// ==================== CORS ====================

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
}

function corsResponse() {
  return new Response(null, { status: 204, headers: corsHeaders() });
}

function cors(response) {
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(corsHeaders())) {
    headers.set(k, v);
  }
  return new Response(response.body, { status: response.status, headers });
}

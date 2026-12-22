-- D1 数据库 Schema
-- 玩家表
CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  rating INTEGER DEFAULT 1000,
  games_played INTEGER DEFAULT 0,
  games_won INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  last_seen TEXT DEFAULT (datetime('now'))
);

-- 游戏记录表
CREATE TABLE IF NOT EXISTS games (
  id TEXT PRIMARY KEY,
  mode TEXT NOT NULL DEFAULT 'classic',
  status TEXT NOT NULL DEFAULT 'waiting',
  player_count INTEGER NOT NULL DEFAULT 2,
  winner_id TEXT,
  config TEXT, -- JSON 游戏配置
  created_at TEXT DEFAULT (datetime('now')),
  finished_at TEXT,
  duration_seconds INTEGER
);

-- 游戏参与者表
CREATE TABLE IF NOT EXISTS game_players (
  game_id TEXT NOT NULL,
  player_id TEXT NOT NULL,
  player_index INTEGER NOT NULL,
  is_ai INTEGER DEFAULT 0,
  score INTEGER DEFAULT 0,
  result TEXT, -- 'win', 'lose', 'draw'
  PRIMARY KEY (game_id, player_id),
  FOREIGN KEY (game_id) REFERENCES games(id),
  FOREIGN KEY (player_id) REFERENCES players(id)
);



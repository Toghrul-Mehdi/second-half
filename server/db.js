import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export function openDb(path) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
  CREATE TABLE IF NOT EXISTS players(id INTEGER PRIMARY KEY, name TEXT NOT NULL, code TEXT UNIQUE NOT NULL, token_hash TEXT UNIQUE NOT NULL, created_at INTEGER, state TEXT NOT NULL, seq INTEGER NOT NULL DEFAULT 0,
    winnings REAL DEFAULT 0, assets REAL DEFAULT 0, roi REAL DEFAULT 0, avg_odds REAL DEFAULT 0, bets INTEGER DEFAULT 0, business REAL DEFAULT 0, updated_at INTEGER);
  CREATE TABLE IF NOT EXISTS friends(a INTEGER REFERENCES players(id), b INTEGER REFERENCES players(id), status TEXT NOT NULL, PRIMARY KEY(a,b));
  CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY, from_id INTEGER REFERENCES players(id), to_id INTEGER REFERENCES players(id), body TEXT NOT NULL, created_at INTEGER);
  CREATE INDEX IF NOT EXISTS msg_pair ON messages(from_id,to_id,id);
  CREATE TABLE IF NOT EXISTS slips(id INTEGER PRIMARY KEY, player_id INTEGER REFERENCES players(id), bet_id TEXT, bet TEXT NOT NULL, created_at INTEGER, UNIQUE(player_id,bet_id));
  CREATE TABLE IF NOT EXISTS loans(id INTEGER PRIMARY KEY, lender INTEGER REFERENCES players(id), borrower INTEGER REFERENCES players(id), amount REAL, outstanding REAL, days INTEGER, due_at INTEGER, status TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS grants(id INTEGER PRIMARY KEY, player_id INTEGER REFERENCES players(id), amount REAL NOT NULL, text TEXT, loan TEXT, applied INTEGER NOT NULL DEFAULT 0);
  CREATE TABLE IF NOT EXISTS fixtures(id TEXT PRIMARY KEY, sport TEXT, league_key TEXT, start_at INTEGER, data TEXT NOT NULL, h INTEGER, a INTEGER, winner TEXT, status TEXT NOT NULL DEFAULT 'open', wanted INTEGER DEFAULT 0, synced_at INTEGER);
  CREATE TABLE IF NOT EXISTS odds_history(fixture_id TEXT, seen_at INTEGER, odds TEXT NOT NULL, PRIMARY KEY(fixture_id, seen_at));
  CREATE TABLE IF NOT EXISTS kv(key TEXT PRIMARY KEY, value TEXT);`);
  const cache = new Map(), q = (sql) => { if (!cache.has(sql)) cache.set(sql, db.prepare(sql)); return cache.get(sql); };
  return {
    get: (sql, ...a) => q(sql).get(...a), all: (sql, ...a) => q(sql).all(...a), run: (sql, ...a) => q(sql).run(...a), close: () => db.close(),
    tx(f) { db.exec('BEGIN IMMEDIATE'); try { const r = f(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } },
    kv(k, v) { if (v === undefined) { const r = q('SELECT value FROM kv WHERE key=?').get(k); return r ? JSON.parse(r.value) : null; } q('INSERT INTO kv VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(k, JSON.stringify(v)); return v; },
  };
}

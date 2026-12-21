/**
 * Camada de dados — libSQL (dialeto SQLite).
 * Local/dev: arquivo em `data/hypertrophy.db` (ou HYPERTROPHY_DB_PATH), sem depender de serviço externo.
 * Produção (Vercel): Turso — defina LIBSQL_URL (libsql://<db>.turso.io) e LIBSQL_AUTH_TOKEN.
 * A modelagem relacional (FK, índices, cascade) é a mesma; o schema é aplicado de forma
 * idempotente na primeira requisição (seguro também em cold starts serverless).
 */
import path from "node:path";
import fs from "node:fs";
import { createClient, type Client, type InValue } from "@libsql/client";

export type SqlArgs = InValue[] | Record<string, InValue>;

/** Statements de schema (idempotentes). Ordem: tabelas e então índices. */
const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
     id            TEXT PRIMARY KEY,
     name          TEXT NOT NULL CHECK (length(name) >= 2),
     email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
     password_hash TEXT NOT NULL,
     created_at    INTEGER NOT NULL,
     updated_at    INTEGER NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS profiles (
     user_id             TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
     age                 INTEGER CHECK (age BETWEEN 12 AND 100),
     sex                 TEXT CHECK (sex IN ('masculino','feminino','outro','prefiro_nao_dizer')),
     height_cm           REAL CHECK (height_cm BETWEEN 100 AND 250),
     weight_kg           REAL CHECK (weight_kg BETWEEN 25 AND 350),
     bodyfat_pct         REAL CHECK (bodyfat_pct BETWEEN 3 AND 70),
     experience          TEXT CHECK (experience IN ('iniciante','intermediario','avancado')),
     experience_months   INTEGER CHECK (experience_months >= 0),
     goal                TEXT CHECK (goal IN ('hipertrofia','forca','recomposicao')),
     days_per_week       INTEGER CHECK (days_per_week BETWEEN 1 AND 7),
     session_minutes     INTEGER CHECK (session_minutes BETWEEN 15 AND 240),
     equipment           TEXT NOT NULL DEFAULT '[]',
     sleep_hours         REAL CHECK (sleep_hours BETWEEN 2 AND 14),
     stress              TEXT CHECK (stress IN ('baixo','moderado','alto')),
     activity_level      TEXT CHECK (activity_level IN ('sedentario','leve','moderado','intenso','muito_intenso')),
     occupation_activity TEXT CHECK (occupation_activity IN ('sentado','em_pe','fisico','misto')),
     training_history    TEXT,
     limitations         TEXT,
     updated_at          INTEGER NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS exercises (
     id                TEXT PRIMARY KEY,
     name_pt           TEXT NOT NULL,
     name_en           TEXT NOT NULL,
     muscle_primary    TEXT NOT NULL,
     muscle_secondary  TEXT NOT NULL DEFAULT '[]',
     muscle_stabilizer TEXT NOT NULL DEFAULT '[]',
     equipment         TEXT NOT NULL,
     movement_pattern  TEXT NOT NULL,
     level             TEXT NOT NULL CHECK (level IN ('iniciante','intermediario','avancado')),
     compound          INTEGER NOT NULL DEFAULT 0,
     rep_range         TEXT NOT NULL DEFAULT '6-12',
     rest_sec          INTEGER NOT NULL DEFAULT 120,
     rir               TEXT NOT NULL DEFAULT '1-3',
     cues              TEXT NOT NULL DEFAULT '',
     common_errors     TEXT NOT NULL DEFAULT '',
     biomech           TEXT NOT NULL DEFAULT '{}',
     evidence_note     TEXT NOT NULL DEFAULT ''
   )`,
  `CREATE TABLE IF NOT EXISTS set_logs (
     id          INTEGER PRIMARY KEY AUTOINCREMENT,
     user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     exercise_id TEXT NOT NULL REFERENCES exercises(id),
     logged_at   INTEGER NOT NULL,
     session_id  TEXT NOT NULL,
     set_number  INTEGER NOT NULL CHECK (set_number BETWEEN 1 AND 30),
     reps        INTEGER NOT NULL CHECK (reps BETWEEN 0 AND 100),
     load_kg     REAL NOT NULL CHECK (load_kg >= 0 AND load_kg <= 1000),
     rir         REAL CHECK (rir BETWEEN 0 AND 10),
     note        TEXT
   )`,
  `CREATE INDEX IF NOT EXISTS idx_set_logs_user_time ON set_logs(user_id, logged_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_set_logs_user_ex   ON set_logs(user_id, exercise_id)`,
  `CREATE TABLE IF NOT EXISTS body_measurements (
     id          INTEGER PRIMARY KEY AUTOINCREMENT,
     user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     measured_at INTEGER NOT NULL,
     weight_kg   REAL CHECK (weight_kg BETWEEN 25 AND 350),
     waist_cm    REAL, chest_cm REAL, arm_cm REAL, thigh_cm REAL
   )`,
  `CREATE INDEX IF NOT EXISTS idx_body_measurements_user ON body_measurements(user_id, measured_at DESC)`,
  `CREATE TABLE IF NOT EXISTS evidence (
     id          INTEGER PRIMARY KEY AUTOINCREMENT,
     title       TEXT NOT NULL,
     authors     TEXT NOT NULL,
     year        INTEGER,
     doi         TEXT,
     pmid        TEXT,
     url         TEXT,
     study_type  TEXT NOT NULL,
     population  TEXT NOT NULL DEFAULT '',
     conclusion  TEXT NOT NULL DEFAULT '',
     confidence  TEXT NOT NULL DEFAULT 'moderada',
     language    TEXT NOT NULL DEFAULT 'en'
   )`,
];

export class Db {
  constructor(private client: Client) {}

  async get<T>(sql: string, args: SqlArgs = []): Promise<T | undefined> {
    const rs = await this.client.execute({ sql, args: args as never });
    return (rs.rows[0] as unknown as T) ?? undefined;
  }

  async all<T>(sql: string, args: SqlArgs = []): Promise<T[]> {
    const rs = await this.client.execute({ sql, args: args as never });
    return rs.rows as unknown as T[];
  }

  async run(sql: string, args: SqlArgs = []) {
    const rs = await this.client.execute({ sql, args: args as never });
    return { changes: Number(rs.rowsAffected), lastInsertRowid: rs.lastInsertRowid };
  }

  /** Executa um lote atômico (substitui transações interativas). */
  async batch(statements: { sql: string; args?: SqlArgs }[]) {
    return this.client.batch(
      statements.map((s) => ({ sql: s.sql, args: (s.args ?? []) as never })),
      "write"
    );
  }
}

let _db: Db | null = null;
let _init: Promise<Db> | null = null;

async function initDb(): Promise<Db> {
  if (!process.env.LIBSQL_URL) {
    // Ambiente local: garante a pasta e usa arquivo SQLite
    const dbPath = process.env.HYPERTROPHY_DB_PATH ?? path.join(process.cwd(), "data", "hypertrophy.db");
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  }
  const url = process.env.LIBSQL_URL?.trim() || `file:${process.env.HYPERTROPHY_DB_PATH ?? path.join(process.cwd(), "data", "hypertrophy.db")}`;
  const authToken = process.env.LIBSQL_AUTH_TOKEN?.trim() || undefined;
  const client = createClient({ url, authToken });
  if (url.startsWith("file:")) {
    try { await client.execute("PRAGMA journal_mode = WAL"); } catch { /* best-effort */ }
  }
  try { await client.execute("PRAGMA foreign_keys = ON"); } catch { /* best-effort em remoto */ }
  await client.batch(
    SCHEMA_STATEMENTS.map((sql) => ({ sql, args: [] as never })),
    "write"
  );
  return new Db(client);
}

/** Obtém a conexão única (com schema garantido). Em serverless, um por instância. */
export async function getDb(): Promise<Db> {
  if (_db) return _db;
  if (!_init) _init = initDb().then((d) => (_db = d));
  return _init;
}

export function nowMs() {
  return Date.now();
}

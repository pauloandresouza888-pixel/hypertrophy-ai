/**
 * Camada de dados — SQLite local (better-sqlite3).
 * Substitui o PostgreSQL/Supabase do plano de produção mantendo a mesma
 * modelagem relacional (FK, índices, cascade) e permitindo migração futura.
 */
import Database from "better-sqlite3";
import path from "node:path";
import fs from "node:fs";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = process.env.HYPERTROPHY_DB_PATH ?? path.join(DATA_DIR, "hypertrophy.db");

const SCHEMA = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL CHECK (length(name) >= 2),
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS profiles (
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
  equipment           TEXT NOT NULL DEFAULT '[]', -- JSON array
  sleep_hours         REAL CHECK (sleep_hours BETWEEN 2 AND 14),
  stress              TEXT CHECK (stress IN ('baixo','moderado','alto')),
  activity_level      TEXT CHECK (activity_level IN ('sedentario','leve','moderado','intenso','muito_intenso')),
  occupation_activity TEXT CHECK (occupation_activity IN ('sentado','em_pe','fisico','misto')),
  training_history    TEXT,
  limitations         TEXT,
  updated_at          INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS exercises (
  id                TEXT PRIMARY KEY,
  name_pt           TEXT NOT NULL,
  name_en           TEXT NOT NULL,
  muscle_primary    TEXT NOT NULL,   -- chave em lib/muscles
  muscle_secondary  TEXT NOT NULL DEFAULT '[]',  -- JSON array de chaves
  muscle_stabilizer TEXT NOT NULL DEFAULT '[]',  -- JSON array de chaves
  equipment         TEXT NOT NULL,   -- halteres|barra|maquina|polia|smith|banco|peso_corporal|academia
  movement_pattern  TEXT NOT NULL,   -- empurrar_horizontal|puxar_horizontal|empurrar_vertical|puxar_vertical|dominante_quadril|dominante_joelho|isolamento|core
  level             TEXT NOT NULL CHECK (level IN ('iniciante','intermediario','avancado')),
  compound          INTEGER NOT NULL DEFAULT 0,
  rep_range         TEXT NOT NULL DEFAULT '6-12',
  rest_sec          INTEGER NOT NULL DEFAULT 120,
  rir               TEXT NOT NULL DEFAULT '1-3',
  cues              TEXT NOT NULL DEFAULT '',
  common_errors     TEXT NOT NULL DEFAULT '',
  biomech           TEXT NOT NULL DEFAULT '{}', -- JSON: plano, curva, estabilidade, comprimento, rom
  evidence_note     TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS set_logs (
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
);
CREATE INDEX IF NOT EXISTS idx_set_logs_user_time ON set_logs(user_id, logged_at DESC);
CREATE INDEX IF NOT EXISTS idx_set_logs_user_ex   ON set_logs(user_id, exercise_id);

CREATE TABLE IF NOT EXISTS body_measurements (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  measured_at INTEGER NOT NULL,
  weight_kg   REAL CHECK (weight_kg BETWEEN 25 AND 350),
  waist_cm    REAL, chest_cm REAL, arm_cm REAL, thigh_cm REAL
);
CREATE INDEX IF NOT EXISTS idx_body_measurements_user ON body_measurements(user_id, measured_at DESC);

CREATE TABLE IF NOT EXISTS evidence (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  title       TEXT NOT NULL,
  authors     TEXT NOT NULL,
  year        INTEGER,
  doi         TEXT,
  pmid        TEXT,
  url         TEXT,
  study_type  TEXT NOT NULL,          -- meta-analise|revisao_sistematica|rct|observacional|posicionamento
  population  TEXT NOT NULL DEFAULT '',
  conclusion  TEXT NOT NULL DEFAULT '',
  confidence  TEXT NOT NULL DEFAULT 'moderada',  -- alta|moderada|baixa
  language    TEXT NOT NULL DEFAULT 'en'
);
`;

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (_db) return _db;
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(SCHEMA);
  _db = db;
  return db;
}

export function nowMs() {
  return Date.now();
}

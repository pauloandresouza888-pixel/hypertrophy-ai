import "server-only";
import { getDb } from "./db";
import { muscleName } from "./muscles";
import { epley1RM } from "./engine/orm";

export interface LogRow {
  id: number; logged_at: number; session_id: string; exercise_id: string;
  exercise_name: string; muscle_primary: string; muscle_secondary: string;
  set_number: number; reps: number; load_kg: number; rir: number | null;
}

export async function getLogsSince(userId: string, days: number): Promise<LogRow[]> {
  const since = Date.now() - days * 24 * 3600 * 1000;
  const db = await getDb();
  return db.all<LogRow>(
    `SELECT s.id, s.logged_at, s.session_id, s.exercise_id, e.name_pt AS exercise_name,
            e.muscle_primary, e.muscle_secondary, s.set_number, s.reps, s.load_kg, s.rir
     FROM set_logs s JOIN exercises e ON e.id = s.exercise_id
     WHERE s.user_id = ? AND s.logged_at >= ?
     ORDER BY s.logged_at DESC, s.id DESC`,
    [userId, since]);
}

export function volumeFromLogs(logs: LogRow[]) {
  const map = new Map<string, { direct: number; indirect: number }>();
  for (const l of logs) {
    const d = map.get(l.muscle_primary) ?? { direct: 0, indirect: 0 };
    d.direct += 1;
    map.set(l.muscle_primary, d);
    try {
      for (const m of JSON.parse(l.muscle_secondary || "[]") as string[]) {
        const s = map.get(m) ?? { direct: 0, indirect: 0 };
        s.indirect += 0.5;
        map.set(m, s);
      }
    } catch { /* JSON malformado — ignorar sinergia */ }
  }
  return [...map.entries()]
    .map(([muscle, v]) => ({ muscle, name: muscleName(muscle), direct: v.direct, indirect: Math.round(v.indirect * 10) / 10 }))
    .sort((a, b) => b.direct - a.direct);
}

/** Volume atribuído à semana corrente (últimos 7 dias) e à semana anterior (8–14 dias). */
export function weekOverWeek(allLogs: LogRow[]) {
  const now = Date.now();
  const DAY = 24 * 3600 * 1000;
  const thisWeek = allLogs.filter((l) => now - l.logged_at < 7 * DAY);
  const prevWeek = allLogs.filter((l) => now - l.logged_at >= 7 * DAY && now - l.logged_at < 14 * DAY);
  const sets = (xs: LogRow[]) => xs.length;
  const tonnage = (xs: LogRow[]) => Math.round(xs.reduce((a, l) => a + l.load_kg * l.reps, 0));
  const sessions = (xs: LogRow[]) => new Set(xs.map((l) => l.session_id)).size;
  return {
    thisWeek: { sets: sets(thisWeek), tonnage: tonnage(thisWeek), sessions: sessions(thisWeek) },
    prevWeek: { sets: sets(prevWeek), tonnage: tonnage(prevWeek), sessions: sessions(prevWeek) },
  };
}

/** Melhor 1RM estimado por exercício a partir das séries registradas. */
export function bestEstimated1RM(logs: LogRow[]) {
  const best = new Map<string, { exercise: string; estimate: number; load: number; reps: number }>();
  for (const l of logs) {
    if (l.reps < 1 || l.load_kg <= 0) continue;
    const est = epley1RM(l.load_kg, Math.min(l.reps, 15));
    const cur = best.get(l.exercise_id);
    if (!cur || est > cur.estimate) {
      best.set(l.exercise_id, { exercise: l.exercise_name, estimate: Math.round(est), load: l.load_kg, reps: l.reps });
    }
  }
  return [...best.values()].sort((a, b) => b.estimate - a.estimate);
}

export async function getMeasurements(userId: string, limit = 24) {
  const db = await getDb();
  return db.all<{ measured_at: number; weight_kg: number | null; waist_cm: number | null; chest_cm: number | null; arm_cm: number | null; thigh_cm: number | null }>(
    "SELECT measured_at, weight_kg, waist_cm, chest_cm, arm_cm, thigh_cm FROM body_measurements WHERE user_id = ? AND weight_kg IS NOT NULL ORDER BY measured_at ASC LIMIT ?",
    [userId, limit]);
}

export async function getProfile(userId: string) {
  const db = await getDb();
  return db.get<Record<string, unknown>>("SELECT * FROM profiles WHERE user_id = ?", [userId]);
}

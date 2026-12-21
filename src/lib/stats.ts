import { muscleName } from "./muscles";
import { epley1RM } from "./engine/orm";
import { EXERCISES_BY_ID } from "./data";
import type { SetLogEntry } from "./local-store";

export interface LogRow {
  id: number; logged_at: number; session_id: string; exercise_id: string;
  exercise_name: string; muscle_primary: string; muscle_secondary: string;
  set_number: number; reps: number; load_kg: number; rir: number | null;
}

/** Enriquece os logs crus do navegador com dados do catálogo (nome, músculos). */
export function enrichLogs(logs: SetLogEntry[]): LogRow[] {
  return logs
    .map((l) => {
      const e = EXERCISES_BY_ID.get(l.exercise_id);
      return {
        id: l.id,
        logged_at: l.logged_at,
        session_id: l.session_id,
        exercise_id: l.exercise_id,
        exercise_name: e?.name_pt ?? l.exercise_id,
        muscle_primary: e?.muscle_primary ?? "outros",
        muscle_secondary: JSON.stringify(e?.muscle_secondary ?? []),
        set_number: l.set_number,
        reps: l.reps,
        load_kg: l.load_kg,
        rir: l.rir,
      };
    })
    .sort((a, b) => b.logged_at - a.logged_at || b.id - a.id);
}

export function getLogsSince(logs: SetLogEntry[], days: number): LogRow[] {
  const since = Date.now() - days * 24 * 3600 * 1000;
  return enrichLogs(logs.filter((l) => l.logged_at >= since));
}

export function getMeasurements(measurements: import("./local-store").MeasurementEntry[], limit = 24) {
  return measurements
    .filter((m) => m.weight_kg !== null)
    .sort((a, b) => a.measured_at - b.measured_at)
    .slice(-limit);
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


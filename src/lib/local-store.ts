/**
 * Armazenamento local-first — TODOS os dados do usuário ficam no navegador
 * (localStorage), nada vai para servidor nenhum. Sem conta, sem senha, sem login.
 * Estrutura versionada para migrações futuras.
 *
 * Aviso honesto: limpar os dados do site no navegador (ou trocar de aparelho)
 * apaga tudo — por isso Configurações tem "Exportar meus dados (.json)".
 */

export interface LocalProfile {
  age: number;
  sex: "masculino" | "feminino" | "outro" | "prefiro_nao_dizer";
  heightCm: number;
  weightKg: number;
  bodyfatPct: number | null;
  experience: "iniciante" | "intermediario" | "avancado";
  experienceMonths: number | null;
  goal: "hipertrofia" | "forca" | "recomposicao";
  daysPerWeek: number;
  sessionMinutes: number;
  equipment: string[];
  sleepHours: number | null;
  stress: "baixo" | "moderado" | "alto" | null;
  activityLevel: "sedentario" | "leve" | "moderado" | "intenso" | "muito_intenso";
  occupationActivity: "sentado" | "em_pe" | "fisico" | "misto" | null;
  trainingHistory: string | null;
  limitations: string | null;
  updatedAt: number;
}

export interface SetLogEntry {
  id: number;
  exercise_id: string;
  logged_at: number;
  session_id: string;
  set_number: number;
  reps: number;
  load_kg: number;
  rir: number | null;
  note: string | null;
}

export interface MeasurementEntry {
  id: number;
  measured_at: number;
  weight_kg: number | null;
  waist_cm: number | null;
  chest_cm: number | null;
  arm_cm: number | null;
  thigh_cm: number | null;
}

export interface LocalData {
  version: 1;
  createdAt: number;
  profile: LocalProfile | null;
  setLogs: SetLogEntry[];
  measurements: MeasurementEntry[];
  seq: { logs: number; measurements: number };
}

const KEY = "hai.data.v1";

const EMPTY: LocalData = { version: 1, createdAt: 0, profile: null, setLogs: [], measurements: [], seq: { logs: 1, measurements: 1 } };

function safeParse(raw: string | null): LocalData {
  if (!raw) return { ...EMPTY, createdAt: Date.now() };
  try {
    const d = JSON.parse(raw) as Partial<LocalData>;
    return {
      version: 1,
      createdAt: typeof d.createdAt === "number" ? d.createdAt : Date.now(),
      profile: d.profile ?? null,
      setLogs: Array.isArray(d.setLogs) ? d.setLogs : [],
      measurements: Array.isArray(d.measurements) ? d.measurements : [],
      seq: {
        logs: Math.max(1, Number(d.seq?.logs ?? 1)),
        measurements: Math.max(1, Number(d.seq?.measurements ?? 1)),
      },
    };
  } catch {
    return { ...EMPTY, createdAt: Date.now() };
  }
}

export function loadData(): LocalData {
  if (typeof window === "undefined") return { ...EMPTY, createdAt: Date.now() };
  return safeParse(window.localStorage.getItem(KEY));
}

export function saveData(d: LocalData): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(d));
}

export function clearData(): void {
  if (typeof window === "undefined") return;
  const fresh = { ...EMPTY, createdAt: Date.now() };
  window.localStorage.setItem(KEY, JSON.stringify(fresh));
}

export function exportData(): string {
  return JSON.stringify(loadData(), null, 2);
}

export function saveProfile(data: LocalData, profile: LocalProfile): LocalData {
  const next: LocalData = { ...data, profile: { ...profile, updatedAt: Date.now() } };
  saveData(next);
  return next;
}

export function appendSetLogs(
  data: LocalData,
  exerciseId: string,
  sessionId: string,
  sets: Array<{ setNumber: number; reps: number; loadKg: number; rir: number | null; note?: string | null }>
): LocalData {
  let seq = data.seq.logs;
  const now = Date.now();
  const entries: SetLogEntry[] = sets.map((s) => ({
    id: seq++,
    exercise_id: exerciseId,
    logged_at: now,
    session_id: sessionId,
    set_number: s.setNumber,
    reps: s.reps,
    load_kg: s.loadKg,
    rir: s.rir ?? null,
    note: s.note ?? null,
  }));
  const next: LocalData = { ...data, setLogs: [...data.setLogs, ...entries], seq: { ...data.seq, logs: seq } };
  saveData(next);
  return next;
}

export function appendMeasurement(
  data: LocalData,
  m: { weightKg?: number | null; waistCm?: number | null; chestCm?: number | null; armCm?: number | null; thighCm?: number | null }
): LocalData {
  const entry: MeasurementEntry = {
    id: data.seq.measurements,
    measured_at: Date.now(),
    weight_kg: m.weightKg ?? null,
    waist_cm: m.waistCm ?? null,
    chest_cm: m.chestCm ?? null,
    arm_cm: m.armCm ?? null,
    thigh_cm: m.thighCm ?? null,
  };
  const next: LocalData = {
    ...data,
    measurements: [...data.measurements, entry],
    seq: { ...data.seq, measurements: data.seq.measurements + 1 },
  };
  saveData(next);
  return next;
}

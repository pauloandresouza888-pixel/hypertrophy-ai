/**
 * Biblioteca de exercícios e evidências — dados estáticos embutidos no build
 * (34 exercícios com ficha biomecânica + 6 evidências curadas).
 * Nenhuma consulta a banco acontece: o app é 100% estático + dados no navegador.
 */
import type { ExerciseRow } from "@/lib/engine/program";
import exercisesJson from "@/data/exercises.json";
import evidenceJson from "@/data/evidence.json";

export interface ExerciseCatalogRow {
  id: string;
  name_pt: string;
  name_en: string;
  muscle_primary: string;
  muscle_secondary: string[];
  muscle_stabilizer: string[];
  equipment: string;
  movement_pattern: string;
  level: string;
  compound: number;
  rep_range: string;
  rest_sec: number;
  rir: string;
  cues: string;
  common_errors: string;
  biomech: Record<string, string>;
  evidence_note: string;
}

export interface EvidenceRow {
  title: string;
  authors: string;
  year: number | null;
  doi: string | null;
  pmid: string | null;
  url: string | null;
  study_type: string;
  population: string;
  conclusion: string;
  confidence: string;
  language: string;
}

export const EXERCISES: ExerciseCatalogRow[] = exercisesJson as ExerciseCatalogRow[];
export const EXERCISES_BY_ID = new Map(EXERCISES.map((e) => [e.id, e] as const));
export const EVIDENCE: EvidenceRow[] = (evidenceJson as EvidenceRow[])
  .slice()
  .sort((a, b) => {
    const rank: Record<string, number> = { alta: 3, moderada: 2, baixa: 1 };
    const r = (rank[b.confidence] ?? 0) - (rank[a.confidence] ?? 0);
    if (r !== 0) return r;
    return (b.year ?? 0) - (a.year ?? 0);
  });

/** Linhas no formato que o motor de prescrição espera. */
export const EXERCISE_ROWS: ExerciseRow[] = EXERCISES.map((r) => ({
  id: r.id,
  namePt: r.name_pt,
  nameEn: r.name_en,
  musclePrimary: r.muscle_primary,
  muscleSecondary: r.muscle_secondary ?? [],
  muscleStabilizer: r.muscle_stabilizer ?? [],
  equipment: r.equipment,
  movementPattern: r.movement_pattern,
  level: r.level as ExerciseRow["level"],
  compound: !!r.compound,
  repRange: r.rep_range,
  restSec: r.rest_sec,
  rir: r.rir,
  biomech: r.biomech,
}));

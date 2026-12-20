/** Mapa canônico de grupamentos musculares (PT-BR) com região e sinergias. */
export type MuscleKey =
  | "peito" | "costas" | "delts_ant" | "delts_lat" | "delts_post"
  | "biceps" | "triceps" | "antebracos"
  | "quadriceps" | "posterior" | "gluteos" | "adutores" | "panturrilhas"
  | "core" | "eretores" | "trapezio";

export const MUSCLES: Record<MuscleKey, { name: string; region: string }> = {
  peito:        { name: "Peitoral (esternocostal/clavicular/abdominal)", region: "Tronco · Empurrar" },
  costas:       { name: "Dorsais / Latíssimo do dorso",                  region: "Tronco · Puxar" },
  delts_ant:    { name: "Deltoide anterior",                             region: "Ombro" },
  delts_lat:    { name: "Deltoide lateral",                              region: "Ombro" },
  delts_post:   { name: "Deltoide posterior",                            region: "Ombro" },
  biceps:       { name: "Bíceps braquial",                               region: "Braço · Puxar" },
  triceps:      { name: "Tríceps braquial (longa/lateral/medial)",       region: "Braço · Empurrar" },
  antebracos:   { name: "Antebraços / flexores e extensores",            region: "Antebraço" },
  quadriceps:   { name: "Quadríceps (reto femoral, vastos)",             region: "Perna · Joelho" },
  posterior:    { name: "Posteriores de coxa (isquiotibiais)",           region: "Perna · Quadril/Joelho" },
  gluteos:      { name: "Glúteos (máximo/médio/mínimo)",                 region: "Quadril" },
  adutores:     { name: "Adutores de quadril",                           region: "Perna · Medial" },
  panturrilhas: { name: "Panturrilhas (gastrocnêmio/sóleo)",             region: "Perna · Inferior" },
  core:         { name: "Core / reto abdominal e oblíquos",              region: "Tronco · Estabilização" },
  eretores:     { name: "Eretores da espinha",                           region: "Tronco · Coluna" },
  trapezio:     { name: "Trapézio (superior/médio/inferior)",            region: "Tronco · Cintura escapular" },
};

export const MUSCLE_KEYS = Object.keys(MUSCLES) as MuscleKey[];

export function muscleName(key: string): string {
  return (MUSCLES as Record<string, { name: string }>)[key]?.name ?? key;
}

/**
 * Diretrizes de volume semanal por grupamento muscular.
 * Base: meta-análise dose-resposta (Schoenfeld et al., J Sports Sci 2017) —
 * ganho aumenta com volume até platô individual. As faixas abaixo são
 * bandas práticas (séries diretas duras por semana), não fronteiras rígidas.
 */
export type Experience = "iniciante" | "intermediario" | "avancado";
export type Goal = "hipertrofia" | "forca" | "recomposicao";

export interface VolumeBand {
  min: number;
  max: number;
  note: string;
}

export function weeklyVolumeBand(exp: Experience, goal: Goal): VolumeBand {
  if (goal === "forca") {
    // Força: menos séries diretas, mais intensidade e especificidade.
    const base = { iniciante: [6, 10], intermediario: [8, 12], avancado: [10, 14] } as const;
    const [min, max] = base[exp];
    return {
      min,
      max,
      note: "Ênfase em intensidade e técnica nos compostos; volume acessório apenas para recuperar pontos fracos.",
    };
  }
  const base = { iniciante: [8, 12], intermediario: [12, 18], avancado: [16, 22] } as const;
  const [min, max] = base[exp];
  return {
    min,
    max,
    note:
      "Faixa inicial para séries diretas duras por músculo/semana. Indiretas contam parcialmente (≈0,5), nunca 1:1. Ajuste pela recuperação e desempenho, não por regra fixa.",
  };
}

/** Alvo de proximidade da falha por nível — falha total nunca é obrigatória. */
export function rirTarget(exp: Experience): string {
  return { iniciante: "2–4", intermediario: "1–3", avancado: "0–2 (falha opcional e pontual)" }[exp];
}

/** Frequência semanal mínima recomendada por músculo (Schoenfeld et al., Sports Med 2016). */
export function minWeeklyFrequencyPerMuscle(): number {
  return 2;
}

export type VolumeStatus = "abaixo" | "na_faixa" | "acima";

export function volumeStatus(setsPerWeek: number, band: VolumeBand): VolumeStatus {
  if (setsPerWeek < band.min) return "abaixo";
  if (setsPerWeek > band.max) return "acima";
  return "na_faixa";
}

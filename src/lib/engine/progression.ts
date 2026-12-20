/**
 * Progressão dupla (carga + repetições) — regra verificável:
 * se TODAS as séries prescritas atingem o topo da faixa com RIR ≤ alvo,
 * aumenta-se a carga no próximo treino; caso contrário, progride-se repetições.
 */
export interface SetPerformance {
  loadKg: number;
  reps: number;
  rir: number | null;
}

export interface ProgressionSuggestion {
  action: "aumentar_carga" | "aumentar_reps" | "manter" | "reduzir_carga";
  suggestedLoadKg: number;
  message: string;
}

export function suggestNextLoad(
  lastSession: SetPerformance[],
  repMin: number,
  repMax: number,
  incrementKg: number
): ProgressionSuggestion {
  if (lastSession.length === 0) {
    throw new RangeError("Sem registros da sessão anterior para prescrever progressão");
  }
  const topLoad = Math.max(...lastSession.map((s) => s.loadKg));
  const allAtTop = lastSession.every((s) => s.reps >= repMax && (s.rir === null || s.rir <= 3));
  const anyBelowMin = lastSession.some((s) => s.reps < repMin);
  const avgRir =
    lastSession.filter((s) => s.rir !== null).reduce((acc, s) => acc + (s.rir ?? 0), 0) /
    Math.max(1, lastSession.filter((s) => s.rir !== null).length);

  if (allAtTop) {
    const next = Math.round((topLoad + incrementKg) / 2.5) * 2.5;
    return {
      action: "aumentar_carga",
      suggestedLoadKg: next,
      message: `Todas as séries no topo da faixa (${repMax} reps) com RIR adequado. Subir de ${topLoad} kg para ${next} kg (+${incrementKg} kg) mantendo a faixa ${repMin}–${repMax} reps.`,
    };
  }
  if (anyBelowMin && avgRir > 4) {
    const next = Math.round(Math.max(0, topLoad - incrementKg) / 2.5) * 2.5;
    return {
      action: "reduzir_carga",
      suggestedLoadKg: next,
      message: `Reps abaixo de ${repMin} com RIR alto (${avgRir.toFixed(1)}) indicam carga mal ajustada. Reduzir ${incrementKg} kg e reconstruir volume com técnica sólida.`,
    };
  }
  if (anyBelowMin) {
    return {
      action: "manter",
      suggestedLoadKg: topLoad,
      message: `Pelo menos uma série abaixo de ${repMin} reps. Manter ${topLoad} kg e buscar ${repMin}–${repMax} reps em todas as séries antes de progredir.`,
    };
  }
  return {
    action: "aumentar_reps",
    suggestedLoadKg: topLoad,
    message: `Desempenho dentro da faixa, mas ainda não no topo com RIR controlado. Manter ${topLoad} kg e somar repetições (alvo: ${repMax} reps em todas as séries com RIR ≤ 2–3).`,
  };
}

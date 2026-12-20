/**
 * Motor de cargas e estimativa de 1RM — funções determinísticas e testáveis.
 * Nenhuma carga é calculada por LLM; tudo aqui é matemática verificável.
 */

export interface OneRepMaxEstimate {
  estimate: number;
  low: number;
  high: number;
  confidence: "alta" | "moderada" | "baixa";
  warnings: string[];
}

/** Epley (1985): 1RM = w · (1 + reps/30). Boa até ~10 reps. */
export function epley1RM(loadKg: number, reps: number): number {
  return loadKg * (1 + reps / 30);
}

/** Brzycki (1993): 1RM = w · 36 / (37 − reps). Válida para reps < 37. */
export function brzycki1RM(loadKg: number, reps: number): number {
  if (reps >= 37) throw new RangeError("Brzycki é indeterminada para 37+ repetições");
  return (loadKg * 36) / (37 - reps);
}

/** Lombardi (1989): 1RM = w · reps^0,10. */
export function lombardi1RM(loadKg: number, reps: number): number {
  return loadKg * Math.pow(reps, 0.1);
}

/**
 * Estimativa consensual (média de Epley e Brzycki, Lombardi como sanidade)
 * com intervalo de incerteza explícito. Fórmulas perdem precisão acima de 10-12 reps.
 */
export function estimate1RM(loadKg: number, reps: number): OneRepMaxEstimate {
  const warnings: string[] = [];
  if (!(loadKg > 0)) throw new RangeError("Carga deve ser maior que zero");
  if (!Number.isFinite(reps) || reps < 1 || reps > 30 || !Number.isInteger(reps)) {
    throw new RangeError("Repetições devem ser um inteiro entre 1 e 30");
  }
  if (reps === 1) {
    return { estimate: loadKg, low: loadKg, high: loadKg, confidence: "alta", warnings: [] };
  }
  const epley = epley1RM(loadKg, reps);
  const brzycki = brzycki1RM(loadKg, reps);
  const lombardi = lombardi1RM(loadKg, reps);
  const core = (epley + brzycki) / 2;
  const spread = Math.abs(epley - brzycki);
  let confidence: OneRepMaxEstimate["confidence"] = "alta";
  if (reps > 12) {
    warnings.push(
      "Séries acima de 12 repetições tornam a estimativa imprecisa; prefira testes com 3–8 reps ou aceite margem ampla."
    );
    confidence = "baixa";
  } else if (reps > 8) {
    warnings.push("Entre 9 e 12 repetições a estimativa é moderadamente confiável.");
    confidence = "moderada";
  }
  const low = Math.min(epley, brzycki, lombardi) - (reps > 10 ? spread : 0);
  const high = Math.max(epley, brzycki, lombardi) + (reps > 10 ? spread : 0);
  return {
    estimate: round(core),
    low: round(Math.max(loadKg, low)),
    high: round(high),
    confidence,
    warnings,
  };
}

export interface WarmupSet {
  loadKg: number;
  reps: number;
  purpose: string;
}

/** Arredonda para o incremento de anilha mais próximo (padrão 2,5 kg). */
export function roundToPlate(loadKg: number, step = 2.5): number {
  return Math.max(0, Math.round(loadKg / step) * step);
}

/**
 * Séries de aproximação específicas. Princípio: preparar sem fatigar —
 * nunca ultrapassar ~60-70% do volume efetivo antes das séries válidas.
 * Barra vazia = 20 kg (configurável).
 */
export function warmupSets(
  workloadKg: number,
  experience: "iniciante" | "intermediario" | "avancado",
  barKg = 20
): WarmupSet[] {
  if (!(workloadKg > 0)) throw new RangeError("Carga de trabalho deve ser maior que zero");
  const w = roundToPlate(workloadKg);
  const sets: WarmupSet[] = [];
  if (w <= barKg + 2.5) {
    sets.push({ loadKg: roundToPlate(w * 0.6), reps: 8, purpose: "Ativação leve e groove motor" });
    return sets;
  }
  sets.push({ loadKg: barKg, reps: 10, purpose: "Mobilidade específica e ativação" });
  sets.push({ loadKg: roundToPlate(w * 0.4), reps: 8, purpose: "Aproximação 40% — controle técnico" });
  sets.push({ loadKg: roundToPlate(w * 0.6), reps: 5, purpose: "Aproximação 60% — groove na velocidade de trabalho" });
  if (experience !== "iniciante" && w >= 80) {
    sets.push({ loadKg: roundToPlate(w * 0.75), reps: 3, purpose: "Aproximação 75% — aproximar da carga de trabalho" });
  }
  if (experience === "avancado" && w >= 140) {
    sets.push({ loadKg: roundToPlate(w * 0.88), reps: 1, purpose: "Singles de potentsiação (88%)" });
  }
  // Nunca aquecer pesado demais: o último bloco deve ter RIR ≥ 4.
  return sets;
}

export function round(n: number): number {
  return Math.round(n * 10) / 10;
}

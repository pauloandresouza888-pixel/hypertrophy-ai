/**
 * Nutrição esportiva — estimativas determinísticas com margens explícitas.
 * NÃO prescreve dietas terapêuticas (diabetes, doença renal etc.) nem fármacos.
 * Orientação geral para adultos saudáveis; casos clínicos → nutricionista/médico.
 */

export interface NutritionInput {
  sex: "masculino" | "feminino" | "outro" | "prefiro_nao_dizer";
  age: number;
  weightKg: number;
  heightCm: number;
  activityLevel: "sedentario" | "leve" | "moderado" | "intenso" | "muito_intenso";
  objective: "deficit" | "manutencao" | "superavit" | "recomposicao";
}

export interface NutritionPlan {
  bmr: number;
  tdee: number;
  targetKcal: number;
  kcalDelta: number;
  proteinG: [number, number];
  fatG: [number, number];
  carbsG: [number, number];
  fiberG: number;
  waterMl: number;
  bmi: number;
  marginNote: string;
  disclaimer: string;
}

/** Mifflin-St Jeor (1990). Para 'outro'/'prefiro_nao_dizer' usa-se a média das duas equações. */
export function mifflinStJeor(input: Pick<NutritionInput, "sex" | "age" | "weightKg" | "heightCm">): number {
  const base = 10 * input.weightKg + 6.25 * input.heightCm - 5 * input.age;
  if (input.sex === "masculino") return base + 5;
  if (input.sex === "feminino") return base - 161;
  return base - 78; // ponto médio entre +5 e −161
}

export function activityMultiplier(level: NutritionInput["activityLevel"]): number {
  return { sedentario: 1.2, leve: 1.375, moderado: 1.55, intenso: 1.725, muito_intenso: 1.9 }[level];
}

export function buildNutritionPlan(input: NutritionInput): NutritionPlan {
  if (input.age < 14 || input.weightKg <= 0 || input.heightCm <= 0) {
    throw new RangeError("Dados insuficientes para estimar gasto energético");
  }
  const bmr = mifflinStJeor(input);
  const tdee = bmr * activityMultiplier(input.activityLevel);

  const deltaMap = {
    deficit: -0.2 * tdee - 100, // ~500 kcal abaixo
    manutencao: 0,
    superavit: 0.1 * tdee + 150, // ~+300–400 kcal
    recomposicao: 0,
  } as const;
  const targetKcal = tdee + deltaMap[input.objective];

  // Proteína: recomendação para treino resistido — Morton et al. BJSM 2018 (~1,6 g/kg;
  // até ~2,2 em déficit/atletas avançados). Déficit recebe banda mais alta.
  const protein: [number, number] =
    input.objective === "deficit"
      ? [1.8 * input.weightKg, 2.4 * input.weightKg]
      : [1.6 * input.weightKg, 2.2 * input.weightKg];

  // Gordura: ≥0,6 g/kg (mínimo hormonal/estrutural) até ~1,0 g/kg.
  const fat: [number, number] = [0.6 * input.weightKg, 1.0 * input.weightKg];

  // Carboidrato: restante das calorias (4 kcal/g; proteína 4; gordura 9).
  const carbsFor = (proteinG: number, fatG: number): number =>
    Math.max(0, (targetKcal - proteinG * 4 - fatG * 9) / 4);
  const carbs: [number, number] = [carbsFor(protein[1], fat[1]), carbsFor(protein[0], fat[0])];

  const fiberG = Math.round((14 * targetKcal) / 1000);
  const waterMl = Math.round(input.weightKg * 35 + (input.activityLevel === "intenso" || input.activityLevel === "muito_intenso" ? 500 : 0));
  const bmi = input.weightKg / Math.pow(input.heightCm / 100, 2);

  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    targetKcal: Math.round(targetKcal),
    kcalDelta: Math.round(deltaMap[input.objective]),
    proteinG: [Math.round(protein[0]), Math.round(protein[1])],
    fatG: [Math.round(fat[0]), Math.round(fat[1])],
    carbsG: [Math.round(carbs[0]), Math.round(carbs[1])],
    fiberG,
    waterMl,
    bmi: Math.round(bmi * 10) / 10,
    marginNote:
      "Equações preditivas têm erro típico de ±10–15%. Ajuste as metas pela tendência real de peso/medidas em 2–4 semanas — nunca por variação diária.",
    disclaimer:
      "Orientação geral para adultos saudáveis praticantes de treino resistido. Não substitui avaliação de nutricionista ou médico, especialmente em doenças, gestação, medicamentos ou transtornos alimentares. Não prescrevemos hormônios ou fármacos.",
  };
}

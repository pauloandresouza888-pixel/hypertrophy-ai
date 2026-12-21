import { beforeAll, describe, it, expect } from "vitest";
import { estimate1RM, warmupSets, roundToPlate, epley1RM, brzycki1RM } from "../src/lib/engine/orm";
import { weeklyVolumeBand, volumeStatus } from "../src/lib/engine/volume";
import { suggestNextLoad } from "../src/lib/engine/progression";
import { mifflinStJeor, buildNutritionPlan } from "../src/lib/engine/nutrition";
import { generateProgram, normalizeEquipment, type ExerciseRow } from "../src/lib/engine/program";
import { assessPubTypes } from "../src/lib/engine/evidence";
import { createClient } from "@libsql/client";
import path from "node:path";

describe("orm — estimativa de 1RM", () => {
  it("Epley e Brzycki retornam valores conhecidos", () => {
    expect(epley1RM(100, 10)).toBeCloseTo(133.33, 1);
    expect(brzycki1RM(100, 10)).toBeCloseTo(133.33, 1);
  });
  it("1 repetição retorna a própria carga com confiança alta", () => {
    const r = estimate1RM(180, 1);
    expect(r.estimate).toBe(180);
    expect(r.confidence).toBe("alta");
  });
  it("estimativa sempre cobre a carga usada", () => {
    const r = estimate1RM(60, 12);
    expect(r.low).toBeGreaterThanOrEqual(60);
    expect(r.high).toBeGreaterThanOrEqual(r.estimate);
  });
  it("rejeita entradas inválidas", () => {
    expect(() => estimate1RM(0, 8)).toThrow(RangeError);
    expect(() => estimate1RM(100, 0)).toThrow(RangeError);
    expect(() => estimate1RM(100, 31)).toThrow(RangeError);
  });
  it("reps altas degradam a confiança e geram aviso", () => {
    const r = estimate1RM(40, 20);
    expect(r.confidence).toBe("baixa");
    expect(r.warnings.length).toBeGreaterThan(0);
  });
});

describe("orm — séries de aproximação", () => {
  it("nunca ultrapassa a carga de trabalho e termina abaixo dela", () => {
    const sets = warmupSets(120, "intermediario");
    expect(sets.length).toBeGreaterThanOrEqual(3);
    expect(sets.length).toBeLessThanOrEqual(5);
    for (const s of sets) expect(s.loadKg).toBeLessThan(120);
    expect(roundToPlate(123)).toBe(122.5);
  });
  it("cargas muito leves exigem apenas ativação", () => {
    const sets = warmupSets(22.5, "iniciante");
    expect(sets.length).toBe(1);
  });
});

describe("volume — faixas semanais", () => {
  it("iniciante 8–12, intermediário 12–18, avançado 16–22 (hipertrofia)", () => {
    expect(weeklyVolumeBand("iniciante", "hipertrofia")).toMatchObject({ min: 8, max: 12 });
    expect(weeklyVolumeBand("intermediario", "hipertrofia")).toMatchObject({ min: 12, max: 18 });
    expect(weeklyVolumeBand("avancado", "hipertrofia")).toMatchObject({ min: 16, max: 22 });
  });
  it("classifica séries na faixa corretamente", () => {
    const band = weeklyVolumeBand("intermediario", "hipertrofia");
    expect(volumeStatus(10, band)).toBe("abaixo");
    expect(volumeStatus(15, band)).toBe("na_faixa");
    expect(volumeStatus(20, band)).toBe("acima");
  });
});

describe("progressão dupla", () => {
  const done = (reps: number, rir: number) => Array.from({ length: 4 }, () => ({ loadKg: 100, reps, rir }));
  it("topo da faixa + RIR controlado → aumentar carga", () => {
    const s = suggestNextLoad(done(12, 2), 8, 12, 2.5);
    expect(s.action).toBe("aumentar_carga");
    expect(s.suggestedLoadKg).toBe(102.5);
  });
  it("dentro da faixa mas sem atingir topo → aumentar reps", () => {
    const s = suggestNextLoad(done(10, 2), 8, 12, 2.5);
    expect(s.action).toBe("aumentar_reps");
    expect(s.suggestedLoadKg).toBe(100);
  });
  it("abaixo do mínimo → manter carga", () => {
    const s = suggestNextLoad(done(7, 3), 8, 12, 2.5);
    expect(s.action).toBe("manter");
  });
  it("abaixo do mínimo com RIR alto → reduzir carga", () => {
    const s = suggestNextLoad(done(6, 6), 8, 12, 2.5);
    expect(s.action).toBe("reduzir_carga");
  });
});

describe("nutrição", () => {
  it("Mifflin-St Jeor — homem 80 kg, 180 cm, 30 anos = 1780 kcal", () => {
    expect(mifflinStJeor({ sex: "masculino", age: 30, weightKg: 80, heightCm: 180 })).toBeCloseTo(1780, 0);
  });
  it("Mifflin-St Jeor — mulher 60 kg, 165 cm, 30 anos = 1320 kcal", () => {
    expect(mifflinStJeor({ sex: "feminino", age: 30, weightKg: 60, heightCm: 165 })).toBeCloseTo(1320, 0);
  });
  it("superávit > manutenção > déficit", () => {
    const base = { sex: "masculino" as const, age: 28, weightKg: 75, heightCm: 178, activityLevel: "moderado" as const };
    const up = buildNutritionPlan({ ...base, objective: "superavit" }).targetKcal;
    const maint = buildNutritionPlan({ ...base, objective: "manutencao" }).targetKcal;
    const down = buildNutritionPlan({ ...base, objective: "deficit" }).targetKcal;
    expect(up).toBeGreaterThan(maint);
    expect(maint).toBeGreaterThan(down);
  });
  it("proteína nunca abaixo de 1,6 g/kg e gordura ≥ 0,6 g/kg", () => {
    const p = buildNutritionPlan({ sex: "feminino", age: 25, weightKg: 55, heightCm: 162, activityLevel: "leve", objective: "recomposicao" });
    expect(p.proteinG[0]).toBeGreaterThanOrEqual(Math.round(1.6 * 55));
    expect(p.fatG[0]).toBeGreaterThanOrEqual(Math.round(0.6 * 55));
    expect(p.waterMl).toBeGreaterThan(1000);
  });
});

describe("motor de prescrição", () => {
  let EXERCISES: ExerciseRow[] = [];
  beforeAll(async () => {
    const client = createClient({ url: `file:${path.join(process.cwd(), "data", "hypertrophy.db")}` });
    const rs = await client.execute("SELECT * FROM exercises ORDER BY id");
    EXERCISES = rs.rows.map((r: any) => ({
      id: r.id, namePt: r.name_pt, nameEn: r.name_en,
      musclePrimary: r.muscle_primary,
      muscleSecondary: JSON.parse(r.muscle_secondary),
      muscleStabilizer: JSON.parse(r.muscle_stabilizer),
      equipment: r.equipment, movementPattern: r.movement_pattern,
      level: r.level, compound: !!r.compound,
      repRange: r.rep_range, restSec: r.rest_sec, rir: r.rir,
      biomech: JSON.parse(r.biomech),
    }));
  });

  const profile = {
    experience: "intermediario" as const,
    goal: "hipertrofia" as const,
    daysPerWeek: 4,
    sessionMinutes: 75,
    equipment: ["academia_completa"],
    limitations: "",
  };

  it("gera 4 sessões nomeadas e determinísticas", () => {
    const a = generateProgram(profile, EXERCISES);
    const b = generateProgram(profile, EXERCISES);
    expect(a.sessions).toHaveLength(4);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it("todo exercício prescrito tem justificativa, alternativas e ordem", () => {
    const p = generateProgram(profile, EXERCISES);
    for (const s of p.sessions) {
      for (const e of s.exercises) {
        expect(e.justification.length).toBeGreaterThan(80);
        expect(Array.isArray(e.alternatives)).toBe(true);
        expect(e.order).toBeGreaterThanOrEqual(1);
        expect(e.sets).toBeGreaterThan(0);
      }
    }
  });

  it("respeita equipamento limitado — sem máquinas com apenas halteres", () => {
    const home = generateProgram({ ...profile, equipment: ["halteres"], daysPerWeek: 3 }, EXERCISES);
    for (const s of home.sessions) {
      for (const e of s.exercises) {
        expect(["halteres", "peso_corporal"]).toContain(e.equipment);
      }
    }
  });

  it("iniciante nunca recebe exercício de nível avançado", () => {
    const beg = generateProgram({ ...profile, experience: "iniciante" }, EXERCISES);
    for (const s of beg.sessions) {
      for (const e of s.exercises) {
        expect(e.level).not.toBe("avancado");
      }
    }
  });

  it("volume semanal direto de peito fica dentro ou perto da faixa intermediária", () => {
    const p = generateProgram(profile, EXERCISES);
    const peito = p.weeklyVolume.find((v) => v.muscle === "peito");
    expect(peito).toBeDefined();
    expect(peito!.direct).toBeGreaterThanOrEqual(8);
  });

  it("normalizeEquipment expande academia_completa", () => {
    const eq = normalizeEquipment(["academia_completa"]);
    expect(eq.has("maquina") && eq.has("polia") && eq.has("barra")).toBe(true);
  });
});

describe("classificação de evidência", () => {
  it("meta-análise → tier alta", () => {
    expect(assessPubTypes(["Meta-Analysis", "Journal Article"]).tier).toBe("alta");
  });
  it("RCT → moderada", () => {
    expect(assessPubTypes(["Randomized Controlled Trial"]).tier).toBe("moderada");
  });
  it("preprint → preprint", () => {
    expect(assessPubTypes(["Preprint"]).tier).toBe("preprint");
  });
});

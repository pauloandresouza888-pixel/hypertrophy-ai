/**
 * Motor de prescrição — regras determinísticas, auditáveis e testáveis.
 * Nenhuma decisão crítica é delegada a LLM: split, escolha de exercícios,
 * ordem, volume semanal e justificativas derivam de dados estruturados.
 */
import { MUSCLES, muscleName, type MuscleKey } from "../muscles";
import { weeklyVolumeBand, volumeStatus, rirTarget, type Experience, type Goal, type VolumeBand, type VolumeStatus } from "./volume";

export interface ExerciseRow {
  id: string;
  namePt: string;
  nameEn: string;
  musclePrimary: string;
  muscleSecondary: string[];
  muscleStabilizer: string[];
  equipment: string;
  movementPattern: string;
  level: Experience;
  compound: boolean;
  repRange: string;
  restSec: number;
  rir: string;
  biomech: Record<string, string>;
}

export interface ProfileInput {
  experience: Experience;
  goal: Goal;
  daysPerWeek: number;
  sessionMinutes: number;
  equipment: string[]; // tags normalizadas (ver normalizeEquipment)
  limitations?: string;
}

export interface PrescribedExercise extends ExerciseRow {
  sets: number;
  order: number;
  role: "composto_principal" | "composto_acessorio" | "isolador";
  justification: string;
  alternatives: string[];
}

export interface SessionPlan {
  key: string;
  name: string;
  focus: string;
  exercises: PrescribedExercise[];
  estimatedMinutes: number;
  trimmedNote?: string;
}

export interface GeneratedProgram {
  splitName: string;
  philosophy: string[];
  weeklySchedule: string[];
  sessions: SessionPlan[];
  weeklyVolume: Array<{ muscle: string; name: string; direct: number; indirect: number; status: VolumeStatus }>;
  band: VolumeBand;
  rirTarget: string;
  notes: string[];
}

/* -----------------------------------------------
 * Equipamento
 * --------------------------------------------- */
const RESIDENTIAL = new Set(["barra", "halteres", "banco", "peso_corporal"]);
export function normalizeEquipment(tags: string[]): Set<string> {
  const t = new Set(tags);
  if (t.has("academia_completa")) {
    return new Set(["barra", "halteres", "maquina", "polia", "smith", "banco", "peso_corporal"]);
  }
  if (t.has("academia_residencial")) {
    for (const x of RESIDENTIAL) t.add(x);
  }
  if (t.has("maquinas")) t.add("maquina");
  t.add("peso_corporal");
  return t;
}

/* -----------------------------------------------
 * Splits
 * --------------------------------------------- */
type SlotRole = "composto_principal" | "composto_acessorio" | "isolador";
interface Slot {
  muscle: MuscleKey;
  patterns: string[];
  role: SlotRole;
  prefer?: string[]; // ids preferidos
}

const SLOTS: Record<string, { name: string; focus: string; slots: Slot[] }> = {
  FULL_A: {
    name: "Full Body A",
    focus: "Compostos de joelho e empurrar horizontal",
    slots: [
      { muscle: "quadriceps", patterns: ["dominante_joelho"], role: "composto_principal", prefer: ["agachamento_livre"] },
      { muscle: "peito", patterns: ["empurrar_horizontal"], role: "composto_principal", prefer: ["supino_reto_barra"] },
      { muscle: "costas", patterns: ["puxar_horizontal"], role: "composto_principal", prefer: ["remada_curvada"] },
      { muscle: "posterior", patterns: ["dominante_quadril"], role: "composto_acessorio", prefer: ["terra_romeno"] },
      { muscle: "delts_lat", patterns: ["isolamento"], role: "isolador" },
      { muscle: "biceps", patterns: ["isolamento"], role: "isolador" },
    ],
  },
  FULL_B: {
    name: "Full Body B",
    focus: "Compostos de quadril, empurrar vertical e puxar vertical",
    slots: [
      { muscle: "gluteos", patterns: ["dominante_quadril"], role: "composto_principal", prefer: ["hip_thrust"] },
      { muscle: "delts_ant", patterns: ["empurrar_vertical"], role: "composto_principal", prefer: ["desenvolvimento_halter"] },
      { muscle: "costas", patterns: ["puxar_vertical"], role: "composto_principal", prefer: ["puxada_polia"] },
      { muscle: "quadriceps", patterns: ["dominante_joelho"], role: "composto_acessorio", prefer: ["leg_press"] },
      { muscle: "posterior", patterns: ["isolamento"], role: "isolador", prefer: ["cadeira_flexora"] },
      { muscle: "triceps", patterns: ["isolamento"], role: "isolador" },
      { muscle: "panturrilhas", patterns: ["isolamento"], role: "isolador" },
    ],
  },
  UPPER_A: {
    name: "Upper A (ênfase horizontal)",
    focus: "Empurrar e puxar horizontais + deltoide lateral",
    slots: [
      { muscle: "peito", patterns: ["empurrar_horizontal"], role: "composto_principal", prefer: ["supino_reto_barra"] },
      { muscle: "costas", patterns: ["puxar_horizontal"], role: "composto_principal", prefer: ["remada_curvada"] },
      { muscle: "peito", patterns: ["empurrar_horizontal", "isolamento"], role: "composto_acessorio", prefer: ["supino_inclinado_halter"] },
      { muscle: "costas", patterns: ["puxar_horizontal"], role: "composto_acessorio", prefer: ["remada_polia_sentada"] },
      { muscle: "delts_lat", patterns: ["isolamento"], role: "isolador" },
      { muscle: "triceps", patterns: ["isolamento"], role: "isolador", prefer: ["triceps_polia"] },
      { muscle: "biceps", patterns: ["isolamento"], role: "isolador", prefer: ["rosca_barra"] },
    ],
  },
  UPPER_B: {
    name: "Upper B (ênfase vertical)",
    focus: "Empurrar e puxar verticais + posterior de ombro",
    slots: [
      { muscle: "delts_ant", patterns: ["empurrar_vertical"], role: "composto_principal", prefer: ["desenvolvimento_halter"] },
      { muscle: "costas", patterns: ["puxar_vertical"], role: "composto_principal", prefer: ["puxada_polia"] },
      { muscle: "peito", patterns: ["isolamento"], role: "isolador", prefer: ["peck_deck"] },
      { muscle: "delts_post", patterns: ["isolamento"], role: "isolador", prefer: ["face_pull"] },
      { muscle: "biceps", patterns: ["isolamento"], role: "isolador", prefer: ["rosca_alternada"] },
      { muscle: "triceps", patterns: ["isolamento"], role: "isolador", prefer: ["triceps_testa"] },
    ],
  },
  LOWER_A: {
    name: "Lower A (ênfase joelho)",
    focus: "Compostos de quadríceps + isquiotibiais",
    slots: [
      { muscle: "quadriceps", patterns: ["dominante_joelho"], role: "composto_principal", prefer: ["agachamento_livre"] },
      { muscle: "posterior", patterns: ["dominante_quadril"], role: "composto_principal", prefer: ["terra_romeno"] },
      { muscle: "quadriceps", patterns: ["isolamento"], role: "isolador", prefer: ["cadeira_extensora"] },
      { muscle: "panturrilhas", patterns: ["isolamento"], role: "isolador", prefer: ["panturrilha_em_pe"] },
      { muscle: "core", patterns: ["core"], role: "isolador", prefer: ["elevacao_pernas"] },
    ],
  },
  LOWER_B: {
    name: "Lower B (ênfase quadril)",
    focus: "Glúteos e cadeia posterior em comprimento longo",
    slots: [
      { muscle: "gluteos", patterns: ["dominante_quadril"], role: "composto_principal", prefer: ["hip_thrust"] },
      { muscle: "quadriceps", patterns: ["dominante_joelho"], role: "composto_principal", prefer: ["agachamento_bulgaro"] },
      { muscle: "posterior", patterns: ["isolamento"], role: "isolador", prefer: ["cadeira_flexora"] },
      { muscle: "eretores", patterns: ["isolamento", "dominante_quadril"], role: "isolador", prefer: ["extensao_lombar"] },
      { muscle: "panturrilhas", patterns: ["isolamento"], role: "isolador", prefer: ["panturrilha_sentada"] },
      { muscle: "core", patterns: ["core"], role: "isolador", prefer: ["prancha"] },
    ],
  },
};

const SPLIT_WEEK: Record<number, { name: string; week: string[] }> = {
  2: { name: "Full Body 2×/semana", week: ["FULL_A", "FULL_B"] },
  3: { name: "Full Body 3×/semana", week: ["FULL_A", "FULL_B", "FULL_A"] },
  4: { name: "Upper/Lower 4×/semana", week: ["UPPER_A", "LOWER_A", "UPPER_B", "LOWER_B"] },
  5: { name: "Upper/Lower + PPL 5×/semana", week: ["UPPER_A", "LOWER_A", "UPPER_B", "LOWER_B", "FULL_A"] },
  6: { name: "Upper/Lower 6×/semana", week: ["UPPER_A", "LOWER_A", "UPPER_B", "LOWER_B", "UPPER_A", "LOWER_B"] },
  7: { name: "Upper/Lower 6× + recuperação ativa", week: ["UPPER_A", "LOWER_A", "UPPER_B", "LOWER_B", "UPPER_A", "LOWER_B"] },
};

/* -----------------------------------------------
 * Seleção de exercícios
 * --------------------------------------------- */
const LEVEL_RANK: Record<Experience, number> = { iniciante: 0, intermediario: 1, avancado: 2 };

function slotSets(exp: Experience, role: SlotRole, goal: Goal): number {
  if (role === "composto_principal") return goal === "forca" ? (exp === "iniciante" ? 4 : 5) : exp === "avancado" ? 4 : 3;
  if (role === "composto_acessorio") return exp === "avancado" ? 4 : 3;
  return exp === "iniciante" ? 2 : exp === "avancado" ? 4 : 3;
}

function fitsEquipment(ex: ExerciseRow, allowed: Set<string>): boolean {
  return allowed.has(ex.equipment) || ex.equipment === "peso_corporal";
}

function pickCandidates(slot: Slot, exp: Experience, allowed: Set<string>, all: ExerciseRow[]): ExerciseRow[] {
  const levelCap = exp === "iniciante" ? 1 : 2; // iniciante evita exercícios de nível avançado
  let pool = all.filter(
    (e) =>
      fitsEquipment(e, allowed) &&
      slot.patterns.includes(e.movementPattern) &&
      (e.musclePrimary === slot.muscle || e.muscleSecondary.includes(slot.muscle)) &&
      LEVEL_RANK[e.level] <= levelCap
  );
  // Preferência explícita do slot primeiro, depois compostos (para roles composto), depois id (determinístico)
  pool = pool.sort((a, b) => {
    const pa = slot.prefer?.indexOf(a.id) ?? -1;
    const pb = slot.prefer?.indexOf(b.id) ?? -1;
    const sa = pa === -1 ? 100 : pa;
    const sb = pb === -1 ? 100 : pb;
    if (sa !== sb) return sa - sb;
    if (slot.role !== "isolador" && a.compound !== b.compound) return a.compound ? -1 : 1;
    return a.id.localeCompare(b.id);
  });
  return pool;
}

function justificationFor(ex: ExerciseRow, role: SlotRole, profile: ProfileInput, order: number): string {
  const primary = muscleName(ex.musclePrimary);
  const secondaries = ex.muscleSecondary.map(muscleName).join(", ") || "apoio postural mínimo";
  const biomech = ex.biomech ?? {};
  const features = [
    biomech.rom ? `amplitude: ${biomech.rom}` : null,
    biomech.estabilidade ? `estabilidade: ${biomech.estabilidade}` : null,
    biomech.curva ? `curva de resistência: ${biomech.curva}` : null,
    biomech.comprimento ? `trabalho em ${biomech.comprimento}` : null,
  ].filter(Boolean).join("; ");
  const roleLabel =
    role === "composto_principal"
      ? "composto âncora — maior demanda neural e de tensão mecânica da sessão"
      : role === "composto_acessorio"
        ? "composto acessório — volume adicional de qualidade para o grupo-alvo"
        : "isolador — tensão direcionada, útil para completar volume sem excesso de fadiga sistêmica";
  const orderMsg =
    order === 1
      ? "Posicionado no início da sessão por demandar mais técnica e desempenho."
      : "Posicionado após os compostos: quando os grandes padrões já foram executados frescos.";
  const goalMsg =
    profile.goal === "forca"
      ? "Para força, prioriza técnica e progressão de carga acima de falha."
      : "Para hipertrofia, mantém proximidade da falha controlada (RIR alvo) com progressão dupla.";
  const limitation = profile.limitations?.trim()
    ? `Limitação registrada ("${profile.limitations.trim()}"): use amplitude confortável e técnica antes de carga; dor aguda → interromper e procurar profissional.`
    : "Sem limitações registradas; ajuste amplitude e pegada ao seu conforto articular.";
  return `${ex.namePt} foi selecionado para ${primary} (com ${secondaries} como sinergia). ${roleLabel}. Biomecânica — ${features}. ${orderMsg} ${goalMsg} ${limitation}`;
}

function estimateMinutes(exercises: Array<{ sets: number; restSec: number }>): number {
  const work = 50; // segundos por série (exc + transição curta)
  const totalSets = exercises.reduce((acc, e) => acc + e.sets, 0);
  const restTotal = exercises.reduce((acc, e) => acc + e.sets * e.restSec, 0) / 60;
  return Math.round(10 + (totalSets * work) / 60 + restTotal);
}

/* -----------------------------------------------
 * Geração
 * --------------------------------------------- */
export function generateProgram(profile: ProfileInput, allExercises: ExerciseRow[]): GeneratedProgram {
  const available = normalizeEquipment(profile.equipment);
  const splitDef = SPLIT_WEEK[Math.min(7, Math.max(2, profile.daysPerWeek))];
  const band = weeklyVolumeBand(profile.experience, profile.goal);
  const used = new Set<string>();

  // Contagem de exposições por slot para variar entre dias A repetidos
  const exposureCount = new Map<string, number>();

  const sessions: SessionPlan[] = splitDef.week.map((tplKey, idx) => {
    const tpl = SLOTS[tplKey];
    const dayLetter = String.fromCharCode(65 + idx);
    const picked: PrescribedExercise[] = [];
    let order = 1;
    for (const slot of tpl.slots) {
      const candidates = pickCandidates(slot, profile.experience, available, allExercises);
      if (candidates.length === 0) continue;
      const key = `${tplKey}:${slot.muscle}:${slot.patterns.join("|")}`;
      const expCount = exposureCount.get(key) ?? 0;
      // Escolhe o próximo candidato ainda não usado nesta semana; se acabarem, reutiliza variando pelo índice
      let chosen = candidates.find((c) => !used.has(c.id));
      if (!chosen) chosen = candidates[expCount % candidates.length];
      exposureCount.set(key, expCount + 1);
      used.add(chosen.id);
      picked.push({
        ...chosen,
        sets: slotSets(profile.experience, slot.role, profile.goal),
        order: order++,
        role: slot.role,
        justification: "", // preenchida abaixo
        alternatives: [],
        repRange: profile.goal === "forca" && slot.role === "composto_principal" ? "4–8" : chosen.repRange,
        rir: profile.goal === "forca" && slot.role === "composto_principal" ? "1–3" : chosen.rir,
      });
    }
    // Alternativas: mesma musculatura primária ou padrão, excluindo os já prescritos nesta sessão
    const pickedIds = new Set(picked.map((p) => p.id));
    for (const p of picked) {
      p.alternatives = allExercises
        .filter(
          (e) =>
            !pickedIds.has(e.id) &&
            (e.musclePrimary === p.musclePrimary || e.movementPattern === p.movementPattern) &&
            fitsEquipment(e, available)
        )
        .slice(0, 2)
        .map((e) => e.namePt);
      p.justification = justificationFor(p, p.role, profile, p.order);
    }
    // Orçamento de tempo: corta isoladores finais se exceder a sessão
    let estimated = estimateMinutes(picked);
    let trimmedNote: string | undefined;
    while (estimated > profile.sessionMinutes && picked.length > 4) {
      const last = picked[picked.length - 1];
      if (last.role === "isolador") {
        picked.pop();
        trimmedNote = `Sessão ajustada a ${profile.sessionMinutes} min: ${last.namePt} foi removido para caber no seu tempo.`;
        estimated = estimateMinutes(picked);
      } else break;
    }
    return {
      key: dayLetter,
      name: tpl.name,
      focus: tpl.focus,
      exercises: picked,
      estimatedMinutes: estimated,
      trimmedNote,
    };
  });

  // Volume semanal: direto = 1 série, indireto = 0,5 série (nunca contado como direto)
  const weeklyDirect = new Map<string, number>();
  const weeklyIndirect = new Map<string, number>();
  const countFor = (key: string, map: Map<string, number>, v: number) => map.set(key, (map.get(key) ?? 0) + v);

  // Recalcula por chave de sessão (A/B repetidas somam)
  for (let i = 0; i < sessions.length; i++) {
    const s = sessions[i];
    for (const ex of s.exercises) {
      countFor(ex.musclePrimary, weeklyDirect, ex.sets);
      for (const m of ex.muscleSecondary) countFor(m, weeklyIndirect, ex.sets * 0.5);
    }
  }

  const allMuscles = new Set<string>([...weeklyDirect.keys(), ...weeklyIndirect.keys()]);
  const weeklyVolume = [...allMuscles]
    .map((m) => {
      const direct = weeklyDirect.get(m) ?? 0;
      const indirect = Math.round((weeklyIndirect.get(m) ?? 0) * 10) / 10;
      return {
        muscle: m,
        name: muscleName(m),
        direct: Math.round(direct * 10) / 10,
        indirect,
        status: volumeStatus(direct, band),
      };
    })
    .sort((a, b) => b.direct - a.direct);

  const notes = [
    "Cada músculo é treinado ao menos 2×/semana quando o split permite (Schoenfeld et al., Sports Med 2016).",
    "Progressão dupla: ao atingir o topo da faixa de reps com RIR controlado, suba 2,5–5 kg (membros inferiores) ou 2,5 kg (superiores).",
    `Alvo de proximidade da falha para seu nível: RIR ${rirTarget(profile.experience)}. Falha total nunca é obrigatória.`,
    "Reavalie o programa a cada 4–6 semanas (cargas, RIR, medidas) ou se dor, estagnação ou baixa adesão surgirem.",
    "Séries indiretas contam ≈0,5 série; não substituem volume direto do grupo prioritário.",
  ];

  return {
    splitName: splitDef.name,
    philosophy: [
      "Estímulo adequado > mais exercícios",
      "Tensão mecânica + proximidade da falha controlada",
      "Frequência ≥ 2×/semana por músculo",
      "Progressão dupla e ajuste por RIR",
    ],
    weeklySchedule: splitDef.week.map((k, i) => `${String.fromCharCode(65 + i)} · ${SLOTS[k].name}`),
    sessions,
    weeklyVolume,
    band,
    rirTarget: rirTarget(profile.experience),
    notes,
  };
}

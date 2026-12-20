import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "E-mail muito longo")
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, "E-mail inválido");

export const nameSchema = z
  .string()
  .trim()
  .min(2, "Nome muito curto")
  .max(80, "Nome muito longo")
  .regex(/^[^<>{}\\]+$/, "Nome contém caracteres inválidos");

// bcrypt considera apenas os primeiros 72 bytes — limitar para não enganar o usuário
export const passwordSchema = z
  .string()
  .min(8, "A senha deve ter ao menos 8 caracteres")
  .max(72, "A senha deve ter no máximo 72 caracteres")
  .regex(/[A-Za-zÀ-ÿ]/, "A senha deve conter ao menos uma letra")
  .regex(/[0-9]/, "A senha deve conter ao menos um número");

export const signupSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Informe a senha").max(72),
});

export const EQUIPMENT_TAGS = [
  "academia_completa",
  "academia_residencial",
  "halteres",
  "barra",
  "maquinas",
  "polias",
  "smith",
  "banco",
  "peso_corporal",
] as const;

export const assessmentSchema = z.object({
  age: z.number().int().min(12).max(100),
  sex: z.enum(["masculino", "feminino", "outro", "prefiro_nao_dizer"]),
  heightCm: z.number().min(100).max(250),
  weightKg: z.number().min(25).max(350),
  bodyfatPct: z.number().min(3).max(70).nullable().optional(),
  experience: z.enum(["iniciante", "intermediario", "avancado"]),
  experienceMonths: z.number().int().min(0).max(600).nullable().optional(),
  goal: z.enum(["hipertrofia", "forca", "recomposicao"]),
  daysPerWeek: z.number().int().min(1).max(7),
  sessionMinutes: z.number().int().min(15).max(240),
  equipment: z.array(z.enum(EQUIPMENT_TAGS)).min(1, "Selecione ao menos um equipamento"),
  sleepHours: z.number().min(2).max(14).nullable().optional(),
  stress: z.enum(["baixo", "moderado", "alto"]).nullable().optional(),
  activityLevel: z.enum(["sedentario", "leve", "moderado", "intenso", "muito_intenso"]),
  occupationActivity: z.enum(["sentado", "em_pe", "fisico", "misto"]).nullable().optional(),
  trainingHistory: z.string().trim().max(2000).nullable().optional(),
  limitations: z.string().trim().max(1000).nullable().optional(),
});

export const setLogSchema = z.object({
  exerciseId: z.string().trim().min(1).max(64),
  sessionId: z.string().trim().min(8).max(64).regex(/^[a-zA-Z0-9_-]+$/, "sessionId inválido"),
  sets: z
    .array(
      z.object({
        setNumber: z.number().int().min(1).max(30),
        reps: z.number().int().min(0).max(100),
        loadKg: z.number().min(0).max(1000),
        rir: z.number().min(0).max(10).nullable().optional(),
        note: z.string().trim().max(280).nullable().optional(),
      })
    )
    .min(1)
    .max(20),
});

export const measurementSchema = z.object({
  weightKg: z.number().min(25).max(350).nullable().optional(),
  waistCm: z.number().min(30).max(250).nullable().optional(),
  chestCm: z.number().min(30).max(250).nullable().optional(),
  armCm: z.number().min(10).max(80).nullable().optional(),
  thighCm: z.number().min(15).max(120).nullable().optional(),
});

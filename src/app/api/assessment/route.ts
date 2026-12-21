import { NextRequest, NextResponse } from "next/server";
import { getDb, nowMs } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { assessmentSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ProfileRow = {
  user_id: string;
  age: number | null; sex: string | null; height_cm: number | null; weight_kg: number | null;
  bodyfat_pct: number | null; experience: string | null; experience_months: number | null;
  goal: string | null; days_per_week: number | null; session_minutes: number | null;
  equipment: string; sleep_hours: number | null; stress: string | null;
  activity_level: string | null; occupation_activity: string | null;
  training_history: string | null; limitations: string | null; updated_at: number;
};

function rowToDto(r: ProfileRow) {
  return {
    age: r.age, sex: r.sex, heightCm: r.height_cm, weightKg: r.weight_kg,
    bodyfatPct: r.bodyfat_pct, experience: r.experience, experienceMonths: r.experience_months,
    goal: r.goal, daysPerWeek: r.days_per_week, sessionMinutes: r.session_minutes,
    equipment: JSON.parse(r.equipment || "[]"),
    sleepHours: r.sleep_hours, stress: r.stress, activityLevel: r.activity_level,
    occupationActivity: r.occupation_activity,
    trainingHistory: r.training_history, limitations: r.limitations,
    updatedAt: r.updated_at,
  };
}

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const db = await getDb();
  const row = await db.get<ProfileRow>("SELECT * FROM profiles WHERE user_id = ?", [user.id]);
  return NextResponse.json({ profile: row ? rowToDto(row) : null });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const parsed = assessmentSchema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return NextResponse.json({ error: first?.message ?? "Dados inválidos", field: first?.path?.[0] ?? null }, { status: 400 });
  }
  const d = parsed.data;
  const now = nowMs();
  const dba = await getDb();
  await dba.run(
      `INSERT INTO profiles (user_id, age, sex, height_cm, weight_kg, bodyfat_pct, experience, experience_months,
        goal, days_per_week, session_minutes, equipment, sleep_hours, stress, activity_level,
        occupation_activity, training_history, limitations, updated_at)
       VALUES (@user_id,@age,@sex,@height_cm,@weight_kg,@bodyfat_pct,@experience,@experience_months,
        @goal,@days_per_week,@session_minutes,@equipment,@sleep_hours,@stress,@activity_level,
        @occupation_activity,@training_history,@limitations,@updated_at)
       ON CONFLICT(user_id) DO UPDATE SET
        age=excluded.age, sex=excluded.sex, height_cm=excluded.height_cm, weight_kg=excluded.weight_kg,
        bodyfat_pct=excluded.bodyfat_pct, experience=excluded.experience, experience_months=excluded.experience_months,
        goal=excluded.goal, days_per_week=excluded.days_per_week, session_minutes=excluded.session_minutes,
        equipment=excluded.equipment, sleep_hours=excluded.sleep_hours, stress=excluded.stress,
        activity_level=excluded.activity_level, occupation_activity=excluded.occupation_activity,
        training_history=excluded.training_history, limitations=excluded.limitations, updated_at=excluded.updated_at`
    ,
    {
      user_id: user.id, age: d.age, sex: d.sex, height_cm: d.heightCm, weight_kg: d.weightKg,
      bodyfat_pct: d.bodyfatPct ?? null, experience: d.experience, experience_months: d.experienceMonths ?? null,
      goal: d.goal, days_per_week: d.daysPerWeek, session_minutes: d.sessionMinutes,
      equipment: JSON.stringify(d.equipment), sleep_hours: d.sleepHours ?? null, stress: d.stress ?? null,
      activity_level: d.activityLevel, occupation_activity: d.occupationActivity ?? null,
      training_history: d.trainingHistory ?? null, limitations: d.limitations ?? null, updated_at: now,
    });
  return NextResponse.json({ ok: true });
}

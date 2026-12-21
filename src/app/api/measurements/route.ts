import { NextRequest, NextResponse } from "next/server";
import { getDb, nowMs } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { measurementSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const db = await getDb();
  const rows = await db.all("SELECT * FROM body_measurements WHERE user_id = ? ORDER BY measured_at DESC LIMIT 60", [user.id]);
  return NextResponse.json({ measurements: rows });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const parsed = measurementSchema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return NextResponse.json({ error: first?.message ?? "Dados inválidos" }, { status: 400 });
  }
  const d = parsed.data;
  if (!d.weightKg && !d.waistCm && !d.chestCm && !d.armCm && !d.thighCm) {
    return NextResponse.json({ error: "Informe ao menos uma medida." }, { status: 400 });
  }
  const dbm = await getDb();
  await dbm.run("INSERT INTO body_measurements (user_id, measured_at, weight_kg, waist_cm, chest_cm, arm_cm, thigh_cm) VALUES (?,?,?,?,?,?,?)",
    [user.id, nowMs(), d.weightKg ?? null, d.waistCm ?? null, d.chestCm ?? null, d.armCm ?? null, d.thighCm ?? null]);
  return NextResponse.json({ ok: true }, { status: 201 });
}

import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Exporta TODOS os dados do usuário em JSON (portabilidade / LGPD). */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const db = getDb();
  const profile = db.prepare("SELECT * FROM profiles WHERE user_id = ?").get(user.id) ?? null;
  const setLogs = db
    .prepare(
      `SELECT s.logged_at, s.session_id, s.set_number, s.reps, s.load_kg, s.rir, s.note, e.name_pt AS exercise
       FROM set_logs s JOIN exercises e ON e.id = s.exercise_id
       WHERE s.user_id = ? ORDER BY s.logged_at DESC`
    )
    .all(user.id);
  const measurements = db
    .prepare("SELECT * FROM body_measurements WHERE user_id = ? ORDER BY measured_at DESC")
    .all(user.id);
  const payload = {
    exportedAt: new Date().toISOString(),
    product: "HYPERTROPHY AI",
    user,
    profile,
    setLogs,
    measurements,
  };
  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="hypertrophy-ai-meus-dados.json"',
      "Cache-Control": "no-store",
    },
  });
}

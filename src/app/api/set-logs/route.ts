import { NextRequest, NextResponse } from "next/server";
import { getDb, nowMs } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { setLogSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const sp = req.nextUrl.searchParams;
  const limit = Math.min(200, Math.max(1, Number(sp.get("limit") ?? 50) || 50));
  const exerciseId = sp.get("exerciseId");
  const todayOnly = sp.get("today") === "1";
  const db = getDb();
  const clauses = ["s.user_id = ?"];
  const params: unknown[] = [user.id];
  if (exerciseId) { clauses.push("s.exercise_id = ?"); params.push(exerciseId); }
  if (todayOnly) {
    const start = new Date(); start.setHours(0, 0, 0, 0);
    clauses.push("s.logged_at >= ?"); params.push(start.getTime());
  }
  const rows = db
    .prepare(
      `SELECT s.id, s.logged_at, s.session_id, s.exercise_id, s.set_number, s.reps, s.load_kg, s.rir, s.note,
              e.name_pt AS exercise_name
       FROM set_logs s JOIN exercises e ON e.id = s.exercise_id
       WHERE ${clauses.join(" AND ")}
       ORDER BY s.logged_at DESC, s.id DESC
       LIMIT ?`
    )
    .all(...params, limit);
  return NextResponse.json({ logs: rows });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const parsed = setLogSchema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return NextResponse.json({ error: first?.message ?? "Dados inválidos", field: first?.path?.join(".") ?? null }, { status: 400 });
  }
  const { exerciseId, sessionId, sets } = parsed.data;
  const db = getDb();
  const exercise = db.prepare("SELECT id FROM exercises WHERE id = ?").get(exerciseId);
  if (!exercise) return NextResponse.json({ error: "Exercício não encontrado" }, { status: 404 });

  const now = nowMs();
  const insert = db.prepare(
    "INSERT INTO set_logs (user_id, exercise_id, logged_at, session_id, set_number, reps, load_kg, rir, note) VALUES (?,?,?,?,?,?,?,?,?)"
  );
  const tx = db.transaction(() => {
    for (const s of sets) {
      insert.run(user.id, exerciseId, now, sessionId, s.setNumber, s.reps, s.loadKg, s.rir ?? null, s.note ?? null);
    }
  });
  tx();
  return NextResponse.json({ ok: true, inserted: sets.length }, { status: 201 });
}

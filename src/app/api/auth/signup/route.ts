import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getDb, nowMs } from "@/lib/db";
import { hashPassword, createSessionToken, sessionCookieOptions, SESSION_COOKIE, SESSION_MAX_AGE_SEC } from "@/lib/auth";
import { signupSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return NextResponse.json({ error: first?.message ?? "Dados inválidos", field: first?.path?.[0] ?? null }, { status: 400 });
  }
  const { name, email, password } = parsed.data;

  const db = await getDb();
  const exists = await db.get("SELECT 1 AS found FROM users WHERE email = ?", [email]);
  if (exists) {
    return NextResponse.json(
      { error: "Este e-mail já possui conta. Faça login ou use outro e-mail." },
      { status: 409 }
    );
  }

  const id = randomUUID();
  const passwordHash = await hashPassword(password);
  const now = nowMs();
  try {
    await db.run("INSERT INTO users (id, name, email, password_hash, created_at, updated_at) VALUES (?,?,?,?,?,?)", [id, name, email, passwordHash, now, now]);
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? "";
    if (String(code).startsWith("SQLITE_CONSTRAINT")) {
      return NextResponse.json({ error: "Este e-mail já possui conta." }, { status: 409 });
    }
    console.error("[signup] falha ao criar usuário:", err);
    return NextResponse.json({ error: "Não foi possível criar a conta. Tente novamente." }, { status: 500 });
  }

  const token = await createSessionToken(id, email);
  const res = NextResponse.json({ ok: true, user: { id, name, email } }, { status: 201 });
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(req, SESSION_MAX_AGE_SEC));
  return res;
}

import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { verifyPassword, createSessionToken, sessionCookieOptions, SESSION_COOKIE, SESSION_MAX_AGE_SEC } from "@/lib/auth";
import { loginSchema } from "@/lib/validation";
import { rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const GENERIC_ERROR = "E-mail ou senha incorretos.";
// Hash dummy para equalizar o tempo de resposta quando o usuário não existe
const DUMMY_HASH = "$2b$12$C9cSyX/7t0OLj9YfAVoIwOo6it3SUiNDsonIZCY5zWK1QhYEiAAbS";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const body = await req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Informe um e-mail válido e a senha." }, { status: 400 });
  }
  const { email, password } = parsed.data;

  const limit = rateLimit(`login:${ip}:${email}`, 5, 5 * 60 * 1000);
  if (!limit.ok) {
    return NextResponse.json(
      { error: `Muitas tentativas. Tente novamente em ${limit.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  const db = getDb();
  const user = db
    .prepare("SELECT id, name, email, password_hash FROM users WHERE email = ?")
    .get(email) as { id: string; name: string; email: string; password_hash: string } | undefined;

  // Sempre executa bcrypt: reduz oráculo de tempo entre "email inexistente" e "senha errada"
  const ok = await verifyPassword(password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !ok) {
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 401 });
  }

  const token = await createSessionToken(user.id, user.email);
  const res = NextResponse.json({ ok: true, user: { id: user.id, name: user.name, email: user.email } });
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(req, SESSION_MAX_AGE_SEC));
  return res;
}

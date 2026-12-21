import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { SESSION_COOKIE, cookieShouldBeSecure } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Exclui a conta e TODOS os dados (cascade). Ação irreversível — a UI pede confirmação explícita. */
export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const db = await getDb();
  await db.run("DELETE FROM users WHERE id = ?", [user.id]);
  const res = NextResponse.json({ ok: true });
  const secure = cookieShouldBeSecure(req);
  res.cookies.set(SESSION_COOKIE, "", { httpOnly: true, sameSite: secure ? "none" : "lax", secure, path: "/", maxAge: 0 });
  return res;
}

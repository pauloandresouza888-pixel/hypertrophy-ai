import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "./db";
import { SESSION_COOKIE, verifySessionToken } from "./auth";

export type SessionUser = { id: string; name: string; email: string };

/** Usuário autenticado da requisição atual (ou null). Uso em Server Components e Route Handlers. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = await verifySessionToken(token);
  if (!payload) return null;
  const row = getDb()
    .prepare("SELECT id, name, email FROM users WHERE id = ?")
    .get(payload.userId) as SessionUser | undefined;
  return row ?? null;
}

/** Igual a getSessionUser, mas redireciona para /login — use em páginas protegidas. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

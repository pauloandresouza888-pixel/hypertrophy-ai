/**
 * Autenticação: hash de senha (bcrypt) + sessão JWT (HS256, cookie httpOnly).
 * O segredo vem de AUTH_SECRET (ver .env.local). Nunca exposto ao cliente.
 */
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "hai_session";
export const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 7; // 7 dias

const BCRYPT_ROUNDS = 12;

function getSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "AUTH_SECRET não configurado ou fraco (mínimo 32 caracteres). Defina-o no ambiente antes de subir em produção."
      );
    }
    // Dev/test apenas: segredo local estável para não invalidar sessões a cada restart.
    return new TextEncoder().encode("hai-dev-secret-0b1e9f7a5c3d2e4f6a8b0c1d3e5f7081");
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  try {
    return await bcrypt.compare(plain, hash);
  } catch {
    return false;
  }
}

export async function createSessionToken(userId: string, email: string): Promise<string> {
  return new SignJWT({ email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SEC}s`)
    .sign(getSecret());
}

export type SessionPayload = { userId: string; email: string; exp: number };

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret(), { algorithms: ["HS256"] });
    if (!payload.sub || !payload.email) return null;
    return {
      userId: payload.sub,
      email: String(payload.email),
      exp: typeof payload.exp === "number" ? payload.exp : 0,
    };
  } catch {
    return null;
  }
}

/** Cookie Secure apenas quando a requisição chega por HTTPS (direto ou via proxy, ex.: e2b/Arena). */
export function cookieShouldBeSecure(req: { headers: Headers }): boolean {
  const proto = req.headers.get("x-forwarded-proto") ?? "";
  return proto.split(",")[0].trim().toLowerCase() === "https" || process.env.COOKIE_SECURE === "true";
}

/**
 * Atributos do cookie de sessão.
 * Em HTTPS (prévia Arena/e2b, onde o app roda embutido em iframe cross-site),
 * SameSite=Lax NUNCA é enviado → o usuário pareceria "voltar para a mesma tela"
 * após o login. Por isso, em HTTPS usamos SameSite=None (exige Secure).
 * Em HTTP local (dev/auditoria), mantemos Lax sem Secure para funcionar em qualquer navegador.
 */
export function sessionCookieOptions(req: { headers: Headers }, maxAgeSec: number) {
  const secure = cookieShouldBeSecure(req);
  return {
    httpOnly: true,
    sameSite: (secure ? "none" : "lax") as "none" | "lax",
    secure,
    path: "/",
    maxAge: maxAgeSec,
  };
}

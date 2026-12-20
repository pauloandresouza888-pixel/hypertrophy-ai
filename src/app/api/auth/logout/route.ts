import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, cookieShouldBeSecure } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const res = NextResponse.json({ ok: true });
  const secure = cookieShouldBeSecure(req);
  res.cookies.set(SESSION_COOKIE, "", { httpOnly: true, sameSite: secure ? "none" : "lax", secure, path: "/", maxAge: 0 });
  return res;
}

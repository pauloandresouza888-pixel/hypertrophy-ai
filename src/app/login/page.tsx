"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error ?? "Não foi possível entrar.");
        setLoading(false);
        return;
      }
      // Handshake pós-login: confirma que o navegador realmente guardou a sessão.
      // Se cookies estiverem bloqueados (ex.: iframe com terceiros bloqueados), avisamos em vez de quicar de volta.
      const me = await fetch("/api/auth/me", { cache: "no-store" });
      if (!me.ok) {
        setError(
          "Login válido, mas este navegador recusou o cookie de sessão (ex.: cookies de terceiros bloqueados no modo de visualização incorporada). Abra o app em uma nova guia ou permita cookies deste site e tente de novo."
        );
        setLoading(false);
        return;
      }
      const next = searchParams.get("next");
      router.push(next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
      router.refresh();
    } catch {
      setError("Falha de conexão. Verifique sua internet e tente novamente.");
      setLoading(false);
    }
  }

  return (
    <div className="card w-full max-w-md p-7">
      <Link href="/" className="no-underline">
        <p className="eyebrow">HYPERTROPHY AI</p>
      </Link>
      <h1 className="h1 mt-2">Entrar</h1>
      <p className="sub mt-1 text-sm">Bem-vindo de volta. Sua evolução continua onde parou.</p>

      <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4" noValidate>
        <div className="field">
          <label className="label" htmlFor="email">E-mail</label>
          <input id="email" className="input" type="email" autoComplete="email" placeholder="voce@exemplo.com"
            value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={254} />
        </div>
        <div className="field">
          <label className="label" htmlFor="password">Senha</label>
          <div className="flex gap-2">
            <input id="password" className="input" type={show ? "text" : "password"} autoComplete="current-password"
              placeholder="Sua senha" value={password}
              onChange={(e) => setPassword(e.target.value)} required maxLength={72} />
            <button type="button" className="icon-btn" onClick={() => setShow((v) => !v)} aria-label={show ? "Ocultar senha" : "Mostrar senha"}>
              {show ? "🙈" : "👁️"}
            </button>
          </div>
        </div>

        {error && <p role="alert" className="error-text">{error}</p>}

        <button type="submit" className="btn btn-primary w-full" disabled={loading}>
          {loading ? "Entrando…" : "Entrar →"}
        </button>
      </form>

      <div className="divider mt-6 pt-4 text-sm" style={{ color: "var(--text-dim)" }}>
        Ainda não tem conta?{" "}
        <Link href="/signup" style={{ color: "var(--accent)" }} className="font-semibold no-underline">Criar conta grátis</Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <Suspense fallback={<div className="card w-full max-w-md p-7"><p className="sub">Carregando…</p></div>}>
        <LoginForm />
      </Suspense>
    </main>
  );
}

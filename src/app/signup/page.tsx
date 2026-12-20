"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8 || !/[A-Za-zÀ-ÿ]/.test(password) || !/[0-9]/.test(password)) {
      setError("A senha deve ter ao menos 8 caracteres, com uma letra e um número.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error ?? "Não foi possível criar a conta.");
        setLoading(false);
        return;
      }
      const me = await fetch("/api/auth/me", { cache: "no-store" });
      if (!me.ok) {
        setError(
          "Conta criada, mas este navegador recusou o cookie de sessão. Abra o app em uma nova guia ou permita cookies deste site e faça login."
        );
        setLoading(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Falha de conexão. Verifique sua internet e tente novamente.");
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <div className="card w-full max-w-md p-7">
        <Link href="/" className="no-underline">
          <p className="eyebrow">HYPERTROPHY AI</p>
        </Link>
        <h1 className="h1 mt-2">Criar conta</h1>
        <p className="sub mt-1 text-sm">Grátis. Sem cartão. Seus dados ficam do seu lado — com exportação e exclusão quando quiser.</p>

        <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4" noValidate>
          <div className="field">
            <label className="label" htmlFor="name">Nome</label>
            <input id="name" className="input" type="text" autoComplete="name" placeholder="Seu nome"
              value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={80} />
          </div>
          <div className="field">
            <label className="label" htmlFor="email">E-mail</label>
            <input id="email" className="input" type="email" autoComplete="email" placeholder="voce@exemplo.com"
              value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={254} />
          </div>
          <div className="field">
            <label className="label" htmlFor="password">Senha</label>
            <div className="flex gap-2">
              <input id="password" className="input" type={show ? "text" : "password"} autoComplete="new-password"
                placeholder="Mín. 8 caracteres, com letra e número" value={password}
                onChange={(e) => setPassword(e.target.value)} required minLength={8} maxLength={72} />
              <button type="button" className="icon-btn" onClick={() => setShow((v) => !v)} aria-label={show ? "Ocultar senha" : "Mostrar senha"}>
                {show ? "🙈" : "👁️"}
              </button>
            </div>
            <p className="hint">Criptografada com bcrypt (custo 12) antes de ser armazenada.</p>
          </div>

          {error && <p role="alert" className="error-text">{error}</p>}

          <button type="submit" className="btn btn-primary w-full" disabled={loading}>
            {loading ? "Criando conta…" : "Criar conta e entrar →"}
          </button>
        </form>

        <div className="divider mt-6 pt-4 text-sm" style={{ color: "var(--text-dim)" }}>
          Já tem conta?{" "}
          <Link href="/login" style={{ color: "var(--accent)" }} className="font-semibold no-underline">Fazer login</Link>
        </div>
      </div>
    </main>
  );
}

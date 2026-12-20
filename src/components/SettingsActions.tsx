"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SettingsActions() {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [phrase, setPhrase] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function logout() {
    setBusy(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/");
      router.refresh();
    }
  }

  async function deleteAccount() {
    setError(null);
    if (phrase.trim().toUpperCase() !== "EXCLUIR") {
      setError('Digite "EXCLUIR" para confirmar.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/account/delete", { method: "POST" });
      if (!res.ok) { setError("Não foi possível excluir. Tente novamente."); setBusy(false); return; }
      router.push("/");
      router.refresh();
    } catch {
      setError("Falha de conexão.");
      setBusy(false);
    }
  }

  return (
    <>
      <section className="card flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <p className="eyebrow">Sessão</p>
          <p className="mt-1 text-sm" style={{ color: "var(--text-dim)" }}>Encerra a sessão deste navegador. Seu histórico permanece salvo.</p>
        </div>
        <button className="btn btn-ghost" onClick={logout} disabled={busy}>Sair da conta</button>
      </section>

      <section className="card flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <p className="eyebrow">Portabilidade</p>
          <p className="mt-1 text-sm" style={{ color: "var(--text-dim)" }}>Baixa um JSON com conta, avaliação, séries registradas e medições.</p>
        </div>
        <a className="btn btn-ghost" href="/api/account/export" download>Exportar meus dados (.json)</a>
      </section>

      <section className="card p-5" style={{ borderColor: "color-mix(in srgb, var(--danger) 35%, transparent)" }}>
        <p className="eyebrow" style={{ color: "var(--danger)" }}>Zona de perigo</p>
        <p className="mt-1 max-w-lg text-sm" style={{ color: "var(--text-dim)" }}>
          Excluir a conta remove <strong>permanentemente</strong> seu usuário, avaliação, todas as séries registradas e medições. Não há "desfazer".
        </p>
        {!confirmOpen ? (
          <button className="btn btn-danger mt-3" onClick={() => setConfirmOpen(true)}>Excluir minha conta…</button>
        ) : (
          <div className="mt-3 max-w-md rounded-xl border p-4" style={{ borderColor: "color-mix(in srgb, var(--danger) 40%, transparent)", background: "color-mix(in srgb, var(--danger) 6%, transparent)" }}>
            <label className="label" htmlFor="confirm-phrase">Digite <strong>EXCLUIR</strong> para confirmar</label>
            <input id="confirm-phrase" className="input mt-1" autoFocus value={phrase} onChange={(e) => setPhrase(e.target.value)} placeholder="EXCLUIR" autoComplete="off" />
            {error && <p className="error-text mt-2">{error}</p>}
            <div className="mt-3 flex gap-2">
              <button className="btn btn-danger btn-sm" onClick={deleteAccount} disabled={busy}>{busy ? "Excluindo…" : "Excluir para sempre"}</button>
              <button className="btn btn-ghost btn-sm" onClick={() => { setConfirmOpen(false); setPhrase(""); setError(null); }}>Cancelar</button>
            </div>
          </div>
        )}
      </section>
    </>
  );
}

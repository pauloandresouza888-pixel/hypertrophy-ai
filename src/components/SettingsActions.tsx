"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { exportData, clearData, saveData, type LocalData } from "@/lib/local-store";

export default function SettingsActions() {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [phrase, setPhrase] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [restoreMsg, setRestoreMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function downloadExport() {
    const blob = new Blob([exportData()], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hypertrophy-ai-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function restoreBackup(file: File) {
    setRestoreMsg(null);
    setError(null);
    try {
      const parsed = JSON.parse(await file.text()) as Partial<LocalData>;
      if (parsed?.version !== 1 || !Array.isArray(parsed.setLogs) || !Array.isArray(parsed.measurements)) {
        setRestoreMsg("Arquivo inválido — esperado um backup exportado por este app (version: 1).");
        return;
      }
      const restored: LocalData = {
        version: 1,
        createdAt: typeof parsed.createdAt === "number" ? parsed.createdAt : Date.now(),
        profile: parsed.profile ?? null,
        setLogs: parsed.setLogs,
        measurements: parsed.measurements,
        seq: {
          logs: Math.max(1, ...parsed.setLogs.map((l) => Number(l.id) + 1), 1),
          measurements: Math.max(1, ...parsed.measurements.map((m) => Number(m.id) + 1), 1),
        },
      };
      saveData(restored);
      setRestoreMsg(`Backup restaurado: ${restored.setLogs.length} séries e ${restored.measurements.length} medições. ✓`);
      router.refresh();
    } catch {
      setRestoreMsg("Não foi possível ler o arquivo. Ele está corrompido ou não é um JSON válido.");
    }
  }

  function deleteEverything() {
    setError(null);
    if (phrase.trim().toUpperCase() !== "EXCLUIR") {
      setError('Digite "EXCLUIR" para confirmar.');
      return;
    }
    setBusy(true);
    clearData();
    router.push("/");
    router.refresh();
  }

  return (
    <>
      <section className="card flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <p className="eyebrow">Portabilidade</p>
          <p className="mt-1 text-sm" style={{ color: "var(--text-dim)" }}>Baixa um JSON com avaliação, séries registradas e medições. É só seu — guarde onde quiser.</p>
        </div>
        <button className="btn btn-ghost" onClick={downloadExport}>Exportar meus dados (.json)</button>
      </section>

      <section className="card flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <p className="eyebrow">Restaurar de backup</p>
          <p className="mt-1 text-sm" style={{ color: "var(--text-dim)" }}>Importa um JSON exportado antes (ex.: ao trocar de aparelho). Sobrescreve os dados atuais <strong>deste navegador</strong>.</p>
          {restoreMsg && <p className="hint mt-1" style={{ color: restoreMsg.includes("✓") ? "var(--ok)" : "var(--warn)" }}>{restoreMsg}</p>}
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void restoreBackup(f); e.target.value = ""; }} />
        <button className="btn btn-ghost" onClick={() => fileRef.current?.click()}>Escolher arquivo…</button>
      </section>

      <section className="card p-5" style={{ borderColor: "color-mix(in srgb, var(--danger) 35%, transparent)" }}>
        <p className="eyebrow" style={{ color: "var(--danger)" }}>Zona de perigo</p>
        <p className="mt-1 max-w-lg text-sm" style={{ color: "var(--text-dim)" }}>
          Apaga <strong>permanentemente</strong> a avaliação, todas as séries registradas e medições guardadas neste navegador. Não há "desfazer".
        </p>
        {!confirmOpen ? (
          <button className="btn btn-danger mt-3" onClick={() => setConfirmOpen(true)}>Apagar todos os meus dados…</button>
        ) : (
          <div className="mt-3 max-w-md rounded-xl border p-4" style={{ borderColor: "color-mix(in srgb, var(--danger) 40%, transparent)", background: "color-mix(in srgb, var(--danger) 6%, transparent)" }}>
            <label className="label" htmlFor="confirm-phrase">Digite <strong>EXCLUIR</strong> para confirmar</label>
            <input id="confirm-phrase" className="input mt-1" autoFocus value={phrase} onChange={(e) => setPhrase(e.target.value)} placeholder="EXCLUIR" autoComplete="off" />
            {error && <p className="error-text mt-2">{error}</p>}
            <div className="mt-3 flex gap-2">
              <button className="btn btn-danger btn-sm" onClick={deleteEverything} disabled={busy}>{busy ? "Apagando…" : "Apagar para sempre"}</button>
              <button className="btn btn-ghost btn-sm" onClick={() => { setConfirmOpen(false); setPhrase(""); setError(null); }}>Cancelar</button>
            </div>
          </div>
        )}
      </section>
    </>
  );
}

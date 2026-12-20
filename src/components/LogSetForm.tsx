"use client";

import { useEffect, useState, type FormEvent } from "react";

interface LogRow {
  id: number; logged_at: number; session_id: string; exercise_id: string;
  set_number: number; reps: number; load_kg: number; rir: number | null; note: string | null;
}

/** ID de sessão estável por dia (sessionStorage) — agrupa as séries de hoje. */
function useSessionId() {
  const [sessionId, setSessionId] = useState<string>("");
  useEffect(() => {
    const key = "hai_session_id";
    const today = new Date().toISOString().slice(0, 10);
    const stored = window.sessionStorage.getItem(key);
    if (stored && stored.startsWith(today)) {
      setSessionId(stored.slice(11));
      return;
    }
    const id = crypto.randomUUID();
    window.sessionStorage.setItem(key, `${today}:${id}`);
    setSessionId(id);
  }, []);
  return sessionId;
}

export default function LogSetForm({ exerciseId, exerciseName, defaultReps }: { exerciseId: string; exerciseName: string; defaultReps: string }) {
  const sessionId = useSessionId();
  const [reps, setReps] = useState(defaultReps.split("–")[0]?.replace(/[^0-9]/g, "") || "8");
  const [loadKg, setLoadKg] = useState("");
  const [rir, setRir] = useState("2");
  const [setNumber, setSetNumber] = useState(1);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [message, setMessage] = useState<string>("");
  const [todayLogs, setTodayLogs] = useState<LogRow[]>([]);

  async function refresh() {
    try {
      const res = await fetch(`/api/set-logs?exerciseId=${encodeURIComponent(exerciseId)}&today=1&limit=20`, { cache: "no-store" });
      const data = await res.json();
      setTodayLogs(Array.isArray(data?.logs) ? data.logs : []);
      setSetNumber((Array.isArray(data?.logs) ? data.logs.length : 0) + 1);
    } catch { /* silencioso — formulário continua funcional */ }
  }
  useEffect(() => { refresh(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [exerciseId]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!sessionId) return;
    setStatus("saving");
    setMessage("");
    try {
      const res = await fetch("/api/set-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          exerciseId,
          sessionId,
          sets: [{ setNumber, reps: Number(reps), loadKg: Number(loadKg), rir: rir === "" ? null : Number(rir) }],
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus("error");
        setMessage(data?.error ?? "Não foi possível registrar.");
        return;
      }
      setStatus("saved");
      setMessage("Série registrada ✓");
      setLoadKg("");
      await refresh();
      window.setTimeout(() => setStatus("idle"), 1800);
    } catch {
      setStatus("error");
      setMessage("Falha de conexão. Seus dados NÃO foram perdidos — tente de novo.");
    }
  }

  return (
    <div className="rounded-xl border p-3" style={{ borderColor: "var(--border)", background: "var(--bg-soft)" }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--text-faint)" }}>Registro rápido · {exerciseName}</p>
        {todayLogs.length > 0 && <span className="tag tag-accent">{todayLogs.length} {todayLogs.length === 1 ? "série hoje" : "séries hoje"}</span>}
      </div>

      {todayLogs.length > 0 && (
        <div className="mono mt-2 flex flex-wrap gap-1.5 text-[11px]" style={{ color: "var(--text-dim)" }}>
          {todayLogs.map((l) => (
            <span key={l.id} className="rounded-md border px-2 py-0.5" style={{ borderColor: "var(--border)" }}>
              S{l.set_number} · {l.load_kg}kg×{l.reps}{l.rir !== null ? ` @RIR${l.rir}` : ""}
            </span>
          ))}
        </div>
      )}

      <form onSubmit={onSubmit} className="mt-2 grid grid-cols-12 items-end gap-2">
        <div className="col-span-2 field"><label className="label" htmlFor={`sn-${exerciseId}`}>Série</label>
          <input id={`sn-${exerciseId}`} className="input" type="number" min={1} max={30} value={setNumber} onChange={(e) => setSetNumber(Number(e.target.value))} /></div>
        <div className="col-span-3 field"><label className="label" htmlFor={`reps-${exerciseId}`}>Reps</label>
          <input id={`reps-${exerciseId}`} className="input" type="number" min={0} max={100} required value={reps} onChange={(e) => setReps(e.target.value)} /></div>
        <div className="col-span-3 field"><label className="label" htmlFor={`load-${exerciseId}`}>Carga (kg)</label>
          <input id={`load-${exerciseId}`} className="input" type="number" min={0} max={1000} step={0.5} required value={loadKg} onChange={(e) => setLoadKg(e.target.value)} placeholder="0" /></div>
        <div className="col-span-2 field"><label className="label" htmlFor={`rir-${exerciseId}`}>RIR</label>
          <input id={`rir-${exerciseId}`} className="input" type="number" min={0} max={10} step={0.5} value={rir} onChange={(e) => setRir(e.target.value)} /></div>
        <div className="col-span-2">
          <button type="submit" className="btn btn-primary btn-sm w-full" disabled={status === "saving" || !sessionId}>{status === "saving" ? "…" : "Salvar"}</button>
        </div>
      </form>
      {message && <p className={`mt-1.5 text-[11px] ${status === "error" ? "error-text" : ""}`} style={status === "saved" ? { color: "var(--ok)" } : {}}>{message}</p>}
    </div>
  );
}

"use client";

import { useState } from "react";
import { estimate1RM, warmupSets, type OneRepMaxEstimate, type WarmupSet } from "@/lib/engine/orm";

export default function TrainingTools() {
  const [load, setLoad] = useState("100");
  const [reps, setReps] = useState("6");
  const [orm, setOrm] = useState<OneRepMaxEstimate | null>(null);
  const [ormError, setOrmError] = useState<string | null>(null);

  const [workload, setWorkload] = useState("100");
  const [exp, setExp] = useState<"iniciante" | "intermediario" | "avancado">("intermediario");
  const [warmup, setWarmup] = useState<WarmupSet[] | null>(null);
  const [warmError, setWarmError] = useState<string | null>(null);

  function calcOrm() {
    setOrmError(null);
    try { setOrm(estimate1RM(Number(load), Number(reps))); } catch (e) { setOrm(null); setOrmError((e as Error).message); }
  }
  function calcWarmup() {
    setWarmError(null);
    try { setWarmup(warmupSets(Number(workload), exp)); } catch (e) { setWarmup(null); setWarmError((e as Error).message); }
  }

  return (
    <section className="grid gap-4 lg:grid-cols-2">
      {/* 1RM */}
      <div className="card-flat p-5">
        <p className="eyebrow">Motor de cargas · estimador de 1RM</p>
        <h3 className="mt-1 font-bold">Quanto eu levanto de verdade?</h3>
        <p className="hint mt-1">Média de Epley e Brzycki (Lombardi como checagem). Sem teste máximo obrigatório — e sem falsidade: há margem de erro.</p>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="field"><label className="label" htmlFor="orm-load">Carga (kg)</label><input id="orm-load" className="input" type="number" min={1} step={0.5} value={load} onChange={(e) => setLoad(e.target.value)} /></div>
          <div className="field"><label className="label" htmlFor="orm-reps">Repetições</label><input id="orm-reps" className="input" type="number" min={1} max={30} value={reps} onChange={(e) => setReps(e.target.value)} /></div>
        </div>
        <button className="btn btn-ghost btn-sm mt-3" onClick={calcOrm}>Calcular →</button>
        {ormError && <p className="error-text mt-2">{ormError}</p>}
        {orm && (
          <div className="mt-3 rounded-xl border p-4" style={{ borderColor: "var(--border-strong)", background: "var(--bg-soft)" }}>
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <span className="kpi" style={{ color: "var(--accent)" }}>{orm.estimate} kg</span>
              <span className="hint">faixa provável: {orm.low}–{orm.high} kg · confiança {orm.confidence}</span>
            </div>
            {orm.warnings.map((w) => <p key={w} className="hint mt-1">⚠ {w}</p>)}
          </div>
        )}
      </div>

      {/* Aquecimento */}
      <div className="card-flat p-5">
        <p className="eyebrow">Motor de cargas · séries de aproximação</p>
        <h3 className="mt-1 font-bold">Aquecimento específico, sem fadiga</h3>
        <p className="hint mt-1">Progressão 20 kg → 40% → 60% → 75/88% conforme seu nível. Nunca chega perto da falha antes das séries válidas.</p>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="field"><label className="label" htmlFor="wu-load">Carga de trabalho (kg)</label><input id="wu-load" className="input" type="number" min={1} step={0.5} value={workload} onChange={(e) => setWorkload(e.target.value)} /></div>
          <div className="field"><label className="label" htmlFor="wu-exp">Nível</label>
            <select id="wu-exp" className="select" value={exp} onChange={(e) => setExp(e.target.value as typeof exp)}>
              <option value="iniciante">Iniciante</option><option value="intermediario">Intermediário</option><option value="avancado">Avançado</option>
            </select>
          </div>
        </div>
        <button className="btn btn-ghost btn-sm mt-3" onClick={calcWarmup}>Gerar aproximações →</button>
        {warmError && <p className="error-text mt-2">{warmError}</p>}
        {warmup && (
          <ol className="mt-3 space-y-1.5">
            {warmup.map((s, i) => (
              <li key={i} className="flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm" style={{ background: "var(--bg-soft)" }}>
                <span className="mono"><strong>{s.loadKg} kg</strong> × {s.reps} reps</span>
                <span className="hint text-right">{s.purpose}</span>
              </li>
            ))}
            <li className="hint pt-1 text-center">→ Depois: séries válidas, no RIR prescrito. Descanso entre aproximações: 60–90s.</li>
          </ol>
        )}
      </div>
    </section>
  );
}

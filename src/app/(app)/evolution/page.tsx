"use client";

import { useLocalData } from "@/lib/use-local-data";
import { getLogsSince, getMeasurements, volumeFromLogs, weekOverWeek, bestEstimated1RM } from "@/lib/stats";

export default function EvolutionPage() {
  const { ready, data } = useLocalData();
  if (!ready || !data) return <p className="sub">Carregando seus dados locais…</p>;

  const logs28 = getLogsSince(data.setLogs, 28);
  const wow = weekOverWeek(logs28);
  const volume7 = volumeFromLogs(logs28.filter((l) => Date.now() - l.logged_at < 7 * 24 * 3600 * 1000));
  const measurements = getMeasurements(data.measurements, 30);
  const best1rm = bestEstimated1RM(logs28).slice(0, 5);
  const tonnage28 = Math.round(logs28.reduce((a, l) => a + l.load_kg * l.reps, 0));

  // Sessões e séries por semana (últimas 4 semanas)
  const now = Date.now();
  const DAY = 24 * 3600 * 1000;
  const weekSessions = [new Set<string>(), new Set<string>(), new Set<string>(), new Set<string>()];
  for (const l of logs28) {
    const age = Math.floor((now - l.logged_at) / (7 * DAY));
    if (age >= 0 && age < 4) weekSessions[3 - age].add(l.session_id);
  }
  const weekSets = [0, 0, 0, 0];
  for (const l of logs28) {
    const age = Math.floor((now - l.logged_at) / (7 * DAY));
    if (age >= 0 && age < 4) weekSets[3 - age] += 1;
  }

  const weightSeries = measurements.map((m) => ({ t: m.measured_at, v: m.weight_kg as number }));
  const first = weightSeries[0];
  const last = weightSeries[weightSeries.length - 1];
  const delta = first && last ? last.v - first.v : null;

  // Gráfico SVG de peso
  const W = 560, H = 140, P = 8;
  let chart: { line: string; area: string; min: number; max: number } | null = null;
  if (weightSeries.length >= 2) {
    const vs = weightSeries.map((p) => p.v);
    const min = Math.min(...vs), max = Math.max(...vs);
    const range = Math.max(max - min, 0.5);
    const pts = weightSeries.map((p, i) => {
      const x = P + (i / (weightSeries.length - 1)) * (W - 2 * P);
      const y = H - P - ((p.v - min) / range) * (H - 2 * P);
      return [x, y] as const;
    });
    const line = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
    chart = { line, area: `${P},${H - P} ${line} ${W - P},${H - P}`, min, max };
  }

  const woW = (cur: number, prev: number) => {
    if (prev === 0 && cur === 0) return { text: "—", color: "var(--text-faint)" };
    const d = cur - prev;
    const sign = d >= 0 ? "+" : "";
    return { text: `${sign}${d} vs semana anterior`, color: d >= 0 ? "var(--ok)" : "var(--warn)" };
  };
  const sWoW = woW(wow.thisWeek.sets, wow.prevWeek.sets);
  const tWoW = woW(wow.thisWeek.tonnage, wow.prevWeek.tonnage);

  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="eyebrow">Módulo · Painel de evolução</p>
        <h1 className="h1 mt-1" style={{ fontSize: "1.8rem" }}>Evolução baseada em dados</h1>
        <p className="sub mt-1 text-sm">Distinguindo progresso real de ruído diário. Variação de peso isolada não é evolução — a tendência é.</p>
      </header>

      {/* Comparativo semanal */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="card-flat p-4">
          <p className="eyebrow" style={{ fontSize: "0.6rem" }}>Séries · 7 dias</p>
          <p className="kpi" style={{ fontSize: "1.5rem" }}>{wow.thisWeek.sets}</p>
          <p className="mono text-[10px]" style={{ color: sWoW.color }}>{sWoW.text}</p>
        </div>
        <div className="card-flat p-4">
          <p className="eyebrow" style={{ fontSize: "0.6rem" }}>Tonelagem · 7 dias</p>
          <p className="kpi" style={{ fontSize: "1.5rem" }}>{wow.thisWeek.tonnage.toLocaleString("pt-BR")}<span className="text-sm"> kg</span></p>
          <p className="mono text-[10px]" style={{ color: tWoW.color }}>{tWoW.text}</p>
        </div>
        <div className="card-flat p-4">
          <p className="eyebrow" style={{ fontSize: "0.6rem" }}>Treinos · 28 dias</p>
          <p className="kpi" style={{ fontSize: "1.5rem" }}>{weekSessions.reduce((a, s) => a + s.size, 0)}</p>
          <p className="mono text-[10px]" style={{ color: "var(--text-faint)" }}>{tonnage28.toLocaleString("pt-BR")} kg movimentados</p>
        </div>
        <div className="card-flat p-4">
          <p className="eyebrow" style={{ fontSize: "0.6rem" }}>Peso corporal</p>
          <p className="kpi" style={{ fontSize: "1.5rem" }}>{last ? `${last.v.toFixed(1)} kg` : "—"}</p>
          <p className="mono text-[10px]" style={{ color: delta !== null && delta >= 0 ? "var(--ok)" : "var(--warn)" }}>
            {delta !== null ? `${delta >= 0 ? "+" : ""}${delta.toFixed(1)} kg no período` : "sem pesagens"}
          </p>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-5">
        {/* Gráfico de peso */}
        <section className="card p-5 lg:col-span-3">
          <p className="eyebrow">Peso corporal · tendência</p>
          {chart ? (
            <>
              <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 w-full" role="img" aria-label="Gráfico de peso corporal">
                <polygon points={chart.area} fill="var(--accent)" opacity="0.12" />
                <polyline points={chart.line} fill="none" stroke="var(--accent)" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
              </svg>
              <div className="mono flex justify-between text-[10px]" style={{ color: "var(--text-faint)" }}>
                <span>mín {chart.min.toFixed(1)} kg</span><span>máx {chart.max.toFixed(1)} kg</span>
              </div>
              <p className="hint mt-2">Pesar-se 2–4×/semana em jejum e observar a média móvel semanal. Flutuação de ±1–2 kg em 24–72h é água e conteúdo intestinal, não músculo nem gordura.</p>
            </>
          ) : (
            <p className="sub mt-3 text-sm">Anote pesagens na aba <strong>Nutrição → Registrar pesagem</strong> para ver a tendência aqui.</p>
          )}

          {/* Consistência semanal */}
          <div className="divider mt-5 pt-4">
            <p className="eyebrow" style={{ fontSize: "0.62rem" }}>Consistência · últimas 4 semanas</p>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {weekSessions.map((s, i) => {
                const label = i === 3 ? "Esta" : `−${3 - i} sem`;
                return (
                  <div key={i} className="rounded-xl border p-3 text-center" style={{ borderColor: "var(--border)", background: "var(--bg-soft)" }}>
                    <p className="hint">{label}</p>
                    <p className="kpi mt-0.5" style={{ fontSize: "1.4rem", color: s.size >= 2 ? "var(--ok)" : "var(--warn)" }}>{s.size}</p>
                    <p className="hint">{weekSets[i]} séries</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Estimativas de 1RM */}
        <section className="card p-5 lg:col-span-2">
          <p className="eyebrow">Cargas de trabalho · 1RM estimado</p>
          <p className="hint">Epley sobre as suas séries dos últimos 28 dias. Estimativa, não teste máximo.</p>
          <div className="mt-3 flex flex-col gap-2">
            {best1rm.length === 0 && <p className="sub text-sm">Sem dados ainda — registre séries no treino e volte aqui.</p>}
            {best1rm.map((r) => (
              <div key={r.exercise} className="flex items-center justify-between gap-3 rounded-xl border p-3" style={{ borderColor: "var(--border)" }}>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{r.exercise}</p>
                  <p className="hint">melhor série: {r.load} kg × {r.reps}</p>
                </div>
                <span className="mono shrink-0 font-bold" style={{ color: "var(--accent)" }}>~{r.estimate} kg</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Volume por músculo no período */}
      <section className="card p-5">
        <p className="eyebrow">Distribuição de volume · últimos 7 dias</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {volume7.length === 0 && <p className="sub text-sm">Nenhuma série nos últimos 7 dias.</p>}
          {volume7.map((v) => (
            <div key={v.muscle} className="flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm" style={{ background: "var(--bg-soft)" }}>
              <span className="font-semibold">{v.name}</span>
              <span className="mono" style={{ color: "var(--text-dim)" }}>{v.direct.toFixed(0)} dir{v.indirect > 0 ? ` · ${v.indirect.toFixed(1)} ind` : ""}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="card-flat p-5 text-sm" style={{ color: "var(--text-dim)" }}>
        <p className="eyebrow" style={{ fontSize: "0.6rem" }}>Sobre os relatórios semanais da IA</p>
        <p className="mt-1">O relatório automático com diagnóstico de estagnação/fadiga e proposta de ajuste (Módulo G) está na Fase 7 do roadmap. O que você vê aqui hoje são os números brutos — a matéria-prima dele — sem conclusão fictícia.</p>
      </div>
    </div>
  );
}

import Link from "next/link";
import { requireUser } from "@/lib/session";
import { getProfile, getLogsSince, getMeasurements, volumeFromLogs, weekOverWeek } from "@/lib/stats";
import Sparkline from "@/components/Sparkline";
import { weeklyVolumeBand, volumeStatus, type Experience, type Goal } from "@/lib/engine/volume";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard" };

const TZ = "America/Sao_Paulo";

export default async function DashboardPage() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  const logs = await getLogsSince(user.id, 28);
  const wow = weekOverWeek(logs);
  const volume = volumeFromLogs(logs.filter((l) => Date.now() - l.logged_at < 7 * 24 * 3600 * 1000));
  const measurements = await getMeasurements(user.id, 24);
  const weightSeries = measurements.map((m) => m.weight_kg as number).filter(Boolean);
  const latestWeight = weightSeries.length ? weightSeries[weightSeries.length - 1] : null;
  const firstWeight = weightSeries.length ? weightSeries[0] : null;
  const deltaWeight = latestWeight !== null && firstWeight !== null ? latestWeight - firstWeight : null;

  const hasAssessment = !!profile?.days_per_week;
  const band = hasAssessment
    ? weeklyVolumeBand((profile?.experience as Experience) ?? "intermediario", (profile?.goal as Goal) ?? "hipertrofia")
    : null;

  const today = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: TZ }).format(new Date());
  const hour = Number(new Intl.DateTimeFormat("pt-BR", { hour: "numeric", hour12: false, timeZone: TZ }).format(new Date()));
  const greeting = hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";

  return (
    <div className="flex flex-col gap-6">
      {/* Cabeçalho */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow capitalize">{today}</p>
          <h1 className="h1 mt-1" style={{ fontSize: "1.8rem" }}>{greeting}, {user.name.split(" ")[0]}.</h1>
          <p className="sub text-sm">A ciência não tira folga. Vamos trabalhar os números de hoje.</p>
        </div>
        <Link href="/training" className="btn btn-primary">Ir para o treino →</Link>
      </header>

      {/* Aviso de avaliação pendente */}
      {!hasAssessment && (
        <div className="card p-5 flex flex-wrap items-center justify-between gap-4" style={{ borderColor: "color-mix(in srgb, var(--warn) 45%, transparent)", background: "linear-gradient(120deg, color-mix(in srgb, var(--warn) 10%, var(--panel)) 0%, var(--panel) 60%)" }}>
          <div className="max-w-xl">
            <p className="eyebrow" style={{ color: "var(--warn)" }}>Avaliação pendente</p>
            <p className="mt-1 font-bold">Sem avaliação, não há prescrição — apenas achismo.</p>
            <p className="sub text-sm">Leva ~4 minutos: dados físicos, experiência, recuperação e equipamentos.</p>
          </div>
          <Link href="/assessment" className="btn btn-primary">Fazer minha avaliação →</Link>
        </div>
      )}

      {/* KPIs da semana */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Séries na semana" value={String(wow.thisWeek.sets)} delta={wow.thisWeek.sets - wow.prevWeek.sets} suffix={wow.prevWeek.sets ? ` vs ${wow.prevWeek.sets} na anterior` : ""} />
        <Kpi label="Treinos (7 dias)" value={String(wow.thisWeek.sessions)} delta={wow.thisWeek.sessions - wow.prevWeek.sessions} suffix={wow.prevWeek.sessions ? ` vs ${wow.prevWeek.sessions}` : ""} />
        <Kpi label="Tonelagem (7 dias)" value={`${wow.thisWeek.tonnage.toLocaleString("pt-BR")} kg`} delta={wow.thisWeek.tonnage - wow.prevWeek.tonnage} suffix="kg movidos" />
        <Kpi label="Peso corporal" value={latestWeight !== null ? `${latestWeight.toFixed(1)} kg` : "—"} delta={deltaWeight ?? 0} suffix={deltaWeight !== null ? " desde a 1ª medição" : "sem medições"} decimals={1} />
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Volume por músculo */}
        <section className="card p-5 lg:col-span-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="eyebrow">Volume real registrado · 7 dias</p>
              <h2 className="mt-1 font-bold">Séries diretas por músculo</h2>
            </div>
            {band && <span className="tag">Faixa {band.min}–{band.max}</span>}
          </div>
          <div className="mt-4 space-y-3">
            {volume.length === 0 && (
              <div className="rounded-xl border border-dashed p-6 text-center" style={{ borderColor: "var(--border-strong)" }}>
                <p className="sub text-sm">Nenhuma série registrada ainda.</p>
                <Link href="/training" className="btn btn-ghost btn-sm mt-3">Registrar meu primeiro treino →</Link>
              </div>
            )}
            {volume.slice(0, 8).map((v) => {
              const status = band ? volumeStatus(v.direct, band) : null;
              const pct = band ? Math.min(100, (v.direct / band.max) * 100) : Math.min(100, v.direct * 4);
              return (
                <div key={v.muscle}>
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-semibold">{v.name}</span>
                    <span className="mono" style={{ color: "var(--text-dim)" }}>
                      {v.direct.toFixed(0)} diretas{v.indirect > 0 ? ` · ${v.indirect.toFixed(1)} ind.` : ""}
                      {status === "abaixo" && <span style={{ color: "var(--warn)" }}> · abaixo</span>}
                      {status === "na_faixa" && <span style={{ color: "var(--ok)" }}> · na faixa</span>}
                      {status === "acima" && <span style={{ color: "var(--danger)" }}> · acima</span>}
                    </span>
                  </div>
                  <div className="bar-track mt-1"><div className={`bar-fill ${status === "acima" ? "warn" : ""}`} style={{ width: `${pct}%` }} /></div>
                </div>
              );
            })}
          </div>
          <p className="hint mt-4">Indiretas contam 0,5 e nunca substituem volume direto. Faixas derivam da meta-análise dose-resposta (Schoenfeld, J Sports Sci 2017).</p>
        </section>

        {/* Peso corporal */}
        <section className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="eyebrow">Composição · tendência</p>
              <h2 className="mt-1 font-bold">Peso corporal</h2>
            </div>
            <Link href="/evolution" className="btn btn-ghost btn-sm">Ver evolução →</Link>
          </div>
          <div className="mt-3">
            <Sparkline values={weightSeries} />
            {deltaWeight !== null && (
              <p className="hint mt-1">
                {deltaWeight >= 0 ? "+" : ""}{deltaWeight.toFixed(1)} kg em {weightSeries.length} medições
                {weightSeries.length < 4 ? " — registre mais medições para leitura confiável." : " — variação semanal é ruído; observe meses."}
              </p>
            )}
          </div>
          <div className="divider mt-4 pt-4 text-sm">
            <p className="eyebrow" style={{ fontSize: "0.6rem" }}>Próximos passos</p>
            <ul className="mt-2 space-y-1.5" style={{ color: "var(--text-dim)" }}>
              {!hasAssessment && <li>→ <Link href="/assessment" className="underline" style={{ color: "var(--accent)" }}>Completar avaliação</Link></li>}
              <li>→ <Link href="/training" className="underline" style={{ color: "var(--accent)" }}>Executar e registrar o treino</Link></li>
              <li>→ <Link href="/science" className="underline" style={{ color: "var(--accent)" }}>Consultar a evidência por trás de uma escolha</Link></li>
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}

function Kpi({ label, value, delta, suffix, decimals = 0 }: { label: string; value: string; delta: number; suffix?: string; decimals?: number }) {
  const positive = delta > 0;
  const negative = delta < 0;
  const color = positive ? "var(--ok)" : negative ? "var(--warn)" : "var(--text-faint)";
  const sign = positive ? "+" : "";
  return (
    <div className="card-flat p-4">
      <p className="eyebrow" style={{ fontSize: "0.6rem" }}>{label}</p>
      <p className="kpi mt-1.5" style={{ fontSize: "1.35rem" }}>{value}</p>
      <p className="mono mt-0.5 text-[11px]" style={{ color }}>
        {delta !== 0 ? `${sign}${delta.toFixed(decimals)} ${suffix ?? ""}` : suffix ? `0 ${suffix}` : "—"}
      </p>
    </div>
  );
}

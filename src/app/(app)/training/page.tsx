import Link from "next/link";
import { requireUser } from "@/lib/session";
import { getDb } from "@/lib/db";
import { getProfile } from "@/lib/stats";
import { generateProgram, type ExerciseRow, type ProfileInput } from "@/lib/engine/program";
import { MUSCLES } from "@/lib/muscles";
import LogSetForm from "@/components/LogSetForm";
import TrainingTools from "@/components/TrainingTools";

export const dynamic = "force-dynamic";
export const metadata = { title: "Meu treinamento" };

async function loadExercises(): Promise<ExerciseRow[]> {
  const db = await getDb();
  const rows = await db.all<Record<string, unknown>>("SELECT * FROM exercises ORDER BY id");
  return rows.map((r) => ({
    id: String(r.id),
    namePt: String(r.name_pt),
    nameEn: String(r.name_en),
    musclePrimary: String(r.muscle_primary),
    muscleSecondary: JSON.parse(String(r.muscle_secondary ?? "[]")),
    muscleStabilizer: JSON.parse(String(r.muscle_stabilizer ?? "[]")),
    equipment: String(r.equipment),
    movementPattern: String(r.movement_pattern),
    level: r.level as ExerciseRow["level"],
    compound: !!r.compound,
    repRange: String(r.rep_range),
    restSec: Number(r.rest_sec),
    rir: String(r.rir),
    biomech: JSON.parse(String(r.biomech ?? "{}")),
  }));
}

export default async function TrainingPage() {
  const user = await requireUser();
  const profile = await getProfile(user.id);

  if (!profile?.days_per_week) {
    return (
      <div className="card mx-auto max-w-lg p-8 text-center">
        <p className="eyebrow">Motor de prescrição bloqueado</p>
        <h1 className="h1 mt-2">Primeiro a avaliação.</h1>
        <p className="sub mt-2 text-sm">Sem seus dados (experiência, equipamentos, recuperação), qualquer treino seria um sorteio — não uma prescrição.</p>
        <Link href="/assessment" className="btn btn-primary mt-5">Fazer minha avaliação →</Link>
      </div>
    );
  }

  const input: ProfileInput = {
    experience: (profile.experience as ProfileInput["experience"]) ?? "intermediario",
    goal: (profile.goal as ProfileInput["goal"]) ?? "hipertrofia",
    daysPerWeek: Number(profile.days_per_week),
    sessionMinutes: Number(profile.session_minutes ?? 60),
    equipment: (JSON.parse(String(profile.equipment ?? "[]")) as string[]) ?? ["academia_completa"],
    limitations: profile.limitations ? String(profile.limitations) : "",
  };
  const program = generateProgram(input, await loadExercises());

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Módulos D &amp; E · Motor de prescrição + cargas</p>
          <h1 className="h1 mt-1" style={{ fontSize: "1.8rem" }}>{program.splitName}</h1>
          <p className="sub mt-1 text-sm">Gerado deterministicamente a partir da sua avaliação. Cada escolha tem justificativa — expanda qualquer exercício.</p>
        </div>
        <div className="flex flex-wrap gap-2">{program.weeklySchedule.map((s) => <span key={s} className="tag">{s}</span>)}</div>
      </header>

      {/* Filosofia e notas */}
      <div className="card-flat flex flex-wrap gap-2 p-4">
        {program.philosophy.map((p) => <span key={p} className="tag tag-accent">{p}</span>)}
      </div>

      {/* Volume semanal planejado */}
      <section className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="eyebrow">Volume planejado por semana</p>
            <p className="hint">Faixa {program.band.min}–{program.band.max} séries diretas/músculo · indiretos contam 0,5</p>
          </div>
          <span className="tag">Alvo RIR: {program.rirTarget}</span>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {program.weeklyVolume.map((v) => {
            const pct = Math.min(100, (v.direct / program.band.max) * 100);
            const color = v.status === "na_faixa" ? "var(--ok)" : v.status === "abaixo" ? "var(--warn)" : "var(--danger)";
            return (
              <div key={v.muscle} className="flex items-center gap-3">
                <span className="w-36 shrink-0 truncate text-[12px] font-semibold" title={muscleShort(v.muscle)}>{muscleShort(v.muscle)}</span>
                <div className="bar-track flex-1"><div className="bar-fill" style={{ width: `${pct}%` }} /></div>
                <span className="mono w-16 text-right text-[11px]" style={{ color }}>{v.direct.toFixed(0)}{v.indirect > 0 ? ` (+${v.indirect.toFixed(1)})` : ""}</span>
              </div>
            );
          })}
        </div>
        <p className="hint mt-3">Valores entre parênteses = séries indiretas (0,5). Volume abaixo da faixa se corrige com progressão, não com 8 exercícios novos.</p>
      </section>

      {/* Sessões */}
      {program.sessions.map((session, i) => (
        <details key={`${session.key}-${i}`} className="card group overflow-hidden" open={i === 0}>
          <summary className="flex cursor-pointer list-none items-center gap-4 p-5 [&::-webkit-details-marker]:hidden">
            <span className="mono grid h-12 w-12 shrink-0 place-items-center rounded-xl text-xl font-extrabold" style={{ background: "var(--accent-soft)", color: "var(--accent)" }}>{session.key}</span>
            <span className="min-w-0">
              <span className="block font-bold">{session.name}</span>
              <span className="hint">{session.focus} · ~{session.estimatedMinutes} min · {session.exercises.length} exercícios</span>
            </span>
            <span className="ml-auto text-xs transition-transform group-open:rotate-45" style={{ color: "var(--text-faint)" }}>＋</span>
          </summary>
          {session.trimmedNote && <p className="hint px-5" style={{ color: "var(--warn)" }}>⚠ {session.trimmedNote}</p>}
          <div className="flex flex-col gap-4 border-t p-5" style={{ borderColor: "var(--border)" }}>
            {session.exercises.map((ex) => (
              <article key={`${session.key}-${ex.id}-${ex.order}`} className="rounded-2xl border p-4 sm:p-5" style={{ borderColor: "var(--border)", background: "var(--panel-2)" }}>
                <div className="flex flex-wrap items-start gap-4">
                  <span className="mono grid h-9 w-9 shrink-0 place-items-center rounded-lg text-sm font-bold" style={{ background: "var(--panel-3)", color: "var(--text-dim)" }}>{ex.order}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold leading-tight">{ex.namePt}</h3>
                      <span className="tag" style={{ fontSize: "0.58rem" }}>{ex.compound ? "Composto" : "Isolador"}</span>
                      <span className="tag" style={{ fontSize: "0.58rem" }}>{roleLabel(ex.role)}</span>
                    </div>
                    <p className="hint">{ex.nameEn} · {ex.equipment}</p>
                    <div className="mono mt-2 flex flex-wrap gap-2 text-[12px]" style={{ color: "var(--text)" }}>
                      <span className="rounded-md px-2 py-1" style={{ background: "var(--panel-3)" }}><strong>{ex.sets} séries</strong> × {ex.repRange} reps</span>
                      <span className="rounded-md px-2 py-1" style={{ background: "var(--panel-3)" }}>RIR {ex.rir}</span>
                      <span className="rounded-md px-2 py-1" style={{ background: "var(--panel-3)" }}>Descanso {fmtRest(ex.restSec)}</span>
                    </div>
                  </div>
                  <Link href={`/library/${ex.id}`} className="btn btn-ghost btn-sm">Ficha completa →</Link>
                </div>

                {/* Alvos musculares */}
                <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                  <span className="tag tag-accent" style={{ fontSize: "0.62rem" }}>Principal: {muscleShort(ex.musclePrimary)}</span>
                  {ex.muscleSecondary.map((m) => <span key={m} className="tag tag-cyan" style={{ fontSize: "0.62rem" }}>Sec: {muscleShort(m)}</span>)}
                  {ex.muscleStabilizer.map((m) => <span key={m} className="tag" style={{ fontSize: "0.62rem" }}>Estab: {muscleShort(m)}</span>)}
                </div>

                {/* Por que este exercício */}
                <details className="mt-3 rounded-xl border p-3" style={{ borderColor: "var(--border)" }}>
                  <summary className="cursor-pointer text-[11px] font-bold uppercase tracking-widest" style={{ color: "var(--text-dim)" }}>Por que este exercício?</summary>
                  <p className="sub mt-2 text-[13px] leading-relaxed">{ex.justification}</p>
                  {ex.alternatives.length > 0 && (
                    <p className="hint mt-2"><strong>Alternativas equivalentes:</strong> {ex.alternatives.join(" · ")} <Link href="/library" className="underline">ver biblioteca</Link></p>
                  )}
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {Object.entries(ex.biomech).filter(([, v]) => v).map(([k, v]) => (
                      <span key={k} className="rounded-md px-2 py-1 text-[10px]" style={{ background: "var(--panel-3)", color: "var(--text-dim)" }}><strong style={{ color: "var(--text)" }}>{k}:</strong> {v}</span>
                    ))}
                  </div>
                </details>

                <div className="mt-3"><LogSetForm exerciseId={ex.id} exerciseName={ex.namePt} defaultReps={ex.repRange} /></div>
              </article>
            ))}
          </div>
        </details>
      ))}

      <TrainingTools />

      {/* Notas do programa */}
      <section className="card-flat p-5">
        <p className="eyebrow">Regras do programa</p>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[13px]" style={{ color: "var(--text-dim)" }}>
          {program.notes.map((n) => <li key={n}>{n}</li>)}
        </ul>
        <p className="hint mt-3">Programa recalculado a cada visita a partir da avaliação salva. Progressão fina vem dos SEUS registros — alimente o log em toda sessão.</p>
      </section>
    </div>
  );
}

function muscleShort(key: string): string {
  const name = (MUSCLES as Record<string, { name: string }>)[key]?.name ?? key;
  return name.split(" (")[0].split(" / ")[0];
}

function roleLabel(role: string): string {
  return { composto_principal: "Âncora", composto_acessorio: "Acessório", isolador: "Isolamento" }[role] ?? role;
}

function fmtRest(sec: number): string {
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return s === 0 ? `${m}min` : `${m}min${s}`;
}

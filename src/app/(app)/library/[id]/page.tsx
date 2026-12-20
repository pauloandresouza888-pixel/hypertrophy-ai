import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { MUSCLES } from "@/lib/muscles";

export const dynamic = "force-dynamic";

interface ExFull {
  id: string; name_pt: string; name_en: string; muscle_primary: string;
  muscle_secondary: string; muscle_stabilizer: string; equipment: string;
  movement_pattern: string; level: string; compound: number; rep_range: string;
  rest_sec: number; rir: string; cues: string; common_errors: string;
  biomech: string; evidence_note: string;
}

export default async function ExerciseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ex = getDb().prepare("SELECT * FROM exercises WHERE id = ?").get(id) as ExFull | undefined;
  if (!ex) notFound();

  const secondaries: string[] = JSON.parse(ex.muscle_secondary || "[]");
  const stabilizers: string[] = JSON.parse(ex.muscle_stabilizer || "[]");
  const biomech: Record<string, string> = JSON.parse(ex.biomech || "{}");
  const alts = getDb()
    .prepare("SELECT id, name_pt FROM exercises WHERE muscle_primary = ? AND id != ? ORDER BY compound DESC, id LIMIT 4")
    .all(ex.muscle_primary, ex.id) as Array<{ id: string; name_pt: string }>;

  const muscleName = (k: string) => (MUSCLES as Record<string, { name: string }>)[k]?.name ?? k;

  return (
    <div className="flex max-w-4xl flex-col gap-5">
      <Link href="/library" className="hint no-underline hover:underline">← Voltar à biblioteca</Link>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap gap-2">
            <span className="tag">{ex.compound ? "Composto" : "Isolador"}</span>
            <span className="tag">{ex.level}</span>
            <span className="tag">{ex.movement_pattern.replace(/_/g, " ")}</span>
            <span className="tag">{ex.equipment}</span>
          </div>
          <h1 className="h1 mt-2" style={{ fontSize: "1.9rem" }}>{ex.name_pt}</h1>
          <p className="sub">{ex.name_en}</p>
        </div>
        <Link href={`/anatomy?exercise=${ex.id}`} className="btn btn-primary btn-sm">Ver no mapa anatômico →</Link>
      </header>

      <div className="grid gap-4 lg:grid-cols-5">
        {/* Coluna principal */}
        <div className="flex flex-col gap-4 lg:col-span-3">
          <section className="card p-5">
            <p className="eyebrow">Prescrição padrão</p>
            <div className="mono mt-2 flex flex-wrap gap-2 text-sm">
              <span className="rounded-lg px-3 py-1.5" style={{ background: "var(--panel-3)" }}>{ex.rep_range} reps</span>
              <span className="rounded-lg px-3 py-1.5" style={{ background: "var(--panel-3)" }}>RIR {ex.rir}</span>
              <span className="rounded-lg px-3 py-1.5" style={{ background: "var(--panel-3)" }}>Descanso {ex.rest_sec}s</span>
            </div>
            <p className="hint mt-2">Ajuste as séries ao seu nível e à sua recuperação — os números acima são ponto de partida, não lei.</p>
          </section>

          <section className="card p-5">
            <p className="eyebrow">Execução técnica</p>
            <h2 className="mt-1 font-bold">Instruções</h2>
            <p className="sub mt-1 text-sm leading-relaxed">{ex.cues}</p>
            <h2 className="mt-4 font-bold">Erros comuns</h2>
            <p className="sub mt-1 text-sm leading-relaxed">{ex.common_errors}</p>
          </section>

          <section className="card p-5">
            <p className="eyebrow">Biomecânica estruturada</p>
            <dl className="mt-2 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
              {Object.entries(biomech).filter(([, v]) => v).map(([k, v]) => (
                <div key={k} className="rounded-lg border p-3" style={{ borderColor: "var(--border)", background: "var(--bg-soft)" }}>
                  <dt className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--text-faint)" }}>{k}</dt>
                  <dd className="mt-0.5 leading-snug">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        {/* Coluna lateral */}
        <div className="flex flex-col gap-4 lg:col-span-2">
          <section className="card p-5">
            <p className="eyebrow">Alvos musculares</p>
            <div className="mt-2 space-y-2 text-sm">
              <div><span className="tag tag-accent" style={{ fontSize: "0.62rem" }}>Principal</span><p className="mt-1 font-semibold">{muscleName(ex.muscle_primary)}</p></div>
              {secondaries.length > 0 && <div><span className="tag tag-cyan" style={{ fontSize: "0.62rem" }}>Secundários</span><ul className="mt-1 list-inside list-disc" style={{ color: "var(--text-dim)" }}>{secondaries.map((m) => <li key={m}>{muscleName(m)}</li>)}</ul></div>}
              {stabilizers.length > 0 && <div><span className="tag" style={{ fontSize: "0.62rem" }}>Estabilizadores</span><ul className="mt-1 list-inside list-disc" style={{ color: "var(--text-dim)" }}>{stabilizers.map((m) => <li key={m}>{muscleName(m)}</li>)}</ul></div>}
            </div>
          </section>

          <section className="card p-5">
            <p className="eyebrow">Evidência relacionada</p>
            <p className="sub mt-1 text-sm leading-relaxed">{ex.evidence_note}</p>
            <Link href={`/science?q=${encodeURIComponent(ex.name_en + " muscle hypertrophy")}`} className="btn btn-ghost btn-sm mt-3">Pesquisar estudos sobre este exercício →</Link>
          </section>

          {alts.length > 0 && (
            <section className="card p-5">
              <p className="eyebrow">Alternativas (mesma musculatura)</p>
              <ul className="mt-2 space-y-1.5 text-sm">
                {alts.map((a) => (
                  <li key={a.id}><Link href={`/library/${a.id}`} className="underline" style={{ color: "var(--accent)" }}>{a.name_pt}</Link></li>
                ))}
              </ul>
              <p className="hint mt-2">Trocar exige preservar a função (padrão de movimento + posição de comprimento), não apenas o músculo.</p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

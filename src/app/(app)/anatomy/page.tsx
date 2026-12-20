import Link from "next/link";
import { getDb } from "@/lib/db";
import AnatomyExplorer, { type HighlightSet } from "@/components/AnatomyExplorer";
import { MUSCLE_KEYS } from "@/lib/muscles";

export const dynamic = "force-dynamic";
export const metadata = { title: "Anatomia interativa" };

export default async function AnatomyPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const exerciseId = typeof sp.exercise === "string" ? sp.exercise : null;

  const db = getDb();
  const rows = db
    .prepare("SELECT id, name_pt, muscle_primary, muscle_secondary, muscle_stabilizer, name_en FROM exercises")
    .all() as Array<{ id: string; name_pt: string; muscle_primary: string; muscle_secondary: string; muscle_stabilizer: string; name_en: string }>;

  const exercisesByMuscle: Record<string, Array<{ id: string; name_pt: string }>> = {};
  for (const key of MUSCLE_KEYS) exercisesByMuscle[key] = [];
  for (const r of rows) {
    const targets = new Set<string>([r.muscle_primary]);
    try { for (const m of JSON.parse(r.muscle_secondary || "[]") as string[]) targets.add(m); } catch { /* ignore */ }
    for (const t of targets) {
      if (exercisesByMuscle[t]) exercisesByMuscle[t].push({ id: r.id, name_pt: r.name_pt });
    }
  }

  let highlight: HighlightSet | null = null;
  let exerciseContext: { id: string; namePt: string } | null = null;
  if (exerciseId) {
    const ex = rows.find((r) => r.id === exerciseId);
    if (ex) {
      highlight = {
        primary: [ex.muscle_primary],
        secondary: (() => { try { return JSON.parse(ex.muscle_secondary || "[]"); } catch { return []; } })(),
        stabilizer: (() => { try { return JSON.parse(ex.muscle_stabilizer || "[]"); } catch { return []; } })(),
      };
      exerciseContext = { id: ex.id, namePt: ex.name_pt };
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Módulo H · Anatomia interativa</p>
          <h1 className="h1 mt-1" style={{ fontSize: "1.8rem" }}>Mapa muscular</h1>
          <p className="sub mt-1 text-sm">Frente e costas, músculo a músculo. Clique para ver função e exercícios que o treinam.</p>
        </div>
        {exerciseContext && (
          <Link href={`/library/${exerciseContext.id}`} className="btn btn-ghost btn-sm">← Voltar para {exerciseContext.namePt}</Link>
        )}
      </header>

      <AnatomyExplorer highlight={highlight} exerciseContext={exerciseContext} exercisesByMuscle={exercisesByMuscle} />

      <p className="hint">Hierarquia visual: <strong>Principal</strong> (maior papel no exercício) → <strong>Secundário</strong> (sinergia relevante) → <strong>Estabilizador</strong> (fixação). O destaque não é medida de ativação EMG nem garantia de hipertrofia.</p>
    </div>
  );
}

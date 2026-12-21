"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import AnatomyExplorer, { type HighlightSet } from "@/components/AnatomyExplorer";
import { MUSCLE_KEYS } from "@/lib/muscles";
import { EXERCISES } from "@/lib/data";

function AnatomyPageInner() {
  const sp = useSearchParams();
  const exerciseId = sp.get("exercise");

  const exercisesByMuscle: Record<string, Array<{ id: string; name_pt: string }>> = {};
  for (const key of MUSCLE_KEYS) exercisesByMuscle[key] = [];
  for (const r of EXERCISES) {
    const targets = new Set<string>([r.muscle_primary, ...r.muscle_secondary]);
    for (const t of targets) {
      if (exercisesByMuscle[t]) exercisesByMuscle[t].push({ id: r.id, name_pt: r.name_pt });
    }
  }

  let highlight: HighlightSet | null = null;
  let exerciseContext: { id: string; namePt: string } | null = null;
  if (exerciseId) {
    const ex = EXERCISES.find((r) => r.id === exerciseId);
    if (ex) {
      highlight = { primary: [ex.muscle_primary], secondary: ex.muscle_secondary, stabilizer: ex.muscle_stabilizer };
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

export default function AnatomyPage() {
  return (
    <Suspense fallback={<p className="sub">Carregando…</p>}>
      <AnatomyPageInner />
    </Suspense>
  );
}

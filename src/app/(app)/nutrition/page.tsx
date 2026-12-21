"use client";

import NutritionPlanner from "@/components/NutritionPlanner";
import { useLocalData } from "@/lib/use-local-data";

export default function NutritionPage() {
  const { ready, data } = useLocalData();
  if (!ready || !data) return <p className="sub">Carregando seus dados locais…</p>;

  const profile = data.profile;
  const measurements = data.measurements
    .filter((m) => m.weight_kg !== null)
    .sort((a, b) => a.measured_at - b.measured_at)
    .slice(-8);

  const defaults = {
    age: profile?.age ?? 28,
    sex: profile?.sex ?? "masculino",
    weightKg: profile?.weightKg ?? 75,
    heightCm: profile?.heightCm ?? 175,
    activityLevel: profile?.activityLevel ?? "moderado",
    goal: profile?.goal ?? "hipertrofia",
  };

  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="eyebrow">Módulo F · Nutrição esportiva</p>
        <h1 className="h1 mt-1" style={{ fontSize: "1.8rem" }}>Combustível com margem de incerteza</h1>
        <p className="sub mt-1 text-sm">Estimativas determinísticas (Mifflin-St Jeor + faixas práticas). Não é prescrição clínica — para doenças, gestação ou medicamentos, procure nutricionista e médico.</p>
      </header>

      <div className="card flex items-start gap-3 p-4" style={{ borderColor: "color-mix(in srgb, var(--warn) 40%, transparent)", background: "color-mix(in srgb, var(--warn) 8%, var(--panel))" }}>
        <span aria-hidden="true">⚕️</span>
        <p className="text-[13px] leading-snug" style={{ color: "var(--text-dim)" }}>
          <strong style={{ color: "var(--text)" }}>Orientação geral ≠ conduta clínica.</strong> Não prescrevemos dietas terapêuticas, hormônios ou fármacos. Se você treina com condições de saúde, a responsabilidade é compartilhada com seu nutricionista.
        </p>
      </div>

      <NutritionPlanner defaults={defaults} initialMeasurements={measurements.map((m) => ({ measured_at: m.measured_at, weight_kg: m.weight_kg as number }))} />
    </div>
  );
}

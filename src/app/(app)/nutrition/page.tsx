import { requireUser } from "@/lib/session";
import { getProfile, getMeasurements } from "@/lib/stats";
import NutritionPlanner from "@/components/NutritionPlanner";

export const dynamic = "force-dynamic";
export const metadata = { title: "Nutrição" };

export default async function NutritionPage() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  const measurements = (await getMeasurements(user.id, 8)).reverse();

  const defaults = {
    age: Number(profile?.age ?? 28),
    sex: (profile?.sex as "masculino" | "feminino" | "outro" | "prefiro_nao_dizer") ?? "masculino",
    weightKg: Number(profile?.weight_kg ?? 75),
    heightCm: Number(profile?.height_cm ?? 175),
    activityLevel:
      (profile?.activity_level as "sedentario" | "leve" | "moderado" | "intenso" | "muito_intenso") ?? "moderado",
    goal: (profile?.goal as string) ?? "hipertrofia",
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

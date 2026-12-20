"use client";

import { useMemo, useState, type FormEvent } from "react";
import { buildNutritionPlan, type NutritionInput } from "@/lib/engine/nutrition";

interface Props {
  defaults: {
    age: number;
    sex: NutritionInput["sex"];
    weightKg: number;
    heightCm: number;
    activityLevel: NutritionInput["activityLevel"];
    goal: string;
  };
  initialMeasurements: Array<{ measured_at: number; weight_kg: number }>;
}

export default function NutritionPlanner({ defaults, initialMeasurements }: Props) {
  const [age, setAge] = useState(String(defaults.age));
  const [sex, setSex] = useState<NutritionInput["sex"]>(defaults.sex);
  const [weightKg, setWeightKg] = useState(String(defaults.weightKg));
  const [heightCm, setHeightCm] = useState(String(defaults.heightCm));
  const [activityLevel, setActivityLevel] = useState(defaults.activityLevel);
  const [objective, setObjective] = useState<NutritionInput["objective"]>(
    defaults.goal === "recomposicao" ? "recomposicao" : "superavit"
  );

  const plan = useMemo(() => {
    try {
      return buildNutritionPlan({ sex, age: Number(age), weightKg: Number(weightKg), heightCm: Number(heightCm), activityLevel, objective });
    } catch {
      return null;
    }
  }, [sex, age, weightKg, heightCm, activityLevel, objective]);

  const [newWeight, setNewWeight] = useState("");
  const [measurements, setMeasurements] = useState(initialMeasurements);
  const [msg, setMsg] = useState<string | null>(null);
  const [savingWeight, setSavingWeight] = useState(false);

  async function logWeight(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    const w = Number(newWeight);
    if (!w || w < 25 || w > 350) { setMsg("Peso inválido."); return; }
    setSavingWeight(true);
    try {
      const res = await fetch("/api/measurements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weightKg: w }),
      });
      if (!res.ok) { const d = await res.json().catch(() => ({})); setMsg(d?.error ?? "Falha ao salvar."); setSavingWeight(false); return; }
      setMeasurements((prev) => [...prev, { measured_at: Date.now(), weight_kg: w }].slice(-8));
      setNewWeight("");
      setMsg("Pesagem registrada ✓");
    } catch {
      setMsg("Falha de conexão.");
    } finally {
      setSavingWeight(false);
    }
  }

  const fmtDate = (ms: number) => new Date(ms).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      {/* Entradas */}
      <section className="card flex flex-col gap-4 p-5 lg:col-span-2">
        <h2 className="font-bold">Seus dados</h2>
        <div className="grid grid-cols-2 gap-3">
          <div className="field"><label className="label" htmlFor="n-age">Idade</label><input id="n-age" type="number" className="input" min={14} max={100} value={age} onChange={(e) => setAge(e.target.value)} /></div>
          <div className="field"><label className="label" htmlFor="n-sex">Sexo (para a equação)</label>
            <select id="n-sex" className="select" value={sex} onChange={(e) => setSex(e.target.value as NutritionInput["sex"])}>
              <option value="masculino">Masculino</option><option value="feminino">Feminino</option><option value="outro">Outro</option><option value="prefiro_nao_dizer">Não informado</option>
            </select>
          </div>
          <div className="field"><label className="label" htmlFor="n-weight">Peso (kg)</label><input id="n-weight" type="number" step="0.1" className="input" min={25} max={350} value={weightKg} onChange={(e) => setWeightKg(e.target.value)} /></div>
          <div className="field"><label className="label" htmlFor="n-height">Altura (cm)</label><input id="n-height" type="number" className="input" min={100} max={250} value={heightCm} onChange={(e) => setHeightCm(e.target.value)} /></div>
        </div>
        <div className="field"><label className="label" htmlFor="n-act">Atividade física semanal</label>
          <select id="n-act" className="select" value={activityLevel} onChange={(e) => setActivityLevel(e.target.value as NutritionInput["activityLevel"])}>
            <option value="sedentario">Sedentário (1.2×)</option>
            <option value="leve">Leve, 1–3×/sem (1.375×)</option>
            <option value="moderado">Moderado, 3–5×/sem (1.55×)</option>
            <option value="intenso">Intenso, 6–7×/sem (1.725×)</option>
            <option value="muito_intenso">Muito intenso, 2×/dia (1.9×)</option>
          </select>
        </div>
        <fieldset className="field">
          <legend className="label">Direção energética</legend>
          <div className="mt-1 grid grid-cols-2 gap-2">
            {([
              ["superavit", "Superávit (+)", "Ganho de massa"],
              ["deficit", "Déficit (−)", "Perda de gordura"],
              ["manutencao", "Manutenção", "Estabilidade"],
              ["recomposicao", "Recomposição", "Perder gordura + ganhar músculo"],
            ] as const).map(([val, title, sub]) => (
              <button key={val} type="button" onClick={() => setObjective(val as NutritionInput["objective"])}
                className="rounded-xl border p-3 text-left transition-colors"
                aria-pressed={objective === val}
                style={objective === val
                  ? { borderColor: "var(--accent)", background: "var(--accent-soft)" }
                  : { borderColor: "var(--border-strong)" }}>
                <span className="block text-[13px] font-bold">{title}</span>
                <span className="hint">{sub}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <p className="hint">Pré-preenchido com a sua avaliação. Ajuste livremente — os resultados atualizam na hora.</p>

        {/* Registro de peso */}
        <form onSubmit={logWeight} className="divider pt-4">
          <label className="label" htmlFor="log-weight">Registrar pesagem</label>
          <div className="mt-1 flex gap-2">
            <input id="log-weight" type="number" step="0.1" className="input" placeholder="74.8" value={newWeight} onChange={(e) => setNewWeight(e.target.value)} />
            <button type="submit" className="btn btn-ghost btn-sm" disabled={savingWeight}>{savingWeight ? "…" : "Registrar"}</button>
          </div>
          {msg && <p className="hint mt-1" style={{ color: msg.includes("✓") ? "var(--ok)" : "var(--danger)" }}>{msg}</p>}
          {measurements.length > 0 && (
            <div className="mono mt-2 flex flex-wrap gap-1.5 text-[10px]" style={{ color: "var(--text-dim)" }}>
              {measurements.slice(-6).map((m) => <span key={m.measured_at} className="rounded-md border px-2 py-0.5" style={{ borderColor: "var(--border)" }}>{fmtDate(m.measured_at)} · {m.weight_kg.toFixed(1)}kg</span>)}
            </div>
          )}
        </form>
      </section>

      {/* Resultados */}
      <section className="card flex flex-col gap-4 p-5 lg:col-span-3">
        <h2 className="font-bold">Sua estimativa (com margem)</h2>
        {!plan && <p className="sub text-sm">Preencha os dados para ver o plano.</p>}
        {plan && (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="TMB (Mifflin)" value={`${plan.bmr}`} unit="kcal" />
              <Stat label="Gasto total (TDEE)" value={`${plan.tdee}`} unit="kcal" />
              <Stat label="Meta diária" value={`${plan.targetKcal}`} unit={`kcal (${plan.kcalDelta >= 0 ? "+" : ""}${plan.kcalDelta})`} accent />
              <Stat label="IMC" value={`${plan.bmi}`} unit="kg/m²" />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <MacroCard title="Proteína" range={`${plan.proteinG[0]}–${plan.proteinG[1]} g`} kcal={`${Math.round(plan.proteinG[0] * 4)}–${Math.round(plan.proteinG[1] * 4)} kcal`} note="~1,6–2,2 g/kg (Morton, BJSM 2018); até 2,4 g/kg em déficit" color="var(--accent)" />
              <MacroCard title="Carboidrato" range={`${plan.carbsG[0]}–${plan.carbsG[1]} g`} kcal={`${Math.round(plan.carbsG[0] * 4)}–${Math.round(plan.carbsG[1] * 4)} kcal`} note="Resto das calorias — priorizar peri-treino e refeições de maior volume de treino" color="var(--cyan)" />
              <MacroCard title="Gordura" range={`${plan.fatG[0]}–${plan.fatG[1]} g`} kcal={`${Math.round(plan.fatG[0] * 9)}–${Math.round(plan.fatG[1] * 9)} kcal`} note="≥ 0,6 g/kg — suporte hormonal e absorção de vitaminas lipossolúveis" color="var(--warn)" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Stat label="Fibras" value={`${plan.fiberG}`} unit="g/dia" />
              <Stat label="Água" value={`${(plan.waterMl / 1000).toFixed(1)}`} unit="L/dia (≈35 ml/kg + treino)" />
            </div>

            <div className="rounded-xl border p-4" style={{ borderColor: "var(--border)", background: "var(--bg-soft)" }}>
              <p className="eyebrow" style={{ fontSize: "0.6rem" }}>Incerteza declarada</p>
              <p className="sub mt-1 text-[13px] leading-relaxed">{plan.marginNote}</p>
            </div>

            <p className="hint">{plan.disclaimer}</p>
          </>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, unit, accent }: { label: string; value: string; unit: string; accent?: boolean }) {
  return (
    <div className="rounded-xl border p-4" style={{ borderColor: "var(--border)", background: "var(--bg-soft)" }}>
      <p className="eyebrow" style={{ fontSize: "0.58rem" }}>{label}</p>
      <p className="kpi mt-1" style={{ fontSize: "1.5rem", color: accent ? "var(--accent)" : "var(--text)" }}>{value}</p>
      <p className="hint">{unit}</p>
    </div>
  );
}

function MacroCard({ title, range, kcal, note, color }: { title: string; range: string; kcal: string; note: string; color: string }) {
  return (
    <div className="rounded-xl border p-4" style={{ borderColor: "var(--border)", background: "var(--bg-soft)" }}>
      <p className="eyebrow" style={{ fontSize: "0.58rem", color }}>{title}</p>
      <p className="kpi mt-1" style={{ fontSize: "1.3rem" }}>{range}</p>
      <p className="mono text-[11px]" style={{ color: "var(--text-dim)" }}>{kcal}</p>
      <p className="hint mt-2 leading-snug">{note}</p>
    </div>
  );
}

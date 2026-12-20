"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { EQUIPMENT_TAGS } from "@/lib/validation";

const EQUIPMENT_LABEL: Record<string, string> = {
  academia_completa: "Academia completa",
  academia_residencial: "Academia residencial",
  halteres: "Halteres",
  barra: "Barras",
  maquinas: "Máquinas",
  polias: "Polias / cabos",
  smith: "Smith",
  banco: "Banco",
  peso_corporal: "Peso corporal",
};

const inputCls = "input";

export default function AssessmentPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const [age, setAge] = useState("");
  const [sex, setSex] = useState("masculino");
  const [heightCm, setHeightCm] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [bodyfatPct, setBodyfatPct] = useState("");
  const [experience, setExperience] = useState("intermediario");
  const [experienceMonths, setExperienceMonths] = useState("");
  const [goal, setGoal] = useState("hipertrofia");
  const [daysPerWeek, setDaysPerWeek] = useState(4);
  const [sessionMinutes, setSessionMinutes] = useState(60);
  const [equipment, setEquipment] = useState<string[]>(["academia_completa"]);
  const [sleepHours, setSleepHours] = useState("7");
  const [stress, setStress] = useState("moderado");
  const [activityLevel, setActivityLevel] = useState("moderado");
  const [occupationActivity, setOccupationActivity] = useState("sentado");
  const [trainingHistory, setTrainingHistory] = useState("");
  const [limitations, setLimitations] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/assessment", { cache: "no-store" });
        const data = await res.json();
        const p = data?.profile;
        if (p) {
          setAge(p.age?.toString() ?? "");
          setSex(p.sex ?? "masculino");
          setHeightCm(p.heightCm?.toString() ?? "");
          setWeightKg(p.weightKg?.toString() ?? "");
          setBodyfatPct(p.bodyfatPct?.toString() ?? "");
          setExperience(p.experience ?? "intermediario");
          setExperienceMonths(p.experienceMonths?.toString() ?? "");
          setGoal(p.goal ?? "hipertrofia");
          setDaysPerWeek(p.daysPerWeek ?? 4);
          setSessionMinutes(p.sessionMinutes ?? 60);
          setEquipment(Array.isArray(p.equipment) && p.equipment.length ? p.equipment : ["academia_completa"]);
          setSleepHours(p.sleepHours?.toString() ?? "7");
          setStress(p.stress ?? "moderado");
          setActivityLevel(p.activityLevel ?? "moderado");
          setOccupationActivity(p.occupationActivity ?? "sentado");
          setTrainingHistory(p.trainingHistory ?? "");
          setLimitations(p.limitations ?? "");
        }
      } catch {
        setError("Não foi possível carregar sua avaliação salva.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  function toggleEquipment(tag: string) {
    setEquipment((prev) => {
      if (tag === "academia_completa") return ["academia_completa"];
      const next = prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev.filter((t) => t !== "academia_completa"), tag];
      return next.length ? next : prev;
    });
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    setSaving(true);
    const payload = {
      age: Number(age),
      sex,
      heightCm: Number(heightCm),
      weightKg: Number(weightKg),
      bodyfatPct: bodyfatPct ? Number(bodyfatPct) : null,
      experience,
      experienceMonths: experienceMonths ? Number(experienceMonths) : null,
      goal,
      daysPerWeek,
      sessionMinutes,
      equipment,
      sleepHours: sleepHours ? Number(sleepHours) : null,
      stress,
      activityLevel,
      occupationActivity,
      trainingHistory: trainingHistory.trim() || null,
      limitations: limitations.trim() || null,
    };
    try {
      const res = await fetch("/api/assessment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error ?? "Não foi possível salvar a avaliação.");
        setSaving(false);
        return;
      }
      setSaved(true);
      setSaving(false);
      router.push("/training");
      router.refresh();
    } catch {
      setError("Falha de conexão. Tente novamente.");
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="sub">Carregando sua avaliação…</p>;
  }

  return (
    <form onSubmit={onSubmit} className="flex max-w-4xl flex-col gap-6">
      <header>
        <p className="eyebrow">Módulo B · Perfil individual</p>
        <h1 className="h1 mt-1" style={{ fontSize: "1.8rem" }}>Minha avaliação</h1>
        <p className="sub mt-1 text-sm">Esses dados alimentam o motor de prescrição. Quanto mais honesto o input, melhor o output — não existem respostas erradas, só as suas.</p>
      </header>

      {/* Dados físicos */}
      <section className="card p-5">
        <h2 className="font-bold">1 · Dados físicos</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div className="field"><label className="label" htmlFor="age">Idade *</label><input id="age" className={inputCls} type="number" min={12} max={100} required value={age} onChange={(e) => setAge(e.target.value)} placeholder="28" /></div>
          <div className="field"><label className="label" htmlFor="sex">Sexo</label>
            <select id="sex" className="select" value={sex} onChange={(e) => setSex(e.target.value)}>
              <option value="masculino">Masculino</option>
              <option value="feminino">Feminino</option>
              <option value="outro">Outro</option>
              <option value="prefiro_nao_dizer">Prefiro não dizer</option>
            </select>
          </div>
          <div className="field"><label className="label" htmlFor="bodyfat">% gordura (est.)</label><input id="bodyfat" className={inputCls} type="number" min={3} max={70} step="0.1" value={bodyfatPct} onChange={(e) => setBodyfatPct(e.target.value)} placeholder="opcional" /></div>
          <div className="field"><label className="label" htmlFor="height">Altura (cm) *</label><input id="height" className={inputCls} type="number" min={100} max={250} required value={heightCm} onChange={(e) => setHeightCm(e.target.value)} placeholder="178" /></div>
          <div className="field"><label className="label" htmlFor="weight">Peso (kg) *</label><input id="weight" className={inputCls} type="number" min={25} max={350} step="0.1" required value={weightKg} onChange={(e) => setWeightKg(e.target.value)} placeholder="75.5" /></div>
        </div>
      </section>

      {/* Experiência */}
      <section className="card p-5">
        <h2 className="font-bold">2 · Experiência e objetivo</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div className="field"><label className="label" htmlFor="exp">Nível *</label>
            <select id="exp" className="select" value={experience} onChange={(e) => setExperience(e.target.value)}>
              <option value="iniciante">Iniciante (&lt; 1 ano consistente)</option>
              <option value="intermediario">Intermediário (1–3 anos)</option>
              <option value="avancado">Avançado (3+ anos)</option>
            </select>
          </div>
          <div className="field"><label className="label" htmlFor="months">Meses treinando</label><input id="months" className={inputCls} type="number" min={0} max={600} value={experienceMonths} onChange={(e) => setExperienceMonths(e.target.value)} placeholder="24" /></div>
          <div className="field"><label className="label" htmlFor="goal">Objetivo principal *</label>
            <select id="goal" className="select" value={goal} onChange={(e) => setGoal(e.target.value)}>
              <option value="hipertrofia">Hipertrofia (ênfase estética)</option>
              <option value="forca">Força (cargas mais altas, faixa 4–8)</option>
              <option value="recomposicao">Recomposição corporal</option>
            </select>
          </div>
        </div>
      </section>

      {/* Disponibilidade */}
      <section className="card p-5">
        <h2 className="font-bold">3 · Disponibilidade real</h2>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <div className="field">
            <label className="label" htmlFor="days">Dias por semana: <span style={{ color: "var(--accent)" }}>{daysPerWeek}×</span></label>
            <input id="days" type="range" min={2} max={7} value={daysPerWeek} onChange={(e) => setDaysPerWeek(Number(e.target.value))} className="w-full accent-lime-300" />
            <p className="hint">Frequência mínima útil é 2×/semana por músculo — o split se ajusta a você.</p>
          </div>
          <div className="field">
            <label className="label" htmlFor="minutes">Tempo por sessão</label>
            <select id="minutes" className="select" value={sessionMinutes} onChange={(e) => setSessionMinutes(Number(e.target.value))}>
              {[30, 45, 60, 75, 90, 120].map((m) => <option key={m} value={m}>{m} minutos</option>)}
            </select>
          </div>
        </div>
      </section>

      {/* Equipamentos */}
      <section className="card p-5">
        <h2 className="font-bold">4 · Equipamentos disponíveis</h2>
        <p className="hint mt-1">O programa só prescreve o que você tem. "Academia completa" libera tudo.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {EQUIPMENT_TAGS.map((tag) => {
            const active = equipment.includes(tag);
            return (
              <button key={tag} type="button" onClick={() => toggleEquipment(tag)}
                className="tag" aria-pressed={active}
                style={active ? { color: "var(--accent)", borderColor: "color-mix(in srgb, var(--accent) 50%, transparent)", background: "var(--accent-soft)" } : {}}>
                {active ? "✓ " : ""}{EQUIPMENT_LABEL[tag]}
              </button>
            );
          })}
        </div>
      </section>

      {/* Recuperação */}
      <section className="card p-5">
        <h2 className="font-bold">5 · Recuperação e rotina</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-4">
          <div className="field"><label className="label" htmlFor="sleep">Sono (h/noite)</label><input id="sleep" className={inputCls} type="number" min={2} max={14} step="0.5" value={sleepHours} onChange={(e) => setSleepHours(e.target.value)} /></div>
          <div className="field"><label className="label" htmlFor="stress">Estresse</label>
            <select id="stress" className="select" value={stress} onChange={(e) => setStress(e.target.value)}>
              <option value="baixo">Baixo</option><option value="moderado">Moderado</option><option value="alto">Alto</option>
            </select>
          </div>
          <div className="field"><label className="label" htmlFor="activity">Atividade fora do treino</label>
            <select id="activity" className="select" value={activityLevel} onChange={(e) => setActivityLevel(e.target.value)}>
              <option value="sedentario">Sedentário</option><option value="leve">Leve</option><option value="moderado">Moderada</option><option value="intenso">Intensa</option><option value="muito_intenso">Muito intensa</option>
            </select>
          </div>
          <div className="field"><label className="label" htmlFor="occ">Trabalho</label>
            <select id="occ" className="select" value={occupationActivity} onChange={(e) => setOccupationActivity(e.target.value)}>
              <option value="sentado">Sentado (escritório)</option><option value="em_pe">Em pé</option><option value="fisico">Físico (carga)</option><option value="misto">Misto</option>
            </select>
          </div>
        </div>
        <p className="hint mt-2">Sono &lt; 7h e estresse alto derrubam a capacidade de recuperar volume — o motor não aumenta volume sem esses dados.</p>
      </section>

      {/* Histórico e limitações */}
      <section className="card p-5">
        <h2 className="font-bold">6 · Histórico e limitações</h2>
        <div className="mt-4 grid gap-4">
          <div className="field"><label className="label" htmlFor="history">Histórico de treinamento</label>
            <textarea id="history" className="textarea" rows={3} maxLength={2000} value={trainingHistory} onChange={(e) => setTrainingHistory(e.target.value)} placeholder="Ex.: 3 anos de musculação, já treinei com periodização, parei por 6 meses em 2025…" />
          </div>
          <div className="field"><label className="label" htmlFor="lim">Limitações, dores e desconfortos</label>
            <textarea id="lim" className="textarea" rows={2} maxLength={1000} value={limitations} onChange={(e) => setLimitations(e.target.value)} placeholder="Ex.: ombro direito estala no supino acima de 90°; lombar sensível em levantamentos…" />
            <p className="hint">Dor aguda ou sintomas preocupantes → interrompa e procure um profissional. Não treinamos através de dor.</p>
          </div>
        </div>
      </section>

      {error && <p role="alert" className="error-text">{error}</p>}
      {saved && <p className="hint" style={{ color: "var(--ok)" }}>Avaliação salva. Redirecionando para seu treino…</p>}

      <div className="flex flex-wrap gap-3">
        <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Salvando…" : "Salvar avaliação e gerar meu treino →"}</button>
      </div>
    </form>
  );
}

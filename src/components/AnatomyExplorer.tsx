"use client";

import { useState } from "react";
import { MUSCLES, type MuscleKey } from "@/lib/muscles";

export interface HighlightSet {
  primary: string[];
  secondary: string[];
  stabilizer: string[];
}
export interface ExerciseContext {
  id: string;
  namePt: string;
}

const MUSCLE_FUNCTION: Record<string, string> = {
  peito: "Adução horizontal e flexão do ombro; empurra objetos para longe do tronco. Porções: clavicular (ênfase em inclinação), esternocostal (ênfase em plano reto/declínio) e abdominal.",
  costas: "Extensão, adução e rotação interna do ombro; puxa objetos em direção ao corpo. Largo dorsal é o motor principal da largura; romboides e trapézio médio/inferior, da espessura e retração.",
  delts_ant: "Flexão e rotação interna do ombro; pressões verticais e horizontais. Trabalha em quase todo empurrar.",
  delts_lat: "Abdução do ombro; responsável pela largura visual do ombro. Melhor estimulado por elevação lateral e desenvolvimento.",
  delts_post: "Extensão e rotação externa do ombro; postura e equilíbrio escapular. Face pulls e remadas são seus aliados.",
  biceps: "Flexão do cotovelo e supinação do antebraço. A porção longa alonga-se com ombro estendido; a curta, com ombro flexionado.",
  triceps: "Extensão do cotovelo — cerca de 2/3 do volume do braço. A cabeça longa cruza o ombro e responde melhor com o braço elevado.",
  antebracos: "Flexores e extensores do punho e dos dedos; pegada e estabilidade. Essenciais para cargas altas em remadas e terra.",
  quadriceps: "Extensão do joelho; agachamentos, leg press, extensoras e afundos. O reto femoral cruza o quadril e é mais estimulado com quadril estendido.",
  posterior: "Flexão do joelho e extensão do quadril (cabeça longa do bíceps femoral e semitendíneo). Posição alongada (quadril fletido) é a mais favorecida pela ciência atual.",
  gluteos: "Extensão do quadril, rotação externa e abdução. Glúteo máximo domina hip thrusts e deadlifts; médio/mínimo estabilizam a pelve.",
  adutores: "Adução do quadril; estabilizam o joelho e completam a musculatura da coxa medial.",
  panturrilhas: "Flexão plantar. Gastrocnêmio: joelho estendido (em pé). Sóleo: joelho fletido (sentado) — porção mais profunda e postural.",
  core: "Flexão, rotação e anti-extensão da coluna; transfere força entre membros superiores e inferiores. Estabilidade antes de movimento.",
  eretores: "Extensão e estabilidade isométrica da coluna lombar; protegem a lombar sob carga axial em levantamentos.",
  trapezio: "Elevação, retração e depressão da escápula. Superior (encolhimento), médio (remadas) e inferior (depressão/rotação escapular).",
};

interface Props {
  highlight?: HighlightSet | null;
  exerciseContext?: ExerciseContext | null;
  exercisesByMuscle: Record<string, Array<{ id: string; name_pt: string }>>;
}

type View = "front" | "back";

export default function AnatomyExplorer({ highlight, exerciseContext, exercisesByMuscle }: Props) {
  const [view, setView] = useState<View>("front");
  const [selected, setSelected] = useState<string | null>(null);

  const toneFor = (key: string): "primary" | "secondary" | "stabilizer" | "none" => {
    if (!highlight) return "none";
    if (highlight.primary.includes(key)) return "primary";
    if (highlight.secondary.includes(key)) return "secondary";
    if (highlight.stabilizer.includes(key)) return "stabilizer";
    return "none";
  };

  const fillFor = (key: string) => {
    const tone = toneFor(key);
    if (selected === key) return "var(--accent)";
    if (tone === "primary") return "color-mix(in srgb, var(--accent) 75%, transparent)";
    if (tone === "secondary") return "color-mix(in srgb, var(--cyan) 65%, transparent)";
    if (tone === "stabilizer") return "color-mix(in srgb, var(--warn) 55%, transparent)";
    return "var(--muscle)";
  };

  const MuscleShape = ({ d, muscle, cx, cy, rx, ry }: { d?: string; muscle: string; cx?: number; cy?: number; rx?: number; ry?: number }) => {
    const active = selected === muscle || toneFor(muscle) !== "none";
    const common = {
      className: "msc",
      fill: fillFor(muscle),
      stroke: selected === muscle ? "var(--accent)" : "rgba(190,205,230,0.28)",
      strokeWidth: selected === muscle ? 1.6 : 0.7,
      style: { cursor: "pointer" as const, transition: "fill .25s ease" },
      onClick: () => setSelected(muscle),
      role: "button" as const,
      tabIndex: 0,
      "aria-label": MUSCLES[muscle as MuscleKey]?.name ?? muscle,
      onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelected(muscle); } },
      opacity: highlight && !active ? 0.45 : 1,
    };
    return d
      ? <path d={d} {...common} />
      : <ellipse cx={cx} cy={cy} rx={rx} ry={ry} {...common} />;
  };

  const selName = selected ? (MUSCLES as Record<string, { name: string; region: string }>)[selected]?.name ?? selected : null;
  const selExercises = selected ? exercisesByMuscle[selected] ?? [] : [];

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      {/* Figura */}
      <div className="card flex flex-col items-center p-5 lg:col-span-3">
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            <button className={`btn btn-sm ${view === "front" ? "btn-primary" : "btn-ghost"}`} onClick={() => setView("front")}>Anterior</button>
            <button className={`btn btn-sm ${view === "back" ? "btn-primary" : "btn-ghost"}`} onClick={() => setView("back")}>Posterior</button>
          </div>
          {exerciseContext && (
            <p className="hint max-w-55 text-right sm:max-w-xs">Destacando: <strong style={{ color: "var(--text)" }}>{exerciseContext.namePt}</strong></p>
          )}
        </div>

        {highlight && (
          <div className="mt-3 flex flex-wrap gap-2 text-[10px]">
            <span className="tag tag-accent">Principal</span>
            <span className="tag tag-cyan">Secundário</span>
            <span className="tag" style={{ color: "var(--warn)", borderColor: "color-mix(in srgb, var(--warn) 50%, transparent)" }}>Estabilizador</span>
            <span className="hint">— intensidade de cor ≠ grau de ativação; é só um mapa de papéis.</span>
          </div>
        )}

        <svg viewBox="0 0 200 360" className="mt-4 w-full max-w-70 select-none" role="group" aria-label="Mapa muscular interativo">
          <style>{`.msc{transition:fill .25s ease, filter .15s ease}.msc:hover{filter:brightness(1.6)}`}</style>
          {/* Silhueta de fundo */}
          <g fill="rgba(148,163,184,0.07)" stroke="rgba(148,163,184,0.18)" strokeWidth="0.8">
            <circle cx="100" cy="20" r="13" />
            <path d="M90,32 h20 l3,10 h-26 z" />
            <path d="M64,52 Q100,40 136,52 L146,120 Q150,150 128,150 L72,150 Q50,150 54,120 Z" />
            <path d="M52,64 Q34,78 38,150 L56,150 Q58,96 62,74 Z" />
            <path d="M148,64 Q166,78 162,150 L144,150 Q142,96 138,74 Z" />
            <path d="M64,152 L96,152 L94,246 L68,246 Z" />
            <path d="M104,152 L136,152 L132,246 L106,246 Z" />
            <path d="M68,250 L92,250 L88,330 L70,330 Z" />
            <path d="M108,250 L132,250 L130,330 L112,330 Z" />
          </g>

          {view === "front" ? (
            <g strokeLinejoin="round">
              {/* Trapézio (porção visível frontal) */}
              <MuscleShape d="M78,50 Q100,42 122,50 L114,58 Q100,52 86,58 Z" muscle="trapezio" />
              {/* Peitoral */}
              <MuscleShape d="M99,60 L74,62 Q66,74 71,85 Q86,90 99,86 Z" muscle="peito" />
              <MuscleShape d="M101,60 L126,62 Q134,74 129,85 Q114,90 101,86 Z" muscle="peito" />
              {/* Deltoides anteriores */}
              <MuscleShape d="M70,58 Q52,62 54,76 Q66,79 72,68 Z" muscle="delts_ant" />
              <MuscleShape d="M130,58 Q148,62 146,76 Q134,79 128,68 Z" muscle="delts_ant" />
              {/* Deltoides laterais */}
              <MuscleShape d="M54,74 Q48,86 52,94 Q62,94 64,78 Z" muscle="delts_lat" />
              <MuscleShape d="M146,74 Q152,86 148,94 Q138,94 136,78 Z" muscle="delts_lat" />
              {/* Core: reto abdominal + oblíquos */}
              <MuscleShape d="M90,92 L110,92 L108,140 Q100,145 92,140 Z" muscle="core" />
              <MuscleShape d="M76,90 Q70,110 77,128 L88,125 Q82,108 85,91 Z" muscle="core" />
              <MuscleShape d="M124,90 Q130,110 123,128 L112,125 Q118,108 115,91 Z" muscle="core" />
              {/* Bíceps */}
              <MuscleShape d="M48,98 Q40,106 42,128 L55,128 Q56,110 57,98 Z" muscle="biceps" />
              <MuscleShape d="M152,98 Q160,106 158,128 L145,128 Q144,110 143,98 Z" muscle="biceps" />
              {/* Antebraços */}
              <MuscleShape d="M42,132 Q36,150 40,168 L54,168 Q56,148 55,132 Z" muscle="antebracos" />
              <MuscleShape d="M158,132 Q164,150 160,168 L146,168 Q144,148 145,132 Z" muscle="antebracos" />
              {/* Quadríceps */}
              <MuscleShape d="M73,156 Q60,164 62,206 Q66,238 81,243 Q93,242 94,212 L95,158 Z" muscle="quadriceps" />
              <MuscleShape d="M127,156 Q140,164 138,206 Q134,238 119,243 Q107,242 106,212 L105,158 Z" muscle="quadriceps" />
              {/* Adutores */}
              <MuscleShape d="M96,158 Q100,160 104,158 L103,222 Q100,228 97,222 Z" muscle="adutores" />
              {/* Panturrilhas */}
              <MuscleShape d="M71,252 Q62,268 68,318 Q74,324 84,320 Q90,286 88,254 Z" muscle="panturrilhas" />
              <MuscleShape d="M129,252 Q138,268 132,318 Q126,324 116,320 Q110,286 112,254 Z" muscle="panturrilhas" />
            </g>
          ) : (
            <g strokeLinejoin="round">
              {/* Trapézio grande */}
              <MuscleShape d="M100,42 L64,56 L84,92 Q100,100 116,92 L136,56 Z" muscle="trapezio" />
              {/* Deltoides posteriores */}
              <MuscleShape d="M68,54 Q50,60 52,80 Q64,84 72,68 Z" muscle="delts_post" />
              <MuscleShape d="M132,54 Q150,60 148,80 Q136,84 128,68 Z" muscle="delts_post" />
              {/* Latíssimo (costas) */}
              <MuscleShape d="M78,68 Q56,82 61,112 Q69,133 90,140 Q94,112 94,84 Z" muscle="costas" />
              <MuscleShape d="M122,68 Q144,82 139,112 Q131,133 110,140 Q106,112 106,84 Z" muscle="costas" />
              {/* Eretores da espinha */}
              <MuscleShape d="M94,96 L99,96 L98,140 Q95,141 93,139 Z" muscle="eretores" />
              <MuscleShape d="M106,96 L101,96 L102,140 Q105,141 107,139 Z" muscle="eretores" />
              {/* Tríceps */}
              <MuscleShape d="M48,82 Q38,92 41,124 L54,124 Q55,102 56,86 Z" muscle="triceps" />
              <MuscleShape d="M152,82 Q162,92 159,124 L146,124 Q145,102 144,86 Z" muscle="triceps" />
              {/* Antebraços (posterior) */}
              <MuscleShape d="M41,128 Q35,150 40,168 L54,168 Q55,148 54,128 Z" muscle="antebracos" />
              <MuscleShape d="M159,128 Q165,150 160,168 L146,168 Q145,148 146,128 Z" muscle="antebracos" />
              {/* Glúteos */}
              <MuscleShape d="M72,148 Q58,158 63,182 Q76,192 96,188 L97,152 Z" muscle="gluteos" />
              <MuscleShape d="M128,148 Q142,158 137,182 Q124,192 104,188 L103,152 Z" muscle="gluteos" />
              {/* Isquiotibiais */}
              <MuscleShape d="M67,194 Q59,228 71,240 Q85,240 90,212 L91,192 Z" muscle="posterior" />
              <MuscleShape d="M133,194 Q141,228 129,240 Q115,240 110,212 L109,192 Z" muscle="posterior" />
              {/* Panturrilhas */}
              <MuscleShape d="M71,252 Q62,268 68,318 Q74,324 84,320 Q90,286 88,254 Z" muscle="panturrilhas" />
              <MuscleShape d="M129,252 Q138,268 132,318 Q126,324 116,320 Q110,286 112,254 Z" muscle="panturrilhas" />
            </g>
          )}
        </svg>
        <p className="hint mt-2 text-center">Representação esquemática educacional — não substitui atlas anatômico licenciado (roadmap: modelo 3D via Three.js/R3F com licença comprovada).</p>
      </div>

      {/* Painel de informação */}
      <aside className="card flex flex-col p-5 lg:col-span-2">
        {!selected && (
          <div className="m-auto max-w-55 text-center">
            <svg viewBox="0 0 24 24" width="42" height="42" fill="none" stroke="var(--text-faint)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className="mx-auto"><circle cx="12" cy="4.5" r="2"/><path d="M12 8v6M8 10l4-1.5L16 10M9 14l-1.5 6M15 14l1.5 6M12 14v6"/></svg>
            <p className="mt-3 font-bold">Toque em um músculo</p>
            <p className="hint mt-1">Veja função, papel no movimento e os exercícios da biblioteca que o treinam diretamente.</p>
          </div>
        )}
        {selected && (
          <>
            <p className="eyebrow">Região: {MUSCLES[selected as MuscleKey]?.region}</p>
            <h2 className="mt-1 text-xl font-extrabold leading-tight">{selName}</h2>
            <p className="sub mt-2 text-sm leading-relaxed">{MUSCLE_FUNCTION[selected] ?? "Sem descrição cadastrada."}</p>

            <div className="divider mt-4 pt-4">
              <p className="eyebrow" style={{ fontSize: "0.62rem" }}>Exercícios da biblioteca para este músculo</p>
              {selExercises.length === 0 ? (
                <p className="hint mt-1">Nenhum exercício catalogado ainda para este grupo.</p>
              ) : (
                <ul className="mt-2 space-y-1.5 text-sm">
                  {selExercises.map((e) => (
                    <li key={e.id}><a href={`/library/${e.id}`} className="no-underline" style={{ color: "var(--accent)" }}>→ {e.name_pt}</a></li>
                  ))}
                </ul>
              )}
              <a href={`/library?muscle=${selected}`} className="btn btn-ghost btn-sm mt-3">Ver todos na biblioteca →</a>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}

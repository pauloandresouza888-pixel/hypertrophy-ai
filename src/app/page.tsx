import Link from "next/link";

const modules = [
  { tag: "A", title: "Inteligência Científica", desc: "Pesquisa ao vivo no PubMed e Europe PMC, dedup por DOI/PMID, classificação de confiança tipada pela publicação.", status: "Disponível" },
  { tag: "B", title: "Perfil Individual", desc: "Idade, histórico, recuperação, sono, estresse, equipamentos reais — nada de ficha genérica.", status: "Disponível" },
  { tag: "C", title: "Biomecânica & Anatomia", desc: "Cada exercício com plano, curva de resistência, posição de comprimento muscular, estabilidade e ROM.", status: "Disponível" },
  { tag: "D", title: "Motor de Prescrição", desc: "Split por disponibilidade, frequência ≥ 2×/semana, volume por nível, justificativa obrigatória por exercício.", status: "Disponível" },
  { tag: "E", title: "Motor de Cargas", desc: "1RM por múltiplas fórmulas, séries de aproximação progressivas, progressão dupla e controle de RIR.", status: "Disponível" },
  { tag: "F", title: "Nutrição Esportiva", desc: "Mifflin-St Jeor, metas com margem de incerteza explícita, déficit/superávit/recomposição. Orientação geral — não dieta terapêutica.", status: "Disponível" },
  { tag: "G", title: "Acompanhamento Adaptativo", desc: "Análise de estagnação, fadiga e adesão com propostas e confirmação. Nunca altera nada silenciosamente.", status: "Em roadmap (Fase 7)" },
  { tag: "H", title: "Biblioteca & Anatomia Interativa", desc: "34 exercícios reais com ficha completa, mapa muscular interativo frente/costas com destaques por exercício.", status: "Disponível" },
];

const evidence = [
  "Schoenfeld · Sports Med 2016 — frequência 2×/semana",
  "Schoenfeld · J Sports Sci 2017 — dose-resposta de volume",
  "Morton · BJSM 2018 — proteína ~1,6 g/kg",
  "Thomas · ACSM Position Stand 2016",
];

export default function LandingPage() {
  return (
    <main className="relative min-h-screen overflow-hidden">
      {/* Nav */}
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Link href="/" className="flex items-center gap-3 no-underline">
          <BarbellIcon size={34} />
          <span className="text-sm font-extrabold uppercase tracking-[0.22em]" style={{ color: "var(--text)" }}>
            Hypertrophy<span style={{ color: "var(--accent)" }}> AI</span>
          </span>
        </Link>
        <nav className="flex items-center gap-2">
          <Link href="/login" className="btn btn-ghost btn-sm">Entrar</Link>
          <Link href="/signup" className="btn btn-primary btn-sm">Criar conta</Link>
        </nav>
      </header>

      {/* Hero */}
      <section className="hero-grid relative">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 pb-20 pt-10 lg:grid-cols-12 lg:pt-16">
          <div className="lg:col-span-7 flex flex-col justify-center gap-6">
            <p className="eyebrow rise">Treinamento orientado pela ciência</p>
            <h1 className="display rise rise-1">
              Adaptação ao indivíduo.<br />
              <span style={{ color: "var(--accent)" }}>Evolução baseada em dados.</span>
            </h1>
            <p className="sub max-w-xl text-lg rise rise-2">
              Não é um gerador de fichas. É um sistema de decisão que cruza seu histórico, sua biomecânica
              e a melhor evidência disponível — e explica cada escolha.
            </p>
            <div className="flex flex-wrap items-center gap-3 rise rise-3">
              <Link href="/signup" className="btn btn-primary">Criar minha conta grátis →</Link>
              <Link href="/login" className="btn btn-ghost">Já tenho conta</Link>
            </div>
            <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2 text-xs" style={{ color: "var(--text-faint)" }}>
              <span>✓ Cadastro real com senha criptografada</span>
              <span>✓ Sem cartão de crédito</span>
              <span>✓ Seus dados são seus</span>
            </div>
          </div>
          <div className="lg:col-span-5 flex items-center">
            <div className="card w-full p-6 rise rise-2">
              <div className="flex items-center justify-between">
                <p className="eyebrow">Painel ao vivo</p>
                <span className="tag tag-accent">Exemplo real</span>
              </div>
              <div className="mt-4 space-y-4">
                <div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm font-semibold">Peito · séries diretas/semana</span>
                    <span className="mono text-sm" style={{ color: "var(--accent)" }}>14 / 12–18</span>
                  </div>
                  <div className="bar-track mt-1.5"><div className="bar-fill" style={{ width: "78%" }} /></div>
                </div>
                <div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm font-semibold">Costas · séries diretas/semana</span>
                    <span className="mono text-sm" style={{ color: "var(--accent)" }}>15 / 12–18</span>
                  </div>
                  <div className="bar-track mt-1.5"><div className="bar-fill" style={{ width: "83%" }} /></div>
                </div>
                <div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm font-semibold">Quadríceps · séries diretas/semana</span>
                    <span className="mono text-sm" style={{ color: "var(--warn)" }}>9 / 12–18</span>
                  </div>
                  <div className="bar-track mt-1.5"><div className="bar-fill warn" style={{ width: "50%" }} /></div>
                  <p className="hint mt-1">⚠ Abaixo da faixa — progressão planejada na semana 2</p>
                </div>
                <div className="divider pt-3 text-xs" style={{ color: "var(--text-dim)" }}>
                  <span className="mono">Supino reto 4×6–10 RIR 2</span> · sugestão: manter 102,5 kg<br />
                  <span style={{ color: "var(--text-faint)" }}>Justificativa: composto âncora de empurrar horizontal · peitoral esternocostal em comprimento longo na descida · curva sino.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="mx-auto max-w-6xl px-5 pb-6">
          <div className="divider pt-4 flex flex-wrap items-center gap-x-6 gap-y-1 text-[11px]" style={{ color: "var(--text-faint)" }}>
            <span className="font-bold uppercase tracking-widest">Fundamentado em:</span>
            {evidence.map((e) => <span key={e}>{e}</span>)}
          </div>
        </div>
      </section>

      {/* Manifesto */}
      <section className="mx-auto max-w-6xl px-5 py-14">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="eyebrow">Princípio central</p>
            <h2 className="h1 mt-2">O maior número de séries nunca será a melhor prescrição.</h2>
          </div>
          <div className="lg:col-span-8 grid gap-4 sm:grid-cols-3">
            {[
              { n: "01", t: "Estímulo adequado", d: "Tensão mecânica, proximidade da falha controlada e frequência ≥ 2×/semana — não volume aleatório." },
              { n: "02", t: "Progressão sustentável", d: "Progressão dupla (reps → carga), ajuste por RIR e reavaliação periódica com os seus dados." },
              { n: "03", t: "Resultados mensuráveis", d: "Você registra séries, cargas e medidas — o sistema lê e responde. Nada de achismo." },
            ].map((c) => (
              <div key={c.n} className="card-flat p-5">
                <span className="mono text-xs" style={{ color: "var(--accent)" }}>{c.n}</span>
                <h3 className="mt-2 font-bold">{c.t}</h3>
                <p className="sub mt-1 text-sm">{c.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Módulos */}
      <section className="mx-auto max-w-6xl px-5 pb-16">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Arquitetura do produto</p>
            <h2 className="h1 mt-2">Oito módulos integrados</h2>
          </div>
          <p className="hint max-w-xs">Fases 1–6 implementadas de forma funcional neste build. O restante está declarado como roadmap — sem telas fictícias.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {modules.map((m) => (
            <div key={m.tag} className="card-flat group p-5 transition-colors" style={{ borderColor: "var(--border)" }}>
              <div className="flex items-center justify-between">
                <span className="mono text-xs font-bold" style={{ color: "var(--accent)" }}>MOD·{m.tag}</span>
                <span className={`tag ${m.status === "Disponível" ? "tag-accent" : ""}`} style={{ fontSize: "0.6rem" }}>{m.status}</span>
              </div>
              <h3 className="mt-3 font-bold leading-snug">{m.title}</h3>
              <p className="sub mt-1 text-[13px] leading-snug">{m.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA final */}
      <section className="mx-auto max-w-6xl px-5 pb-20">
        <div className="card flex flex-col items-center gap-5 p-10 text-center" style={{ background: "linear-gradient(160deg, var(--panel-2), var(--panel) 55%, color-mix(in srgb, var(--accent) 8%, var(--panel)))" }}>
          <BarbellIcon size={54} />
          <h2 className="h1 max-w-2xl" style={{ fontSize: "clamp(1.5rem,4vw,2.2rem)" }}>Sua próxima evolução começa com uma avaliação real.</h2>
          <p className="sub max-w-xl">Leva menos de 4 minutos. Idade, histórico, recuperação, equipamentos — e a ciência faz o resto.</p>
          <Link href="/signup" className="btn btn-primary">Criar minha conta →</Link>
        </div>
        <footer className="mt-10 text-center text-[11px] leading-relaxed" style={{ color: "var(--text-faint)" }}>
          HYPERTROPHY AI — Treinamento orientado pela ciência.<br />
          Conteúdo educacional. Não substitui avaliação médica ou de nutricionista. Não prescreve hormônios nem fármacos.<br />
          Dor aguda durante o treino? Interrompa e procure um profissional de saúde.
        </footer>
      </section>
    </main>
  );
}

function BarbellIcon({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect x="2" y="19" width="6" height="10" rx="1.5" fill="var(--accent)" />
      <rect x="9" y="14" width="5" height="20" rx="1.5" fill="var(--accent)" opacity="0.85" />
      <rect x="15" y="22.5" width="18" height="3" rx="1.5" fill="var(--text-dim)" />
      <rect x="34" y="14" width="5" height="20" rx="1.5" fill="var(--accent)" opacity="0.85" />
      <rect x="40" y="19" width="6" height="10" rx="1.5" fill="var(--accent)" />
    </svg>
  );
}

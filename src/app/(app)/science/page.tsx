import { getDb } from "@/lib/db";
import ScienceSearch from "@/components/ScienceSearch";

export const dynamic = "force-dynamic";
export const metadata = { title: "Inteligência científica" };

interface EvidenceRow {
  id: number; title: string; authors: string; year: number | null; doi: string | null;
  url: string | null; study_type: string; population: string; conclusion: string;
  confidence: string; language: string;
}

export default async function SciencePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const initialQuery = typeof sp.q === "string" ? sp.q : "";

  const db = await getDb();
  const bank = await db.all<EvidenceRow>("SELECT * FROM evidence ORDER BY confidence DESC, year DESC");

  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="eyebrow">Módulo A · Inteligência científica</p>
        <h1 className="h1 mt-1" style={{ fontSize: "1.8rem" }}>PubMed e Europe PMC, ao vivo</h1>
        <p className="sub mt-1 text-sm">
          Consulta as APIs oficiais do NCBI e da EMBL-EBI no momento da busca. Resultados não são inventados nem
          memorizados: vêm com DOI/PMID e classificação de confiança derivada do tipo de publicação que as bases informam.
        </p>
      </header>

      <ScienceSearch initialQuery={initialQuery} />

      {/* Banco de evidências que embasa o motor */}
      <section className="card p-5">
        <p className="eyebrow">Evidências que embasam as decisões do motor</p>
        <h2 className="mt-1 font-bold">Banco de evidências do HYPERTROPHY AI</h2>
        <p className="hint mt-1">Curado e verificável. DOIs linkam para os artigos originais.</p>
        <div className="mt-4 grid gap-3 lg:grid-cols-2">
          {bank.map((e) => (
            <article key={e.id} className="rounded-2xl border p-4" style={{ borderColor: "var(--border)", background: "var(--bg-soft)" }}>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`tag ${e.confidence === "alta" ? "tag-accent" : ""}`} style={{ fontSize: "0.58rem" }}>Confiança {e.confidence}</span>
                <span className="tag" style={{ fontSize: "0.58rem" }}>{e.study_type.replace(/_/g, " ")}</span>
                {e.year && <span className="hint">{e.year} · {e.language.toUpperCase()}</span>}
              </div>
              <h3 className="mt-2 text-[13px] font-bold leading-snug">{e.title}</h3>
              <p className="hint mt-1">{e.authors}</p>
              <p className="sub mt-2 text-[12px] leading-relaxed">{e.conclusion}</p>
              {e.url && (
                <a href={e.url} target="_blank" rel="noopener noreferrer" className="mono mt-2 inline-block text-[11px] underline" style={{ color: "var(--accent)" }}>
                  {e.doi ? `DOI: ${e.doi} ↗` : "Abrir no PubMed ↗"}
                </a>
              )}
            </article>
          ))}
        </div>
        <p className="hint mt-3">Hierarquia preferida: meta-análises → revisões sistemáticas → RCTs → observacionais → opinião identificada como tal. Toda atualização científica passa por validação — nenhum programa de usuário muda silenciosamente por causa de um artigo.</p>
      </section>
    </div>
  );
}

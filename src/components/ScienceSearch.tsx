"use client";

import { useEffect, useState, type FormEvent } from "react";

interface ScienceResult {
  id: string; title: string; authors: string; journal: string; year: string;
  doi: string | null; pmid: string | null; url: string; pubTypes: string[];
  source: "pubmed" | "europepmc"; openAccess: boolean;
  tier: "alta" | "moderada" | "baixa" | "preprint" | "opiniao";
  tierLabel: string; tierNote: string;
}
interface SearchResponse {
  query: string; total: number; sources: { pubmed: number; europepmc: number };
  partialErrors: string[]; results: ScienceResult[]; disclaimer: string; fetchedAt: string;
}

const QUICK_QUERIES = [
  "semanal resistance training volume muscle hypertrophy",
  "resistance training frequency hypertrophy meta-analysis",
  "protein intake resistance training muscle mass meta-analysis",
  "lengthened position muscle hypertrophy resistance training",
  "resistance training failure proximity hypertrophy",
  "resistance training deload fatigue",
];

const TIER_STYLE: Record<ScienceResult["tier"], string> = {
  alta: "tag-accent",
  moderada: "",
  baixa: "",
  preprint: "tag-cyan",
  opiniao: "",
};

export default function ScienceSearch({ initialQuery }: { initialQuery: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<SearchResponse | null>(null);

  async function runSearch(q: string) {
    const trimmed = q.trim();
    if (trimmed.length < 3) { setError("Digite ao menos 3 caracteres."); return; }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/science/search?q=${encodeURIComponent(trimmed)}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) { setError(json?.error ?? "Falha na consulta."); setData(null); }
      else setData(json as SearchResponse);
    } catch {
      setError("Falha de rede. Verifique sua conexão e tente novamente.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void runSearch(query);
  }

  useEffect(() => {
    if (initialQuery && initialQuery.trim().length >= 3) void runSearch(initialQuery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section className="card p-5">
      <p className="eyebrow">Pesquisa ao vivo</p>
      <form onSubmit={onSubmit} className="mt-2 flex flex-col gap-2 sm:flex-row" role="search">
        <input
          type="search"
          className="input"
          placeholder="Ex.: muscle hypertrophy weekly volume, protein timing, RIR training proximity…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Consulta científica"
          maxLength={300}
        />
        <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? "Consultando…" : "Pesquisar →"}</button>
      </form>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {QUICK_QUERIES.map((q) => (
          <button key={q} className="tag" style={{ cursor: "pointer" }} onClick={() => { setQuery(q); void runSearch(q); }}>{q.length > 52 ? q.slice(0, 52) + "…" : q}</button>
        ))}
      </div>
      {error && <p role="alert" className="error-text mt-2">{error}</p>}

      {data && (
        <div className="mt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]" style={{ color: "var(--text-faint)" }}>
            <span>{data.total} resultados deduplicados · PubMed {data.sources.pubmed} + Europe PMC {data.sources.europepmc}{data.partialErrors.length ? ` · ${data.partialErrors.join(" ")}` : ""}</span>
            <span className="mono">consulta: {new Date(data.fetchedAt).toLocaleTimeString("pt-BR")}</span>
          </div>
          <ol className="mt-3 flex flex-col gap-3">
            {data.results.map((r) => (
              <li key={r.id} className="rounded-2xl border p-4" style={{ borderColor: "var(--border)", background: "var(--bg-soft)" }}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`tag ${TIER_STYLE[r.tier]}`} style={{ fontSize: "0.58rem" }} title={r.tierNote}>{r.tierLabel}</span>
                  <span className="tag" style={{ fontSize: "0.58rem" }}>{r.source === "pubmed" ? "PubMed" : "Europe PMC"}{r.openAccess ? " · OA" : ""}</span>
                  {r.year && <span className="hint">{r.year}</span>}
                  <span className="hint truncate">{r.journal}</span>
                </div>
                <a href={r.url} target="_blank" rel="noopener noreferrer" className="mt-2 block font-bold leading-snug no-underline hover:underline" style={{ color: "var(--text)" }}>{r.title}</a>
                <p className="hint mt-1">{r.authors}</p>
                <div className="mono mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-[10px]" style={{ color: "var(--text-faint)" }}>
                  {r.doi && <span>DOI: {r.doi}</span>}
                  {r.pmid && <span>PMID: {r.pmid}</span>}
                  {r.pubTypes.length > 0 && <span>{r.pubTypes.slice(0, 3).join(" · ")}</span>}
                </div>
              </li>
            ))}
          </ol>
          <p className="hint mt-3">{data.disclaimer}</p>
        </div>
      )}
    </section>
  );
}

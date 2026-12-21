/**
 * Inteligência Científica — consulta AO VIVO em bases públicas direto do navegador:
 *   · PubMed (NCBI E-utilities: esearch + esummary, CORS liberado para leitura)
 *   · Europe PMC (REST, incluindo pré-publicações indexadas)
 * Deduplica por DOI/PMID/título e classifica a confiança pelo tipo de publicação
 * informado pelas próprias bases. Nada é inventado: o que aparece é o que as
 * APIs devolverem no momento, com link verificável. Sem chave, sem conta.
 */
import { assessPubTypes } from "@/lib/engine/evidence";

export interface ScienceResult {
  id: string;
  title: string;
  authors: string;
  journal: string;
  year: string;
  doi: string | null;
  pmid: string | null;
  url: string;
  pubTypes: string[];
  source: "pubmed" | "europepmc";
  openAccess: boolean;
  tier: "alta" | "moderada" | "baixa" | "preprint" | "opiniao";
  tierLabel: string;
  tierNote: string;
}

export interface ScienceSearchResponse {
  query: string;
  total: number;
  sources: { pubmed: number; europepmc: number };
  partialErrors: string[];
  results: ScienceResult[];
  disclaimer: string;
  fetchedAt: string;
}

const TIMEOUT_MS = 9000;

function normTitle(t: string) {
  return t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().slice(0, 140);
}

async function searchPubMed(q: string, limit: number): Promise<ScienceResult[]> {
  const esearch = new URL("https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi");
  esearch.searchParams.set("db", "pubmed");
  esearch.searchParams.set("retmode", "json");
  esearch.searchParams.set("retmax", String(limit));
  esearch.searchParams.set("sort", "relevance");
  esearch.searchParams.set("term", q);
  const r1 = await fetch(esearch, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!r1.ok) throw new Error(`PubMed esearch HTTP ${r1.status}`);
  const j1 = await r1.json();
  const ids: string[] = j1?.esearchresult?.idlist ?? [];
  if (ids.length === 0) return [];

  const esummary = new URL("https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi");
  esummary.searchParams.set("db", "pubmed");
  esummary.searchParams.set("retmode", "json");
  esummary.searchParams.set("id", ids.join(","));
  const r2 = await fetch(esummary, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!r2.ok) throw new Error(`PubMed esummary HTTP ${r2.status}`);
  const j2 = await r2.json();
  const out: ScienceResult[] = [];
  for (const id of ids) {
    const it = j2?.result?.[id];
    if (!it) continue;
    const doi: string | null =
      (it.articleids ?? []).find((a: { idtype: string }) => a.idtype === "doi")?.value ?? null;
    const authors: string = (it.authors ?? [])
      .slice(0, 3)
      .map((a: { name: string }) => a.name)
      .join(", ") + ((it.authors?.length ?? 0) > 3 ? " et al." : "");
    const pubTypes: string[] = it.pubtype ?? [];
    const tier = assessPubTypes(pubTypes);
    out.push({
      id: `pubmed:${id}`,
      title: String(it.title ?? "Sem título").replace(/\.$/, ""),
      authors: authors || "Autores não informados",
      journal: it.fulljournalname ?? it.source ?? "Periódico não informado",
      year: String(it.pubdate ?? "").slice(0, 4),
      doi,
      pmid: id,
      url: `https://pubmed.ncbi.nlm.nih.gov/${id}/`,
      pubTypes,
      source: "pubmed",
      openAccess: false,
      tier: tier.tier,
      tierLabel: tier.label,
      tierNote: tier.note,
    });
  }
  return out;
}

async function searchEuropePMC(q: string, limit: number): Promise<ScienceResult[]> {
  const url = new URL("https://www.ebi.ac.uk/europepmc/webservices/rest/search");
  url.searchParams.set("query", q);
  url.searchParams.set("format", "json");
  url.searchParams.set("pageSize", String(limit));
  url.searchParams.set("sort", "CITED desc");
  const r = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!r.ok) throw new Error(`Europe PMC HTTP ${r.status}`);
  const j = await r.json();
  const items: unknown[] = j?.resultList?.result ?? [];
  return items.map((raw) => {
    const it = raw as Record<string, unknown>;
    const doi = (it.doi as string) ?? null;
    const pmid = (it.pmid as string) ?? null;
    const pubTypes: string[] = ((it.pubTypeList as { pubType?: string[] })?.pubType) ?? [];
    const isPreprint = String(it.source ?? "") === "PPR" || pubTypes.some((p) => p.toLowerCase().includes("preprint"));
    const tier = assessPubTypes(isPreprint ? ["Preprint", ...pubTypes] : pubTypes);
    const src = String(it.source ?? "");
    const link = doi
      ? `https://doi.org/${doi}`
      : pmid
        ? `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`
        : `https://europepmc.org/article/${src}/${it.id}`;
    return {
      id: `epmc:${src}:${it.id}`,
      title: String(it.title ?? "Sem título"),
      authors: String(it.authorString ?? "Autores não informados"),
      journal: String((it.journalTitle as string) ?? "Periódico não informado"),
      year: String(it.pubYear ?? ""),
      doi,
      pmid,
      url: link,
      pubTypes,
      source: "europepmc" as const,
      openAccess: String(it.isOpenAccess ?? "N") === "Y",
      tier: tier.tier,
      tierLabel: tier.label,
      tierNote: tier.note,
    };
  });
}

export async function searchLive(q: string): Promise<ScienceSearchResponse> {
  const trimmed = q.trim();
  if (trimmed.length < 3 || trimmed.length > 300) {
    throw new Error("A consulta deve ter entre 3 e 300 caracteres.");
  }
  const perSource = 8;

  const [pmRes, epmcRes] = await Promise.allSettled([
    searchPubMed(trimmed, perSource),
    searchEuropePMC(trimmed, perSource),
  ]);

  const pubmed = pmRes.status === "fulfilled" ? pmRes.value : [];
  const epmc = epmcRes.status === "fulfilled" ? epmcRes.value : [];
  const errors: string[] = [];
  if (pmRes.status === "rejected") errors.push("PubMed indisponível no momento.");
  if (epmcRes.status === "rejected") errors.push("Europe PMC indisponível no momento.");
  if (pubmed.length === 0 && epmc.length === 0 && errors.length > 0) {
    throw new Error(`Não foi possível consultar as bases (${errors.join(" ")}). Verifique sua conexão e tente novamente.`);
  }

  const seen = new Set<string>();
  const merged: ScienceResult[] = [];
  for (const r of [...pubmed, ...epmc]) {
    const keys = [r.doi ? `doi:${r.doi.toLowerCase()}` : null, r.pmid ? `pmid:${r.pmid}` : null, `t:${normTitle(r.title)}`].filter(Boolean) as string[];
    if (keys.some((k) => seen.has(k))) continue;
    keys.forEach((k) => seen.add(k));
    merged.push(r);
  }

  return {
    query: trimmed,
    total: merged.length,
    sources: { pubmed: pubmed.length, europepmc: epmc.length },
    partialErrors: errors,
    results: merged.slice(0, 14),
    disclaimer:
      "Resultados recuperados ao vivo das APIs públicas do NCBI e da EMBL-EBI. A classificação de confiança deriva do tipo de publicação informado pelas bases e NÃO substitui leitura crítica do texto completo. Verifique DOI/PMID antes de citar.",
    fetchedAt: new Date().toISOString(),
  };
}

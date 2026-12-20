/**
 * Inteligência Científica — pesquisa AO VIVO em bases públicas:
 *   · PubMed (NCBI E-utilities: esearch + esummary)
 *   · Europe PMC (REST, incluindo pré-publicações indexadas)
 * Deduplica por DOI/PMID/título e classifica a confiança pelo tipo de publicação
 * reportado pelas próprias bases. Não inventa resultados: o que aparecer é o que
 * as APIs devolveram no momento da consulta, com link verificável.
 */
import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { assessPubTypes } from "@/lib/engine/evidence";
import { rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
  const r1 = await fetch(esearch, { signal: AbortSignal.timeout(TIMEOUT_MS), next: { revalidate: 0 } });
  if (!r1.ok) throw new Error(`PubMed esearch HTTP ${r1.status}`);
  const j1 = await r1.json();
  const ids: string[] = j1?.esearchresult?.idlist ?? [];
  if (ids.length === 0) return [];

  const esummary = new URL("https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi");
  esummary.searchParams.set("db", "pubmed");
  esummary.searchParams.set("retmode", "json");
  esummary.searchParams.set("id", ids.join(","));
  const r2 = await fetch(esummary, { signal: AbortSignal.timeout(TIMEOUT_MS), next: { revalidate: 0 } });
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
  const r = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), next: { revalidate: 0 } });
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
    const url = doi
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
      url,
      pubTypes,
      source: "europepmc" as const,
      openAccess: String(it.isOpenAccess ?? "N") === "Y",
      tier: tier.tier,
      tierLabel: tier.label,
      tierNote: tier.note,
    };
  });
}

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const limit = rateLimit(`science:${ip}:${user.id}`, 30, 60 * 1000);
  if (!limit.ok) {
    return NextResponse.json({ error: "Muitas consultas em sequência. Aguarde um instante." }, { status: 429 });
  }

  const q = (req.nextUrl.searchParams.get("q") ?? "").trim();
  if (q.length < 3 || q.length > 300) {
    return NextResponse.json({ error: "A consulta deve ter entre 3 e 300 caracteres." }, { status: 400 });
  }
  const perSource = 8;

  const [pmRes, epmcRes] = await Promise.allSettled([
    searchPubMed(q, perSource),
    searchEuropePMC(q, perSource),
  ]);

  const pubmed = pmRes.status === "fulfilled" ? pmRes.value : [];
  const epmc = epmcRes.status === "fulfilled" ? epmcRes.value : [];
  const errors: string[] = [];
  if (pmRes.status === "rejected") errors.push("PubMed indisponível no momento.");
  if (epmcRes.status === "rejected") errors.push("Europe PMC indisponível no momento.");
  if (pubmed.length === 0 && epmc.length === 0 && errors.length > 0) {
    return NextResponse.json({ error: `Não foi possível consultar as bases (${errors.join(" ")}). Verifique sua conexão e tente novamente.` }, { status: 502 });
  }

  // Deduplicação: DOI (minúsculo) > PMID > título normalizado
  const seen = new Set<string>();
  const merged: ScienceResult[] = [];
  for (const r of [...pubmed, ...epmc]) {
    const keys = [r.doi ? `doi:${r.doi.toLowerCase()}` : null, r.pmid ? `pmid:${r.pmid}` : null, `t:${normTitle(r.title)}`].filter(Boolean) as string[];
    if (keys.some((k) => seen.has(k))) continue;
    keys.forEach((k) => seen.add(k));
    merged.push(r);
  }

  return NextResponse.json({
    query: q,
    total: merged.length,
    sources: { pubmed: pubmed.length, europepmc: epmc.length },
    partialErrors: errors,
    results: merged.slice(0, 14),
    disclaimer:
      "Resultados recuperados ao vivo das APIs públicas do NCBI e da EMBL-EBI. A classificação de confiança deriva do tipo de publicação informado pelas bases e NÃO substitui leitura crítica do texto completo. Verifique DOI/PMID antes de citar.",
    fetchedAt: new Date().toISOString(),
  });
}

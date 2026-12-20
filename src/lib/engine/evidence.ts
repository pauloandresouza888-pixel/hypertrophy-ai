/**
 * Classificação transparente da confiança da evidência a partir dos tipos de
 * publicação reportados pelas bases (PubMed/Europe PMC). Nunca inventa nível
 * de evidência: usa o que a fonte declara e rebaixa quando há dúvida.
 */
export type EvidenceTier = "alta" | "moderada" | "baixa" | "preprint" | "opiniao";

export interface EvidenceAssessment {
  tier: EvidenceTier;
  label: string;
  note: string;
}

export function assessPubTypes(pubTypes: string[]): EvidenceAssessment {
  const t = pubTypes.map((p) => p.toLowerCase());
  const has = (s: string) => t.some((x) => x.includes(s));

  if (has("preprint")) {
    return {
      tier: "preprint",
      label: "Pré-publicação",
      note: "Ainda não revisado por pares. Tratar como hipótese, não como prática consolidada.",
    };
  }
  if (has("meta-analysis") || has("systematic review")) {
    return {
      tier: "alta",
      label: "Alta (com ressalvas)",
      note: "Revisão sistemática/meta-análise. Confira heterogeneidade, risco de viés e aplicabilidade populacional antes de generalizar.",
    };
  }
  if (has("randomized controlled trial") || has("clinical trial")) {
    return {
      tier: "moderada",
      label: "Moderada–alta",
      note: "Ensaio clínico. Verifique tamanho amostral, duração, protocolo de intervenção e controle de covariáveis.",
    };
  }
  if (has("observational") || has("cohort") || has("case-control") || has("cross-sectional")) {
    return {
      tier: "moderada",
      label: "Moderada (observacional)",
      note: "Estudo observacional: associação ≠ causalidade. Gera hipóteses, não decisões isoladas.",
    };
  }
  if (has("review")) {
    return {
      tier: "moderada",
      label: "Moderada (revisão narrativa)",
      note: "Revisão não sistemática: útil para contexto, mas sem a síntese estruturada de uma revisão sistemática.",
    };
  }
  if (has("editorial") || has("comment") || has("letter") || has("opinion") || has("news")) {
    return {
      tier: "opiniao",
      label: "Opinião de especialista",
      note: "Não é evidência experimental. Usar apenas como complemento, claramente identificado como tal.",
    };
  }
  return {
    tier: "baixa",
    label: "Baixa / não classificada",
    note: "Tipo de publicação não identificado pelas bases. Interpretar com cautela e buscar o texto completo.",
  };
}

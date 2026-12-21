/** Catálogo de equipamentos disponíveis — usado pelo onboarding e pelo motor. */
export const EQUIPMENT_TAGS = [
  "academia_completa",
  "academia_residencial",
  "halteres",
  "barra",
  "maquinas",
  "polias",
  "smith",
  "banco",
  "peso_corporal",
] as const;

export const EQUIPMENT_LABEL: Record<string, string> = {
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

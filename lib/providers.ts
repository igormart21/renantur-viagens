export const DEFAULT_PROVIDER_CATEGORIES = [
  "Guia de turismo",
  "Hotel/Pousada",
  "Transportadora",
  "Transfer/Receptivo",
  "Bugueiro",
  "Passeios e atrativos",
  "Restaurante",
  "Outros",
];

/** Categorias padrão + as criadas pela equipe (sem repetir). */
export const providerCategories = (rows: Record<string, unknown>[]) =>
  [...new Set([...DEFAULT_PROVIDER_CATEGORIES, ...rows.map((r) => String(r.category ?? "")).filter(Boolean)])];

export const providerPlace = (p: Record<string, unknown>) =>
  [p.city, p.state].filter(Boolean).join("/") + (p.country && p.country !== "Brasil" ? ` · ${p.country}` : "");

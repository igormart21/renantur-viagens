/** Valores monetários no formato usado no cadastro e na vitrine. */
export function moneyValue(value: unknown): number | null {
  const text = String(value ?? "").trim()
  if (!text) return null
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(text)) {
    throw new Error(
      "Informe os valores em reais, como 1.500,00, sem o símbolo R$."
    )
  }
  return Number(text.replace(/\./g, "").replace(",", "."))
}

const MODALITIES = ["bate-volta", "rodoviaria", "aerea", "internacional", "pacote", "cruzeiro"]

export function validatePackage(row: Record<string, unknown>) {
  if (!String(row.name ?? "").trim())
    throw new Error("Informe o nome do pacote.")
  row.slug = String(row.slug || row.name)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  if (!row.slug) throw new Error("Informe uma URL válida para o pacote.")
  for (const key of ["entry", "monthly", "total"]) {
    const value = moneyValue(row[key])
    if (value !== null && value <= 0) {
      if (key === "entry") row[key] = ""
      else
        throw new Error(
          "Os valores à vista e de parcela devem ser maiores que zero."
        )
    } else
      row[key] =
        value === null
          ? ""
          : value.toLocaleString("pt-BR", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })
  }
  if (row.monthly) {
    if (!Number.isInteger(row.installments) || Number(row.installments) < 1)
      throw new Error("Informe a quantidade de parcelas.")
  } else {
    if (row.entry)
      throw new Error("Informe o parcelamento para cadastrar uma entrada.")
    row.installments = 0
  }
  if (!row.monthly && !row.total)
    throw new Error("Informe o valor à vista ou o parcelamento.")
  if (row.kind !== "operadora") row.kind = "renantur"
  // Cartão de crédito (opcional): os dois campos juntos ou nenhum
  const card = moneyValue(row.card_monthly)
  if (card !== null && card <= 0) throw new Error("O valor da parcela no cartão deve ser maior que zero.")
  row.card_monthly = card === null ? "" : card.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  if (row.card_monthly) {
    if (!Number.isInteger(row.card_installments) || Number(row.card_installments) < 1)
      throw new Error("Informe a quantidade de parcelas no cartão.")
  } else row.card_installments = 0
  // Classificação do menu; a categoria antiga é derivada dela (links antigos continuam funcionando)
  if (!MODALITIES.includes(String(row.modality))) row.modality = "pacote"
  if (row.scope !== "internacional") row.scope = "nacional"
  row.destination = String(row.destination ?? "").trim() || String(row.location ?? "").trim()
  row.category =
    row.modality === "cruzeiro" ? "Cruzeiros"
    : row.scope === "internacional" ? "Internacional"
    : row.modality === "rodoviaria" || row.modality === "bate-volta" ? "Rodoviários"
    : "Aéreos"
  if (row.departure && row.return_date && String(row.return_date) < String(row.departure))
    throw new Error("A data de retorno não pode ser antes da data de saída.")
  if (!Number.isInteger(row.seats) || Number(row.seats) < 1 || Number(row.seats) > 64)
    throw new Error("O total de vagas deve ser entre 1 e 64.")
  for (const key of ["itinerary", "faq", "boarding_points"]) {
    if (
      !Array.isArray(row[key]) ||
      row[key].some(
        (item: unknown) =>
          !item ||
          typeof item !== "object" ||
          Array.isArray(item) ||
          Object.values(item).some((value) => typeof value !== "string")
      )
    )
      throw new Error(
        `Preencha corretamente ${key === "itinerary" ? "o roteiro" : key === "faq" ? "as dúvidas frequentes" : "os locais de embarque"}.`
      )
  }
  if (!String(row.includes ?? "").trim() && Array.isArray(row.highlights))
    row.includes = row.highlights.join(" + ")
  return row
}

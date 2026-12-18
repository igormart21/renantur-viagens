/**
 * Configuração das entidades de conteúdo gerenciáveis no painel admin.
 * A UI e as server actions são genéricas e dirigidas por esta config,
 * evitando duplicar código de CRUD para cada tabela.
 */

export type FieldType =
  | "text"
  | "textarea"
  | "number"
  | "image"
  | "boolean"
  | "select"
  | "array"
  | "json"
  | "date"
  | "gallery"
  | "structured"
  | "cep"
  | "dependents";

export interface FieldConfig {
  key: string;
  label: string;
  type: FieldType;
  options?: string[];
  required?: boolean;
  help?: string;
  columns?: { key: string; label: string; multiline?: boolean }[];
  itemLabel?: string;
  section?: string;
}

export interface EntityConfig {
  key: string; // segmento de URL (/admin/<key>)
  table: string; // tabela no Supabase
  label: string; // singular
  labelPlural: string;
  icon: string; // nome do ícone lucide-react
  listColumns: string[]; // campos exibidos na tabela
  fields: FieldConfig[];
  defaultSort: string;
}

const activeField: FieldConfig = {
  key: "active",
  label: "Ativo",
  type: "boolean",
  help: "Exibir no site público",
};
const sortField: FieldConfig = {
  key: "sort",
  label: "Ordem",
  type: "number",
  help: "Ordem de exibição (menor primeiro)",
};

export const ENTITIES: EntityConfig[] = [
  {
    key: "pacotes",
    table: "packages",
    label: "Pacote",
    labelPlural: "Pacotes",
    icon: "Luggage",
    listColumns: ["name", "destination", "departure", "total", "is_offer", "active"],
    defaultSort: "sort",
    fields: [
      { key: "kind", label: "Tipo de pacote", type: "select", options: ["renantur:Operado pela Renantur", "operadora:De operadora (comissão)"], required: true, section: "1. Destino e apresentação" },
      { key: "name", label: "Nome do pacote", type: "text", required: true },
      { key: "slug", label: "URL da página", type: "text", help: "Ex.: porto-de-galinhas. Se vazio, será gerada a partir do nome." },
      { key: "location", label: "Destino / localização", type: "text" },
      { key: "flag", label: "Bandeiras (emoji)", type: "text" },
      { key: "subtitle", label: "Subtítulo", type: "text" },
      { key: "type", label: "Tipo de viagem", type: "text" },
      { key: "modality", label: "Modalidade", type: "select", required: true, options: ["bate-volta:Bate e volta", "rodoviaria:Excursão rodoviária em grupo", "aerea:Excursão aérea em grupo", "internacional:Excursão internacional em grupo", "pacote:Pacote (sem grupo)", "cruzeiro:Cruzeiro marítimo"], help: "Define em qual menu do site o pacote aparece. As 4 primeiras entram em \"Excursões Renantur\" quando o pacote é operado pela Renantur." },
      { key: "scope", label: "Nacional ou internacional", type: "select", required: true, options: ["nacional:Pacote nacional", "internacional:Pacote internacional"] },
      { key: "destination", label: "Destino no menu", type: "text", help: "Nome curto que agrupa as saídas no menu, ex.: Maceió, Gramado, Chile. Use sempre o mesmo nome para o mesmo destino." },
      { key: "tag", label: "Tag / selo", type: "text" },
      { key: "description_long", label: "Introdução da viagem", type: "textarea", help: "Conte um pouco sobre o destino e a experiência da viagem." },
      { key: "includes", label: "Resumo dos itens inclusos (vitrine)", type: "textarea", section: "2. O que o pacote oferece", help: "Ex.: Aéreo + Hotel + Passeios. Se vazio, será preenchido com a lista abaixo." },
      { key: "highlights", label: "O que está incluso", type: "array", help: "Descreva todos os serviços inclusos, um item por linha." },
      { key: "exclusions", label: "O que não está incluso", type: "array", help: "Um item por linha." },
      { key: "duration", label: "Duração", type: "text" },
      { key: "itinerary", label: "Roteiro dia a dia", type: "structured", section: "3. Dias, noites e roteiro", itemLabel: "Dia", columns: [{ key: "day", label: "Dia (ex.: 1º DIA)" }, { key: "title", label: "Título (ex.: City tour)" }, { key: "place", label: "Destino / local (ex.: hotel, parte sul)" }, { key: "description", label: "Descrição completa do dia", multiline: true }] },
      { key: "img", label: "Imagem de capa", type: "image", section: "4. Fotos da viagem" },
      { key: "gallery", label: "Galeria da viagem", type: "gallery", help: "Fotos dos pontos turísticos e da hospedagem." },
      { key: "total", label: "Valor à vista (R$)", type: "text", section: "5. Valores e pagamento" },
      { key: "entry", label: "Carnê: entrada (R$)", type: "text", help: "Deixe vazio se o carnê não tiver entrada." },
      { key: "installments", label: "Carnê: parcelas", type: "number" },
      { key: "monthly", label: "Carnê: valor da parcela (R$)", type: "text" },
      { key: "card_installments", label: "Cartão de crédito: parcelas", type: "number", help: "Deixe vazio se não aceitar cartão. O calendário mostra \"Sob consulta\"." },
      { key: "card_monthly", label: "Cartão de crédito: valor da parcela (R$)", type: "text" },
      { key: "seats", label: "Total de vagas", type: "number", required: true, section: "6. Vagas e embarque", help: "Máximo de 64 lugares. Com 10 vagas ou menos o site mostra \"Últimas vagas\"; com 0, \"Esgotado\"." },
      { key: "departure", label: "Data de saída", type: "date", help: "Com data, a viagem aparece no Calendário de viagens. Para outra data do mesmo destino, use \"Duplicar pacote\"." },
      { key: "return_date", label: "Data de retorno", type: "date" },
      { key: "boarding_points", label: "Locais de embarque", type: "structured", itemLabel: "Local", columns: [{ key: "place", label: "Local (ex.: Volta Redonda - Umuarama)" }, { key: "time", label: "Horário (ex.: 11:00)" }] },
      { key: "faq", label: "Dúvidas frequentes", type: "structured", section: "7. Informações adicionais e publicação", itemLabel: "Pergunta", columns: [{ key: "q", label: "Pergunta" }, { key: "a", label: "Resposta", multiline: true }] },
      activeField,
      sortField,
      { key: "is_offer", label: "Marcar como oferta", type: "boolean", section: "8. Vitrines do site", help: "Aparece em \"Ofertas de viagens\". Ao desmarcar, sai das ofertas e continua nas outras páginas." },
      { key: "offer_until", label: "Oferta válida até", type: "date", help: "Opcional. Depois desta data o pacote sai sozinho das ofertas." },
      { key: "featured", label: "Destacar na página inicial", type: "boolean", help: "Aparece em \"Escolha o seu destino\" na home (até 12 pacotes)." },
      { key: "in_calendar", label: "Incluir no calendário", type: "boolean", help: "Precisa ter data de saída." },
      { key: "last_seats", label: "Sinalizar últimas vagas", type: "boolean", help: "Mostra o selo \"Últimas vagas!\" mesmo com mais de 10 lugares livres." },
    ],
  },
  {
    key: "destinos",
    table: "destinations",
    label: "Destino",
    labelPlural: "Destinos",
    icon: "MapPin",
    listColumns: ["name", "region", "rating", "airport", "active"],
    defaultSort: "sort",
    fields: [
      { key: "slug", label: "Slug (URL)", type: "text", required: true, help: "Ex.: rio-de-janeiro" },
      { key: "name", label: "Nome", type: "text", required: true },
      { key: "tagline", label: "Tagline", type: "text" },
      { key: "description", label: "Descrição", type: "textarea" },
      { key: "hero", label: "Imagem principal (hero)", type: "image" },
      { key: "rating", label: "Avaliação (0-5)", type: "number" },
      { key: "highlights", label: "Destaques", type: "array", help: "Um por linha" },
      { key: "temp", label: "Clima", type: "text", help: "Ex.: 28°C" },
      { key: "people", label: "Visitantes", type: "text", help: "Ex.: 1M+" },
      { key: "airport", label: "Aeroporto", type: "text", help: "Ex.: GIG" },
      { key: "region", label: "Região (grid)", type: "text" },
      { key: "grid_img", label: "Imagem do grid", type: "image" },
      { key: "grid_size", label: "Tamanho no grid", type: "select", options: ["lg", "sm"] },
      activeField,
      sortField,
    ],
  },
  {
    key: "depoimentos",
    table: "testimonials",
    label: "Depoimento",
    labelPlural: "Depoimentos",
    icon: "MessageSquareQuote",
    listColumns: ["name", "city", "stars", "active"],
    defaultSort: "sort",
    fields: [
      { key: "name", label: "Nome", type: "text", required: true },
      { key: "city", label: "Cidade", type: "text" },
      { key: "stars", label: "Estrelas (1-5)", type: "number" },
      { key: "text", label: "Depoimento", type: "textarea" },
      { key: "photo", label: "Foto do avaliador", type: "image" },
      { key: "photos", label: "Fotos da viagem (avaliação)", type: "array", help: "Uma URL de imagem por linha — fotos anexadas na avaliação (opcional)" },
      activeField,
      sortField,
    ],
  },
  {
    key: "galeria",
    table: "gallery_photos",
    label: "Foto",
    labelPlural: "Galeria",
    icon: "Images",
    listColumns: ["url", "size", "active"],
    defaultSort: "sort",
    fields: [
      { key: "url", label: "Imagem", type: "image", required: true },
      { key: "size", label: "Tamanho", type: "select", options: ["large", "medium", "small"] },
      activeField,
      sortField,
    ],
  },
  {
    key: "categorias",
    table: "categories",
    label: "Categoria",
    labelPlural: "Categorias",
    icon: "LayoutGrid",
    listColumns: ["name", "label", "href", "active"],
    defaultSort: "sort",
    fields: [
      { key: "label", label: "Número/rótulo", type: "text", help: "Ex.: 01" },
      { key: "name", label: "Nome", type: "text", required: true },
      { key: "description", label: "Descrição", type: "textarea" },
      { key: "img", label: "Imagem", type: "image" },
      { key: "href", label: "Link", type: "text", help: "Ex.: /pacotes" },
      { key: "accent", label: "Cor de destaque", type: "text" },
      activeField,
      sortField,
    ],
  },
  {
    key: "transfer",
    table: "transfer_services",
    label: "Serviço de Transfer",
    labelPlural: "Transfer",
    icon: "Car",
    listColumns: ["title", "icon", "active"],
    defaultSort: "sort",
    fields: [
      { key: "title", label: "Título", type: "text", required: true },
      { key: "icon", label: "Ícone (lucide)", type: "text", help: "Ex.: Car, Shield, Users, Clock" },
      { key: "description", label: "Descrição", type: "textarea" },
      activeField,
      sortField,
    ],
  },
  {
    key: "transfer-galeria",
    table: "transfer_gallery",
    label: "Foto do Transfer",
    labelPlural: "Transfer — Galeria",
    icon: "Images",
    listColumns: ["url", "caption", "active"],
    defaultSort: "sort",
    fields: [
      { key: "url", label: "Imagem", type: "image", required: true },
      { key: "caption", label: "Legenda (opcional)", type: "text" },
      activeField,
      sortField,
    ],
  },
  {
    key: "onibus-galeria",
    table: "bus_gallery",
    label: "Foto de Ônibus / Van",
    labelPlural: "Ônibus & Van — Galeria",
    icon: "Images",
    listColumns: ["url", "caption", "active"],
    defaultSort: "sort",
    fields: [
      { key: "url", label: "Imagem", type: "image", required: true },
      { key: "caption", label: "Legenda (opcional)", type: "text" },
      activeField,
      sortField,
    ],
  },
  {
    key: "hero",
    table: "hero_slides",
    label: "Slide do Hero",
    labelPlural: "Hero (slides)",
    icon: "GalleryHorizontal",
    listColumns: ["headline", "place", "active"],
    defaultSort: "sort",
    fields: [
      { key: "img", label: "Imagem de fundo", type: "image", required: true },
      { key: "headline", label: "Título", type: "text" },
      { key: "sub", label: "Subtítulo", type: "text" },
      { key: "place", label: "Local", type: "text" },
      activeField,
      sortField,
    ],
  },
  {
    key: "cidades",
    table: "cities",
    label: "Cidade",
    labelPlural: "Cidades atendidas",
    icon: "Building2",
    listColumns: ["name"],
    defaultSort: "sort",
    fields: [
      { key: "name", label: "Nome", type: "text", required: true },
      sortField,
    ],
  },
  {
    key: "valores",
    table: "company_values",
    label: "Valor da empresa",
    labelPlural: "Valores",
    icon: "Sparkles",
    listColumns: ["title", "icon"],
    defaultSort: "sort",
    fields: [
      { key: "title", label: "Título", type: "text", required: true },
      { key: "icon", label: "Ícone (lucide)", type: "text", help: "Ex.: Heart, Award, Users, Target" },
      { key: "description", label: "Descrição", type: "textarea" },
      sortField,
    ],
  },
  {
    key: "clientes",
    table: "clients",
    label: "Cliente",
    labelPlural: "Clientes",
    icon: "Users",
    listColumns: ["name", "email", "phone", "doc"],
    defaultSort: "name",
    fields: [
      { key: "name", label: "Nome completo", type: "text", required: true, section: "Titular (responsável pela compra)" },
      { key: "email", label: "E-mail", type: "text" },
      { key: "phone", label: "Telefone / WhatsApp", type: "text" },
      { key: "doc", label: "CPF/CNPJ", type: "text" },
      { key: "rg", label: "RG", type: "text" },
      { key: "rg_issuer", label: "Órgão emissor / UF", type: "text" },
      { key: "birthdate", label: "Nascimento", type: "date" },
      { key: "cep", label: "CEP", type: "cep", section: "Endereço", help: "O endereço é preenchido automaticamente." },
      { key: "street", label: "Rua", type: "text" },
      { key: "number", label: "Número", type: "text" },
      { key: "complement", label: "Complemento", type: "text" },
      { key: "district", label: "Bairro", type: "text" },
      { key: "city", label: "Cidade", type: "text" },
      { key: "uf", label: "UF", type: "text" },
      { key: "dependents", label: "Dependentes", type: "dependents", section: "Dependentes" },
      { key: "notes", label: "Observações", type: "textarea", section: "Observações" },
    ],
  },
];

export function getEntity(key: string): EntityConfig | undefined {
  return ENTITIES.find((e) => e.key === key);
}

// Entidades de conteúdo exibidas na seção "Conteúdo do site" do menu.
export const CONTENT_ENTITY_KEYS = [
  "pacotes",
  "destinos",
  "depoimentos",
  "galeria",
  "categorias",
  "transfer",
  "transfer-galeria",
  "onibus-galeria",
  "hero",
  "cidades",
  "valores",
];

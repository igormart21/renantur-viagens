import { Document, Image, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { BRAND, clean } from "./brand";

const TEAL = "#00a88c";

const s = StyleSheet.create({
  page: { fontFamily: BRAND.font, fontSize: 9, color: BRAND.text, paddingTop: 30, paddingHorizontal: 34, paddingBottom: 54 },
  head: { flexDirection: "row", alignItems: "center", gap: 16, borderBottomWidth: 3, borderBottomColor: TEAL, paddingBottom: 12, marginBottom: 16 },
  logo: { width: 86 },
  brand: { fontSize: 8, fontWeight: 700, color: TEAL, letterSpacing: 1 },
  title: { fontSize: 17, fontWeight: 700, color: BRAND.navy, marginTop: 2 },
  sub: { fontSize: 8, color: BRAND.muted, marginTop: 3 },
  card: { backgroundColor: "#f4f6f9", borderRadius: 6, padding: 12, marginBottom: 8 },
  date: { fontSize: 9, fontWeight: 600, color: TEAL },
  rowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", borderBottomWidth: 1, borderBottomColor: BRAND.line, paddingBottom: 6, marginBottom: 6 },
  name: { fontSize: 12, fontWeight: 700, color: BRAND.navy, maxWidth: 330 },
  modality: { fontSize: 8, color: BRAND.muted, textAlign: "right", maxWidth: 160 },
  prices: { flexDirection: "row", gap: 10 },
  label: { fontSize: 7.5, color: BRAND.muted },
  value: { fontSize: 9, fontWeight: 600, color: BRAND.navy, marginTop: 1 },
  link: { fontSize: 7.5, color: BRAND.orange, marginTop: 6, textDecoration: "none" },
  empty: { marginTop: 10, color: BRAND.muted },
  foot: { position: "absolute", bottom: 22, left: 34, right: 34, borderTopWidth: 1, borderTopColor: BRAND.line, paddingTop: 6, flexDirection: "row", justifyContent: "space-between", fontSize: 7.5, color: BRAND.muted },
});

export type CalendarPdfItem = {
  period: string;
  name: string;
  destination: string;
  modality: string;
  avista: string;
  cartao: string;
  carne: string;
  url: string;
};

export type CalendarPdfData = {
  logoUrl: string;
  title: string; // "Calendário de viagens | Janeiro 2027"
  period: string; // "01/01 a 31/01/2027"
  items: CalendarPdfItem[];
  contact: string; // telefone · e-mail · site
};

export function CalendarPdf({ logoUrl, title, period, items, contact }: CalendarPdfData) {
  const at = new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
  return (
    <Document title={clean(title)} author="Renantur Viagens">
      <Page size="A4" style={s.page}>
        <View style={s.head}>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          <Image src={logoUrl} style={s.logo} />
          <View style={{ flex: 1 }}>
            <Text style={s.brand}>RENANTUR VIAGENS</Text>
            <Text style={s.title}>{clean(title)}</Text>
            <Text style={s.sub}>Período: {period} · Ordenação: data de saída · Gerado em {at}</Text>
          </View>
        </View>

        {items.length === 0 && <Text style={s.empty}>Nenhuma viagem publicada neste período.</Text>}

        {items.map((it, i) => (
          <View key={i} style={s.card} wrap={false}>
            <Text style={s.date}>{it.period}</Text>
            <View style={s.rowTop}>
              <View>
                <Text style={s.name}>{clean(it.name)}</Text>
                {it.destination && it.destination.trim().toLowerCase() !== it.name.trim().toLowerCase() ? <Text style={s.label}>{clean(it.destination)}</Text> : null}
              </View>
              <Text style={s.modality}>{it.modality}</Text>
            </View>
            <View style={s.prices}>
              <View style={{ flex: 1 }}><Text style={s.label}>À vista</Text><Text style={s.value}>{it.avista}</Text></View>
              <View style={{ flex: 1.1 }}><Text style={s.label}>Cartão de crédito</Text><Text style={s.value}>{it.cartao}</Text></View>
              <View style={{ flex: 1.8 }}><Text style={s.label}>Carnê</Text><Text style={s.value}>{it.carne}</Text></View>
            </View>
            <Link src={it.url} style={s.link}>{it.url.replace(/^https?:\/\//, "")}</Link>
          </View>
        ))}

        <View style={s.foot} fixed>
          <Text>{clean(contact)} · Valores por pessoa, sujeitos a disponibilidade e alteração.</Text>
          <Text render={({ pageNumber, totalPages }) => `${pageNumber}/${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

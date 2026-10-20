import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { BRAND, clean } from "./brand";

const s = StyleSheet.create({
  page: { fontFamily: BRAND.font, fontSize: 8.5, color: BRAND.text, paddingTop: 28, paddingHorizontal: 30, paddingBottom: 36 },
  head: { flexDirection: "row", alignItems: "center", gap: 14, borderBottomWidth: 3, borderBottomColor: BRAND.orange, paddingBottom: 10, marginBottom: 12 },
  logo: { width: 80 },
  title: { fontSize: 15, fontWeight: 700, color: BRAND.navy },
  sub: { fontSize: 8.5, color: BRAND.muted, marginTop: 2 },
  th: { flexDirection: "row", backgroundColor: BRAND.navy, color: "#fff", fontWeight: 600, fontSize: 7.5, paddingVertical: 5 },
  tr: { flexDirection: "row", paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: BRAND.line },
  total: { flexDirection: "row", paddingVertical: 5, backgroundColor: BRAND.navySoft, fontWeight: 700, color: BRAND.navy },
  cell: { flex: 1, paddingHorizontal: 4 },
});

export type TableData = {
  title: string;
  subtitle: string;
  columns: string[];
  rows: (string | number)[][];
  total?: (string | number)[];
  /** Larguras relativas das colunas (flex). */
  widths?: number[];
  landscape?: boolean;
};

/** Relatório tabular no visual da marca (cabeçalho com logo, filtros e momento da geração). */
export function TablePdf({ logoUrl, title, subtitle, columns, rows, total, widths, landscape }: TableData & { logoUrl: string }) {
  const at = new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
  const cell = (i: number) => [s.cell, { flex: widths?.[i] ?? 1 }];
  return (
    <Document title={clean(title)}>
      <Page size="A4" orientation={landscape ? "landscape" : "portrait"} style={s.page}>
        <View style={s.head}>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          <Image src={logoUrl} style={s.logo} />
          <View style={{ flex: 1 }}>
            <Text style={s.title}>{clean(title)}</Text>
            <Text style={s.sub}>{clean(subtitle)} · Gerado em {at}</Text>
          </View>
        </View>
        <View style={s.th} fixed>
          {columns.map((c, i) => <Text key={i} style={cell(i)}>{c.toUpperCase()}</Text>)}
        </View>
        {rows.length === 0 && <Text style={{ marginTop: 10, color: BRAND.muted }}>Nenhum registro encontrado.</Text>}
        {rows.map((r, i) => (
          <View key={i} style={s.tr} wrap={false}>
            {r.map((c, j) => <Text key={j} style={cell(j)}>{clean(c)}</Text>)}
          </View>
        ))}
        {total && (
          <View style={s.total}>
            {total.map((c, j) => <Text key={j} style={cell(j)}>{clean(c)}</Text>)}
          </View>
        )}
      </Page>
    </Document>
  );
}

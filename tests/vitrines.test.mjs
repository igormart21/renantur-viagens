import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const source = readFileSync(new URL("../lib/vitrines.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } });
const exports = {};
runInNewContext(outputText, { exports });
const { calendarEntries, calendarYears, entriesInPeriod, periodLabel, isActiveOffer, filterPackages, destinationsFor, paymentLines } = exports;
const same = (a, b) => assert.equal(JSON.stringify(a), JSON.stringify(b));
const names = (list) => list.map((e) => e.pkg.name).join(",");

const pkgs = [
  { name: "Maceió", departure: "2027-01-15", return_date: "2027-01-22", in_calendar: true },
  { name: "Foz", departure: "2027-01-30", return_date: "2027-02-05" }, // atravessa o mês
  { name: "Chile 2028", departure: "2028-01-10" },
  { name: "Gramado 2028", departure: "2028-07-20" },
  { name: "Fora do calendário", departure: "2027-01-15", in_calendar: false },
  { name: "Sem data", departure: null },
  { name: "Inativo", departure: "2027-03-01", active: false },
];

test("calendário: validação da especificação (ano 2028 completo x janeiro de 2028)", () => {
  const all = calendarEntries(pkgs);
  same(calendarYears(all), [2027, 2028]);
  const ano = entriesInPeriod(all, { year: 2028 });
  const jan = entriesInPeriod(all, { year: 2028, month: 1 });
  assert.equal(names(ano), "Chile 2028,Gramado 2028");
  assert.equal(names(jan), "Chile 2028");
  assert.notEqual(names(ano), names(jan));
  assert.ok(!ano.some((e) => e.y !== 2028), "não mistura anos");
});

test("calendário: viagem 30/01–05/02 fica em janeiro (data de saída) e dia filtra exato", () => {
  const all = calendarEntries(pkgs);
  assert.equal(names(entriesInPeriod(all, { year: 2027, month: 1 })), "Maceió,Foz");
  assert.equal(names(entriesInPeriod(all, { year: 2027, month: 2 })), "");
  assert.equal(names(entriesInPeriod(all, { year: 2027, month: 1, day: 15 })), "Maceió");
  assert.equal(all[0].d, 15, "data sem deslocamento de fuso");
});

test("rótulo do período", () => {
  assert.equal(periodLabel("2027-01-15", "2027-01-22"), "15 a 22/01/2027");
  assert.equal(periodLabel("2027-01-30", "2027-02-05"), "30/01 a 05/02/2027");
  assert.equal(periodLabel("2027-12-28", "2028-01-03"), "28/12/2027 a 03/01/2028");
  assert.equal(periodLabel("2027-01-15", ""), "15/01/2027");
});

test("oferta vigente respeita a data de término", () => {
  assert.equal(isActiveOffer({ is_offer: true }, "2027-01-10"), true);
  assert.equal(isActiveOffer({ is_offer: true, offer_until: "2027-01-10" }, "2027-01-10"), true);
  assert.equal(isActiveOffer({ is_offer: true, offer_until: "2027-01-09" }, "2027-01-10"), false);
  assert.equal(isActiveOffer({ is_offer: false }, "2027-01-10"), false);
});

test("filtros do menu: um cadastro em várias vitrines", () => {
  const list = [
    { name: "Maceió Renantur", kind: "renantur", modality: "aerea", scope: "nacional", destination: "Maceió" },
    { name: "Maceió Operadora", kind: "operadora", modality: "pacote", scope: "nacional", destination: "maceió" },
    { name: "Cruzeiro", kind: "renantur", modality: "cruzeiro", scope: "nacional", destination: "Búzios" },
    { name: "Chile", kind: "renantur", modality: "internacional", scope: "internacional", destination: "Chile" },
    { name: "Antigo", category: "Rodoviários", location: "Foz" }, // sem migração: deduz pela categoria
  ];
  const n = (l) => l.map((p) => p.name).join(",");
  assert.equal(n(filterPackages(list, { origem: "renantur" })), "Maceió Renantur,Chile,Antigo");
  assert.equal(n(filterPackages(list, { origem: "renantur", modalidade: "aerea" })), "Maceió Renantur");
  assert.equal(n(filterPackages(list, { escopo: "nacional" })), "Maceió Renantur,Maceió Operadora,Antigo");
  assert.equal(n(filterPackages(list, { escopo: "nacional", destino: "MACEIÓ" })), "Maceió Renantur,Maceió Operadora");
  assert.equal(n(filterPackages(list, { modalidade: "cruzeiro" })), "Cruzeiro");
  same(destinationsFor(list, "nacional"), ["Foz", "Maceió"]);
});

test("condições de pagamento com 'Sob consulta'", () => {
  const p = paymentLines({ total: "2.990,00", card_installments: 10, card_monthly: "319,00", entry: "300,00", installments: 9, monthly: "320,00" });
  same(p, { avista: "R$ 2.990,00", cartao: "10x de R$ 319,00", carne: "Entrada R$ 300,00 + 9x de R$ 320,00" });
  same(paymentLines({}), { avista: "Sob consulta", cartao: "Sob consulta", carne: "Sob consulta" });
});

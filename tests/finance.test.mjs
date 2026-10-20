import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const source = readFileSync(new URL("../lib/finance.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } });
const exports = {};
runInNewContext(outputText, { exports });
const { roomCost, suggestedPrice, priceSheet, tripResult, operatorResult } = exports;
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} ≠ ${b}`);

test("hospedagem do PDF: duplo R$400/diária e single R$300/diária, 5 noites", () => {
  const duplo = roomCost({ rate: 400, basis: "apto_diaria" }, 5, 2);
  assert.equal(duplo.apartment, 2000); assert.equal(duplo.perPerson, 1000);
  const single = roomCost({ rate: 300, basis: "apto_diaria" }, 5, 1);
  assert.equal(single.apartment, 1500); assert.equal(single.perPerson, 1500);
  // já por pessoa no período: não divide nem multiplica de novo
  assert.equal(roomCost({ rate: 900, basis: "pessoa_periodo" }, 5, 2).perPerson, 900);
});

test("preço do PDF: custo R$2.500 com margem 28,57% → R$3.500; margem ≥ 100% bloqueia", () => {
  close(suggestedPrice(2500, (1000 / 3500) * 100), 3500);
  close(suggestedPrice(1000, 40), 1666.67);
  assert.throws(() => suggestedPrice(1000, 100));
});

test("custo por pagante = compartilhados ÷ pagantes + individuais + hotel; equipe rateada", () => {
  const expenses = [
    { id: "1", category: "Ônibus", description: "", charge: "veiculo", qty: 1, unit: 30000, actual: null },
    { id: "2", category: "Ingressos", description: "", charge: "pessoa", qty: 0, unit: 100, actual: null },
  ];
  const sheet = priceSheet(expenses, { nights: 5, duplo: { rate: 400, basis: "apto_diaria" } }, { payers: 30, staff: 1, margin: 40 });
  // 30000/30 + 100 + 100*1/30 (ingresso do guia) = 1103,33; + hotel 1000
  close(sheet.basePerPayer, 1103.33);
  close(sheet.options[0].cost, 2103.33);
});

test("resultado: lucro estimado x final, colo não conta, twin com 1 pessoa sinalizado", () => {
  const r = tripResult({
    sales: [{ total_value: 7000, passengers: [{}, {}] }, { total_value: 3500, passengers: [{}, { lap: true }] }],
    expenses: [{ id: "1", category: "Guia", description: "", charge: "grupo", qty: 1, unit: 2000, actual: 2500 }],
    lodging: { nights: 5, duplo: { rate: 400, basis: "apto_diaria" } },
    pricing: {},
    rooms: [{ capacity: 2, guests: [{}, {}] }, { capacity: 2, guests: [{}, { lap: true }] }],
  });
  assert.equal(r.pax, 3);
  assert.equal(r.revenue, 10500);
  assert.equal(r.planned, 2000 + 4000);
  assert.equal(r.realized, 2500 + 4000);
  assert.equal(r.final, 4000);
  assert.equal(r.halfEmpty, 1);
});

test("comissão do PDF: Cativa 30 vagas x R$3.500 x 10% = R$10.500 de potencial", () => {
  const r = operatorResult({ block: 30, pct: 10, base_per_person: 3500 }, [{ amount: 3500, base: 35000 }], [{ date: "2027-02-01", amount: 1000 }], 3500);
  assert.equal(r.potential, 10500);
  assert.equal(r.generated, 3500);
  assert.equal(r.toReceive, 2500);
});

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const source = readFileSync(new URL("../lib/birthdays.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } });
const exports = {};
runInNewContext(outputText, { exports });
const { birthdaysBetween, tripEnd } = exports;
const names = (list) => list.map((b) => `${b.name} ${b.date} ${b.age}`).join(" | ");

test("viagem atravessando o ano, idade da ocorrência e sem duplicar a mesma pessoa", () => {
  const people = [
    { name: "Ana", birthdate: "1990-12-30" },
    { name: "Ana", birthdate: "1990-12-30" }, // comprou duas vezes
    { name: "Bia", birthdate: "1985-01-02" },
    { name: "Caio", birthdate: "2000-06-10" },
    { name: "Sem data", birthdate: "" },
  ];
  assert.equal(names(birthdaysBetween(people, "2026-12-28", "2027-01-03")), "Ana 2026-12-30 36 | Bia 2027-01-02 42");
});

test("29/02 vira 28/02 em ano não bissexto; limites incluídos", () => {
  const [b] = birthdaysBetween([{ name: "Leo", birthdate: "2000-02-29" }], "2027-02-28", "2027-02-28");
  assert.equal(b.date, "2027-02-28"); assert.equal(b.feb29, true); assert.equal(b.age, 27);
  assert.equal(birthdaysBetween([{ name: "Leo", birthdate: "2000-02-29" }], "2028-02-29", "2028-02-29")[0].feb29, true);
});

test("fim da viagem pela duração", () => {
  assert.equal(tripEnd("2027-01-21", "7 dias / 4 noites"), "2027-01-27");
  assert.equal(tripEnd("2027-12-30", "5 dias"), "2028-01-03");
});

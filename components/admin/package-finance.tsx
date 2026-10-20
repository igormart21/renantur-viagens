"use client";

import { useState, useTransition } from "react";
import { Plus, Save, Trash2, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { applyPackagePrice, savePackageFinance } from "@/lib/admin/actions";
import {
  BASES,
  CHARGES,
  EXPENSE_CATEGORIES,
  brl,
  pct,
  plannedExpense,
  priceSheet,
  suggestedPrice,
  type Adjustment,
  type Expense,
  type Lodging,
  type Operator,
  type Pricing,
  type Quote,
  type Receipt,
} from "@/lib/finance";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Provider = { id: number; name: string; category: string; city: string };
const selectCls = "h-9 w-full rounded-md border bg-background px-2 text-sm";
const num = (v: string) => (v === "" ? 0 : Number(v));
const uid = () => crypto.randomUUID();

function useSave(packageId: number) {
  const [pending, startTransition] = useTransition();
  const save = (patch: Parameters<typeof savePackageFinance>[1], ok = "Salvo") =>
    startTransition(async () => {
      const result = await savePackageFinance(packageId, patch);
      if (result && "error" in result && result.error) toast.error(result.error);
      else toast.success(ok);
    });
  return { pending, save };
}

function NumberInput({ value, onChange, ...rest }: { value: number | null | undefined; onChange: (v: number) => void } & Omit<React.ComponentProps<typeof Input>, "value" | "onChange">) {
  return <Input type="number" step="0.01" min="0" value={value ?? ""} onChange={(e) => onChange(num(e.target.value))} {...rest} />;
}

/* ───────────── Custos da viagem ───────────── */
export function CostsEditor({ packageId, expenses: initial, lodging: initialLodging, pricing, providers }: { packageId: number; expenses: Expense[]; lodging: Lodging; pricing: Pricing; providers: Provider[] }) {
  const [expenses, setExpenses] = useState<Expense[]>(initial);
  const [lodging, setLodging] = useState<Lodging>(initialLodging);
  const { pending, save } = useSave(packageId);
  const travelers = Number(pricing.payers ?? 0) + Number(pricing.staff ?? 0) + Number(pricing.courtesies ?? 0);
  const set = (i: number, patch: Partial<Expense>) => setExpenses(expenses.map((e, j) => (j === i ? { ...e, ...patch } : e)));
  const quote = (key: "single" | "duplo", patch: Partial<Quote>) =>
    setLodging({ ...lodging, [key]: { rate: 0, basis: "apto_diaria", ...lodging[key], ...patch } });
  const totalPlanned = expenses.reduce((s, e) => s + plannedExpense(e, travelers), 0);
  const totalActual = expenses.reduce((s, e) => s + (e.actual != null ? Number(e.actual) : 0), 0);

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold">Despesas</h2>
            <p className="text-xs text-muted-foreground">
              Cada despesa entra uma única vez. &quot;Por pessoa&quot; multiplica pelos viajantes da simulação ({travelers || "defina na aba Preço"}), incluindo equipe e cortesias.
            </p>
          </div>
          <Button type="button" variant="outline" onClick={() => setExpenses([...expenses, { id: uid(), category: "", description: "", charge: "grupo", qty: 1, unit: 0, actual: null }])}>
            <Plus className="size-4" /> Adicionar despesa
          </Button>
        </div>
        <datalist id="expense-categories">{EXPENSE_CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist>
        {expenses.length === 0 && <p className="rounded-xl bg-muted/40 p-4 text-sm text-muted-foreground">Nenhuma despesa cadastrada. O custo operacional é opcional.</p>}
        {expenses.map((e, i) => (
          <div key={e.id} className="grid gap-2 rounded-xl border bg-muted/20 p-3 md:grid-cols-6">
            <div className="md:col-span-2">
              <Label className="text-xs">Categoria</Label>
              <Input list="expense-categories" value={e.category} onChange={(ev) => set(i, { category: ev.target.value })} placeholder="Ex.: Transfer" />
            </div>
            <div className="md:col-span-2">
              <Label className="text-xs">Descrição</Label>
              <Input value={e.description} onChange={(ev) => set(i, { description: ev.target.value })} placeholder="Ex.: Volta Redonda – Galeão" />
            </div>
            <div className="md:col-span-2">
              <Label className="text-xs">Prestador / fornecedor</Label>
              <select className={selectCls} value={e.provider_id ?? ""} onChange={(ev) => set(i, { provider_id: ev.target.value ? Number(ev.target.value) : null })}>
                <option value="">—</option>
                {providers.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.category})</option>)}
              </select>
            </div>
            <div>
              <Label className="text-xs">Cobrança</Label>
              <select className={selectCls} value={e.charge} onChange={(ev) => set(i, { charge: ev.target.value as Expense["charge"] })}>
                {CHARGES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <Label className="text-xs">Quantidade</Label>
              <NumberInput value={e.charge === "pessoa" ? travelers : e.qty} disabled={e.charge === "pessoa"} onChange={(v) => set(i, { qty: v })} />
            </div>
            <div>
              <Label className="text-xs">Valor unitário (R$)</Label>
              <NumberInput value={e.unit} onChange={(v) => set(i, { unit: v })} />
            </div>
            <div>
              <Label className="text-xs">Total previsto</Label>
              <Input value={brl(plannedExpense(e, travelers))} disabled />
            </div>
            <div>
              <Label className="text-xs">Total realizado (R$)</Label>
              <Input type="number" step="0.01" min="0" value={e.actual ?? ""} placeholder="a confirmar" onChange={(ev) => set(i, { actual: ev.target.value === "" ? null : Number(ev.target.value) })} />
            </div>
            <div className="flex items-end gap-2">
              <Input value={e.notes ?? ""} onChange={(ev) => set(i, { notes: ev.target.value })} placeholder="Observações" />
              <Button type="button" variant="ghost" size="icon" title="Remover despesa" onClick={() => setExpenses(expenses.filter((_, j) => j !== i))}>
                <Trash2 className="size-4 text-destructive" />
              </Button>
            </div>
          </div>
        ))}
        {expenses.length > 0 && (
          <p className="text-sm">
            Total previsto: <strong>{brl(totalPlanned)}</strong> · realizado até agora: <strong>{brl(totalActual)}</strong>
          </p>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Hospedagem (single e duplo)</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <Label className="text-xs">Hotel</Label>
            <Input list="hotel-providers" value={lodging.hotel ?? ""} onChange={(e) => setLodging({ ...lodging, hotel: e.target.value })} placeholder="Nome do hotel" />
            <datalist id="hotel-providers">{providers.map((p) => <option key={p.id} value={p.name} />)}</datalist>
          </div>
          <div>
            <Label className="text-xs">Noites</Label>
            <NumberInput value={lodging.nights} onChange={(v) => setLodging({ ...lodging, nights: v })} />
          </div>
        </div>
        {(["duplo", "single"] as const).map((key) => {
          const q = lodging[key];
          return (
            <div key={key} className="grid gap-3 rounded-xl border p-3 sm:grid-cols-[120px_1fr_1fr]">
              <p className="self-center font-medium">{key === "duplo" ? "Duplo / twin" : "Single"}</p>
              <div>
                <Label className="text-xs">Cotação (R$)</Label>
                <NumberInput value={q?.rate} onChange={(v) => quote(key, { rate: v })} />
              </div>
              <div>
                <Label className="text-xs">A cotação é</Label>
                <select className={selectCls} value={q?.basis ?? "apto_diaria"} onChange={(e) => quote(key, { basis: e.target.value as Quote["basis"] })}>
                  {BASES.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
                </select>
              </div>
            </div>
          );
        })}
        <HotelPreview lodging={lodging} />
        <div className="max-w-xs">
          <Label className="text-xs">Custo total realizado da hospedagem (R$)</Label>
          <Input type="number" step="0.01" min="0" value={lodging.actual ?? ""} placeholder="preencher após o fechamento" onChange={(e) => setLodging({ ...lodging, actual: e.target.value === "" ? null : Number(e.target.value) })} />
        </div>
      </section>

      <Button type="button" disabled={pending} onClick={() => save({ expenses, lodging }, "Custos salvos")}>
        <Save className="size-4" /> {pending ? "Salvando..." : "Salvar custos"}
      </Button>
    </div>
  );
}

function HotelPreview({ lodging }: { lodging: Lodging }) {
  const sheet = priceSheet([], lodging, { payers: 1 });
  if (!sheet.options.some((o) => o.apartment)) return null;
  return (
    <div className="overflow-x-auto rounded-xl border">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 text-left text-xs">
          <tr><th className="p-2">Acomodação</th><th className="p-2">Total por apartamento</th><th className="p-2">Custo por pessoa</th></tr>
        </thead>
        <tbody>
          {sheet.options.map((o) => (
            <tr key={o.key} className="border-t">
              <td className="p-2">{o.key === "duplo" ? "Duplo (2 hóspedes)" : "Single (1 hóspede)"}</td>
              <td className="p-2">{brl(o.apartment)}</td>
              <td className="p-2">{brl(o.hotelPerPerson)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ───────────── Preço e pagamento ───────────── */
export function PricingEditor({ packageId, expenses, lodging, pricing: initial, currentPrice }: { packageId: number; expenses: Expense[]; lodging: Lodging; pricing: Pricing; currentPrice: number }) {
  const [pricing, setPricing] = useState<Pricing>(initial);
  const [chosen, setChosen] = useState<Record<string, number>>({});
  const { pending, save } = useSave(packageId);
  const [applying, startApply] = useTransition();
  const margin = Number(pricing.margin ?? 0);
  const validMargin = margin >= 0 && margin < 100;
  const sheet = priceSheet(expenses, lodging, pricing);

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-4">
        {(
          [
            ["payers", "Pagantes da simulação"],
            ["staff", "Equipe (guias, motoristas…)"],
            ["courtesies", "Cortesias"],
          ] as const
        ).map(([key, label]) => (
          <div key={key}>
            <Label className="text-xs">{label}</Label>
            <Input type="number" min="0" step="1" value={pricing[key] ?? ""} onChange={(e) => setPricing({ ...pricing, [key]: num(e.target.value) })} />
          </div>
        ))}
        <div>
          <Label className="text-xs">Margem sobre a venda (%)</Label>
          <Input type="number" min="0" max="99" step="0.5" value={pricing.margin ?? ""} onChange={(e) => setPricing({ ...pricing, margin: num(e.target.value) })} />
          <div className="mt-1 flex gap-1">
            {[30, 40, 50].map((m) => (
              <button key={m} type="button" className={`rounded-full px-2 py-0.5 text-xs ${margin === m ? "bg-primary text-primary-foreground" : "bg-muted"}`} onClick={() => setPricing({ ...pricing, margin: m })}>
                {m}%
              </button>
            ))}
          </div>
        </div>
      </div>
      {!validMargin && <p className="text-sm text-destructive">A margem deve ser menor que 100%.</p>}
      {!sheet.payers && <p className="text-sm text-amber-700">Informe a quantidade de pagantes para calcular o custo por pessoa.</p>}

      {sheet.payers > 0 && validMargin && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Custos compartilhados {brl(sheet.shared)} ÷ {sheet.payers} pagantes + individuais {brl(sheet.individual)} = <strong>{brl(sheet.basePerPayer)}</strong> por pagante, antes da hospedagem.
          </p>
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-xs">
                <tr>
                  <th className="p-2">Acomodação</th>
                  <th className="p-2">Custo por pessoa</th>
                  <th className="p-2">Preço sugerido</th>
                  <th className="p-2">Preço escolhido</th>
                  <th className="p-2">Lucro / pessoa</th>
                  <th className="p-2">Margem</th>
                  <th className="p-2">Acréscimo s/ custo</th>
                  <th className="p-2">Potencial ({sheet.payers} vendidos)</th>
                  <th className="p-2" />
                </tr>
              </thead>
              <tbody>
                {sheet.options.map((o) => {
                  const suggested = suggestedPrice(o.cost, margin);
                  const price = chosen[o.key] ?? Math.ceil(suggested / 10) * 10;
                  const profit = price - o.cost;
                  return (
                    <tr key={o.key} className="border-t">
                      <td className="p-2 font-medium">{o.label}</td>
                      <td className="p-2">{brl(o.cost)}</td>
                      <td className="p-2">{brl(suggested)}</td>
                      <td className="p-2"><NumberInput className="w-28" value={price} onChange={(v) => setChosen({ ...chosen, [o.key]: v })} /></td>
                      <td className={`p-2 ${profit < 0 ? "text-destructive" : ""}`}>{brl(profit)}</td>
                      <td className="p-2">{price ? pct(profit / price) : "—"}</td>
                      <td className="p-2">{o.cost ? pct(profit / o.cost) : "—"}</td>
                      <td className="p-2">{brl(profit * sheet.payers)}</td>
                      <td className="p-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={applying}
                          onClick={() => {
                            if (!confirm(`Aplicar ${brl(price)} como preço do pacote no site? Vendas já feitas não mudam.`)) return;
                            startApply(async () => {
                              const r = await applyPackagePrice(packageId, price);
                              if (r && "error" in r && r.error) toast.error(r.error);
                              else toast.success("Preço aplicado ao pacote. Confira entrada e parcelas na aba Informações.");
                            });
                          }}
                        >
                          <Wand2 className="size-4" /> Aplicar preço ao pacote
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted-foreground">
            Preço atual no site: <strong>{brl(currentPrice)}</strong>. O potencial pressupõe vender todos os pagantes da simulação; menor ocupação aumenta o custo
            compartilhado por pessoa. Alterar custos não muda o anúncio nem vendas anteriores até você aplicar um novo preço.
          </p>
        </div>
      )}
      <Button type="button" disabled={pending || !validMargin} onClick={() => save({ pricing }, "Simulação salva")}>
        <Save className="size-4" /> {pending ? "Salvando..." : "Salvar simulação"}
      </Button>
    </div>
  );
}

/* ───────────── Resultado da saída: situação e ajustes ───────────── */
export function ClosingEditor({ packageId, status: s0, closedAt, adjustments: a0 }: { packageId: number; status: string; closedAt: string | null; adjustments: Adjustment[] }) {
  const [status, setStatus] = useState(s0);
  const [closed, setClosed] = useState(closedAt ?? "");
  const [adjustments, setAdjustments] = useState<Adjustment[]>(a0);
  const { pending, save } = useSave(packageId);
  return (
    <div className="space-y-3 rounded-xl border p-4">
      <h3 className="font-semibold">Situação e fechamento</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label className="text-xs">Situação da saída</Label>
          <select className={selectCls} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="aberta">Aberta / em andamento</option>
            <option value="realizada">Realizada (encerrada)</option>
            <option value="cancelada">Cancelada / não realizada</option>
          </select>
        </div>
        <div>
          <Label className="text-xs">{status === "cancelada" ? "Data do fechamento financeiro do cancelamento" : "Data de encerramento da saída"}</Label>
          <Input type="date" value={closed} onChange={(e) => setClosed(e.target.value)} />
        </div>
      </div>
      <div className="space-y-2">
        <Label className="text-xs">Ajustes (devoluções, custos não recuperados, descontos) — reduzem o resultado</Label>
        {adjustments.map((a, i) => (
          <div key={i} className="flex gap-2">
            <Input value={a.description} placeholder="Descrição" onChange={(e) => setAdjustments(adjustments.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))} />
            <NumberInput className="w-36" value={a.amount} onChange={(v) => setAdjustments(adjustments.map((x, j) => (j === i ? { ...x, amount: v } : x)))} />
            <Button type="button" variant="ghost" size="icon" title="Remover ajuste" onClick={() => setAdjustments(adjustments.filter((_, j) => j !== i))}>
              <Trash2 className="size-4 text-destructive" />
            </Button>
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" onClick={() => setAdjustments([...adjustments, { description: "", amount: 0 }])}>
          <Plus className="size-4" /> Adicionar ajuste
        </Button>
      </div>
      <Button type="button" disabled={pending} onClick={() => save({ status, closed_at: closed || null, adjustments }, "Fechamento salvo")}>
        <Save className="size-4" /> Salvar fechamento
      </Button>
    </div>
  );
}

/* ───────────── Operadora e comissão ───────────── */
export function OperatorEditor({ packageId, operator: o0, price, providers }: { packageId: number; operator: Operator; price: number; providers: Provider[] }) {
  const [op, setOp] = useState<Operator>(o0);
  const [perPerson, setPerPerson] = useState(op.base_per_person != null);
  const { pending, save } = useSave(packageId);
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label className="text-xs">Operadora</Label>
          <Input list="operators" value={op.name ?? ""} onChange={(e) => setOp({ ...op, name: e.target.value })} placeholder="Ex.: Cativa" />
          <datalist id="operators">{providers.map((p) => <option key={p.id} value={p.name} />)}</datalist>
        </div>
        <div>
          <Label className="text-xs">Referência do pacote / bloqueio</Label>
          <Input value={op.reference ?? ""} onChange={(e) => setOp({ ...op, reference: e.target.value })} />
        </div>
        <div>
          <Label className="text-xs">Vagas do bloqueio</Label>
          <Input type="number" min="0" value={op.block ?? ""} onChange={(e) => setOp({ ...op, block: num(e.target.value) })} />
        </div>
        <div>
          <Label className="text-xs">Percentual de comissão (%)</Label>
          <Input type="number" min="0" max="100" step="0.1" value={op.pct ?? ""} onChange={(e) => setOp({ ...op, pct: num(e.target.value) })} />
        </div>
      </div>
      <div className="space-y-2">
        <Label className="text-xs">Base comissionável</Label>
        <div className="flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-2"><input type="radio" checked={!perPerson} onChange={() => { setPerPerson(false); setOp({ ...op, base_per_person: null }); }} /> Total da venda</label>
          <label className="flex items-center gap-2"><input type="radio" checked={perPerson} onChange={() => { setPerPerson(true); setOp({ ...op, base_per_person: op.base_per_person ?? price }); }} /> Valor por passageiro (só parte do preço)</label>
        </div>
        {perPerson && <NumberInput className="max-w-xs" value={op.base_per_person} onChange={(v) => setOp({ ...op, base_per_person: v })} />}
      </div>
      <p className="text-xs text-muted-foreground">
        A comissão não altera o preço ao cliente. Cada venda guarda o % e a base vigentes quando foi registrada — mudar aqui só vale para as próximas vendas.
      </p>
      <Button type="button" disabled={pending} onClick={() => save({ operator: op }, "Operadora salva")}>
        <Save className="size-4" /> {pending ? "Salvando..." : "Salvar operadora e comissão"}
      </Button>
    </div>
  );
}

export function ReceiptsEditor({ packageId, receipts: r0 }: { packageId: number; receipts: Receipt[] }) {
  const [receipts, setReceipts] = useState<Receipt[]>(r0);
  const { pending, save } = useSave(packageId);
  return (
    <div className="space-y-2 rounded-xl border p-4">
      <h3 className="font-semibold">Comissões recebidas</h3>
      <p className="text-xs text-muted-foreground">Registre cada pagamento da operadora ou retenção no repasse (uma vez só).</p>
      {receipts.map((r, i) => (
        <div key={i} className="grid gap-2 sm:grid-cols-[160px_160px_1fr_auto]">
          <Input type="date" value={r.date} onChange={(e) => setReceipts(receipts.map((x, j) => (j === i ? { ...x, date: e.target.value } : x)))} />
          <NumberInput value={r.amount} onChange={(v) => setReceipts(receipts.map((x, j) => (j === i ? { ...x, amount: v } : x)))} />
          <Input value={r.note ?? ""} placeholder="Observação (ex.: retido no repasse)" onChange={(e) => setReceipts(receipts.map((x, j) => (j === i ? { ...x, note: e.target.value } : x)))} />
          <Button type="button" variant="ghost" size="icon" title="Remover recebimento" onClick={() => setReceipts(receipts.filter((_, j) => j !== i))}>
            <Trash2 className="size-4 text-destructive" />
          </Button>
        </div>
      ))}
      <div className="flex gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => setReceipts([...receipts, { date: new Date().toLocaleDateString("en-CA"), amount: 0 }])}>
          <Plus className="size-4" /> Adicionar recebimento
        </Button>
        <Button type="button" size="sm" disabled={pending || receipts.some((r) => !r.date)} onClick={() => save({ receipts }, "Recebimentos salvos")}>
          <Save className="size-4" /> Salvar recebimentos
        </Button>
      </div>
    </div>
  );
}

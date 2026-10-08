import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { formatKz } from "@/lib/vendazap";
import { PageTitle, StatusBadge, Table, fmtDate } from "@/components/admin/ui";

export const Route = createFileRoute("/admin/pagamentos")({
  component: AdminPagamentos,
});

const ESTADOS = ["pendente", "pago", "falhado", "reembolsado"];

function AdminPagamentos() {
  const qc = useQueryClient();
  const [novo, setNovo] = useState({ user_id: "", plan_code: "mensal", amount_kz: "", method: "pix", reference: "" });
  const [busy, setBusy] = useState(false);
  const { data } = useQuery({
    queryKey: ["admin-pagamentos"],
    queryFn: async () => {
      const [pg, p, pl] = await Promise.all([
        supabase.from("payments").select("id, user_id, plan_code, amount_kz, method, reference, status, paid_at, created_at").order("created_at", { ascending: false }),
        supabase.from("profiles").select("id, email, full_name"),
        supabase.from("plans").select("code, name, price_kz").order("sort_order"),
      ]);
      if (pg.error) throw pg.error;
      return { pays: pg.data ?? [], users: p.data ?? [], plans: pl.data ?? [] };
    },
  });
  const user = (id: string) => data?.users.find((u) => u.id === id);

  async function setEstado(id: string, status: string) {
    const pg = data?.pays.find((x) => x.id === id);
    const { error } = await supabase.from("payments").update({ status, paid_at: status === "pago" ? new Date().toISOString() : null }).eq("id", id);
    if (!error && status === "pago" && pg?.plan_code && ["semanal", "mensal", "anual"].includes(pg.plan_code)) {
      const fim = new Date();
      if (pg.plan_code === "semanal") fim.setDate(fim.getDate() + 7);
      else if (pg.plan_code === "mensal") fim.setMonth(fim.getMonth() + 1);
      else fim.setFullYear(fim.getFullYear() + 1);
      const patch = { plan_code: pg.plan_code, status: "ativa", current_period_end: fim.toISOString() };
      const { data: existe } = await supabase.from("subscriptions").select("id").eq("user_id", pg.user_id).maybeSingle();
      const r = existe
        ? await supabase.from("subscriptions").update(patch).eq("id", existe.id)
        : await supabase.from("subscriptions").insert({ user_id: pg.user_id, ...patch });
      if (r.error) toast.error("Pagamento confirmado, mas a assinatura não foi ativada: " + r.error.message);
      else toast.success("Assinatura ativada automaticamente.");
    }
    if (error) { toast.error(error.message); return; }
    toast.success("Pagamento actualizado.");
    qc.invalidateQueries({ queryKey: ["admin-pagamentos"] });
    qc.invalidateQueries({ queryKey: ["admin-dashboard"] });
  }

  async function registar(e: React.FormEvent) {
    e.preventDefault();
    if (!novo.user_id || busy) { toast.error("Escolha a conta."); return; }
    const valor = Number(novo.amount_kz);
    if (!valor || valor < 0) { toast.error("Indique um valor válido."); return; }
    setBusy(true);
    const { error } = await supabase.from("payments").insert({
      user_id: novo.user_id,
      plan_code: novo.plan_code,
      amount_kz: valor,
      method: novo.method,
      reference: novo.reference.trim() || null,
      status: "pendente",
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Pagamento registado.");
    setNovo({ ...novo, amount_kz: "", reference: "" });
    qc.invalidateQueries({ queryKey: ["admin-pagamentos"] });
  }

  return (
    <div className="grid gap-6">
      <PageTitle title="Pagamentos" subtitle="Histórico de transações e estado" />
      <form onSubmit={registar} className="surface grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6 lg:items-end">
        <div className="grid gap-1.5 lg:col-span-2">
          <Label htmlFor="pg-u">Conta</Label>
          <select id="pg-u" className="h-10 rounded-md border border-input bg-background px-2 text-sm" value={novo.user_id} onChange={(e) => setNovo({ ...novo, user_id: e.target.value })}>
            <option value="">Escolher…</option>
            {data?.users.map((u) => <option key={u.id} value={u.id}>{u.full_name || u.email}</option>)}
          </select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="pg-p">Plano</Label>
          <select id="pg-p" className="h-10 rounded-md border border-input bg-background px-2 text-sm" value={novo.plan_code} onChange={(e) => {
            const pl = data?.plans.find((x) => x.code === e.target.value);
            setNovo({ ...novo, plan_code: e.target.value, amount_kz: pl ? String(pl.price_kz) : novo.amount_kz });
          }}>
            {data?.plans.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
          </select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="pg-v">Valor (R$)</Label>
          <Input id="pg-v" inputMode="decimal" value={novo.amount_kz} onChange={(e) => setNovo({ ...novo, amount_kz: e.target.value })} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="pg-r">Referência</Label>
          <Input id="pg-r" placeholder="ID da transação PIX" value={novo.reference} onChange={(e) => setNovo({ ...novo, reference: e.target.value })} />
        </div>
        <Button type="submit" variant="hero" disabled={busy}>Registar</Button>
      </form>
      <Table head={["Data", "Conta", "Plano", "Valor", "Método", "Referência", "Estado"]} empty={!data?.pays.length}>
        {data?.pays.map((p) => (
          <tr key={p.id}>
            <td className="px-3 py-2.5 text-muted-foreground">{fmtDate(p.paid_at ?? p.created_at)}</td>
            <td className="px-3 py-2.5">{user(p.user_id)?.full_name || user(p.user_id)?.email || "—"}</td>
            <td className="px-3 py-2.5">{p.plan_code ?? "—"}</td>
            <td className="px-3 py-2.5 font-semibold">{formatKz(Number(p.amount_kz))}</td>
            <td className="px-3 py-2.5">{p.method}</td>
            <td className="px-3 py-2.5">{p.reference ?? "—"}</td>
            <td className="px-3 py-2.5">
              <div className="flex items-center gap-2">
                <StatusBadge status={p.status} />
                <select aria-label="Mudar estado" className="h-8 rounded-md border border-input bg-background px-1 text-xs" value={p.status} onChange={(e) => setEstado(p.id, e.target.value)}>
                  {ESTADOS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </td>
          </tr>
        ))}
      </Table>
    </div>
  );
}

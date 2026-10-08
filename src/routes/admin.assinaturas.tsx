import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageTitle, StatusBadge, Table, fmtDate } from "@/components/admin/ui";

export const Route = createFileRoute("/admin/assinaturas")({
  component: AdminAssinaturas,
});

const ESTADOS = ["gratis", "trial", "ativa", "expirada", "cancelada"] as const;

function AdminAssinaturas() {
  const qc = useQueryClient();
  const [filtro, setFiltro] = useState<string>("todas");
  const { data } = useQuery({
    queryKey: ["admin-assinaturas"],
    queryFn: async () => {
      const [s, p, pl] = await Promise.all([
        supabase.from("subscriptions").select("id, user_id, plan_code, status, trial_ends_at, current_period_end, created_at").order("created_at", { ascending: false }),
        supabase.from("profiles").select("id, email, full_name"),
        supabase.from("plans").select("code, name").order("sort_order"),
      ]);
      if (s.error) throw s.error;
      return { subs: s.data ?? [], users: p.data ?? [], plans: pl.data ?? [] };
    },
  });

  async function update(id: string, patch: { status?: string; plan_code?: string }) {
    const extra: Record<string, string> = {};
    if (patch.status === "ativa") {
      const sub = data?.subs.find((x) => x.id === id);
      const code = patch.plan_code ?? sub?.plan_code;
      const d = new Date();
      if (code === "semanal") d.setDate(d.getDate() + 7);
      else if (code === "anual") d.setFullYear(d.getFullYear() + 1);
      else d.setMonth(d.getMonth() + 1);
      extra["current_period_end"] = d.toISOString();
    }
    if (patch.status === "trial") {
      const d = new Date();
      d.setDate(d.getDate() + 7);
      extra["trial_ends_at"] = d.toISOString();
    }
    const { error } = await supabase.from("subscriptions").update({ ...patch, ...extra }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Assinatura actualizada.");
    qc.invalidateQueries({ queryKey: ["admin-assinaturas"] });
    qc.invalidateQueries({ queryKey: ["admin-dashboard"] });
  }

  const subs = (data?.subs ?? []).filter((s) => filtro === "todas" || s.status === filtro);
  const user = (id: string) => data?.users.find((u) => u.id === id);

  return (
    <div>
      <PageTitle title="Assinaturas" subtitle="Grátis, Trial e Profissional">
        <div className="flex flex-wrap gap-1">
          {["todas", ...ESTADOS].map((e) => (
            <button
              key={e}
              onClick={() => setFiltro(e)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${filtro === e ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground"}`}
            >
              {e} ({e === "todas" ? data?.subs.length ?? 0 : (data?.subs ?? []).filter((s) => s.status === e).length})
            </button>
          ))}
        </div>
      </PageTitle>
      <Table head={["Conta", "Plano", "Estado", "Fim do teste", "Renovação", "Alterar"]} empty={!subs.length}>
        {subs.map((s) => (
          <tr key={s.id}>
            <td className="px-3 py-2.5">{user(s.user_id)?.full_name || user(s.user_id)?.email || s.user_id.slice(0, 8)}</td>
            <td className="px-3 py-2.5">
              <select className="h-9 rounded-md border border-input bg-background px-2 text-sm" value={s.plan_code} onChange={(e) => update(s.id, { plan_code: e.target.value })} aria-label="Plano">
                {data?.plans.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
              </select>
            </td>
            <td className="px-3 py-2.5"><StatusBadge status={s.status} /></td>
            <td className="px-3 py-2.5">{fmtDate(s.trial_ends_at)}</td>
            <td className="px-3 py-2.5">{fmtDate(s.current_period_end)}</td>
            <td className="px-3 py-2.5">
              <select className="h-9 rounded-md border border-input bg-background px-2 text-sm" value={s.status} onChange={(e) => update(s.id, { status: e.target.value })} aria-label="Estado">
                {ESTADOS.map((e) => <option key={e} value={e}>{e}</option>)}
              </select>
            </td>
          </tr>
        ))}
      </Table>
    </div>
  );
}

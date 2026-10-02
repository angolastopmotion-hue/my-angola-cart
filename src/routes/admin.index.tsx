import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatKz } from "@/lib/vendazap";
import { PageTitle, Stat } from "@/components/admin/ui";

export const Route = createFileRoute("/admin/")({
  component: AdminDashboard,
});

async function count(table: "profiles" | "stores" | "subscriptions", filter?: (q: any) => any) {
  let q: any = supabase.from(table).select("id", { count: "exact", head: true });
  if (filter) q = filter(q);
  const { count: c } = await q;
  return c ?? 0;
}

function AdminDashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: async () => {
      const inicioMes = new Date();
      inicioMes.setDate(1);
      inicioMes.setHours(0, 0, 0, 0);
      const [usuarios, lojas, lojasAtivas, pro, trial, expirados, cancelados, pagos] = await Promise.all([
        count("profiles"),
        count("stores"),
        count("stores", (q) => q.eq("is_active", true)),
        count("subscriptions", (q) => q.eq("status", "ativa")),
        count("subscriptions", (q) => q.eq("status", "trial")),
        count("subscriptions", (q) => q.eq("status", "expirada")),
        count("subscriptions", (q) => q.eq("status", "cancelada")),
        supabase.from("payments").select("amount_kz").eq("status", "pago").gte("paid_at", inicioMes.toISOString()),
      ]);
      const receita = (pagos.data ?? []).reduce((s, p) => s + Number(p.amount_kz), 0);
      return { usuarios, lojas, lojasAtivas, pro, trial, expirados, cancelados, receita };
    },
  });

  const v = (n: number | undefined) => (isLoading ? "…" : (n ?? 0).toLocaleString("pt-AO"));

  return (
    <div>
      <PageTitle title="VendaZap Angola" subtitle="Visão geral da plataforma" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Usuários" value={v(data?.usuarios)} />
        <Stat label="Lojas activas" value={v(data?.lojasAtivas)} hint={`${v(data?.lojas)} criadas`} />
        <Stat label="Assinantes Pro" value={v(data?.pro)} />
        <Stat label="Testes activos" value={v(data?.trial)} />
        <Stat label="Expirados" value={v(data?.expirados)} />
        <Stat label="Cancelados" value={v(data?.cancelados)} />
        <div className="col-span-2">
          <Stat label="Receita mensal" value={isLoading ? "…" : formatKz(data?.receita ?? 0)} hint="Pagamentos confirmados neste mês" />
        </div>
      </div>
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { PageTitle } from "@/components/admin/ui";

export const Route = createFileRoute("/admin/planos")({
  component: AdminPlanos,
});

type Plan = {
  id: string;
  code: string;
  name: string;
  price_kz: number;
  period: string;
  trial_days: number;
  max_products: number | null;
  max_orders: number | null;
  features: unknown;
  is_active: boolean;
};

function AdminPlanos() {
  const { data } = useQuery({
    queryKey: ["admin-planos"],
    queryFn: async () => {
      const { data, error } = await supabase.from("plans").select("*").order("sort_order");
      if (error) throw error;
      return data as Plan[];
    },
  });
  return (
    <div>
      <PageTitle title="Planos" subtitle="Preço, limites e recursos de cada plano" />
      <div className="grid gap-4 lg:grid-cols-3">
        {data?.map((p) => <PlanCard key={p.id} plan={p} />)}
      </div>
    </div>
  );
}

function PlanCard({ plan }: { plan: Plan }) {
  const qc = useQueryClient();
  const [f, setF] = useState({ name: "", price_kz: "", period: "", trial_days: "", max_products: "", max_orders: "", features: "", is_active: true });
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setF({
      name: plan.name,
      price_kz: String(plan.price_kz),
      period: plan.period,
      trial_days: String(plan.trial_days),
      max_products: plan.max_products == null ? "" : String(plan.max_products),
      max_orders: plan.max_orders == null ? "" : String(plan.max_orders),
      features: Array.isArray(plan.features) ? (plan.features as string[]).join("\n") : "",
      is_active: plan.is_active,
    });
  }, [plan]);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const num = (v: string) => (v.trim() === "" ? null : Math.max(0, Number(v)));
    const { error } = await supabase.from("plans").update({
      name: f.name.trim(),
      price_kz: Number(f.price_kz) || 0,
      period: f.period.trim() || "mensal",
      trial_days: Number(f.trial_days) || 0,
      max_products: num(f.max_products),
      max_orders: num(f.max_orders),
      features: f.features.split("\n").map((x) => x.trim()).filter(Boolean),
      is_active: f.is_active,
    }).eq("id", plan.id);
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Plano guardado.");
    qc.invalidateQueries({ queryKey: ["admin-planos"] });
  }

  return (
    <form onSubmit={guardar} className="surface grid gap-3 p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase text-muted-foreground">{plan.code}</span>
        <label className="flex items-center gap-2 text-xs">Activo <Switch checked={f.is_active} onCheckedChange={(v) => setF({ ...f, is_active: v })} /></label>
      </div>
      <div className="grid gap-1.5"><Label>Nome</Label><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
      <div className="grid grid-cols-2 gap-2">
        <div className="grid gap-1.5"><Label>Preço (Kz)</Label><Input inputMode="decimal" value={f.price_kz} onChange={(e) => setF({ ...f, price_kz: e.target.value })} /></div>
        <div className="grid gap-1.5"><Label>Período</Label><Input value={f.period} onChange={(e) => setF({ ...f, period: e.target.value })} /></div>
        <div className="grid gap-1.5"><Label>Máx. produtos</Label><Input inputMode="numeric" placeholder="Ilimitado" value={f.max_products} onChange={(e) => setF({ ...f, max_products: e.target.value })} /></div>
        <div className="grid gap-1.5"><Label>Máx. pedidos/mês</Label><Input inputMode="numeric" placeholder="Ilimitado" value={f.max_orders} onChange={(e) => setF({ ...f, max_orders: e.target.value })} /></div>
        <div className="grid gap-1.5"><Label>Dias de teste</Label><Input inputMode="numeric" value={f.trial_days} onChange={(e) => setF({ ...f, trial_days: e.target.value })} /></div>
      </div>
      <div className="grid gap-1.5"><Label>Recursos (um por linha)</Label><Textarea rows={4} value={f.features} onChange={(e) => setF({ ...f, features: e.target.value })} /></div>
      <Button type="submit" variant="hero" disabled={busy}>{busy ? "A guardar…" : "Guardar plano"}</Button>
    </form>
  );
}

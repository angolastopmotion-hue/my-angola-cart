import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { PageTitle, Table, fmtDate } from "@/components/admin/ui";

export const Route = createFileRoute("/admin/lojas")({
  component: AdminLojas,
});

function AdminLojas() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const { data } = useQuery({
    queryKey: ["admin-lojas"],
    queryFn: async () => {
      const [s, p, o] = await Promise.all([
        supabase.from("stores").select("id, name, slug, whatsapp, city, province, template, is_active, created_at").order("created_at", { ascending: false }),
        supabase.from("products").select("store_id"),
        supabase.from("orders").select("store_id"),
      ]);
      if (s.error) throw s.error;
      const conta = (rows: { store_id: string }[] | null, id: string) => (rows ?? []).filter((r) => r.store_id === id).length;
      return (s.data ?? []).map((l) => ({ ...l, produtos: conta(p.data, l.id), pedidos: conta(o.data, l.id) }));
    },
  });

  const lista = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (data ?? []).filter((l) => !t || [l.name, l.slug, l.city, l.province].some((x) => (x ?? "").toLowerCase().includes(t)));
  }, [data, q]);

  async function toggle(id: string, v: boolean) {
    const { error } = await supabase.from("stores").update({ is_active: v }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success(v ? "Loja activada." : "Loja desactivada.");
    qc.invalidateQueries({ queryKey: ["admin-lojas"] });
  }

  return (
    <div>
      <PageTitle title="Lojas" subtitle={`${data?.length ?? 0} lojas criadas`}>
        <Input className="w-full sm:w-72" placeholder="Pesquisar loja, cidade ou província" value={q} onChange={(e) => setQ(e.target.value)} />
      </PageTitle>
      <Table head={["Loja", "WhatsApp", "Local", "Modelo", "Produtos", "Pedidos", "Criada", "Activa"]} empty={!lista.length}>
        {lista.map((l) => (
          <tr key={l.id}>
            <td className="px-3 py-2.5">
              <Link to="/loja/$slug" params={{ slug: l.slug }} className="font-semibold text-primary hover:underline">{l.name}</Link>
              <p className="text-xs text-muted-foreground">/loja/{l.slug}</p>
            </td>
            <td className="px-3 py-2.5">{l.whatsapp}</td>
            <td className="px-3 py-2.5">{[l.city, l.province].filter(Boolean).join(", ") || "—"}</td>
            <td className="px-3 py-2.5">{l.template}</td>
            <td className="px-3 py-2.5">{l.produtos}</td>
            <td className="px-3 py-2.5">{l.pedidos}</td>
            <td className="px-3 py-2.5 text-muted-foreground">{fmtDate(l.created_at)}</td>
            <td className="px-3 py-2.5"><Switch aria-label={`Activar ${l.name}`} checked={l.is_active} onCheckedChange={(v) => toggle(l.id, v)} /></td>
          </tr>
        ))}
      </Table>
    </div>
  );
}

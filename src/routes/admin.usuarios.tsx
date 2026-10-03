import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { PageTitle, StatusBadge, Table, fmtDate } from "@/components/admin/ui";

export const Route = createFileRoute("/admin/usuarios")({
  component: AdminUsuarios,
});

type Row = {
  id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  status: string;
  created_at: string;
};

function AdminUsuarios() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);

  const { data } = useQuery({
    queryKey: ["admin-usuarios"],
    queryFn: async () => {
      const [p, s, l] = await Promise.all([
        supabase.from("profiles").select("id, email, full_name, phone, status, created_at").order("created_at", { ascending: false }),
        supabase.from("subscriptions").select("user_id, plan_code, status, trial_ends_at, current_period_end"),
        supabase.from("stores").select("owner_id, name, slug, is_active"),
      ]);
      if (p.error) throw p.error;
      return { users: (p.data ?? []) as Row[], subs: s.data ?? [], stores: l.data ?? [] };
    },
  });

  const lista = useMemo(() => {
    const t = q.trim().toLowerCase();
    const u = data?.users ?? [];
    if (!t) return u;
    return u.filter((r) => [r.email, r.full_name, r.phone].some((x) => (x ?? "").toLowerCase().includes(t)));
  }, [data, q]);

  const subOf = (id: string) => data?.subs.find((s) => s.user_id === id);
  const storeOf = (id: string) => data?.stores.find((s) => s.owner_id === id);

  async function mudarEstado(user: Row, status: "ativo" | "suspenso" | "cancelado") {
    setBusy(true);
    const { error } = await supabase.from("profiles").update({ status }).eq("id", user.id);
    if (!error && status !== "ativo") {
      await supabase.from("stores").update({ is_active: false }).eq("owner_id", user.id);
    }
    if (!error && status === "cancelado") {
      await supabase.from("subscriptions").update({ status: "cancelada" }).eq("user_id", user.id);
    }
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success(`Conta ${status === "ativo" ? "activada" : status === "suspenso" ? "suspensa" : "cancelada"}.`);
    setSel({ ...user, status });
    qc.invalidateQueries({ queryKey: ["admin-usuarios"] });
  }

  return (
    <div>
      <PageTitle title="Usuários" subtitle={`${data?.users.length ?? 0} contas registadas`}>
        <Input className="w-full sm:w-72" placeholder="Pesquisar nome, email ou telefone" value={q} onChange={(e) => setQ(e.target.value)} />
      </PageTitle>
      <Table head={["Nome", "Email", "Plano", "Estado", "Registo", ""]} empty={!lista.length}>
        {lista.map((u) => {
          const s = subOf(u.id);
          return (
            <tr key={u.id}>
              <td className="px-3 py-2.5 font-medium">{u.full_name || "—"}</td>
              <td className="px-3 py-2.5">{u.email}</td>
              <td className="px-3 py-2.5">{s ? <StatusBadge status={s.status} /> : <StatusBadge status="gratis" />}</td>
              <td className="px-3 py-2.5"><StatusBadge status={u.status} /></td>
              <td className="px-3 py-2.5 text-muted-foreground">{fmtDate(u.created_at)}</td>
              <td className="px-3 py-2.5 text-right">
                <Button size="sm" variant="outline" onClick={() => setSel(u)}>Ver conta</Button>
              </td>
            </tr>
          );
        })}
      </Table>

      <Dialog open={!!sel} onOpenChange={(o) => !o && setSel(null)}>
        <DialogContent className="max-w-md">
          {sel && (
            <>
              <DialogHeader>
                <DialogTitle>{sel.full_name || sel.email}</DialogTitle>
              </DialogHeader>
              <dl className="grid grid-cols-[7rem_1fr] gap-y-2 text-sm">
                <dt className="text-muted-foreground">Email</dt><dd className="break-all">{sel.email}</dd>
                <dt className="text-muted-foreground">Telefone</dt><dd>{sel.phone || "—"}</dd>
                <dt className="text-muted-foreground">Estado</dt><dd><StatusBadge status={sel.status} /></dd>
                <dt className="text-muted-foreground">Plano</dt><dd>{subOf(sel.id)?.plan_code ?? "gratis"} · {subOf(sel.id)?.status ?? "gratis"}</dd>
                <dt className="text-muted-foreground">Loja</dt><dd>{storeOf(sel.id) ? `${storeOf(sel.id)!.name} (/loja/${storeOf(sel.id)!.slug})` : "Sem loja"}</dd>
                <dt className="text-muted-foreground">Registo</dt><dd>{fmtDate(sel.created_at)}</dd>
              </dl>
              <div className="grid grid-cols-3 gap-2">
                <Button size="sm" variant="outline" disabled={busy || sel.status === "ativo"} onClick={() => mudarEstado(sel, "ativo")}>Activar</Button>
                <Button size="sm" variant="outline" disabled={busy || sel.status === "suspenso"} onClick={() => mudarEstado(sel, "suspenso")}>Suspender</Button>
                <Button size="sm" variant="destructive" disabled={busy || sel.status === "cancelado"} onClick={() => mudarEstado(sel, "cancelado")}>Cancelar</Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

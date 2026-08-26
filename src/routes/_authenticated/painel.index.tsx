import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ClipboardList, Package, Users, Store as StoreIcon, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useMyStore } from "@/lib/useMyStore";
import { formatKz, STATUS_LABEL, type OrderStatus } from "@/lib/vendazap";

export const Route = createFileRoute("/_authenticated/painel/")({
  component: Resumo,
});

function Resumo() {
  const { data: store, isLoading } = useMyStore();

  const { data: stats } = useQuery({
    queryKey: ["resumo", store?.id],
    enabled: !!store,
    queryFn: async () => {
      const [produtos, pedidos, clientes, novos] = await Promise.all([
        supabase.from("products").select("id", { count: "exact", head: true }).eq("store_id", store!.id),
        supabase.from("orders").select("status, total_kz").eq("store_id", store!.id),
        supabase.from("customers").select("id", { count: "exact", head: true }).eq("store_id", store!.id),
        supabase
          .from("orders")
          .select("id, order_number, customer_name, total_kz, status, created_at")
          .eq("store_id", store!.id)
          .eq("status", "novo")
          .order("created_at", { ascending: false })
          .limit(5),
      ]);
      const rows = pedidos.data ?? [];
      const receita = rows
        .filter((o) => o.status !== "cancelado")
        .reduce((s, o) => s + Number(o.total_kz), 0);
      const porEstado: Record<string, number> = {};
      rows.forEach((o) => {
        porEstado[o.status] = (porEstado[o.status] ?? 0) + 1;
      });
      return {
        produtos: produtos.count ?? 0,
        clientes: clientes.count ?? 0,
        pedidos: rows.length,
        receita,
        porEstado,
        novos: novos.data ?? [],
      };
    },
  });

  if (isLoading) {
    return <p className="py-16 text-center text-muted-foreground">A carregar…</p>;
  }

  if (!store) {
    return (
      <div className="mx-auto max-w-lg">
        <div className="surface p-8 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-xl bg-primary/10 text-primary">
            <StoreIcon className="size-6" />
          </span>
          <h1 className="mt-4 text-2xl font-bold">Crie a sua loja</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Defina o nome, o WhatsApp e o link da sua loja para começar a receber pedidos.
          </p>
          <Button asChild variant="hero" size="lg" className="mt-6">
            <Link to="/painel/loja">
              Configurar a loja <ArrowRight />
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const cards = [
    { label: "Produtos", value: stats?.produtos ?? 0, icon: Package },
    { label: "Pedidos", value: stats?.pedidos ?? 0, icon: ClipboardList },
    { label: "Clientes", value: stats?.clientes ?? 0, icon: Users },
  ];

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-bold">Olá, {store.name}</h1>
        <p className="text-sm text-muted-foreground">
          Total recebido em vendas: <span className="font-semibold text-foreground">{formatKz(stats?.receita ?? 0)}</span>
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map((c) => (
          <div key={c.label} className="surface flex items-center gap-4 p-5">
            <span className="grid size-11 place-items-center rounded-lg bg-primary/10 text-primary">
              <c.icon className="size-5" />
            </span>
            <div>
              <p className="text-2xl font-bold">{c.value}</p>
              <p className="text-xs text-muted-foreground">{c.label}</p>
            </div>
          </div>
        ))}
      </div>

      {stats && stats.pedidos > 0 && (
        <div className="surface p-5">
          <h2 className="text-sm font-bold">Pedidos por estado</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {(Object.keys(stats.porEstado) as OrderStatus[]).map((s) => (
              <span key={s} className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold">
                {STATUS_LABEL[s]}: {stats.porEstado[s]}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="surface p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold">Pedidos novos</h2>
          <Link to="/painel/pedidos" className="text-xs font-semibold text-primary">
            Ver todos
          </Link>
        </div>
        {stats?.novos.length ? (
          <ul className="mt-3 divide-y divide-border">
            {stats.novos.map((o) => (
              <li key={o.id} className="flex items-center justify-between py-2.5 text-sm">
                <span>
                  <span className="font-semibold">#{o.order_number}</span> · {o.customer_name}
                </span>
                <span className="font-semibold">{formatKz(o.total_kz)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">
            Sem pedidos novos. Partilhe o link da sua loja: /loja/{store.slug}
          </p>
        )}
      </div>
    </div>
  );
}
